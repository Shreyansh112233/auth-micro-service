import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { TaskModule } from './task.module';
import { getKafkaConfig } from '../../../infrastructure/kafka/kafka.config';
import { KAFKA_CONSUMER_GROUPS } from '@app/common';
import { WinstonLogger } from '@app/common';

async function bootstrap() {
  const logger = new WinstonLogger('TaskService');

  const appContext = await NestFactory.createApplicationContext(TaskModule);
  const configService = appContext.get(ConfigService);
  await appContext.close();

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    TaskModule,
    getKafkaConfig(configService, KAFKA_CONSUMER_GROUPS.TASK_SERVICE),
  );

  app.useLogger(logger);
  await app.listen();
  logger.log('Task Microservice is listening on Kafka');
}

bootstrap();
