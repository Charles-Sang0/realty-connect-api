import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/enums';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { CreatePropertyImageDto } from './dto/create-property-image.dto';
import { UpdatePropertyImageDto } from './dto/update-property-image.dto';
import { PropertyImagesService } from './property-images.service';

@Controller('properties/:propertyId/images')
export class PropertyImagesController {
  constructor(private readonly propertyImagesService: PropertyImagesService) {}

  @Public()
  @Get()
  findAll(@Param('propertyId', ParseIntPipe) propertyId: number, @CurrentUser() user?: AuthUser) {
    return this.propertyImagesService.findAll(propertyId, user);
  }

  @Post()
  @Roles(RoleName.Agent, RoleName.Admin)
  create(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @Body() dto: CreatePropertyImageDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.propertyImagesService.create(propertyId, dto, user);
  }

  @Patch(':imageId')
  @Roles(RoleName.Agent, RoleName.Admin)
  update(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @Param('imageId', ParseIntPipe) imageId: number,
    @Body() dto: UpdatePropertyImageDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.propertyImagesService.update(propertyId, imageId, dto, user);
  }

  @Delete(':imageId')
  @Roles(RoleName.Agent, RoleName.Admin)
  remove(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @Param('imageId', ParseIntPipe) imageId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.propertyImagesService.remove(propertyId, imageId, user);
  }
}
