import { Check, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ApprovalDecision } from '../common/enums';
import { Property } from '../properties/property.entity';
import { UserAccount } from '../users/user-account.entity';

@Entity({ name: 'ListingApproval' })
@Check('CHK_ListingApproval_Decision', "`Decision` IN ('Approved','Rejected')")
export class ListingApproval {
  @PrimaryGeneratedColumn({ name: 'ApprovalID', type: 'int' })
  approvalId: number;

  @Column({ name: 'PropertyID', type: 'int' })
  propertyId: number;

  @ManyToOne(() => Property, (property) => property.approvals, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'PropertyID' })
  property: Property;

  @Column({ name: 'AdminID', type: 'int' })
  adminId: number;

  @ManyToOne(() => UserAccount, (user) => user.reviews, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'AdminID' })
  admin: UserAccount;

  @Column({ name: 'Decision', type: 'varchar', length: 10 })
  decision: ApprovalDecision;

  @Column({ name: 'Remarks', type: 'varchar', length: 255, nullable: true })
  remarks: string | null;

  @CreateDateColumn({ name: 'DateReviewed', type: 'datetime' })
  dateReviewed: Date;
}
