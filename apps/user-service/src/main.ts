import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { UserModule } from './user.module';
import { getKafkaConfig } from '../../../infrastructure/kafka/kafka.config';
import { KAFKA_CONSUMER_GROUPS } from '@app/common';
import { WinstonLogger } from '@app/common';

async function bootstrap() {
  const logger = new WinstonLogger('UserService');

  const appContext = await NestFactory.createApplicationContext(UserModule);
  const configService = appContext.get(ConfigService);
  await appContext.close();

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    UserModule,
    getKafkaConfig(configService, KAFKA_CONSUMER_GROUPS.USER_SERVICE),
  );

  app.useLogger(logger);
  await app.listen();
  logger.log('User Microservice is listening on Kafka');
}

bootstrap();
