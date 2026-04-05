import { Module } from '@nestjs/common';
import { TemplateService } from './template.service';
import { HasuraService } from '../../lib/hasura.client';

@Module({
  providers: [TemplateService, HasuraService],
  exports: [TemplateService],
})
export class TemplateModule {}
