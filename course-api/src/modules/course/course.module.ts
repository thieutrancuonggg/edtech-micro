import { Module } from '@nestjs/common';
import { CourseController } from './course.controller';
import { CourseService } from './course.service';
import { HasuraService } from '../../lib/hasura.client';
import { RedisService } from '../../lib/redis.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [CourseController],
  providers: [CourseService, HasuraService, RedisService],
  exports: [CourseService],
})
export class CourseModule {}
