import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS, RegisterDto, LoginDto } from '@app/common';
import { AuthService } from './auth.service';

@Controller()
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @MessagePattern(KAFKA_TOPICS.AUTH_USER_REGISTERED)
  async register(@Payload() data: RegisterDto) {
    this.logger.log(`Register request for: ${data.email}`);
    return this.authService.register(data);
  }

  @MessagePattern(KAFKA_TOPICS.AUTH_USER_LOGGED_IN)
  async login(@Payload() data: LoginDto) {
    this.logger.log(`Login request for: ${data.email}`);
    return this.authService.login(data);
  }

  @MessagePattern(KAFKA_TOPICS.AUTH_TOKEN_REFRESHED)
  async refreshTokens(@Payload() data: { userId: string; refreshToken: string }) {
    this.logger.log(`Refresh token request for user: ${data.userId}`);
    return this.authService.refreshTokens(data.userId, data.refreshToken);
  }

  @MessagePattern(KAFKA_TOPICS.AUTH_USER_LOGGED_OUT)
  async logout(@Payload() data: { userId: string }) {
    this.logger.log(`Logout request for user: ${data.userId}`);
    return this.authService.logout(data.userId);
  }
}
