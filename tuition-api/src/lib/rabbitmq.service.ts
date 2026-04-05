import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqplib from 'amqplib';
import { QUEUE_NAMES } from './constant';

@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQService.name);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private connection: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private channel: any;

  constructor(private config: ConfigService) {}

  async onModuleInit() {
    try {
      this.connection = await amqplib.connect(this.config.get('RABBITMQ_URL'));
      this.channel = await this.connection.createChannel();

      // Assert all queues
      await this.channel.assertQueue(QUEUE_NAMES.NOTIFICATION, { durable: true });
      await this.channel.assertQueue(QUEUE_NAMES.TUITION_EVENTS, { durable: true });
      await this.channel.assertQueue(QUEUE_NAMES.ACCOUNTING_EVENTS, { durable: true });

      this.logger.log('RabbitMQ connected');
    } catch (error) {
      this.logger.error('Failed to connect to RabbitMQ', error);
    }
  }

  private getTargetQueues(eventType: string): string[] {
    const routingMap: Partial<Record<string, string[]>> = {
      'enrollment.confirmed': [QUEUE_NAMES.TUITION_EVENTS, QUEUE_NAMES.NOTIFICATION],
      'payment.received': [QUEUE_NAMES.ACCOUNTING_EVENTS, QUEUE_NAMES.NOTIFICATION],
    };
    return routingMap[eventType] ?? [QUEUE_NAMES.NOTIFICATION];
  }

  async publish(eventType: string, payload: Record<string, any>): Promise<void> {
    if (!this.channel) {
      this.logger.warn('RabbitMQ channel not available, skipping publish');
      return;
    }

    const message = JSON.stringify({
      event: eventType,
      data: payload,
      timestamp: new Date().toISOString(),
    });

    const queues = this.getTargetQueues(eventType);
    for (const queue of queues) {
      this.channel.sendToQueue(queue, Buffer.from(message), { persistent: true });
    }

    this.logger.debug(`Published event: ${eventType} → [${queues.join(', ')}]`);
  }

  async onModuleDestroy() {
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch (error) {
      this.logger.error('Error closing RabbitMQ connection', error);
    }
  }
}
