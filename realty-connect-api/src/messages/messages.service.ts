import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { InquiryStatus } from '../common/enums';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { paginate, skipFor } from '../common/utils/paginate';
import { InquiriesService } from '../inquiries/inquiries.service';
import { Inquiry } from '../inquiries/inquiry.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { Message } from './message.entity';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message) private readonly messages: Repository<Message>,
    private readonly inquiriesService: InquiriesService,
    private readonly notificationsService: NotificationsService,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(inquiryId: number, query: PaginationQueryDto, user: AuthUser) {
    await this.inquiriesService.findReadable(inquiryId, user);
    const { page, limit } = query;
    const [data, total] = await this.messages.findAndCount({
      where: { inquiryId },
      order: { dateSent: 'ASC', messageId: 'ASC' },
      skip: skipFor(page, limit),
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async create(inquiryId: number, dto: CreateMessageDto, user: AuthUser): Promise<Message> {
    const inquiry = await this.inquiriesService.findParticipantOrFail(inquiryId, user);
    if (inquiry.inquiryStatus === InquiryStatus.Closed) {
      throw new ConflictException('This inquiry is closed. Reopen it before sending new messages.');
    }

    const senderIsOwner = inquiry.property.ownerId === user.userId;
    const recipientId = senderIsOwner ? inquiry.seekerId : inquiry.property.ownerId;

    const messageId = await this.dataSource.transaction(async (manager) => {
      const message = await manager.save(
        manager.create(Message, { inquiryId, senderId: user.userId, messageText: dto.messageText }),
      );

      const nextStatus = senderIsOwner ? InquiryStatus.Replied : InquiryStatus.Open;
      if (inquiry.inquiryStatus !== nextStatus) {
        await manager.update(Inquiry, { inquiryId }, { inquiryStatus: nextStatus });
      }

      const text = senderIsOwner
        ? `You have a new reply to your inquiry about "${inquiry.property.title}".`
        : `New message on the inquiry "${inquiry.subject}" for "${inquiry.property.title}".`;
      await this.notificationsService.notify(manager, recipientId, text, inquiryId);

      return message.messageId;
    });

    return this.messages.findOneOrFail({ where: { messageId } });
  }
}
