import { Module } from '@nestjs/common';
import { ConsumerService } from './consumer.service';
import { IncomeModule } from '../income/income.module';
import { InvoiceModule } from '../invoice/invoice.module';
import { ReportModule } from '../report/report.module';

@Module({
  imports: [IncomeModule, InvoiceModule, ReportModule],
  providers: [ConsumerService],
})
export class ConsumerModule {}
