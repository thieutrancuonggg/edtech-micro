import { Module } from '@nestjs/common';
import { ConsumerService } from './consumer.service';
import { FeeRecordModule } from '../fee-record/fee-record.module';

@Module({
  imports: [FeeRecordModule],
  providers: [ConsumerService],
})
export class ConsumerModule {}
