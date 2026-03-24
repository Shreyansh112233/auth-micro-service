import { Body, Controller, HttpCode, HttpStatus, Inject, Logger, Post, UseGuards } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { firstValueFrom, timeout } from 'rxjs';
import {
  CurrentUser,
  JwtAuthGuard,
  JwtPayload,
  KAFKA_CLIENTS,
  KAFKA_TOPICS,
  LoginDto,
  Public,
  RefreshTokenDto,
  RegisterDto,
} from '@app/common';

@ApiTags('Auth')
@Controller('auth')
export class AuthGatewayController {
  private readonly logger = new Logger(AuthGatewayController.name);

  constructor(
    @Inject(KAFKA_CLIENTS.AUTH_SERVICE)
    private readonly authClient: ClientKafka,
  ) {}

  async onModuleInit() {
    this.authClient.subscribeToResponseOf(KAFKA_TOPICS.AUTH_USER_REGISTERED);
    this.authClient.subscribeToResponseOf(KAFKA_TOPICS.AUTH_USER_LOGGED_IN);
    this.authClient.subscribeToResponseOf(KAFKA_TOPICS.AUTH_TOKEN_REFRESHED);
    this.authClient.subscribeToResponseOf(KAFKA_TOPICS.AUTH_USER_LOGGED_OUT);
    await this.authClient.connect();
  }

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  async register(@Body() registerDto: RegisterDto) {
    this.logger.log(`Register request: ${registerDto.email}`);
    return firstValueFrom(
      this.authClient.send(KAFKA_TOPICS.AUTH_USER_REGISTERED, registerDto).pipe(timeout(15000)),
    );
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login user' })
  async login(@Body() loginDto: LoginDto) {
    this.logger.log(`Login request: ${loginDto.email}`);
    return firstValueFrom(
      this.authClient.send(KAFKA_TOPICS.AUTH_USER_LOGGED_IN, loginDto).pipe(timeout(15000)),
    );
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Refresh access token' })
  async refresh(@Body() refreshDto: RefreshTokenDto, @CurrentUser() user: JwtPayload) {
    this.logger.log(`Refresh request for user: ${user.sub}`);
    return firstValueFrom(
      this.authClient
        .send(KAFKA_TOPICS.AUTH_TOKEN_REFRESHED, {
          userId: user.sub,
          refreshToken: refreshDto.refreshToken,
        })
        .pipe(timeout(15000)),
    );
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Logout user' })
  async logout(@CurrentUser() user: JwtPayload) {
    this.logger.log(`Logout request for user: ${user.sub}`);
    return firstValueFrom(
      this.authClient
        .send(KAFKA_TOPICS.AUTH_USER_LOGGED_OUT, { userId: user.sub })
        .pipe(timeout(15000)),
    );
  }
}
