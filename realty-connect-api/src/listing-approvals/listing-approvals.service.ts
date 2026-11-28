import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ApprovalDecision, ListingStatus } from '../common/enums';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { isAdmin } from '../common/utils/access';
import { paginate, skipFor } from '../common/utils/paginate';
import { NotificationsService } from '../notifications/notifications.service';
import { Property } from '../properties/property.entity';
import { CreateListingApprovalDto } from './dto/create-listing-approval.dto';
import { ListingApprovalQueryDto } from './dto/listing-approval-query.dto';
import { ListingApproval } from './listing-approval.entity';

@Injectable()
export class ListingApprovalsService {
  constructor(
    @InjectRepository(ListingApproval) private readonly approvals: Repository<ListingApproval>,
    private readonly notificationsService: NotificationsService,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(query: ListingApprovalQueryDto, user: AuthUser) {
    const { page, limit, propertyId, decision, adminId } = query;
    const qb = this.approvals.createQueryBuilder('a').innerJoin('a.property', 'p');

    if (!isAdmin(user)) qb.andWhere('p.ownerId = :ownerId', { ownerId: user.userId });
    if (propertyId) qb.andWhere('a.propertyId = :propertyId', { propertyId });
    if (decision) qb.andWhere('a.decision = :decision', { decision });
    if (adminId) qb.andWhere('a.adminId = :adminId', { adminId });

    const [data, total] = await qb
      .orderBy('a.dateReviewed', 'DESC')
      .addOrderBy('a.approvalId', 'DESC')
      .skip(skipFor(page, limit))
      .take(limit)
      .getManyAndCount();
    return paginate(data, total, page, limit);
  }

  async findOne(id: number, user: AuthUser): Promise<ListingApproval> {
    const approval = await this.approvals.findOne({ where: { approvalId: id }, relations: { property: true } });
    if (!approval) throw new NotFoundException(`Listing approval ${id} was not found.`);
    if (!isAdmin(user) && approval.property.ownerId !== user.userId) {
      throw new ForbiddenException('You can only view reviews of your own listings.');
    }
    return approval;
  }

  async create(dto: CreateListingApprovalDto, admin: AuthUser): Promise<ListingApproval> {
    if (dto.decision === ApprovalDecision.Rejected && !dto.remarks) {
      throw new BadRequestException('remarks are required when a listing is rejected.');
    }

    const approvalId = await this.dataSource.transaction(async (manager) => {
      const property = await manager.findOne(Property, {
        where: { propertyId: dto.propertyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!property) throw new NotFoundException(`Property ${dto.propertyId} does not exist.`);
      if (property.listingStatus !== ListingStatus.Pending) {
        throw new ConflictException(
          `Only pending listings can be reviewed. Property ${property.propertyId} is ${property.listingStatus}.`,
        );
      }

      const approval = await manager.save(
        manager.create(ListingApproval, {
          propertyId: property.propertyId,
          adminId: admin.userId,
          decision: dto.decision,
          remarks: dto.remarks ?? null,
        }),
      );

      property.listingStatus =
        dto.decision === ApprovalDecision.Approved ? ListingStatus.Approved : ListingStatus.Rejected;
      await manager.save(property);

      const note = dto.remarks ? ` Remarks: ${dto.remarks}` : '';
      await this.notificationsService.notify(
        manager,
        property.ownerId,
        `Your listing "${property.title}" was ${dto.decision.toLowerCase()}.${note}`,
      );

      return approval.approvalId;
    });

    return this.approvals.findOneOrFail({ where: { approvalId } });
  }
}
