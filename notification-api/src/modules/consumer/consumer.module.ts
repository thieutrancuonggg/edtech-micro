import { Module } from '@nestjs/common';
import { ConsumerService } from './consumer.service';
import { EmailModule } from '../email/email.module';
import { TemplateModule } from '../template/template.module';
import { HasuraService } from '../../lib/hasura.client';

@Module({
  imports: [EmailModule, TemplateModule],
  providers: [ConsumerService, HasuraService],
})
export class ConsumerModule {}
