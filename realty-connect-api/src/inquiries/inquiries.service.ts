import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { InquiryStatus, ListingStatus, RoleName } from '../common/enums';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { isAdmin } from '../common/utils/access';
import { paginate, skipFor } from '../common/utils/paginate';
import { Message } from '../messages/message.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { Property } from '../properties/property.entity';
import { CreateInquiryDto } from './dto/create-inquiry.dto';
import { InquiryQueryDto } from './dto/inquiry-query.dto';
import { UpdateInquiryDto } from './dto/update-inquiry.dto';
import { Inquiry } from './inquiry.entity';

@Injectable()
export class InquiriesService {
  constructor(
    @InjectRepository(Inquiry) private readonly inquiries: Repository<Inquiry>,
    @InjectRepository(Property) private readonly properties: Repository<Property>,
    private readonly notificationsService: NotificationsService,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(query: InquiryQueryDto, user: AuthUser) {
    const { page, limit, inquiryStatus, propertyId } = query;
    const qb = this.inquiries.createQueryBuilder('i').innerJoin('i.property', 'p');

    if (user.role === RoleName.Seeker) qb.andWhere('i.seekerId = :uid', { uid: user.userId });
    if (user.role === RoleName.Agent) qb.andWhere('p.ownerId = :uid', { uid: user.userId });
    if (inquiryStatus) qb.andWhere('i.inquiryStatus = :inquiryStatus', { inquiryStatus });
    if (propertyId) qb.andWhere('i.propertyId = :propertyId', { propertyId });

    const [data, total] = await qb
      .orderBy('i.dateCreated', 'DESC')
      .addOrderBy('i.inquiryId', 'DESC')
      .skip(skipFor(page, limit))
      .take(limit)
      .getManyAndCount();
    return paginate(data, total, page, limit);
  }

  async findReadable(id: number, user: AuthUser): Promise<Inquiry> {
    const inquiry = await this.loadWithProperty(id);
    if (!this.isParticipant(inquiry, user) && !isAdmin(user)) {
      throw new ForbiddenException('Only participants of this inquiry can view it.');
    }
    return inquiry;
  }

  async findParticipantOrFail(id: number, user: AuthUser): Promise<Inquiry> {
    const inquiry = await this.loadWithProperty(id);
    if (!this.isParticipant(inquiry, user)) {
      throw new ForbiddenException('Only the seeker and the listing owner can take part in this inquiry.');
    }
    return inquiry;
  }

  async create(dto: CreateInquiryDto, user: AuthUser): Promise<Inquiry> {
    const property = await this.properties.findOne({ where: { propertyId: dto.propertyId } });
    if (!property) throw new NotFoundException(`Property ${dto.propertyId} does not exist.`);
    if (property.listingStatus !== ListingStatus.Approved) {
      throw new ConflictException('Inquiries can only be sent for approved listings.');
    }

    const active = await this.inquiries.exists({
      where: {
        propertyId: dto.propertyId,
        seekerId: user.userId,
        inquiryStatus: In([InquiryStatus.Open, InquiryStatus.Replied]),
      },
    });
    if (active) throw new ConflictException('You already have an active inquiry for this property.');

    const inquiryId = await this.dataSource.transaction(async (manager) => {
      const inquiry = await manager.save(
        manager.create(Inquiry, {
          propertyId: property.propertyId,
          seekerId: user.userId,
          subject: dto.subject,
          inquiryStatus: InquiryStatus.Open,
        }),
      );
      if (dto.messageText) {
        await manager.save(
          manager.create(Message, {
            inquiryId: inquiry.inquiryId,
            senderId: user.userId,
            messageText: dto.messageText,
          }),
        );
      }
      await this.notificationsService.notify(
        manager,
        property.ownerId,
        `New inquiry on "${property.title}": ${dto.subject}`,
        inquiry.inquiryId,
      );
      return inquiry.inquiryId;
    });

    return this.inquiries.findOneOrFail({ where: { inquiryId } });
  }

  async update(id: number, dto: UpdateInquiryDto, user: AuthUser): Promise<Inquiry> {
    if (dto.inquiryStatus === undefined && dto.subject === undefined) {
      throw new BadRequestException('Provide at least one field to update.');
    }
    const inquiry = await this.findParticipantOrFail(id, user);
    if (dto.subject !== undefined && inquiry.seekerId !== user.userId) {
      throw new ForbiddenException('Only the seeker who opened the inquiry can change its subject.');
    }

    if (dto.subject !== undefined) inquiry.subject = dto.subject;
    if (dto.inquiryStatus !== undefined) inquiry.inquiryStatus = dto.inquiryStatus;
    await this.inquiries.save(inquiry);
    return this.inquiries.findOneOrFail({ where: { inquiryId: id } });
  }

  isParticipant(inquiry: Inquiry, user: AuthUser): boolean {
    return inquiry.seekerId === user.userId || inquiry.property.ownerId === user.userId;
  }

  private async loadWithProperty(id: number): Promise<Inquiry> {
    const inquiry = await this.inquiries.findOne({ where: { inquiryId: id }, relations: { property: true } });
    if (!inquiry) throw new NotFoundException(`Inquiry ${id} was not found.`);
    return inquiry;
  }
}
