import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/enums';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { CreateInquiryDto } from './dto/create-inquiry.dto';
import { InquiryQueryDto } from './dto/inquiry-query.dto';
import { UpdateInquiryDto } from './dto/update-inquiry.dto';
import { InquiriesService } from './inquiries.service';

@Controller('inquiries')
export class InquiriesController {
  constructor(private readonly inquiriesService: InquiriesService) {}

  @Get()
  findAll(@Query() query: InquiryQueryDto, @CurrentUser() user: AuthUser) {
    return this.inquiriesService.findAll(query, user);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.inquiriesService.findReadable(id, user);
  }

  @Post()
  @Roles(RoleName.Seeker)
  create(@Body() dto: CreateInquiryDto, @CurrentUser() user: AuthUser) {
    return this.inquiriesService.create(dto, user);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateInquiryDto, @CurrentUser() user: AuthUser) {
    return this.inquiriesService.update(id, dto, user);
  }
}
