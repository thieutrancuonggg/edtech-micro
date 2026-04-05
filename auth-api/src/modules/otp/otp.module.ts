import { Module } from '@nestjs/common';
import { OtpController } from './otp.controller';
import { OtpService } from './otp.service';
import { HasuraService } from '../../lib/hasura.client';
import { RabbitMQService } from '../../lib/rabbitmq.service';

@Module({
  controllers: [OtpController],
  providers: [OtpService, HasuraService, RabbitMQService],
})
export class OtpModule {}
