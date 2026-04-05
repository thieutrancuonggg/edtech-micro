import {
  Injectable,
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import { RabbitMQService } from '../../lib/rabbitmq.service';
import { GET_USER_BY_EMAIL } from '../../query/user.query';
import {
  INSERT_OTP,
  GET_VALID_OTP,
  MARK_OTP_USED,
  INVALIDATE_USER_OTPS,
} from '../../query/otp.query';
import { generateOtpCode, addMinutes } from '../../lib/helper';
import { EVENT_TYPES, OTP_EXPIRY_MINUTES } from '../../lib/constant';

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    private hasura: HasuraService,
    private rabbitMQ: RabbitMQService,
  ) {}

  async sendOtp(email: string, type: string): Promise<{ message: string }> {
    const result = await this.hasura.request<{ users: any[] }>(GET_USER_BY_EMAIL, { email });
    const user = result.users[0];

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Invalidate old OTPs of same type
    await this.hasura.request(INVALIDATE_USER_OTPS, {
      userId: user.id,
      type,
    });

    const code = generateOtpCode(6);
    const expiresAt = addMinutes(new Date(), OTP_EXPIRY_MINUTES);

    await this.hasura.request(INSERT_OTP, {
      object: {
        id: uuidv4(),
        user_id: user.id,
        otp_code: code,
        type,
        expires_at: expiresAt.toISOString(),
      },
    });

    // Publish to notification service
    await this.rabbitMQ.publish(EVENT_TYPES.OTP_REQUESTED, {
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
      otpCode: code,
      otpType: type,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
    });

    this.logger.log(`OTP sent to ${email} for type: ${type}`);

    return {
      message: `OTP sent to ${email}. Valid for ${OTP_EXPIRY_MINUTES} minutes.`,
    };
  }

  async verifyOtp(email: string, otp: string, type: string): Promise<{ message: string; userId: string }> {
    const userResult = await this.hasura.request<{ users: any[] }>(GET_USER_BY_EMAIL, { email });
    const user = userResult.users[0];

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const otpResult = await this.hasura.request<{ user_otp: any[] }>(GET_VALID_OTP, {
      userId: user.id,
      type,
    });

    const storedOtp = otpResult.user_otp[0];

    if (!storedOtp) {
      throw new BadRequestException('No valid OTP found. Please request a new one.');
    }

    if (storedOtp.otp_code !== otp) {
      throw new UnauthorizedException('Invalid OTP');
    }

    // Mark as used
    await this.hasura.request(MARK_OTP_USED, { id: storedOtp.id });

    return {
      message: 'OTP verified successfully',
      userId: user.id,
    };
  }
}
