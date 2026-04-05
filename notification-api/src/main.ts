import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalFilters(new GlobalExceptionFilter());

  const port = process.env.PORT || 8204;
  await app.listen(port);
  console.log(`notification-api running on http://localhost:${port}`);
}
bootstrap();
