import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { ListingStatus } from '../common/enums';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { isAdmin } from '../common/utils/access';
import { paginate, skipFor } from '../common/utils/paginate';
import { Inquiry } from '../inquiries/inquiry.entity';
import { ListingApproval } from '../listing-approvals/listing-approval.entity';
import { PropertyType } from '../property-types/property-type.entity';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertyQueryDto } from './dto/property-query.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { Property } from './property.entity';

@Injectable()
export class PropertiesService {
  constructor(
    @InjectRepository(Property) private readonly properties: Repository<Property>,
    @InjectRepository(PropertyType) private readonly types: Repository<PropertyType>,
    @InjectRepository(Inquiry) private readonly inquiries: Repository<Inquiry>,
    @InjectRepository(ListingApproval) private readonly approvals: Repository<ListingApproval>,
  ) {}

  async search(query: PropertyQueryDto, user?: AuthUser) {
    if (query.listingStatus && query.listingStatus !== ListingStatus.Approved && !isAdmin(user)) {
      throw new ForbiddenException('Only administrators can browse listings that are not approved.');
    }
    const qb = this.properties.createQueryBuilder('p');
    qb.where('p.listingStatus = :status', { status: query.listingStatus ?? ListingStatus.Approved });
    return this.runSearch(qb, query);
  }

  async findMine(query: PropertyQueryDto, user: AuthUser) {
    const qb = this.properties.createQueryBuilder('p').where('p.ownerId = :ownerId', { ownerId: user.userId });
    if (query.listingStatus) qb.andWhere('p.listingStatus = :status', { status: query.listingStatus });
    return this.runSearch(qb, query);
  }

  async findOne(id: number, user?: AuthUser): Promise<Property> {
    const property = await this.properties.findOne({
      where: { propertyId: id },
      relations: { propertyType: true, images: true },
      order: { images: { isPrimary: 'DESC', imageId: 'ASC' } },
    });
    if (!property || !this.canView(property, user)) {
      throw new NotFoundException(`Property ${id} was not found.`);
    }
    return property;
  }

  async findVisibleOrFail(id: number, user?: AuthUser): Promise<Property> {
    const property = await this.properties.findOne({ where: { propertyId: id } });
    if (!property || !this.canView(property, user)) {
      throw new NotFoundException(`Property ${id} was not found.`);
    }
    return property;
  }

  async findManageableOrFail(id: number, user: AuthUser): Promise<Property> {
    const property = await this.properties.findOne({ where: { propertyId: id } });
    if (!property) throw new NotFoundException(`Property ${id} was not found.`);
    if (property.ownerId !== user.userId && !isAdmin(user)) {
      throw new ForbiddenException('Only the listing owner or an administrator can modify this property.');
    }
    return property;
  }

  async create(dto: CreatePropertyDto, user: AuthUser): Promise<Property> {
    await this.assertTypeExists(dto.propertyTypeId);
    const property = this.properties.create({
      ...dto,
      description: dto.description ?? null,
      bedrooms: dto.bedrooms ?? null,
      bathrooms: dto.bathrooms ?? null,
      floorArea: dto.floorArea ?? null,
      ownerId: user.userId,
      listingStatus: ListingStatus.Pending,
    });
    const saved = await this.properties.save(property);
    return this.findOne(saved.propertyId, user);
  }

  async update(id: number, dto: UpdatePropertyDto, user: AuthUser): Promise<Property> {
    const fields = Object.entries(dto).filter(([, value]) => value !== undefined);
    if (fields.length === 0) throw new BadRequestException('Provide at least one field to update.');

    const property = await this.findManageableOrFail(id, user);
    if (property.listingStatus === ListingStatus.Closed) {
      throw new ConflictException('Closed listings can no longer be edited.');
    }
    if (dto.propertyTypeId !== undefined) await this.assertTypeExists(dto.propertyTypeId);

    Object.assign(property, Object.fromEntries(fields));
    if (!isAdmin(user) && property.listingStatus !== ListingStatus.Pending) {
      property.listingStatus = ListingStatus.Pending;
    }
    await this.properties.save(property);
    return this.findOne(id, user);
  }

  async remove(id: number, user: AuthUser) {
    const property = await this.findManageableOrFail(id, user);
    const [inquiryCount, reviewCount] = await Promise.all([
      this.inquiries.count({ where: { propertyId: id } }),
      this.approvals.count({ where: { propertyId: id } }),
    ]);

    if (inquiryCount > 0 || reviewCount > 0) {
      property.listingStatus = ListingStatus.Closed;
      await this.properties.save(property);
      return {
        success: true,
        message: `Property ${id} has inquiry or review history, so it was closed instead of deleted.`,
        property,
      };
    }

    await this.properties.remove(property);
    return { success: true, message: `Property ${id} was deleted.` };
  }

  private canView(property: Property, user?: AuthUser): boolean {
    return (
      property.listingStatus === ListingStatus.Approved || isAdmin(user) || property.ownerId === user?.userId
    );
  }

  private async assertTypeExists(propertyTypeId: number): Promise<void> {
    const exists = await this.types.exists({ where: { propertyTypeId } });
    if (!exists) throw new NotFoundException(`Property type ${propertyTypeId} does not exist.`);
  }

  private async runSearch(qb: SelectQueryBuilder<Property>, query: PropertyQueryDto) {
    const { page, limit, listingType, propertyTypeId, location, minPrice, maxPrice, bedrooms, sortBy, sortOrder } =
      query;

    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new BadRequestException('minPrice cannot be greater than maxPrice.');
    }
    if (listingType) qb.andWhere('p.listingType = :listingType', { listingType });
    if (propertyTypeId) qb.andWhere('p.propertyTypeId = :propertyTypeId', { propertyTypeId });
    if (location) qb.andWhere('p.location LIKE :location', { location: `%${location}%` });
    if (minPrice !== undefined) qb.andWhere('p.price >= :minPrice', { minPrice });
    if (maxPrice !== undefined) qb.andWhere('p.price <= :maxPrice', { maxPrice });
    if (bedrooms !== undefined) qb.andWhere('p.bedrooms >= :bedrooms', { bedrooms });

    const [data, total] = await qb
      .orderBy(`p.${sortBy}`, sortOrder)
      .addOrderBy('p.propertyId', 'DESC')
      .skip(skipFor(page, limit))
      .take(limit)
      .getManyAndCount();
    return paginate(data, total, page, limit);
  }
}
