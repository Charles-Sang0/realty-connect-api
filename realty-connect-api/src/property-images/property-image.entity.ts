import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Property } from '../properties/property.entity';

@Entity({ name: 'PropertyImage' })
export class PropertyImage {
  @PrimaryGeneratedColumn({ name: 'ImageID', type: 'int' })
  imageId: number;

  @Column({ name: 'PropertyID', type: 'int' })
  propertyId: number;

  @ManyToOne(() => Property, (property) => property.images, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'PropertyID' })
  property: Property;

  @Column({ name: 'ImageURL', type: 'varchar', length: 255 })
  imageUrl: string;

  @Column({ name: 'IsPrimary', type: 'boolean', default: false })
  isPrimary: boolean;

  @CreateDateColumn({ name: 'DateUploaded', type: 'datetime' })
  dateUploaded: Date;
}
