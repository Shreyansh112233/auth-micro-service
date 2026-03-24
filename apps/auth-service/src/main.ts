import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from './auth.module';
import { getKafkaConfig } from '../../../infrastructure/kafka/kafka.config';
import { KAFKA_CONSUMER_GROUPS } from '@app/common';
import { WinstonLogger } from '@app/common';

async function bootstrap() {
  const logger = new WinstonLogger('AuthService');

  const appContext = await NestFactory.createApplicationContext(AuthModule);
  const configService = appContext.get(ConfigService);
  await appContext.close();

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AuthModule,
    getKafkaConfig(configService, KAFKA_CONSUMER_GROUPS.AUTH_SERVICE),
  );

  app.useLogger(logger);
  await app.listen();
  logger.log('Auth Microservice is listening on Kafka');
}

bootstrap();
