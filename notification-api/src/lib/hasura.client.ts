import { GraphQLClient } from 'graphql-request';
import {
  Injectable,
  InternalServerErrorException,
  ConflictException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class HasuraService {
  private client: GraphQLClient;

  constructor(private config: ConfigService) {
    this.client = new GraphQLClient(this.config.get('HASURA_ENDPOINT'), {
      headers: {
        'x-hasura-admin-secret': this.config.get('HASURA_ADMIN_SECRET'),
        'content-type': 'application/json',
      },
    });
  }

  async request<T = any>(query: string, variables?: Record<string, any>): Promise<T> {
    try {
      const response = await this.client.request<T>(query, variables);
      return response;
    } catch (error: any) {
      const message: string = error?.response?.errors?.[0]?.message ?? error?.message ?? 'GraphQL error';

      if (message.includes('Uniqueness violation') || message.includes('unique constraint')) {
        throw new ConflictException(message);
      }
      if (message.includes('check constraint') || message.includes('violates check')) {
        throw new BadRequestException(message);
      }
      if (message.includes('foreign-key constraint') || message.includes('not found')) {
        throw new NotFoundException(message);
      }

      throw new InternalServerErrorException(`Database operation failed: ${message}`);
    }
  }
}
