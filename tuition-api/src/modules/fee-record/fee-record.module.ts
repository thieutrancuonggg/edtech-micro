import { Module } from '@nestjs/common';
import { FeeRecordController } from './fee-record.controller';
import { FeeRecordService } from './fee-record.service';
import { HasuraService } from '../../lib/hasura.client';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [FeeRecordController],
  providers: [FeeRecordService, HasuraService],
  exports: [FeeRecordService],
})
export class FeeRecordModule {}
