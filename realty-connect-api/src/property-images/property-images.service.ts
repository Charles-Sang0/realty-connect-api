import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Not, Repository } from 'typeorm';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { PropertiesService } from '../properties/properties.service';
import { CreatePropertyImageDto } from './dto/create-property-image.dto';
import { UpdatePropertyImageDto } from './dto/update-property-image.dto';
import { PropertyImage } from './property-image.entity';

export const MAX_IMAGES_PER_PROPERTY = 20;

@Injectable()
export class PropertyImagesService {
  constructor(
    @InjectRepository(PropertyImage) private readonly images: Repository<PropertyImage>,
    private readonly propertiesService: PropertiesService,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(propertyId: number, user?: AuthUser) {
    await this.propertiesService.findVisibleOrFail(propertyId, user);
    const data = await this.images.find({
      where: { propertyId },
      order: { isPrimary: 'DESC', imageId: 'ASC' },
    });
    return { data };
  }

  async create(propertyId: number, dto: CreatePropertyImageDto, user: AuthUser): Promise<PropertyImage> {
    await this.propertiesService.findManageableOrFail(propertyId, user);

    return this.dataSource.transaction(async (manager) => {
      const existing = await manager.count(PropertyImage, { where: { propertyId } });
      if (existing >= MAX_IMAGES_PER_PROPERTY) {
        throw new ConflictException(`A property can have at most ${MAX_IMAGES_PER_PROPERTY} images.`);
      }
      const makePrimary = dto.isPrimary === true || existing === 0;
      if (makePrimary) {
        await manager.update(PropertyImage, { propertyId }, { isPrimary: false });
      }
      const image = manager.create(PropertyImage, { propertyId, imageUrl: dto.imageUrl, isPrimary: makePrimary });
      const saved = await manager.save(image);
      return manager.findOneOrFail(PropertyImage, { where: { imageId: saved.imageId } });
    });
  }

  async update(
    propertyId: number,
    imageId: number,
    dto: UpdatePropertyImageDto,
    user: AuthUser,
  ): Promise<PropertyImage> {
    if (dto.imageUrl === undefined && dto.isPrimary === undefined) {
      throw new BadRequestException('Provide at least one field to update.');
    }
    await this.propertiesService.findManageableOrFail(propertyId, user);
    const image = await this.findImageOrFail(propertyId, imageId);

    if (dto.isPrimary === false && image.isPrimary) {
      throw new BadRequestException('A property must keep a primary image. Set another image as primary instead.');
    }

    return this.dataSource.transaction(async (manager) => {
      if (dto.isPrimary === true && !image.isPrimary) {
        await manager.update(PropertyImage, { propertyId, imageId: Not(imageId) }, { isPrimary: false });
        image.isPrimary = true;
      }
      if (dto.imageUrl !== undefined) image.imageUrl = dto.imageUrl;
      return manager.save(image);
    });
  }

  async remove(propertyId: number, imageId: number, user: AuthUser) {
    await this.propertiesService.findManageableOrFail(propertyId, user);
    const image = await this.findImageOrFail(propertyId, imageId);

    await this.dataSource.transaction(async (manager) => {
      await manager.remove(image);
      if (image.isPrimary) {
        const next = await manager.findOne(PropertyImage, { where: { propertyId }, order: { imageId: 'ASC' } });
        if (next) {
          next.isPrimary = true;
          await manager.save(next);
        }
      }
    });
    return { success: true, message: `Image ${imageId} was removed from property ${propertyId}.` };
  }

  private async findImageOrFail(propertyId: number, imageId: number): Promise<PropertyImage> {
    const image = await this.images.findOne({ where: { imageId, propertyId } });
    if (!image) throw new NotFoundException(`Image ${imageId} was not found for property ${propertyId}.`);
    return image;
  }
}
