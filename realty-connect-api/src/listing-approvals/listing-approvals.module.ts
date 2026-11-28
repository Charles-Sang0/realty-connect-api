import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module';
import { ListingApproval } from './listing-approval.entity';
import { ListingApprovalsController } from './listing-approvals.controller';
import { ListingApprovalsService } from './listing-approvals.service';

@Module({
  imports: [TypeOrmModule.forFeature([ListingApproval]), NotificationsModule],
  controllers: [ListingApprovalsController],
  providers: [ListingApprovalsService],
})
export class ListingApprovalsModule {}
