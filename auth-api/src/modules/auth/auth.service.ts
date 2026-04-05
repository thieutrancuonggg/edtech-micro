import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import { RabbitMQService } from '../../lib/rabbitmq.service';
import { RedisService } from '../../lib/redis.service';
import {
  GET_USER_BY_EMAIL,
  GET_USER_BY_ID,
  GET_USER_BY_GOOGLE_ID,
  INSERT_USER,
  UPDATE_USER_STATUS,
  UPDATE_USER_LAST_LOGIN,
  UPDATE_USER_GOOGLE_ID,
  UPDATE_USER_PASSWORD,
} from '../../query/user.query';
import {
  INSERT_REFRESH_TOKEN,
  GET_REFRESH_TOKEN_BY_USER,
  REVOKE_REFRESH_TOKEN,
  REVOKE_ALL_USER_TOKENS,
} from '../../query/refresh-token.query';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { EVENT_TYPES, USER_STATUS } from '../../lib/constant';
import { generateRefreshToken, addDays } from '../../lib/helper';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private hasura: HasuraService,
    private jwt: JwtService,
    private config: ConfigService,
    private rabbitMQ: RabbitMQService,
    private redis: RedisService,
  ) {}

  async register(dto: RegisterDto) {
    // Check duplicate email
    const existing = await this.hasura.request<{ users: any[] }>(GET_USER_BY_EMAIL, {
      email: dto.email,
    });

    if (existing.users.length > 0) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await argon2.hash(dto.password);

    const result = await this.hasura.request<{ insert_users_one: any }>(INSERT_USER, {
      object: {
        id: uuidv4(),
        email: dto.email,
        password_hash: passwordHash,
        full_name: dto.full_name,
        phone: dto.phone,
        role: dto.role || 'student',
        status: USER_STATUS.PENDING_VERIFICATION,
      },
    });

    const user = result.insert_users_one;

    // Publish event for notification service
    await this.rabbitMQ.publish(EVENT_TYPES.USER_REGISTERED, {
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
    });

    const tokens = await this.generateTokenPair(user);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async login(dto: LoginDto) {
    const result = await this.hasura.request<{ users: any[] }>(GET_USER_BY_EMAIL, {
      email: dto.email,
    });

    const user = result.users[0];
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.password_hash) {
      throw new BadRequestException('This account uses Google login. Please sign in with Google.');
    }

    const passwordValid = await argon2.verify(user.password_hash, dto.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status === USER_STATUS.SUSPENDED) {
      throw new UnauthorizedException('Account has been suspended');
    }

    if (user.status === USER_STATUS.INACTIVE) {
      throw new UnauthorizedException('Account is inactive');
    }

    await this.hasura.request(UPDATE_USER_LAST_LOGIN, { id: user.id });

    const tokens = await this.generateTokenPair(user);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async loginWithGoogle(googleProfile: {
    googleId: string;
    email: string;
    fullName: string;
    avatarUrl?: string;
  }) {
    // Find by google_id
    const existingResult = await this.hasura.request<{ users: any[] }>(GET_USER_BY_GOOGLE_ID, {
      googleId: googleProfile.googleId,
    });

    let user = existingResult.users[0];

    if (!user) {
      // Check if email already exists
      const emailResult = await this.hasura.request<{ users: any[] }>(GET_USER_BY_EMAIL, {
        email: googleProfile.email,
      });

      if (emailResult.users.length > 0) {
        // Link google account to existing user
        user = emailResult.users[0];
        await this.hasura.request(UPDATE_USER_GOOGLE_ID, {
          id: user.id,
          googleId: googleProfile.googleId,
          avatarUrl: googleProfile.avatarUrl,
        });
      } else {
        // Create new user
        const createResult = await this.hasura.request<{ insert_users_one: any }>(INSERT_USER, {
          object: {
            id: uuidv4(),
            email: googleProfile.email,
            full_name: googleProfile.fullName,
            google_id: googleProfile.googleId,
            avatar_url: googleProfile.avatarUrl,
            role: 'student',
            status: USER_STATUS.ACTIVE,
          },
        });
        user = createResult.insert_users_one;
      }
    }

    await this.hasura.request(UPDATE_USER_LAST_LOGIN, { id: user.id });
    const tokens = await this.generateTokenPair(user);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async refreshToken(token: string) {
    // Verify JWT signature
    let payload: any;
    try {
      payload = this.jwt.verify(token, {
        secret: this.config.get('JWT_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type');
    }

    // Get stored token from DB
    const result = await this.hasura.request<{ refresh_tokens: any[] }>(
      GET_REFRESH_TOKEN_BY_USER,
      { userId: payload.sub },
    );

    const storedToken = result.refresh_tokens[0];
    if (!storedToken) {
      throw new UnauthorizedException('Refresh token not found or expired');
    }

    // Verify token hash
    const tokenValid = await argon2.verify(storedToken.token_hash, token);
    if (!tokenValid) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Revoke old token
    await this.hasura.request(REVOKE_REFRESH_TOKEN, { id: storedToken.id });

    // Get user
    const userResult = await this.hasura.request<{ users_by_pk: any }>(GET_USER_BY_ID, {
      id: payload.sub,
    });

    const user = userResult.users_by_pk;
    if (!user || user.status === USER_STATUS.SUSPENDED) {
      throw new UnauthorizedException('User not found or account suspended');
    }

    return this.generateTokenPair(user);
  }

  async logout(userId: string, jti?: string) {
    // Blacklist access token
    if (jti) {
      const accessTokenExpiry = 15 * 60; // 15 minutes
      await this.redis.blacklistToken(jti, accessTokenExpiry);
    }

    // Revoke all refresh tokens for user
    await this.hasura.request(REVOKE_ALL_USER_TOKENS, { userId });

    return { message: 'Logged out successfully' };
  }

  async getProfile(userId: string) {
    const result = await this.hasura.request<{ users_by_pk: any }>(GET_USER_BY_ID, {
      id: userId,
    });

    if (!result.users_by_pk) {
      throw new NotFoundException('User not found');
    }

    return this.sanitizeUser(result.users_by_pk);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    // Get user with password hash - need different query
    const userResult = await this.hasura.request<{ users_by_pk: any }>(GET_USER_BY_ID, {
      id: userId,
    });

    if (!userResult.users_by_pk) {
      throw new NotFoundException('User not found');
    }

    // Fetch user with password for verification
    const fullUserResult = await this.hasura.request<{ users: any[] }>(
      `query GetUserWithPassword($id: uuid!) {
        users(where: { id: { _eq: $id } }) {
          id password_hash
        }
      }`,
      { id: userId },
    );

    const user = fullUserResult.users[0];
    if (!user?.password_hash) {
      throw new BadRequestException('No password set for this account');
    }

    const valid = await argon2.verify(user.password_hash, dto.current_password);
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const newHash = await argon2.hash(dto.new_password);
    await this.hasura.request(UPDATE_USER_PASSWORD, {
      id: userId,
      passwordHash: newHash,
    });

    // Revoke all sessions
    await this.hasura.request(REVOKE_ALL_USER_TOKENS, { userId });

    return { message: 'Password changed successfully' };
  }

  async verifyEmail(userId: string) {
    await this.hasura.request(UPDATE_USER_STATUS, {
      id: userId,
      status: USER_STATUS.ACTIVE,
    });

    await this.rabbitMQ.publish(EVENT_TYPES.USER_VERIFIED, { userId });

    return { message: 'Email verified successfully' };
  }

  private async generateTokenPair(user: any): Promise<{
    access_token: string;
    refresh_token: string;
  }> {
    const jti = uuidv4();

    const accessToken = this.jwt.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        jti,
        'https://hasura.io/jwt/claims': {
          'x-hasura-allowed-roles': [user.role, 'anonymous'],
          'x-hasura-default-role': user.role,
          'x-hasura-user-id': user.id,
        },
      },
      { expiresIn: this.config.get('JWT_ACCESS_EXPIRES', '15m') },
    );

    const rawRefreshToken = generateRefreshToken();
    const refreshTokenHash = await argon2.hash(rawRefreshToken);
    const expiresAt = addDays(new Date(), 7);

    const refreshJwt = this.jwt.sign(
      {
        sub: user.id,
        type: 'refresh',
        jti: uuidv4(),
      },
      { expiresIn: this.config.get('JWT_REFRESH_EXPIRES', '7d') },
    );

    // Store refresh token hash
    await this.hasura.request(INSERT_REFRESH_TOKEN, {
      object: {
        id: uuidv4(),
        user_id: user.id,
        token_hash: refreshTokenHash,
        expires_at: expiresAt.toISOString(),
      },
    });

    return {
      access_token: accessToken,
      refresh_token: refreshJwt,
    };
  }

  private sanitizeUser(user: any) {
    const { password_hash: _ph, ...safe } = user;
    return safe;
  }
}
