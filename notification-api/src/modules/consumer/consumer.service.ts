import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqplib from 'amqplib';
import { v4 as uuidv4 } from 'uuid';
import { EmailService } from '../email/email.service';
import { TemplateService } from '../template/template.service';
import { HasuraService } from '../../lib/hasura.client';
import { QUEUE_NAMES } from '../../lib/constant';
import { INSERT_NOTIFICATION_LOG, UPDATE_NOTIFICATION_LOG } from '../../query/notification.query';

@Injectable()
export class ConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ConsumerService.name);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private connection: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private channel: any;

  constructor(
    private config: ConfigService,
    private emailService: EmailService,
    private templateService: TemplateService,
    private hasura: HasuraService,
  ) {}

  async onModuleInit() {
    try {
      this.connection = await amqplib.connect(this.config.get('RABBITMQ_URL'));
      this.channel = await this.connection.createChannel();

      await this.channel.assertQueue(QUEUE_NAMES.NOTIFICATION, { durable: true });
      this.channel.prefetch(5);

      await this.channel.consume(QUEUE_NAMES.NOTIFICATION, async (msg) => {
        if (!msg) return;

        try {
          const payload = JSON.parse(msg.content.toString());
          await this.handleEvent(payload.event, payload.data);
          this.channel.ack(msg);
        } catch (err) {
          this.logger.error(`Error processing notification event`, err);
          // Retry up to 3 times, then dead-letter
          const retryCount = (msg.properties.headers?.['x-retry-count'] ?? 0) + 1;
          if (retryCount < 3) {
            setTimeout(() => {
              this.channel.nack(msg, false, true);
            }, retryCount * 5000);
          } else {
            this.channel.nack(msg, false, false);
          }
        }
      });

      this.logger.log('notification-api RabbitMQ consumer started');
    } catch (err) {
      this.logger.error('Failed to start consumer', err);
    }
  }

  private async handleEvent(eventType: string, data: any) {
    this.logger.debug(`Processing notification event: ${eventType}`);

    const recipientEmail = data.email || data.studentEmail;
    if (!recipientEmail) {
      this.logger.warn(`No email found for event: ${eventType}`);
      return;
    }

    const template = await this.templateService.getByType(eventType);
    if (!template) {
      this.logger.warn(`No template found for event: ${eventType}`);
      return;
    }

    const subject = this.emailService.renderTemplate(template.subject, data);
    const html = this.emailService.renderTemplate(template.html, data);

    // Log the notification attempt
    const logResult = await this.hasura.request<{ insert_notification_logs_one: any }>(
      INSERT_NOTIFICATION_LOG,
      {
        object: {
          id: uuidv4(),
          user_id: data.userId || null,
          type: eventType,
          title: subject,
          content: html,
          channel: 'email',
          recipient_email: recipientEmail,
          status: 'pending',
          payload: data,
        },
      },
    );

    const logId = logResult.insert_notification_logs_one.id;

    const success = await this.emailService.sendEmail({
      to: recipientEmail,
      subject,
      html,
    });

    // Update log status
    await this.hasura.request(UPDATE_NOTIFICATION_LOG, {
      id: logId,
      status: success ? 'sent' : 'failed',
      sentAt: success ? new Date().toISOString() : null,
      errorMessage: success ? null : 'SMTP delivery failed',
    });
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
