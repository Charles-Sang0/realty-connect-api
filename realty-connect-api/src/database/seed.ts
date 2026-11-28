import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import * as bcrypt from 'bcryptjs';
import { DataSource, EntityManager } from 'typeorm';
import { AppModule } from '../app.module';
import { BCRYPT_ROUNDS } from '../auth/auth.service';
import { AccountStatus, ApprovalDecision, ListingStatus, ListingType, RoleName } from '../common/enums';
import { ListingApproval } from '../listing-approvals/listing-approval.entity';
import { Property } from '../properties/property.entity';
import { PropertyImage } from '../property-images/property-image.entity';
import { PropertyType } from '../property-types/property-type.entity';
import { Role } from '../roles/role.entity';
import { UserAccount } from '../users/user-account.entity';

const ROLES = [
  { roleName: RoleName.Seeker, description: 'Searches listings and sends inquiries' },
  { roleName: RoleName.Agent, description: 'Posts and manages property listings' },
  { roleName: RoleName.Admin, description: 'Reviews listings and manages accounts' },
];

const PROPERTY_TYPES = [
  { typeName: 'House', description: 'Residential houses' },
  { typeName: 'Condominium', description: 'Condominium units' },
  { typeName: 'Lot', description: 'Vacant residential or commercial lots' },
  { typeName: 'Apartment', description: 'Apartment units for rent or sale' },
  { typeName: 'Townhouse', description: 'Multi-level attached homes' },
];

async function ensureRole(manager: EntityManager, data: (typeof ROLES)[number]): Promise<Role> {
  const existing = await manager.findOne(Role, { where: { roleName: data.roleName } });
  return existing ?? manager.save(manager.create(Role, data));
}

async function ensureType(manager: EntityManager, data: (typeof PROPERTY_TYPES)[number]): Promise<PropertyType> {
  const existing = await manager.findOne(PropertyType, { where: { typeName: data.typeName } });
  return existing ?? manager.save(manager.create(PropertyType, data));
}

async function ensureUser(
  manager: EntityManager,
  role: Role,
  data: { firstName: string; lastName: string; email: string; password: string; phoneNumber: string | null },
): Promise<{ user: UserAccount; created: boolean }> {
  const existing = await manager.findOne(UserAccount, { where: { email: data.email } });
  if (existing) return { user: existing, created: false };
  const user = await manager.save(
    manager.create(UserAccount, {
      roleId: role.roleId,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      passwordHash: await bcrypt.hash(data.password, BCRYPT_ROUNDS),
      phoneNumber: data.phoneNumber,
      accountStatus: AccountStatus.Active,
    }),
  );
  return { user, created: true };
}

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const config = app.get(ConfigService);
  const dataSource = app.get(DataSource);

  const [{ tableCount }] = await dataSource.query(
    "SELECT COUNT(*) AS tableCount FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = 'role'",
  );
  if (Number(tableCount) === 0) {
    console.log('Tables not found. Creating tables from the entities...');
    await dataSource.synchronize();
    console.log('Tables created.');
  }

  await dataSource.transaction(async (manager) => {
    const roles: Record<string, Role> = {};
    for (const role of ROLES) roles[role.roleName] = await ensureRole(manager, role);

    const types: Record<string, PropertyType> = {};
    for (const type of PROPERTY_TYPES) types[type.typeName] = await ensureType(manager, type);

    const { user: admin } = await ensureUser(manager, roles[RoleName.Admin], {
      firstName: 'System',
      lastName: 'Administrator',
      email: config.get<string>('ADMIN_EMAIL', 'admin@realtyconnect.ph').toLowerCase(),
      password: config.get<string>('ADMIN_PASSWORD', 'Admin@12345'),
      phoneNumber: null,
    });

    const { user: agent, created: agentCreated } = await ensureUser(manager, roles[RoleName.Agent], {
      firstName: 'Maria',
      lastName: 'Santos',
      email: 'agent@realtyconnect.ph',
      password: 'Agent@12345',
      phoneNumber: '09171234567',
    });

    await ensureUser(manager, roles[RoleName.Seeker], {
      firstName: 'Juan',
      lastName: 'Dela Cruz',
      email: 'seeker@realtyconnect.ph',
      password: 'Seeker@12345',
      phoneNumber: null,
    });

    if (!agentCreated) return;

    const listings = [
      {
        propertyTypeId: types['House'].propertyTypeId,
        title: 'Family House in Bacoor',
        description: 'Three-bedroom family home near schools and the market.',
        listingType: ListingType.Sale,
        price: 4500000,
        location: 'Molino III, Bacoor, Cavite',
        bedrooms: 3,
        bathrooms: 2,
        floorArea: 95.5,
        listingStatus: ListingStatus.Approved,
        images: ['https://example.com/images/bacoor-house-front.jpg', 'https://example.com/images/bacoor-house-living.jpg'],
      },
      {
        propertyTypeId: types['Condominium'].propertyTypeId,
        title: 'Condo Unit for Rent in Imus',
        description: 'Furnished one-bedroom unit near transport and shops.',
        listingType: ListingType.Rent,
        price: 18000,
        location: 'Anabu, Imus, Cavite',
        bedrooms: 1,
        bathrooms: 1,
        floorArea: 32,
        listingStatus: ListingStatus.Approved,
        images: ['https://example.com/images/imus-condo.jpg'],
      },
      {
        propertyTypeId: types['Lot'].propertyTypeId,
        title: 'Residential Lot in Dasmarinas',
        description: 'Clean title, 150 sqm corner lot inside a gated subdivision.',
        listingType: ListingType.Sale,
        price: 2250000,
        location: 'Salitran, Dasmarinas, Cavite',
        bedrooms: null,
        bathrooms: null,
        floorArea: 150,
        listingStatus: ListingStatus.Pending,
        images: [],
      },
    ];

    for (const { images, ...listing } of listings) {
      const property = await manager.save(manager.create(Property, { ...listing, ownerId: agent.userId }));
      for (const [index, imageUrl] of images.entries()) {
        await manager.save(
          manager.create(PropertyImage, { propertyId: property.propertyId, imageUrl, isPrimary: index === 0 }),
        );
      }
      if (listing.listingStatus === ListingStatus.Approved) {
        await manager.save(
          manager.create(ListingApproval, {
            propertyId: property.propertyId,
            adminId: admin.userId,
            decision: ApprovalDecision.Approved,
            remarks: 'Listing details verified.',
          }),
        );
      }
    }
  });

  await app.close();
  console.log('Seed complete.');
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
