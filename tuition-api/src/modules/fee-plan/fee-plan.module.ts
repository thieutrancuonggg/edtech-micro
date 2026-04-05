import { Module } from '@nestjs/common';
import { FeePlanController } from './fee-plan.controller';
import { FeePlanService } from './fee-plan.service';
import { HasuraService } from '../../lib/hasura.client';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [FeePlanController],
  providers: [FeePlanService, HasuraService],
  exports: [FeePlanService],
})
export class FeePlanModule {}
