import { Module } from '@nestjs/common';
import { TransactionController } from './transaction.controller';
import { TransactionService } from './transaction.service';
import { HasuraService } from '../../lib/hasura.client';
import { RabbitMQService } from '../../lib/rabbitmq.service';
import { RedisService } from '../../lib/redis.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [TransactionController],
  providers: [TransactionService, HasuraService, RabbitMQService, RedisService],
  exports: [TransactionService],
})
export class TransactionModule {}
