import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/enums';
import { CreatePropertyTypeDto } from './dto/create-property-type.dto';
import { UpdatePropertyTypeDto } from './dto/update-property-type.dto';
import { PropertyTypesService } from './property-types.service';

@Controller('property-types')
export class PropertyTypesController {
  constructor(private readonly propertyTypesService: PropertyTypesService) {}

  @Public()
  @Get()
  findAll(@Query() query: PaginationQueryDto) {
    return this.propertyTypesService.findAll(query);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.propertyTypesService.findOne(id);
  }

  @Post()
  @Roles(RoleName.Admin)
  create(@Body() dto: CreatePropertyTypeDto) {
    return this.propertyTypesService.create(dto);
  }

  @Patch(':id')
  @Roles(RoleName.Admin)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePropertyTypeDto) {
    return this.propertyTypesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(RoleName.Admin)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.propertyTypesService.remove(id);
  }
}
