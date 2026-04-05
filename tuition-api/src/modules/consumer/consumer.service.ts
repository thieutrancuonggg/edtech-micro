import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqplib from 'amqplib';
import { FeeRecordService } from '../fee-record/fee-record.service';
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
    private feeRecordService: FeeRecordService,
  ) {}

  async onModuleInit() {
    try {
      this.connection = await amqplib.connect(this.config.get('RABBITMQ_URL'));
      this.channel = await this.connection.createChannel();

      await this.channel.assertQueue(QUEUE_NAMES.TUITION_EVENTS, { durable: true });
      await this.channel.assertQueue(QUEUE_NAMES.NOTIFICATION, { durable: true });

      this.channel.prefetch(1);

      await this.channel.consume(QUEUE_NAMES.TUITION_EVENTS, async (msg) => {
        if (!msg) return;

        try {
          const payload = JSON.parse(msg.content.toString());
          await this.handleEvent(payload.event, payload.data);
          this.channel.ack(msg);
        } catch (err) {
          this.logger.error('Error processing message', err);
          this.channel.nack(msg, false, false); // dead-letter
        }
      });

      this.logger.log('tuition-api RabbitMQ consumer started');
    } catch (err) {
      this.logger.error('Failed to start consumer', err);
    }
  }

  private async handleEvent(event: string, data: any) {
    this.logger.debug(`Processing event: ${event}`);

    switch (event) {
      case EVENT_TYPES.ENROLLMENT_CONFIRMED:
        await this.feeRecordService.createFromEnrollment({
          enrollmentId: data.enrollmentId,
          studentId: data.studentId,
          classId: data.classId,
        });
        this.logger.log(`Created fee records for enrollment: ${data.enrollmentId}`);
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
      this.logger.error('Error closing consumer connection', err);
    }
  }
}
