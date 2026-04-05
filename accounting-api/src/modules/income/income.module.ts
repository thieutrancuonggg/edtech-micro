import { Module } from '@nestjs/common';
import { IncomeController } from './income.controller';
import { IncomeService } from './income.service';
import { HasuraService } from '../../lib/hasura.client';
import { RedisService } from '../../lib/redis.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [IncomeController],
  providers: [IncomeService, HasuraService, RedisService],
  exports: [IncomeService],
})
export class IncomeModule {}
