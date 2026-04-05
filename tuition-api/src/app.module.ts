import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './modules/auth/auth.module';
import { FeePlanModule } from './modules/fee-plan/fee-plan.module';
import { FeeRecordModule } from './modules/fee-record/fee-record.module';
import { TransactionModule } from './modules/transaction/transaction.module';
import { ConsumerModule } from './modules/consumer/consumer.module';
import { LoggerMiddleware } from './common/middleware/logger.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    AuthModule,
    FeePlanModule,
    FeeRecordModule,
    TransactionModule,
    ConsumerModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
