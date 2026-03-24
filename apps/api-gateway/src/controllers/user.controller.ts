import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Logger,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { firstValueFrom, timeout } from 'rxjs';
import {
  CurrentUser,
  JwtAuthGuard,
  JwtPayload,
  KAFKA_CLIENTS,
  KAFKA_TOPICS,
  Role,
  Roles,
  RolesGuard,
  UpdateUserDto,
} from '@app/common';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UserGatewayController {
  private readonly logger = new Logger(UserGatewayController.name);

  constructor(
    @Inject(KAFKA_CLIENTS.USER_SERVICE)
    private readonly userClient: ClientKafka,
  ) {}

  async onModuleInit() {
    this.userClient.subscribeToResponseOf(KAFKA_TOPICS.USER_GET_ALL);
    this.userClient.subscribeToResponseOf(KAFKA_TOPICS.USER_GET_BY_ID);
    this.userClient.subscribeToResponseOf(KAFKA_TOPICS.USER_UPDATED);
    this.userClient.subscribeToResponseOf(KAFKA_TOPICS.USER_DELETED);
    await this.userClient.connect();
  }

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get all users (admin only)' })
  async findAll() {
    this.logger.log('Get all users');
    return firstValueFrom(
      this.userClient.send(KAFKA_TOPICS.USER_GET_ALL, {}).pipe(timeout(10000)),
    );
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@CurrentUser() user: JwtPayload) {
    return firstValueFrom(
      this.userClient.send(KAFKA_TOPICS.USER_GET_BY_ID, { id: user.sub }).pipe(timeout(10000)),
    );
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get user by ID (admin only)' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return firstValueFrom(
      this.userClient.send(KAFKA_TOPICS.USER_GET_BY_ID, { id }).pipe(timeout(10000)),
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update user' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.sub !== id && user.role !== Role.ADMIN) {
      return { success: false, message: 'Not authorized to update this user' };
    }
    return firstValueFrom(
      this.userClient
        .send(KAFKA_TOPICS.USER_UPDATED, { id, updateUserDto })
        .pipe(timeout(10000)),
    );
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete user (admin only)' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return firstValueFrom(
      this.userClient.send(KAFKA_TOPICS.USER_DELETED, { id }).pipe(timeout(10000)),
    );
  }
}
