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
import { ListingStatus, ListingType } from '../common/enums';
import { decimalTransformer } from '../common/utils/decimal.transformer';
import { Inquiry } from '../inquiries/inquiry.entity';
import { ListingApproval } from '../listing-approvals/listing-approval.entity';
import { PropertyImage } from '../property-images/property-image.entity';
import { PropertyType } from '../property-types/property-type.entity';
import { UserAccount } from '../users/user-account.entity';

@Entity({ name: 'Property' })
@Check('CHK_Property_ListingType', "`ListingType` IN ('Sale','Rent')")
@Check('CHK_Property_Price', '`Price` > 0')
@Check('CHK_Property_Bedrooms', '`Bedrooms` >= 0')
@Check('CHK_Property_Bathrooms', '`Bathrooms` >= 0')
@Check('CHK_Property_FloorArea', '`FloorArea` > 0')
@Check('CHK_Property_ListingStatus', "`ListingStatus` IN ('Pending','Approved','Rejected','Closed')")
export class Property {
  @PrimaryGeneratedColumn({ name: 'PropertyID', type: 'int' })
  propertyId: number;

  @Column({ name: 'OwnerID', type: 'int' })
  ownerId: number;

  @ManyToOne(() => UserAccount, (user) => user.properties, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'OwnerID' })
  owner: UserAccount;

  @Column({ name: 'PropertyTypeID', type: 'int' })
  propertyTypeId: number;

  @ManyToOne(() => PropertyType, (type) => type.properties, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'PropertyTypeID' })
  propertyType: PropertyType;

  @Column({ name: 'Title', type: 'varchar', length: 100 })
  title: string;

  @Column({ name: 'Description', type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'ListingType', type: 'varchar', length: 10 })
  listingType: ListingType;

  @Column({ name: 'Price', type: 'decimal', precision: 12, scale: 2, transformer: decimalTransformer })
  price: number;

  @Column({ name: 'Location', type: 'varchar', length: 150 })
  location: string;

  @Column({ name: 'Bedrooms', type: 'tinyint', nullable: true })
  bedrooms: number | null;

  @Column({ name: 'Bathrooms', type: 'tinyint', nullable: true })
  bathrooms: number | null;

  @Column({
    name: 'FloorArea',
    type: 'decimal',
    precision: 8,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  floorArea: number | null;

  @Column({ name: 'ListingStatus', type: 'varchar', length: 10, default: ListingStatus.Pending })
  listingStatus: ListingStatus;

  @CreateDateColumn({ name: 'DatePosted', type: 'datetime' })
  datePosted: Date;

  @OneToMany(() => PropertyImage, (image) => image.property)
  images: PropertyImage[];

  @OneToMany(() => ListingApproval, (approval) => approval.property)
  approvals: ListingApproval[];

  @OneToMany(() => Inquiry, (inquiry) => inquiry.property)
  inquiries: Inquiry[];
}
