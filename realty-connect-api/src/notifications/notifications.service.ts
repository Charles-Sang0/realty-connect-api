import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { DeliveryStatus, NotificationChannel } from '../common/enums';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { isAdmin, truncate } from '../common/utils/access';
import { paginate, skipFor } from '../common/utils/paginate';
import { UserAccount } from '../users/user-account.entity';
import { NotificationQueryDto } from './dto/notification-query.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { Notification } from './notification.entity';

@Injectable()
export class NotificationsService {
  constructor(@InjectRepository(Notification) private readonly notifications: Repository<Notification>) {}

  async notify(
    manager: EntityManager,
    userId: number,
    text: string,
    inquiryId: number | null = null,
  ): Promise<Notification[]> {
    const recipient = await manager.findOne(UserAccount, { where: { userId } });
    if (!recipient) return [];

    const channels = [NotificationChannel.Email];
    if (recipient.phoneNumber) channels.push(NotificationChannel.SMS);

    const records = channels.map((channel) =>
      manager.create(Notification, {
        userId,
        inquiryId,
        channel,
        notificationText: truncate(text, 255),
        deliveryStatus: DeliveryStatus.Pending,
      }),
    );
    return manager.save(records);
  }

  async findAll(query: NotificationQueryDto, user: AuthUser) {
    const { page, limit, channel, deliveryStatus } = query;
    const [data, total] = await this.notifications.findAndCount({
      where: { userId: user.userId, ...(channel && { channel }), ...(deliveryStatus && { deliveryStatus }) },
      order: { dateSent: 'DESC', notificationId: 'DESC' },
      skip: skipFor(page, limit),
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async findOne(id: number, user: AuthUser): Promise<Notification> {
    const notification = await this.notifications.findOne({ where: { notificationId: id } });
    if (!notification) throw new NotFoundException(`Notification ${id} was not found.`);
    if (notification.userId !== user.userId && !isAdmin(user)) {
      throw new ForbiddenException('You can only view your own notifications.');
    }
    return notification;
  }

  async update(id: number, dto: UpdateNotificationDto): Promise<Notification> {
    const notification = await this.notifications.findOne({ where: { notificationId: id } });
    if (!notification) throw new NotFoundException(`Notification ${id} was not found.`);
    notification.deliveryStatus = dto.deliveryStatus;
    return this.notifications.save(notification);
  }

  async remove(id: number, user: AuthUser) {
    const notification = await this.findOne(id, user);
    await this.notifications.remove(notification);
    return { success: true, message: `Notification ${id} was deleted.` };
  }
}
