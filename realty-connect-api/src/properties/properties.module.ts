import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Inquiry } from '../inquiries/inquiry.entity';
import { ListingApproval } from '../listing-approvals/listing-approval.entity';
import { PropertyType } from '../property-types/property-type.entity';
import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';
import { Property } from './property.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Property, PropertyType, Inquiry, ListingApproval])],
  controllers: [PropertiesController],
  providers: [PropertiesService],
  exports: [PropertiesService],
})
export class PropertiesModule {}
