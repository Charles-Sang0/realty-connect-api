import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Inquiry } from '../inquiries/inquiry.entity';
import { UserAccount } from '../users/user-account.entity';

@Entity({ name: 'Message' })
export class Message {
  @PrimaryGeneratedColumn({ name: 'MessageID', type: 'int' })
  messageId: number;

  @Column({ name: 'InquiryID', type: 'int' })
  inquiryId: number;

  @ManyToOne(() => Inquiry, (inquiry) => inquiry.messages, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'InquiryID' })
  inquiry: Inquiry;

  @Column({ name: 'SenderID', type: 'int' })
  senderId: number;

  @ManyToOne(() => UserAccount, (user) => user.messages, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'SenderID' })
  sender: UserAccount;

  @Column({ name: 'MessageText', type: 'text' })
  messageText: string;

  @CreateDateColumn({ name: 'DateSent', type: 'datetime' })
  dateSent: Date;
}
