import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Property } from '../properties/property.entity';
import { PropertyType } from './property-type.entity';
import { PropertyTypesController } from './property-types.controller';
import { PropertyTypesService } from './property-types.service';

@Module({
  imports: [TypeOrmModule.forFeature([PropertyType, Property])],
  controllers: [PropertyTypesController],
  providers: [PropertyTypesService],
})
export class PropertyTypesModule {}
