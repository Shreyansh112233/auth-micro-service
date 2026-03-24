import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import {
  GlobalExceptionFilter,
  JwtAuthGuard,
  KAFKA_CLIENTS,
  LoggingInterceptor,
  ResponseTransformInterceptor,
  TimeoutInterceptor,
} from '@app/common';
import { JwtStrategy } from './strategies/jwt.strategy';
import { AuthGatewayController } from './controllers/auth.controller';
import { UserGatewayController } from './controllers/user.controller';
import { TaskGatewayController } from './controllers/task.controller';
import { HealthController } from './controllers/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_ACCESS_SECRET'),
        signOptions: { expiresIn: configService.get<string>('JWT_ACCESS_EXPIRATION', '15m') },
      }),
    }),
    ClientsModule.registerAsync([
      {
        name: KAFKA_CLIENTS.AUTH_SERVICE,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: 'api-gateway-auth',
              brokers: (configService.get<string>('KAFKA_BROKERS') || 'kafka:9092').split(','),
            },
            consumer: { groupId: 'api-gateway-auth-group' },
          },
        }),
      },
      {
        name: KAFKA_CLIENTS.USER_SERVICE,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: 'api-gateway-user',
              brokers: (configService.get<string>('KAFKA_BROKERS') || 'kafka:9092').split(','),
            },
            consumer: { groupId: 'api-gateway-user-group' },
          },
        }),
      },
      {
        name: KAFKA_CLIENTS.TASK_SERVICE,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: 'api-gateway-task',
              brokers: (configService.get<string>('KAFKA_BROKERS') || 'kafka:9092').split(','),
            },
            consumer: { groupId: 'api-gateway-task-group' },
          },
        }),
      },
    ]),
  ],
  controllers: [
    AuthGatewayController,
    UserGatewayController,
    TaskGatewayController,
    HealthController,
  ],
  providers: [
    JwtStrategy,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseTransformInterceptor },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    },
  ],
})
export class AppModule {}
