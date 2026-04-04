# Finance Dashboard Backend

A role-based financial records management API built for the Zorvyn backend engineering assignment. The system supports multi-role access control, financial record management, and dashboard-level analytics.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Runtime | Bun |
| Framework | Express 5 |
| Database | PostgreSQL |
| ORM | Prisma 7 |
| Auth | JWT (jsonwebtoken) |
| Validation | Zod |
| Password Hashing | bcrypt |
| Rate Limiting | express-rate-limit |
| Containerization | Docker + Docker Compose |
| Testing | Vitest + Supertest |
| API Docs | Swagger UI (swagger-ui-express) |

---

## Project Structure

```
root/
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── vitest.config.ts
├── package.json
├── tests/
│   ├── setup.ts              # Global test setup and teardown
│   ├── helpers.ts            # Shared supertest instance and token helpers
│   ├── auth.test.ts          # Auth endpoint integration tests
│   ├── user.test.ts          # User management integration tests
│   ├── record.test.ts        # Record CRUD integration tests
│   └── dashboard.test.ts     # Dashboard integration tests
└── src/
    ├── config/
    │   ├── prisma/
    │   │   └── schema.prisma         # Database schema
    │   ├── generated/prisma/         # Prisma generated client (auto-generated)
    │   └── seed.ts                   # Admin seeder script
    ├── docs/
    │   └── swagger.ts                # Full OpenAPI 3.0 specification
    ├── middleware/
    │   ├── auth.middleware.ts         # JWT verification
    │   └── role.middleware.ts         # Role-based access control
    ├── routes/
    │   ├── auth.routes.ts             # Register, Login
    │   ├── user.routes.ts             # User management (Admin only)
    │   ├── record.routes.ts           # Financial records CRUD
    │   ├── dashboard.routes.ts        # Analytics & summaries
    │   └── api.ts                     # Route aggregator + rate limiting
    ├── services/
    │   ├── auth.service.ts            # Auth business logic
    │   ├── user.service.ts            # User business logic
    │   ├── record.service.ts          # Record business logic
    │   └── dashboard.service.ts       # Dashboard business logic
    ├── validators/
    │   ├── user.schema.ts             # Register/Login Zod schemas
    │   └── record.schema.ts           # Record Zod schemas
    ├── types/
    │   └── auth.types.ts              # Express Request type extensions
    ├── utils/
    │   └── generatedClient.ts         # Prisma client singleton
    ├── app.ts                         # Express app setup
    └── server.ts                      # App entry point
```

---

## Quick Start with Docker (Recommended)

