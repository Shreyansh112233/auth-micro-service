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
  Post,
  UseGuards,
} from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { firstValueFrom, timeout } from 'rxjs';
import {
  CreateTaskDto,
  CurrentUser,
  JwtAuthGuard,
  JwtPayload,
  KAFKA_CLIENTS,
  KAFKA_TOPICS,
  UpdateTaskDto,
} from '@app/common';

@ApiTags('Tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tasks')
export class TaskGatewayController {
  private readonly logger = new Logger(TaskGatewayController.name);

  constructor(
    @Inject(KAFKA_CLIENTS.TASK_SERVICE)
    private readonly taskClient: ClientKafka,
  ) {}

  async onModuleInit() {
    this.taskClient.subscribeToResponseOf(KAFKA_TOPICS.TASK_CREATED);
    this.taskClient.subscribeToResponseOf(KAFKA_TOPICS.TASK_GET_ALL);
    this.taskClient.subscribeToResponseOf(KAFKA_TOPICS.TASK_GET_BY_ID);
    this.taskClient.subscribeToResponseOf(KAFKA_TOPICS.TASK_GET_BY_USER);
    this.taskClient.subscribeToResponseOf(KAFKA_TOPICS.TASK_UPDATED);
    this.taskClient.subscribeToResponseOf(KAFKA_TOPICS.TASK_DELETED);
    await this.taskClient.connect();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new task' })
  async create(@Body() createTaskDto: CreateTaskDto, @CurrentUser() user: JwtPayload) {
    this.logger.log(`Create task for user: ${user.sub}`);
    return firstValueFrom(
      this.taskClient
        .send(KAFKA_TOPICS.TASK_CREATED, { userId: user.sub, createTaskDto })
        .pipe(timeout(10000)),
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all tasks' })
  async findAll() {
    return firstValueFrom(
      this.taskClient.send(KAFKA_TOPICS.TASK_GET_ALL, {}).pipe(timeout(10000)),
    );
  }

  @Get('my')
  @ApiOperation({ summary: 'Get current user tasks' })
  async findMyTasks(@CurrentUser() user: JwtPayload) {
    return firstValueFrom(
      this.taskClient
        .send(KAFKA_TOPICS.TASK_GET_BY_USER, { userId: user.sub })
        .pipe(timeout(10000)),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get task by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return firstValueFrom(
      this.taskClient.send(KAFKA_TOPICS.TASK_GET_BY_ID, { id }).pipe(timeout(10000)),
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update task (owner or admin only)' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateTaskDto: UpdateTaskDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return firstValueFrom(
      this.taskClient
        .send(KAFKA_TOPICS.TASK_UPDATED, {
          id,
          updateTaskDto,
          userId: user.sub,
          userRole: user.role,
        })
        .pipe(timeout(10000)),
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete task (owner or admin only)' })
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload) {
    return firstValueFrom(
      this.taskClient
        .send(KAFKA_TOPICS.TASK_DELETED, {
          id,
          userId: user.sub,
          userRole: user.role,
        })
        .pipe(timeout(10000)),
    );
  }
}
