import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/enums';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertyQueryDto } from './dto/property-query.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { PropertiesService } from './properties.service';

@Controller('properties')
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Public()
  @Get()
  search(@Query() query: PropertyQueryDto, @CurrentUser() user?: AuthUser) {
    return this.propertiesService.search(query, user);
  }

  @Get('mine')
  @Roles(RoleName.Agent, RoleName.Admin)
  findMine(@Query() query: PropertyQueryDto, @CurrentUser() user: AuthUser) {
    return this.propertiesService.findMine(query, user);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user?: AuthUser) {
    return this.propertiesService.findOne(id, user);
  }

  @Post()
  @Roles(RoleName.Agent)
  create(@Body() dto: CreatePropertyDto, @CurrentUser() user: AuthUser) {
    return this.propertiesService.create(dto, user);
  }

  @Patch(':id')
  @Roles(RoleName.Agent, RoleName.Admin)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePropertyDto, @CurrentUser() user: AuthUser) {
    return this.propertiesService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(RoleName.Agent, RoleName.Admin)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.propertiesService.remove(id, user);
  }
}
