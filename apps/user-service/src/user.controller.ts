import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreateUserDto, KAFKA_TOPICS, UpdateUserDto } from '@app/common';
import { UserService } from './user.service';

@Controller()
export class UserController {
  private readonly logger = new Logger(UserController.name);

  constructor(private readonly userService: UserService) {}

  @MessagePattern(KAFKA_TOPICS.USER_CREATED)
  async createUser(@Payload() data: CreateUserDto) {
    this.logger.log(`Creating user: ${data.email}`);
    return this.userService.create(data);
  }

  @MessagePattern(KAFKA_TOPICS.USER_GET_ALL)
  async getAllUsers() {
    this.logger.log('Fetching all users');
    return this.userService.findAll();
  }

  @MessagePattern(KAFKA_TOPICS.USER_GET_BY_ID)
  async getUserById(@Payload() data: { id: string }) {
    this.logger.log(`Fetching user by id: ${data.id}`);
    return this.userService.findById(data.id);
  }

  @MessagePattern(KAFKA_TOPICS.USER_GET_BY_EMAIL)
  async getUserByEmail(@Payload() data: { email: string }) {
    this.logger.log(`Fetching user by email: ${data.email}`);
    return this.userService.findByEmailWithPassword(data.email);
  }

  @MessagePattern(KAFKA_TOPICS.USER_UPDATED)
  async updateUser(@Payload() data: { id: string; updateUserDto: UpdateUserDto }) {
    this.logger.log(`Updating user: ${data.id}`);
    return this.userService.update(data.id, data.updateUserDto);
  }

  @MessagePattern(KAFKA_TOPICS.USER_DELETED)
  async deleteUser(@Payload() data: { id: string }) {
    this.logger.log(`Deleting user: ${data.id}`);
    return this.userService.remove(data.id);
  }
}
