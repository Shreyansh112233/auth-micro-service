import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreateTaskDto, KAFKA_TOPICS, UpdateTaskDto } from '@app/common';
import { TaskService } from './task.service';

@Controller()
export class TaskController {
  private readonly logger = new Logger(TaskController.name);

  constructor(private readonly taskService: TaskService) {}

  @MessagePattern(KAFKA_TOPICS.TASK_CREATED)
  async createTask(@Payload() data: { userId: string; createTaskDto: CreateTaskDto }) {
    this.logger.log(`Creating task for user: ${data.userId}`);
    return this.taskService.create(data.userId, data.createTaskDto);
  }

  @MessagePattern(KAFKA_TOPICS.TASK_GET_ALL)
  async getAllTasks() {
    this.logger.log('Fetching all tasks');
    return this.taskService.findAll();
  }

  @MessagePattern(KAFKA_TOPICS.TASK_GET_BY_ID)
  async getTaskById(@Payload() data: { id: string }) {
    this.logger.log(`Fetching task: ${data.id}`);
    return this.taskService.findById(data.id);
  }

  @MessagePattern(KAFKA_TOPICS.TASK_GET_BY_USER)
  async getTasksByUser(@Payload() data: { userId: string }) {
    this.logger.log(`Fetching tasks for user: ${data.userId}`);
    return this.taskService.findByUser(data.userId);
  }

  @MessagePattern(KAFKA_TOPICS.TASK_UPDATED)
  async updateTask(
    @Payload() data: { id: string; updateTaskDto: UpdateTaskDto; userId: string; userRole: string },
  ) {
    this.logger.log(`Updating task: ${data.id}`);
    return this.taskService.update(data.id, data.updateTaskDto, data.userId, data.userRole);
  }

  @MessagePattern(KAFKA_TOPICS.TASK_DELETED)
  async deleteTask(@Payload() data: { id: string; userId: string; userRole: string }) {
    this.logger.log(`Deleting task: ${data.id}`);
    return this.taskService.remove(data.id, data.userId, data.userRole);
  }
}
