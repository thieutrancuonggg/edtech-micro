import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqplib from 'amqplib';
import { IncomeService } from '../income/income.service';
import { InvoiceService } from '../invoice/invoice.service';
import { ReportService } from '../report/report.service';
import { QUEUE_NAMES, EVENT_TYPES } from '../../lib/constant';

@Injectable()
export class ConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ConsumerService.name);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private connection: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private channel: any;

  constructor(
    private config: ConfigService,
    private incomeService: IncomeService,
    private invoiceService: InvoiceService,
    private reportService: ReportService,
  ) {}

  async onModuleInit() {
    try {
      this.connection = await amqplib.connect(this.config.get('RABBITMQ_URL'));
      this.channel = await this.connection.createChannel();

      await this.channel.assertQueue(QUEUE_NAMES.ACCOUNTING_EVENTS, { durable: true });
      this.channel.prefetch(1);

      await this.channel.consume(QUEUE_NAMES.ACCOUNTING_EVENTS, async (msg) => {
        if (!msg) return;

        try {
          const payload = JSON.parse(msg.content.toString());
          await this.handleEvent(payload.event, payload.data);
          this.channel.ack(msg);
        } catch (err) {
          this.logger.error('Error processing message', err);
          this.channel.nack(msg, false, false);
        }
      });

      this.logger.log('accounting-api RabbitMQ consumer started');
    } catch (err) {
      this.logger.error('Failed to start consumer', err);
    }
  }

  private async handleEvent(event: string, data: any) {
    this.logger.debug(`Processing event: ${event}`);

    switch (event) {
      case EVENT_TYPES.PAYMENT_RECEIVED:
        await this.incomeService.createFromPayment({
          transactionId: data.transactionId,
          studentId: data.studentId,
          amount: data.amount,
          method: data.method,
        });
        await this.invoiceService.createFromTransaction({
          studentId: data.studentId,
          transactionId: data.transactionId,
          total: data.amount,
        });
        break;

      case EVENT_TYPES.MONTHLY_REPORT_REQUESTED:
        await this.reportService.generateMonthlyReport(data.year, data.month);
        break;

      default:
        this.logger.debug(`Unhandled event: ${event}`);
    }
  }

  async onModuleDestroy() {
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch (err) {
      this.logger.error('Error closing connection', err);
    }
  }
}
