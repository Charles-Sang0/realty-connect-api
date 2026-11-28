# Realty Connect API

ITEC 116 Final Project: Systems Integration Backend Prototype
Charles S. Delfin | BSIT 4E

Realty Connect is an online property listing and search system. Agents post property listings, administrators review them, seekers search approved listings and send inquiries, and both sides exchange messages inside each inquiry. Every important event also creates an Email/SMS notification record.

This backend turns the earlier lab designs into working software:

| Lab | What it designed | Where it lives in this project |
| --- | --- | --- |
| Lab 04: Database Design | 9 tables, PK/FK, CHECK/UNIQUE constraints, data dictionary | `src/**/*.entity.ts`, `database/schema.sql` |
| Lab 05: REST API Design | `/api/v1` resources, camelCase JSON, status codes, standard error body | Controllers, DTOs, `AllExceptionsFilter` |
| Lab 06: Authentication & Security | Login flow, JWT, RBAC (Seeker/Agent/Admin), hashing, input validation, 401 vs 403 | `src/auth`, `src/common/guards` |

## Technology Stack

| Component | Technology |
| --- | --- |
| Backend framework | NestJS 11 |
| ORM | TypeORM 0.3 |
| Database | MySQL 8 (also tested on MariaDB 10.11) |
| Authentication | JWT (`@nestjs/jwt`) with bcrypt password hashing |
| Validation | class-validator / class-transformer |
| API testing | Postman (collection in `postman/`) |
| Version control | Git and GitHub |

## Setup

1. Install Node.js 20 or newer and MySQL 8.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create the database and tables:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
4. Copy `.env.example` to `.env` and set your MySQL password and a long random `JWT_SECRET`.
5. Seed the roles, property types, and demo accounts:
   ```bash
   npm run seed
   ```
6. Start the server:
   ```bash
   npm run start:dev
   ```
   The API runs at `http://localhost:3000/api/v1`.

Alternative to step 3: set `DB_SYNCHRONIZE=true` in `.env`, create an empty `realty_connect` database, and TypeORM builds the tables from the entities on startup. Set it back to `false` afterward.

### Demo accounts (created by the seed)

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@realtyconnect.ph | Admin@12345 |
| Agent | agent@realtyconnect.ph | Agent@12345 |
| Seeker | seeker@realtyconnect.ph | Seeker@12345 |

The seed also adds 5 property types and 3 sample listings (2 approved, 1 pending).

## Testing with Postman

Import `postman/Realty-Connect-API.postman_collection.json` and run the folders in order (or use Collection Runner). The login requests save the admin, agent, and seeker tokens into collection variables automatically, and the create requests save the new IDs, so every later request works without copying values by hand. The collection has 53 requests with test assertions, including the expected error cases (400, 401, 403, 404, 409).

## Authentication Flow

1. `POST /auth/login` with email and password.
2. The server looks up the account, compares the password against the bcrypt hash, and checks that the account is Active.
3. If correct, it returns a signed JWT. If not, it returns `401 Unauthorized`.
4. The client sends `Authorization: Bearer <token>` on protected requests.
5. `JwtAuthGuard` verifies the token and reloads the user, so a suspended account loses access right away.
6. `RolesGuard` checks the user's role. A valid token with the wrong role gets `403 Forbidden`.

All routes are protected by default. Only routes marked `@Public()` (login, register, browsing listings, property types, roles) can be called without a token.

## Security Measures

| Measure | Implementation |
| --- | --- |
| Password hashing | bcrypt with 10 salt rounds. `PasswordHash` uses `select: false` and `@Exclude()`, so it is never returned. |
| JWT authentication | Stateless signed tokens with expiry (`JWT_EXPIRES_IN`). |
| RBAC | `@Roles()` decorator and a global `RolesGuard` for Seeker, Agent, and Admin. |
| Ownership checks | Agents can edit only their own listings and images. Only inquiry participants can read or post messages. Users see only their own notifications. |
| Input validation | Global `ValidationPipe` with `whitelist` and `forbidNonWhitelisted`. Unknown fields are rejected, and types, lengths, enums, URLs, and number ranges are checked. |
| SQL injection | All queries go through TypeORM parameter binding. |
| Account status | Suspended accounts cannot log in, and their existing tokens stop working. |
| Error handling | One global filter returns the standard error body and hides internal details. |

