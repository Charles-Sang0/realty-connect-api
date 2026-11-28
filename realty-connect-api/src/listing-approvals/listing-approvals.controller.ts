import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/enums';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { CreateListingApprovalDto } from './dto/create-listing-approval.dto';
import { ListingApprovalQueryDto } from './dto/listing-approval-query.dto';
import { ListingApprovalsService } from './listing-approvals.service';

@Controller('listing-approvals')
export class ListingApprovalsController {
  constructor(private readonly listingApprovalsService: ListingApprovalsService) {}

  @Get()
  @Roles(RoleName.Admin, RoleName.Agent)
  findAll(@Query() query: ListingApprovalQueryDto, @CurrentUser() user: AuthUser) {
    return this.listingApprovalsService.findAll(query, user);
  }

  @Get(':id')
  @Roles(RoleName.Admin, RoleName.Agent)
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.listingApprovalsService.findOne(id, user);
  }

  @Post()
  @Roles(RoleName.Admin)
  create(@Body() dto: CreateListingApprovalDto, @CurrentUser() admin: AuthUser) {
    return this.listingApprovalsService.create(dto, admin);
  }
}
