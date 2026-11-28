import { Check, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { DeliveryStatus, NotificationChannel } from '../common/enums';
import { Inquiry } from '../inquiries/inquiry.entity';
import { UserAccount } from '../users/user-account.entity';

@Entity({ name: 'Notification' })
@Check('CHK_Notification_Channel', "`Channel` IN ('Email','SMS')")
@Check('CHK_Notification_DeliveryStatus', "`DeliveryStatus` IN ('Sent','Failed','Pending')")
export class Notification {
  @PrimaryGeneratedColumn({ name: 'NotificationID', type: 'int' })
  notificationId: number;

  @Column({ name: 'UserID', type: 'int' })
  userId: number;

  @ManyToOne(() => UserAccount, (user) => user.notifications, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'UserID' })
  user: UserAccount;

  @Column({ name: 'InquiryID', type: 'int', nullable: true })
  inquiryId: number | null;

  @ManyToOne(() => Inquiry, (inquiry) => inquiry.notifications, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'InquiryID' })
  inquiry: Inquiry | null;

  @Column({ name: 'Channel', type: 'varchar', length: 5 })
  channel: NotificationChannel;

  @Column({ name: 'NotificationText', type: 'varchar', length: 255 })
  notificationText: string;

  @Column({ name: 'DeliveryStatus', type: 'varchar', length: 10, default: DeliveryStatus.Pending })
  deliveryStatus: DeliveryStatus;

  @CreateDateColumn({ name: 'DateSent', type: 'datetime' })
  dateSent: Date;
}
