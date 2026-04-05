import { Module } from '@nestjs/common';
import { GradeController } from './grade.controller';
import { GradeService } from './grade.service';
import { HasuraService } from '../../lib/hasura.client';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [GradeController],
  providers: [GradeService, HasuraService],
})
export class GradeModule {}
