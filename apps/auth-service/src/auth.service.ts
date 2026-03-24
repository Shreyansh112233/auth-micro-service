import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ClientKafka, RpcException } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { firstValueFrom, timeout } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import { comparePasswords, KAFKA_CLIENTS, KAFKA_TOPICS, LoginDto, REDIS_PREFIXES, REDIS_TTL, RegisterDto } from '@app/common';
import { RedisService } from './redis.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(KAFKA_CLIENTS.USER_SERVICE)
    private readonly userClient: ClientKafka,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {}

  async onModuleInit() {
    this.userClient.subscribeToResponseOf(KAFKA_TOPICS.USER_CREATED);
    this.userClient.subscribeToResponseOf(KAFKA_TOPICS.USER_GET_BY_EMAIL);
    await this.userClient.connect();
  }

  async register(registerDto: RegisterDto) {
    try {
      const user = await firstValueFrom(
        this.userClient.send(KAFKA_TOPICS.USER_CREATED, registerDto).pipe(timeout(10000)),
      );
      this.logger.log(`User registered: ${user.email}`);
      return { message: 'Registration successful', user };
    } catch (error) {
      if (error?.statusCode === 409) {
        throw new RpcException({ statusCode: 409, message: 'Email already exists' });
      }
      throw new RpcException({ statusCode: 500, message: 'Registration failed' });
    }
  }

  async login(loginDto: LoginDto) {
    let user: { id: string; email: string; role: string; password: string };

    try {
      user = await firstValueFrom(
        this.userClient
          .send(KAFKA_TOPICS.USER_GET_BY_EMAIL, { email: loginDto.email })
          .pipe(timeout(10000)),
      );
    } catch {
      throw new RpcException({ statusCode: 401, message: 'Invalid credentials' });
    }

    const isPasswordValid = await comparePasswords(loginDto.password, user.password);
    if (!isPasswordValid) {
      throw new RpcException({ statusCode: 401, message: 'Invalid credentials' });
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    this.logger.log(`User logged in: ${user.email}`);
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const storedToken = await this.redisService.get(
      `${REDIS_PREFIXES.REFRESH_TOKEN}${userId}`,
    );

    if (!storedToken || storedToken !== refreshToken) {
      throw new RpcException({ statusCode: 401, message: 'Invalid refresh token' });
    }

    let payload: { sub: string; email: string; role: string };
    try {
      payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      await this.redisService.del(`${REDIS_PREFIXES.REFRESH_TOKEN}${userId}`);
      throw new RpcException({ statusCode: 401, message: 'Invalid refresh token' });
    }

    const tokens = await this.generateTokens(payload.sub, payload.email, payload.role);
    await this.storeRefreshToken(userId, tokens.refreshToken);

    this.logger.log(`Tokens refreshed for user: ${userId}`);
    return tokens;
  }

  async logout(userId: string) {
    await this.redisService.del(`${REDIS_PREFIXES.REFRESH_TOKEN}${userId}`);
    this.logger.log(`User logged out: ${userId}`);
    return { message: 'Logout successful' };
  }

  async validateToken(token: string) {
    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
      });
      return { valid: true, payload };
    } catch {
      return { valid: false, payload: null };
    }
  }

  private async generateTokens(userId: string, email: string, role: string) {
    const jti = uuidv4();

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { sub: userId, email, role, jti },
        {
          secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
          expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRATION', '15m'),
        },
      ),
      this.jwtService.signAsync(
        { sub: userId, email, role, jti },
        {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
          expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRATION', '7d'),
        },
      ),
    ]);

    return { accessToken, refreshToken };
  }

  private async storeRefreshToken(userId: string, token: string): Promise<void> {
    await this.redisService.set(
      `${REDIS_PREFIXES.REFRESH_TOKEN}${userId}`,
      token,
      REDIS_TTL.REFRESH_TOKEN,
    );
  }
}