## Business Rules

- New listings always start as `Pending` and stay hidden from the public until an admin approves them.
- If an agent edits an approved or rejected listing, it goes back to `Pending` for re-review.
- A rejection must include remarks. Only `Pending` listings can be reviewed.
- Each review updates the listing status and notifies the owner in one transaction.
- Seekers can only send inquiries on approved listings and can have only one active inquiry per property.
- When the agent replies, the inquiry becomes `Replied`. When the seeker replies, it goes back to `Open`. Closed inquiries cannot receive messages.
- A notification is created for the other party on every new inquiry, message, and review. Email is always created, and SMS is created too if the user has a phone number.
- Deleting a listing that has inquiries or review history closes it instead (Lab 05 note on restricted deletes). Listings without history are fully deleted along with their images.
- Property types that are still used by listings cannot be deleted (409).
- Each property keeps exactly one primary image. Deleting the primary image promotes the next one.

## API Endpoints (35)

Base path: `/api/v1`

| # | Method | Endpoint | Access |
| --- | --- | --- | --- |
| 1 | POST | /auth/register | Public |
| 2 | POST | /auth/login | Public |
| 3 | GET | /auth/profile | Authenticated |
| 4 | GET | /roles | Public |
| 5 | GET | /users | Admin |
| 6 | GET | /users/{id} | Admin |
| 7 | PATCH | /users/{id}/status | Admin |
| 8 | GET | /property-types | Public |
| 9 | GET | /property-types/{id} | Public |
| 10 | POST | /property-types | Admin |
| 11 | PATCH | /property-types/{id} | Admin |
| 12 | DELETE | /property-types/{id} | Admin |
| 13 | GET | /properties | Public |
| 14 | GET | /properties/mine | Agent, Admin |
| 15 | GET | /properties/{id} | Public (non-approved: owner/admin only) |
| 16 | POST | /properties | Agent |
| 17 | PATCH | /properties/{id} | Owner, Admin |
| 18 | DELETE | /properties/{id} | Owner, Admin |
| 19 | GET | /properties/{id}/images | Public |
| 20 | POST | /properties/{id}/images | Owner, Admin |
| 21 | PATCH | /properties/{id}/images/{imageId} | Owner, Admin |
| 22 | DELETE | /properties/{id}/images/{imageId} | Owner, Admin |
| 23 | GET | /listing-approvals | Admin; Agent sees own listings |
| 24 | GET | /listing-approvals/{id} | Admin; Agent sees own listings |
| 25 | POST | /listing-approvals | Admin |
| 26 | GET | /inquiries | Authenticated (scoped by role) |
| 27 | GET | /inquiries/{id} | Participant, Admin |
| 28 | POST | /inquiries | Seeker |
| 29 | PATCH | /inquiries/{id} | Participant |
| 30 | GET | /inquiries/{id}/messages | Participant, Admin |
| 31 | POST | /inquiries/{id}/messages | Participant |
| 32 | GET | /notifications | Authenticated (own only) |
| 33 | GET | /notifications/{id} | Owner, Admin |
| 34 | PATCH | /notifications/{id} | Admin |
| 35 | DELETE | /notifications/{id} | Owner, Admin |

Methods used: GET, POST, PATCH, DELETE.

### Query parameters

