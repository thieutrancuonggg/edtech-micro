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

      // Assert queues
      await this.channel.assertQueue(QUEUE_NAMES.NOTIFICATION, { durable: true });

      this.logger.log('RabbitMQ connected');
    } catch (error) {
      this.logger.error('Failed to connect to RabbitMQ', error);
    }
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

    this.channel.sendToQueue(
      QUEUE_NAMES.NOTIFICATION,
      Buffer.from(message),
      { persistent: true },
    );

    this.logger.debug(`Published event: ${eventType}`);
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
