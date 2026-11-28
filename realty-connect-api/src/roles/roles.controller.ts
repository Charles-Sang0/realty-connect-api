import { Controller, Get } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Public } from '../common/decorators/public.decorator';
import { Role } from './role.entity';

@Controller('roles')
export class RolesController {
  constructor(@InjectRepository(Role) private readonly roles: Repository<Role>) {}

  @Public()
  @Get()
  async findAll() {
    const data = await this.roles.find({ order: { roleId: 'ASC' } });
    return { data };
  }
}