- `GET /properties`: `listingType`, `propertyTypeId`, `location`, `minPrice`, `maxPrice`, `bedrooms` (minimum), `listingStatus` (admin only), `sortBy` (`price`, `datePosted`, `floorArea`, `bedrooms`), `sortOrder` (`ASC`, `DESC`), `page`, `limit`
- `GET /users`: `roleName`, `accountStatus`, `search`, `page`, `limit`
- `GET /listing-approvals`: `propertyId`, `decision`, `adminId`, `page`, `limit`
- `GET /inquiries`: `inquiryStatus`, `propertyId`, `page`, `limit`
- `GET /notifications`: `channel`, `deliveryStatus`, `page`, `limit`

### Response formats

List responses:

```json
{
  "data": [ ... ],
  "pagination": { "page": 1, "limit": 10, "total": 2, "totalPages": 1 }
}
```

Errors (same structure as Lab 05):

```json
{
  "success": false,
  "statusCode": 403,
  "message": "Forbidden.",
  "errors": ["This action is only allowed for: Admin."],
  "timestamp": "2026-11-19T11:17:11.862Z"
}
```

| Code | Used when |
| --- | --- |
| 200 OK | Successful read, update, delete, or login |
| 201 Created | Resource created |
| 400 Bad Request | Validation failed or the body is malformed |
| 401 Unauthorized | Missing, invalid, or expired token, or wrong login credentials |
| 403 Forbidden | Wrong role, not the owner/participant, or suspended account |
| 404 Not Found | Resource does not exist or is not visible to the caller |
| 409 Conflict | Duplicate email or type name, invalid workflow state, or record in use |
| 500 Internal Server Error | Unexpected server failure |

## Database

Nine tables from Lab 04, all with an `AUTO_INCREMENT` integer primary key: `Role`, `UserAccount`, `PropertyType`, `Property`, `PropertyImage`, `ListingApproval`, `Inquiry`, `Message`, `Notification`.

Tables and columns use PascalCase, as in the Lab 04 data dictionary. TypeORM maps them to camelCase JSON fields, as in Lab 05. Every relationship from the Lab 04 ERD is a `@ManyToOne` / `@OneToMany` pair with a real foreign key:

| Relationship | Type | On delete |
| --- | --- | --- |
| Role to UserAccount | 1:M | Restrict |
| UserAccount (Agent) to Property | 1:M | Restrict |
| PropertyType to Property | 1:M | Restrict |
| Property to PropertyImage | 1:M | Cascade |
| Property to ListingApproval | 1:M | Restrict |
| UserAccount (Admin) to ListingApproval | 1:M | Restrict |
| Property to Inquiry | 1:M | Restrict |
| UserAccount (Seeker) to Inquiry | 1:M | Restrict |
| Inquiry to Message | 1:M | Cascade |
| UserAccount to Message | 1:M | Restrict |
| UserAccount to Notification | 1:M | Cascade |
| Inquiry to Notification | 1:M | Set null |

The `CHECK` constraints from the data dictionary (listing type, price > 0, statuses, channels, and so on) are in both `schema.sql` and the entity `@Check` decorators.

## Project Structure

```
src/
  main.ts                    bootstrap, global prefix, validation, error filter
  app.module.ts              MySQL connection and module wiring
  common/                    enums, guards, decorators, error filter, helpers
  auth/                      register, login, profile, JWT setup
  roles/  users/             role list and admin user management
  property-types/            category CRUD
  properties/                listing CRUD and search
  property-images/           nested image CRUD
  listing-approvals/         admin review workflow
  inquiries/  messages/      seeker-agent conversations
  notifications/             Email/SMS notification records
  database/seed.ts           roles, types, demo accounts, sample listings
database/schema.sql          MySQL DDL matching Lab 04
postman/                     Postman collection
```

## Pushing to GitHub

```bash
git init
git add .
git commit -m "Realty Connect backend prototype"
git branch -M main
git remote add origin https://github.com/<your-username>/realty-connect-api.git
git push -u origin main
```

`.env` is in `.gitignore`, so your database password and JWT secret stay out of the repository.
