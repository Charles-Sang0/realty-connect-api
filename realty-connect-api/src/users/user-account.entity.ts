import { Exclude } from 'class-transformer';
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
import { AccountStatus } from '../common/enums';
import { Inquiry } from '../inquiries/inquiry.entity';
import { ListingApproval } from '../listing-approvals/listing-approval.entity';
import { Message } from '../messages/message.entity';
import { Notification } from '../notifications/notification.entity';
import { Property } from '../properties/property.entity';
import { Role } from '../roles/role.entity';

@Entity({ name: 'UserAccount' })
@Check('CHK_UserAccount_AccountStatus', "`AccountStatus` IN ('Active','Suspended')")
export class UserAccount {
  @PrimaryGeneratedColumn({ name: 'UserID', type: 'int' })
  userId: number;

  @Column({ name: 'RoleID', type: 'int' })
  roleId: number;

  @ManyToOne(() => Role, (role) => role.users, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'RoleID' })
  role: Role;

  @Column({ name: 'FirstName', type: 'varchar', length: 50 })
  firstName: string;

  @Column({ name: 'LastName', type: 'varchar', length: 50 })
  lastName: string;

  @Column({ name: 'Email', type: 'varchar', length: 100, unique: true })
  email: string;

  @Exclude()
  @Column({ name: 'PasswordHash', type: 'varchar', length: 255, select: false })
  passwordHash: string;

  @Column({ name: 'PhoneNumber', type: 'varchar', length: 15, nullable: true })
  phoneNumber: string | null;

  @Column({ name: 'AccountStatus', type: 'varchar', length: 10, default: AccountStatus.Active })
  accountStatus: AccountStatus;

  @CreateDateColumn({ name: 'DateRegistered', type: 'datetime' })
  dateRegistered: Date;

  @OneToMany(() => Property, (property) => property.owner)
  properties: Property[];

  @OneToMany(() => ListingApproval, (approval) => approval.admin)
  reviews: ListingApproval[];

  @OneToMany(() => Inquiry, (inquiry) => inquiry.seeker)
  inquiries: Inquiry[];

  @OneToMany(() => Message, (message) => message.sender)
  messages: Message[];

  @OneToMany(() => Notification, (notification) => notification.user)
  notifications: Notification[];
}
