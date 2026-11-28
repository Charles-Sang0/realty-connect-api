import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Property } from '../properties/property.entity';

@Entity({ name: 'PropertyType' })
export class PropertyType {
  @PrimaryGeneratedColumn({ name: 'PropertyTypeID', type: 'int' })
  propertyTypeId: number;

  @Column({ name: 'TypeName', type: 'varchar', length: 30, unique: true })
  typeName: string;

  @Column({ name: 'Description', type: 'varchar', length: 100, nullable: true })
  description: string | null;

  @OneToMany(() => Property, (property) => property.propertyType)
  properties: Property[];
}
