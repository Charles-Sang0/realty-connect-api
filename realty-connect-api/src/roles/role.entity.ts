import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { UserAccount } from '../users/user-account.entity';

@Entity({ name: 'Role' })
export class Role {
  @PrimaryGeneratedColumn({ name: 'RoleID', type: 'int' })
  roleId: number;

  @Column({ name: 'RoleName', type: 'varchar', length: 20, unique: true })
  roleName: string;

  @Column({ name: 'Description', type: 'varchar', length: 100, nullable: true })
  description: string | null;

  @OneToMany(() => UserAccount, (user) => user.role)
  users: UserAccount[];
}