No manual setup required. Docker handles PostgreSQL, migrations, seeding, and server startup automatically. Works on Linux, macOS, and Windows.

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) installed
- [Docker Compose](https://docs.docker.com/compose/install/) installed

### Run

```bash
docker compose up --build
```

Server starts at `http://localhost:3000`

Default admin credentials after seeding:

| Field | Value |
|---|---|
| Email | `admin@finance.com` |
| Password | `Admin1234` |
| Role | `ADMIN` |

### Stop

```bash
docker compose down
```

### Stop and remove database (full reset)

```bash
docker compose down -v
```

> The `-v` flag removes the postgres volume. Use this for a completely clean slate.

---

## Manual Setup (Without Docker)

### Prerequisites

- [Bun](https://bun.sh) installed
- PostgreSQL running (locally or cloud)

---

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/zorvyn-assign.git
cd zorvyn-assign
```

---

### 2. Install Dependencies

```bash
bun install
```

---

### 3. Start PostgreSQL

**Option A — Docker (run postgres only)**

```bash
docker run --name finance-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=mysecretpassword \
  -e POSTGRES_DB=financedb \
  -p 5432:5432 \
  -d postgres:latest
```

**Option B — Neon (cloud PostgreSQL)**

Create a free project at [neon.tech](https://neon.tech) and copy the connection string.

**Option C — Existing local PostgreSQL**

Use any running PostgreSQL instance and create a database manually.

---

### 4. Configure Environment Variables

```bash
cp .env.example .env
```

Open `.env` and fill in:

```env
DATABASE_URL="postgresql://postgres:mysecretpassword@localhost:5432/financedb"
JWT_SECRET="your-secret-key-here"
PORT=3000
```

---

### 5. Run Database Migrations and Generate Prisma Client

```bash
bun run db
```

This command does two things:
- Runs all Prisma migrations against your database
- Generates the Prisma client from your schema

---

### 6. Seed the Admin User

```bash
bun run seed
```

Creates the default admin account. Credentials listed above.

---

### 7. Start the Development Server

```bash
bun run dev
```

Server starts at `http://localhost:3000`

---

## Available Scripts

| Script | Command | Description |
|---|---|---|
| `db` | `bun run db` | Run migrations + generate Prisma client |
| `seed` | `bun run seed` | Seed default admin user |
| `dev` | `bun run dev` | Start development server |
| `test` | `bun run test` | Run integration test suite once |
| `test:watch` | `bun run test:watch` | Run tests in watch mode |

---

## API Documentation

Interactive Swagger UI is available at:

```
http://localhost:3000/api/v1/docs
```

Click the **Authorize** button at the top right of the Swagger UI, paste your JWT token obtained from `/login`, and all authenticated endpoints become testable directly from the browser without Postman.

---

## Testing

Integration tests run against the same PostgreSQL database using an isolated data strategy. All test data is prefixed with `TEST__` and is created before the suite runs and fully cleaned up after — leaving real data completely untouched.

This avoids the operational complexity of a second database while keeping tests deterministic and safe to run in any environment.

### Run tests

```bash
bun run test
```

### Test coverage

| File | Tests | What is covered |
|---|---|---|
| `auth.test.ts` | 10 | Register validation, login, inactive account, wrong credentials |
| `user.test.ts` | 11 | List users, get by ID, role update, status update, access control |
| `record.test.ts` | 21 | Full CRUD, filters, search, pagination, ownership enforcement |
| `dashboard.test.ts` | 11 | Summary, category breakdown, trends, recent, role-scoped data |
| **Total** | **53** | |

### Test environment note

Tests use `NODE_ENV=test` which increases rate limit thresholds to avoid false 429 failures during test runs. Tests never interfere with your development data.

---

## Rate Limiting

Rate limiting is applied globally in `routes/api.ts` using `express-rate-limit`.

| Limiter | Routes | Window | Max Requests |
|---|---|---|---|
| General | All routes | 15 minutes | 100 requests |
| Auth | `/register`, `/login` | 15 minutes | 10 requests |

When the limit is exceeded the API responds with status `429`:

```json
{
  "success": false,
  "message": "Too many requests, please try again after 15 minutes"
}
```

Response headers on every request include:
```
RateLimit-Limit: 100
RateLimit-Remaining: 97
RateLimit-Reset: <timestamp>
```

> Rate limit state is stored in memory. Restarting the server resets counts. For production, a Redis-backed store would be used instead.

---

## Roles and Permissions

| Action | VIEWER | ANALYST | ADMIN |
|---|---|---|---|
| Login / Register | ✅ | ✅ | ✅ |
| View own records | ✅ | ✅ | ✅ |
| View all records | ❌ | ❌ | ✅ |
| Create records | ❌ | ✅ | ✅ |
| Update own records | ❌ | ✅ | ✅ |
| Update any record | ❌ | ❌ | ✅ |
| Delete records (soft) | ❌ | ❌ | ✅ |
| View dashboard | ✅ | ✅ | ✅ |
| Manage users | ❌ | ❌ | ✅ |

---

## API Reference

All routes are prefixed with `/api/v1`.

Authenticated routes require the header:
```
Authorization: Bearer <your_jwt_token>
```

---

### Auth

#### Register
```
POST /api/v1/register
```

Body:
```json
{
  "name": "Ahmad",
  "email": "user@example.com",
  "password": "Password123"
}
```

Validation rules:
- `name` — minimum 3 characters
- `email` — valid email format
- `password` — minimum 8 characters, at least one uppercase letter

Response `201`:
```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "user": { "id": "...", "name": "Ahmad", "email": "...", "role": "VIEWER" },
    "token": "eyJ..."
  }
}
```

---

#### Login
```
POST /api/v1/login
```

Body:
```json
{
  "email": "user@example.com",
  "password": "Password123"
}
```

Response `200`:
```json
{
  "success": true,
  "message": "Logged in successfully",
  "data": {
    "token": "eyJ...",
    "user": { "id": "...", "name": "Ahmad", "email": "...", "role": "VIEWER" }
  }
}
```

Token is valid for 24 hours. After expiry the user must log in again.

---

### Users *(Admin only)*

#### Get All Users
```
GET /api/v1/users
```

#### Get User by ID
```
GET /api/v1/users/:id
```

#### Update User Role
```
PATCH /api/v1/users/:id/role
```

Body:
```json
{
  "role": "ANALYST"
}
```

Valid values: `VIEWER`, `ANALYST`, `ADMIN`

#### Update User Status
```
PATCH /api/v1/users/:id/status
```

Body:
```json
{
  "status": "INACTIVE"
}
```

Valid values: `ACTIVE`, `INACTIVE`

> Inactive users cannot log in. Their account is rejected at the login step before token issuance.

---

### Records

#### Create Record *(Admin, Analyst)*
```
POST /api/v1/records
```

Body:
```json
{
  "amount": 5000,
  "type": "INCOME",
  "category": "Salary",
  "date": "2025-01-15",
  "description": "January salary",
  "currency": "INR"
}
```

- `type` — `INCOME` or `EXPENSE` (required)
- `amount` — must be a positive number (required)
- `category` — any string label (required)
- `date` — ISO date string, defaults to current date if omitted
- `description` — optional notes
- `currency` — defaults to `INR`

---

#### Get All Records *(All roles)*
```
GET /api/v1/records
```

Query parameters (all optional):

| Param | Type | Description | Example |
|---|---|---|---|
| `type` | string | Filter by type | `?type=INCOME` |
| `category` | string | Filter by exact category | `?category=Salary` |
| `search` | string | Search in category and description | `?search=salary` |
| `from` | date | Records from this date | `?from=2025-01-01` |
| `to` | date | Records up to this date | `?to=2025-01-31` |
| `page` | number | Page number, default `1` | `?page=2` |
| `limit` | number | Results per page, default `10` | `?limit=5` |

Response `200`:
```json
{
  "success": true,
  "page": 1,
  "limit": 10,
  "data": [...]
}
```

> Admin sees all users' records. Analyst and Viewer see only their own records.

---

#### Get Record by ID *(All roles)*
```
GET /api/v1/records/:id
```

> Non-admin users receive `403` if they attempt to access a record belonging to another user.

---

#### Update Record *(Admin, Analyst)*
```
PATCH /api/v1/records/:id
```

Body: any subset of record fields.

```json
{
  "amount": 6000,
  "description": "Updated salary"
}
```

> Analyst can only update their own records. Admin can update any record.

---

#### Delete Record *(Admin only)*
```
DELETE /api/v1/records/:id
```

Performs a **soft delete**. The record is marked `isDeleted: true` and will not appear in any listing, summary, or dashboard query. The data is preserved in the database for audit purposes.

---

### Dashboard *(All roles)*

All dashboard endpoints are role-aware. Admin sees platform-wide aggregated data. Analyst and Viewer see only their own data.

---

#### Summary
```
GET /api/v1/dashboard/summary
```

Response `200`:
```json
{
  "success": true,
  "data": {
    "totalIncome": 50000,
    "totalExpense": 12000,
    "netBalance": 38000
  }
}
```

---

#### Category Breakdown
```
GET /api/v1/dashboard/by-category
```

Returns totals grouped by category and type using Prisma `groupBy`.

Response `200`:
```json
{
  "success": true,
  "data": [
    { "category": "Salary", "type": "INCOME", "_sum": { "amount": 50000 } },
    { "category": "Rent",   "type": "EXPENSE", "_sum": { "amount": 12000 } }
  ]
}
```

---

#### Monthly Trends
```
GET /api/v1/dashboard/trends
```

Returns income and expense totals grouped by month in `YYYY-MM` format.

Response `200`:
```json
{
  "success": true,
  "data": {
    "2025-01": { "income": 50000, "expense": 12000 },
    "2025-02": { "income": 45000, "expense": 9000 }
  }
}
```

---

#### Recent Transactions
```
GET /api/v1/dashboard/recent?limit=5
```

Returns the last N transactions ordered by date descending. `limit` defaults to `5`.

Response `200`:
```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "amount": 5000,
      "type": "INCOME",
      "category": "Salary",
      "date": "2025-01-15T00:00:00.000Z"
    }
  ]
}
```

---

## Data Models

### User

| Field | Type | Notes |
|---|---|---|
| id | UUID | Auto-generated |
| name | String | Min 3 characters |
| email | String | Unique |
| password | String | Hashed with bcrypt (salt rounds: 10) |
| role | Enum | `VIEWER` (default), `ANALYST`, `ADMIN` |
| status | Enum | `ACTIVE` (default), `INACTIVE` |
| createdAt | DateTime | Auto-set on creation |
| updatedAt | DateTime | Auto-updated on every change |

### Record

| Field | Type | Notes |
|---|---|---|
| id | UUID | Auto-generated |
| userId | UUID | Foreign key to User |
| amount | Float | Must be positive |
| type | Enum | `INCOME` or `EXPENSE` |
| category | String | e.g. Salary, Rent, Food |
| date | DateTime | Defaults to current timestamp |
| description | String? | Optional notes field |
| currency | String | Defaults to `INR` |
| isDeleted | Boolean | Soft delete flag, default `false` |
| createdAt | DateTime | Auto-set on creation |
| updatedAt | DateTime | Auto-updated on every change |

---

## Error Response Format

All error responses follow a consistent shape:

```json
{
  "success": false,
  "message": "Human readable error message",
  "errors": {}
}
```

| Status Code | Meaning |
|---|---|
| 400 | Validation failed or bad input |
| 401 | Missing, invalid, or expired token |
| 403 | Valid token but insufficient role or ownership |
| 404 | Resource not found |
| 409 | Conflict — e.g. email already registered |
| 429 | Too many requests — rate limit exceeded |
| 500 | Internal server error |

---

## Assumptions and Design Decisions

**First user is not auto-admin.** The system requires a seeder script to create the first admin. Auto-promoting the first registered user was intentionally avoided — it is a security risk in shared or cloud environments where the first request could come from anyone.

**Soft delete only.** Records are never permanently deleted. The `isDeleted` flag preserves data integrity and provides an implicit audit trail. Hard delete was intentionally excluded from the system entirely.

**Role is baked into JWT.** When a user's role is changed in the database, they must log out and log in again to receive a new token reflecting the updated role. This is standard and expected JWT behaviour — the token is self-contained and does not query the database on every request.

**Admin sees all records, others see only their own.** This data isolation is enforced at the service layer inside each database query, not only at the middleware level. This ensures the constraint is consistently applied across all record and dashboard endpoints regardless of how they are reached.

**PATCH update does not re-validate body with Zod.** The update endpoint passes `req.body` directly to Prisma. This is a known and intentional simplification. A production system would apply a partial Zod schema to prevent invalid field injection.

**No refresh tokens.** Tokens expire after 24 hours and the user must log in again. Refresh token rotation was excluded as out of scope for this assignment.

**Currency is stored per record with no conversion.** Each record stores its own currency field defaulting to `INR`. Dashboard aggregations sum amounts directly without conversion. Totals are only meaningful when all records share the same currency — a known and documented simplification.

**Rate limiting uses in-memory store.** The `express-rate-limit` package defaults to in-memory state. Rate limit counters reset on server restart and are not shared across multiple instances. A Redis-backed store would be required for a production multi-instance deployment.

**Docker Compose runs migrations and seeding on every startup.** `prisma migrate deploy` is idempotent — it only applies migrations that have not yet run. The seed script uses `upsert` so it is also safe to run multiple times without creating duplicate data. This makes the compose startup reliably repeatable.

**Tests run against the same database using prefixed isolation.** All test data uses a `TEST__` prefix and is fully cleaned up after each test suite. This avoids the operational overhead of a separate test database while keeping tests deterministic. In a production CI environment, a dedicated test database would be provisioned per pipeline run.

**Swagger specification is defined in a single dedicated file.** The OpenAPI spec lives in `src/docs/swagger.ts` rather than inline JSDoc comments in route files. This keeps route files clean and readable, consistent with the overall separation of concerns in the codebase.