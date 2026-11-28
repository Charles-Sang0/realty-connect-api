import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { paginate, skipFor } from '../common/utils/paginate';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UserQueryDto } from './dto/user-query.dto';
import { UserAccount } from './user-account.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(UserAccount) private readonly users: Repository<UserAccount>) {}

  async findAll(query: UserQueryDto) {
    const { page, limit, roleName, accountStatus, search } = query;
    const qb = this.users.createQueryBuilder('u').innerJoinAndSelect('u.role', 'role');

    if (roleName) qb.andWhere('role.roleName = :roleName', { roleName });
    if (accountStatus) qb.andWhere('u.accountStatus = :accountStatus', { accountStatus });
    if (search) {
      qb.andWhere('(u.firstName LIKE :search OR u.lastName LIKE :search OR u.email LIKE :search)', {
        search: `%${search}%`,
      });
    }

    const [data, total] = await qb
      .orderBy('u.userId', 'ASC')
      .skip(skipFor(page, limit))
      .take(limit)
      .getManyAndCount();
    return paginate(data, total, page, limit);
  }

  async findById(userId: number): Promise<UserAccount> {
    const user = await this.users.findOne({ where: { userId }, relations: { role: true } });
    if (!user) throw new NotFoundException(`User ${userId} was not found.`);
    return user;
  }

  async updateStatus(userId: number, dto: UpdateUserStatusDto, admin: AuthUser): Promise<UserAccount> {
    if (userId === admin.userId) {
      throw new BadRequestException('Administrators cannot change the status of their own account.');
    }
    const user = await this.findById(userId);
    user.accountStatus = dto.accountStatus;
    await this.users.save(user);
    return this.findById(userId);
  }
}
