import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { paginate, skipFor } from '../common/utils/paginate';
import { Property } from '../properties/property.entity';
import { CreatePropertyTypeDto } from './dto/create-property-type.dto';
import { UpdatePropertyTypeDto } from './dto/update-property-type.dto';
import { PropertyType } from './property-type.entity';

@Injectable()
export class PropertyTypesService {
  constructor(
    @InjectRepository(PropertyType) private readonly types: Repository<PropertyType>,
    @InjectRepository(Property) private readonly properties: Repository<Property>,
  ) {}

  async findAll(query: PaginationQueryDto) {
    const { page, limit } = query;
    const [data, total] = await this.types.findAndCount({
      order: { typeName: 'ASC' },
      skip: skipFor(page, limit),
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async findOne(id: number): Promise<PropertyType> {
    const type = await this.types.findOne({ where: { propertyTypeId: id } });
    if (!type) throw new NotFoundException(`Property type ${id} was not found.`);
    return type;
  }

  async create(dto: CreatePropertyTypeDto): Promise<PropertyType> {
    await this.assertNameAvailable(dto.typeName);
    const type = this.types.create({ typeName: dto.typeName, description: dto.description ?? null });
    return this.types.save(type);
  }

  async update(id: number, dto: UpdatePropertyTypeDto): Promise<PropertyType> {
    if (dto.typeName === undefined && dto.description === undefined) {
      throw new BadRequestException('Provide at least one field to update.');
    }
    const type = await this.findOne(id);
    if (dto.typeName !== undefined) {
      await this.assertNameAvailable(dto.typeName, id);
      type.typeName = dto.typeName;
    }
    if (dto.description !== undefined) type.description = dto.description;
    return this.types.save(type);
  }

  async remove(id: number) {
    const type = await this.findOne(id);
    const inUse = await this.properties.count({ where: { propertyTypeId: id } });
    if (inUse > 0) {
      throw new ConflictException(`Property type ${id} is used by ${inUse} listing(s) and cannot be deleted.`);
    }
    await this.types.remove(type);
    return { success: true, message: `Property type ${id} was deleted.` };
  }

  private async assertNameAvailable(typeName: string, excludeId?: number): Promise<void> {
    const exists = await this.types.exists({
      where: { typeName, ...(excludeId && { propertyTypeId: Not(excludeId) }) },
    });
    if (exists) throw new ConflictException(`Property type "${typeName}" already exists.`);
  }
}
