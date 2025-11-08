import {
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserEntity } from './user-entity';
import { Repository } from 'typeorm';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private repo: Repository<UserEntity>,
  ) {}

  async findByUserName(username: string): Promise<UserEntity | null> {
    return this.repo.findOneBy({ username });
  }

  async create(username: string, password: string): Promise<UserEntity> {
    const existing = await this.findByUserName(username);

    if (existing) {
      throw new ConflictException('Username already exists');
    }
    const user = await this.repo.create({
      username,
      password,
    });

    return this.repo.save(user);
  }
}
