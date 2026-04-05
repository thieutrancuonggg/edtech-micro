import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { HasuraService } from '../../lib/hasura.client';
import { EmailService } from '../email/email.service';
import { TemplateService } from '../template/template.service';
import { GET_OVERDUE_FEE_RECORDS } from '../../query/notification.query';

@Injectable()
export class CronService {
  private readonly logger = new Logger(CronService.name);

  constructor(
    private hasura: HasuraService,
    private emailService: EmailService,
    private templateService: TemplateService,
  ) {}

  // Check overdue fees every day at 9:00 AM
  @Cron('0 9 * * *', { name: 'check-overdue-fees' })
  async checkOverdueFees() {
    this.logger.log('Running overdue fee check cron job...');

    const today = new Date().toISOString().split('T')[0];

    try {
      const result = await this.hasura.request<{ fee_records: any[] }>(
        GET_OVERDUE_FEE_RECORDS, { today },
      );

      const overdueRecords = result.fee_records;
      this.logger.log(`Found ${overdueRecords.length} overdue fee records`);

      for (const record of overdueRecords) {
        const student = record.student;
        if (!student?.email) continue;

        const template = await this.templateService.getByType('fee.overdue');
        if (!template) continue;

        const remainingAmount = record.amount - record.paid_amount;
        const variables = {
          fullName: student.full_name,
          email: student.email,
          feePlanName: record.fee_plan?.name,
          className: record.fee_plan?.class?.name,
          courseName: record.fee_plan?.class?.course?.name,
          amount: record.amount,
          paidAmount: record.paid_amount,
          remainingAmount,
          dueDate: record.due_date,
        };

        const subject = this.emailService.renderTemplate(template.subject, variables);
        const html = this.emailService.renderTemplate(template.html, variables);

        await this.emailService.sendEmail({ to: student.email, subject, html });
        this.logger.log(`Sent overdue reminder to ${student.email}`);
      }
    } catch (err) {
      this.logger.error('Error in overdue fee check cron', err);
    }
  }

  // Generate previous month's report on the 1st of each month at 1:00 AM
  @Cron('0 1 1 * *', { name: 'generate-monthly-report' })
  async triggerMonthlyReport() {
    this.logger.log('Triggering monthly report generation...');

    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    this.logger.log(
      `Requesting report for ${lastMonth.getFullYear()}-${lastMonth.getMonth() + 1}`,
    );

    // This would publish to RabbitMQ for accounting-api to process
    // For simplicity, just log here since accounting-api handles the actual generation
  }
}
