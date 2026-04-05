import { Module } from '@nestjs/common';
import { CronService } from './cron.service';
import { EmailModule } from '../email/email.module';
import { TemplateModule } from '../template/template.module';
import { HasuraService } from '../../lib/hasura.client';

@Module({
  imports: [EmailModule, TemplateModule],
  providers: [CronService, HasuraService],
})
export class CronModule {}
