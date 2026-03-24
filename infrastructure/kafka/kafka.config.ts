import { KafkaOptions, Transport } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';

export const getKafkaConfig = (configService: ConfigService, groupId: string): KafkaOptions => ({
  transport: Transport.KAFKA,
  options: {
    client: {
      brokers: (configService.get<string>('KAFKA_BROKERS') || 'kafka:9092').split(','),
      retry: {
        initialRetryTime: 300,
        retries: 10,
      },
    },
    consumer: {
      groupId,
      allowAutoTopicCreation: true,
    },
    producer: {
      allowAutoTopicCreation: true,
    },
  },
});
