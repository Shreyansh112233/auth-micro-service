import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RpcException } from '@nestjs/microservices';
import { User } from './entities/user.entity';
import { CreateUserDto, UpdateUserDto, hashPassword } from '@app/common';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<Omit<User, 'password'>> {
    const existing = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existing) {
      throw new RpcException({ statusCode: 409, message: 'Email already exists' });
    }

    const hashedPassword = await hashPassword(createUserDto.password);
    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword,
    });

    const saved = await this.userRepository.save(user);
    this.logger.log(`User created: ${saved.id}`);
    return this.excludePassword(saved);
  }

  async findAll(): Promise<Omit<User, 'password'>[]> {
    const users = await this.userRepository.find();
    return users.map((u) => this.excludePassword(u));
  }

  async findById(id: string): Promise<Omit<User, 'password'>> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new RpcException({ statusCode: 404, message: 'User not found' });
    }
    return this.excludePassword(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async findByEmailWithPassword(email: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      throw new RpcException({ statusCode: 404, message: 'User not found' });
    }
    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<Omit<User, 'password'>> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new RpcException({ statusCode: 404, message: 'User not found' });
    }

    if (updateUserDto.password) {
      updateUserDto.password = await hashPassword(updateUserDto.password);
    }

    Object.assign(user, updateUserDto);
    const saved = await this.userRepository.save(user);
    this.logger.log(`User updated: ${saved.id}`);
    return this.excludePassword(saved);
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new RpcException({ statusCode: 404, message: 'User not found' });
    }
    await this.userRepository.remove(user);
    this.logger.log(`User deleted: ${id}`);
    return { deleted: true };
  }

  private excludePassword(user: User): Omit<User, 'password'> {
    const { password: _, ...result } = user;
    return result;
  }
}
