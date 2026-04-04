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

---

## Project Structure

```
src/
├── config/
│   ├── prisma/
│   │   └── schema.prisma       # Database schema
│   ├── generated/prisma/       # Prisma generated client
│   └── seed.ts                 # Admin seeder script
├── middleware/
│   ├── auth.middleware.ts       # JWT verification
│   └── role.middleware.ts       # Role-based access control
├── routes/
│   ├── auth.routes.ts           # Register, Login
│   ├── user.routes.ts           # User management (Admin)
│   ├── record.routes.ts         # Financial records CRUD
│   ├── dashboard.routes.ts      # Analytics & summaries
│   └── api.ts                   # Route aggregator
├── services/
│   ├── auth.service.ts          # Auth business logic
│   ├── user.service.ts          # User business logic
│   ├── record.service.ts        # Record business logic
│   └── dashboard.service.ts     # Dashboard business logic
├── validators/
│   ├── user.schema.ts           # Register/Login Zod schemas
│   └── record.schema.ts         # Record Zod schemas
├── types/
│   └── auth.types.ts            # Express Request type extensions
├── utils/
│   └── generatedClient.ts       # Prisma client singleton
└── server.ts                    # App entry point
```

---

## Setup Guide

### Prerequisites

- [Bun](https://bun.sh) installed
- PostgreSQL running (locally, Docker, or cloud)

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

**Option A — Docker (recommended for local setup)**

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

This creates a default admin account:

| Field | Value |
|---|---|
| Email | `admin@finance.com` |
| Password | `Admin1234` |
| Role | `ADMIN` |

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
Authorization: Bearer <token>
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
Rules: name min 3 chars, valid email, password min 8 chars with at least one uppercase letter.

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
Returns a JWT token valid for 24 hours.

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
Valid roles: `VIEWER`, `ANALYST`, `ADMIN`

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
Valid statuses: `ACTIVE`, `INACTIVE`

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
- `type`: `INCOME` or `EXPENSE`
- `date` and `description` are optional
- `currency` defaults to `INR`

#### Get All Records *(All roles)*
```
GET /api/v1/records
```
Query parameters (all optional):

| Param | Type | Example |
|---|---|---|
| `type` | `INCOME` or `EXPENSE` | `?type=INCOME` |
| `category` | string | `?category=Salary` |
| `from` | date string | `?from=2025-01-01` |
| `to` | date string | `?to=2025-01-31` |
| `page` | number | `?page=1` |
| `limit` | number | `?limit=10` |

> Admin sees all users' records. Analyst and Viewer see only their own.

#### Get Record by ID *(All roles)*
```
GET /api/v1/records/:id
```
> Non-admin users cannot access records that belong to other users.

#### Update Record *(Admin, Analyst)*
```
PATCH /api/v1/records/:id
```
Body: any subset of record fields to update.

> Analyst can only update their own records. Admin can update any.

#### Delete Record *(Admin only)*
```
DELETE /api/v1/records/:id
```
Performs a soft delete. The record remains in the database with `isDeleted: true` and will no longer appear in any listing or summary.

---

### Dashboard *(All roles)*

> All dashboard endpoints are role-aware. Admin sees platform-wide data. Analyst and Viewer see only their own data.

#### Summary
```
GET /api/v1/dashboard/summary
```
Returns total income, total expenses, and net balance.

Example response:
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

#### Category Breakdown
```
GET /api/v1/dashboard/by-category
```
Returns totals grouped by category and type.

#### Monthly Trends
```
GET /api/v1/dashboard/trends
```
Returns income and expense totals grouped by month (`YYYY-MM` format).

Example response:
```json
{
  "success": true,
  "data": {
    "2025-01": { "income": 50000, "expense": 12000 },
    "2025-02": { "income": 45000, "expense": 9000 }
  }
}
```

#### Recent Transactions
```
GET /api/v1/dashboard/recent?limit=5
```
Returns the last N transactions ordered by date descending. Defaults to 5.

---

## Data Models

### User
| Field | Type | Notes |
|---|---|---|
| id | UUID | Auto-generated |
| name | String | Min 3 chars |
| email | String | Unique |
| password | String | Hashed with bcrypt |
| role | Enum | `VIEWER`, `ANALYST`, `ADMIN` |
| status | Enum | `ACTIVE`, `INACTIVE` |
| createdAt | DateTime | Auto-set |

### Record
| Field | Type | Notes |
|---|---|---|
| id | UUID | Auto-generated |
| userId | UUID | Foreign key to User |
| amount | Float | Must be positive |
| type | Enum | `INCOME`, `EXPENSE` |
| category | String | e.g. Salary, Rent |
| date | DateTime | Defaults to now |
| description | String? | Optional |
| currency | String | Defaults to `INR` |
| isDeleted | Boolean | Soft delete flag |
| createdAt | DateTime | Auto-set |

---

## Assumptions and Design Decisions

**First user is not auto-admin.** The system requires a seeder to create the first admin. This is intentional — auto-promoting the first registered user is a security risk in shared environments.

**Soft delete only.** Records are never permanently deleted. The `isDeleted` flag preserves data integrity and audit history. Hard delete was intentionally excluded.

**Role is baked into JWT.** When a user's role is changed in the database, they must log out and log in again to receive a new token reflecting the updated role. This is standard JWT behaviour.

**Admin sees all records, others see their own.** This data isolation is enforced at the service layer, not just in middleware, so it applies consistently across all record and dashboard endpoints.

**PATCH update does not re-validate body.** The update endpoint currently passes `req.body` directly to Prisma. This is a known simplification. A production system would apply a partial Zod schema for update validation.

**No refresh tokens.** Tokens expire after 24 hours and the user must log in again. Refresh token rotation was excluded as out of scope for this assignment.

**Currency stored per record.** Each record stores its own currency field (default `INR`). Dashboard aggregations do not perform currency conversion and assume all records share the same currency for meaningful totals.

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

| Status | Meaning |
|---|---|
| 400 | Validation failed or bad input |
| 401 | Missing or invalid token |
| 403 | Valid token but insufficient role |
| 404 | Resource not found |
| 409 | Conflict (e.g. email already registered) |
| 500 | Internal server error |