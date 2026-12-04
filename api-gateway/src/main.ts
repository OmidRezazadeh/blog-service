import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  
  const swaggerConfig = new DocumentBuilder()
    .setTitle(config.getOrThrow<string>('API_TITLE'))
    .setDescription(config.getOrThrow<string>('API_DESCRIPTION'))
    .setVersion(config.getOrThrow<string>('API_VERSION'))
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  
  SwaggerModule.setup(
    config.getOrThrow<string>('SWAGGER_PATH'),
    app,
    swaggerDocument,
  );
  
  await app.listen(Number(config.getOrThrow<string>('PORT')));
}
await bootstrap();