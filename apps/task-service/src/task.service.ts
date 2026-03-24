import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RpcException } from '@nestjs/microservices';
import { Task } from './entities/task.entity';
import { CreateTaskDto, UpdateTaskDto } from '@app/common';

@Injectable()
export class TaskService {
  private readonly logger = new Logger(TaskService.name);

  constructor(
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
  ) {}

  async create(userId: string, createTaskDto: CreateTaskDto): Promise<Task> {
    const task = this.taskRepository.create({
      ...createTaskDto,
      userId,
    });
    const saved = await this.taskRepository.save(task);
    this.logger.log(`Task created: ${saved.id} by user: ${userId}`);
    return saved;
  }

  async findAll(): Promise<Task[]> {
    return this.taskRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findById(id: string): Promise<Task> {
    const task = await this.taskRepository.findOne({ where: { id } });
    if (!task) {
      throw new RpcException({ statusCode: 404, message: 'Task not found' });
    }
    return task;
  }

  async findByUser(userId: string): Promise<Task[]> {
    return this.taskRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async update(
    id: string,
    updateTaskDto: UpdateTaskDto,
    userId: string,
    userRole: string,
  ): Promise<Task> {
    const task = await this.findById(id);

    if (task.userId !== userId && userRole !== 'ADMIN') {
      throw new RpcException({ statusCode: 403, message: 'Not authorized to update this task' });
    }

    Object.assign(task, updateTaskDto);
    const saved = await this.taskRepository.save(task);
    this.logger.log(`Task updated: ${saved.id}`);
    return saved;
  }

  async remove(id: string, userId: string, userRole: string): Promise<{ deleted: boolean }> {
    const task = await this.findById(id);

    if (task.userId !== userId && userRole !== 'ADMIN') {
      throw new RpcException({ statusCode: 403, message: 'Not authorized to delete this task' });
    }

    await this.taskRepository.remove(task);
    this.logger.log(`Task deleted: ${id}`);
    return { deleted: true };
  }
}
