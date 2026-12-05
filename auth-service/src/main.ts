import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module.js';
import { HttpToRpcExceptionFilter } from './module/presentation/filters/http-to-rpc-exception.filter.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [process.env.RABBITMQ_URL ?? ''],
        queue: process.env.USER_QUEUE ?? 'user_queue',
        noAck: false,
        queueOptions: {
          durable: true,
        },
      },
    },
  );
  app.useGlobalFilters(new HttpToRpcExceptionFilter());
  await app.listen();
}

bootstrap();
