import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { InquiryStatus } from '../common/enums';
import { Message } from '../messages/message.entity';
import { Notification } from '../notifications/notification.entity';
import { Property } from '../properties/property.entity';
import { UserAccount } from '../users/user-account.entity';

@Entity({ name: 'Inquiry' })
@Check('CHK_Inquiry_InquiryStatus', "`InquiryStatus` IN ('Open','Replied','Closed')")
export class Inquiry {
  @PrimaryGeneratedColumn({ name: 'InquiryID', type: 'int' })
  inquiryId: number;

  @Column({ name: 'PropertyID', type: 'int' })
  propertyId: number;

  @ManyToOne(() => Property, (property) => property.inquiries, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'PropertyID' })
  property: Property;

  @Column({ name: 'SeekerID', type: 'int' })
  seekerId: number;

  @ManyToOne(() => UserAccount, (user) => user.inquiries, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'SeekerID' })
  seeker: UserAccount;

  @Column({ name: 'Subject', type: 'varchar', length: 100 })
  subject: string;

  @Column({ name: 'InquiryStatus', type: 'varchar', length: 10, default: InquiryStatus.Open })
  inquiryStatus: InquiryStatus;

  @CreateDateColumn({ name: 'DateCreated', type: 'datetime' })
  dateCreated: Date;

  @OneToMany(() => Message, (message) => message.inquiry)
  messages: Message[];

  @OneToMany(() => Notification, (notification) => notification.inquiry)
  notifications: Notification[];
}
