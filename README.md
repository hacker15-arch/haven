# Haven — Property Rental & Maintenance Platform (Built by Aditya)


A full-stack web app for managing rental properties. Tenants track maintenance requests and book shared amenities. Owners/admins oversee everything from a unified dashboard.

## Features

- **Two roles** — Tenant and Owner/Admin with role-gated UI and API
- **Maintenance tracking** — Submit requests, track status (Pending → In Progress → Completed)
- **Amenity booking** — Book shared spaces with double-booking prevention
- **Dashboards** — Real-time stats for both roles

## Demo accounts

| Email | Password | Role |
|---|---|---|
| alice@test.com | secret123 | Owner |
| bob@test.com | secret123 | Tenant |
| carol@test.com | secret123 | Tenant |

---

## Local Setup

### Prerequisites

| Tool | Version |
|---|---|
| Node.js | 24+ |
| pnpm | 9+ |
| PostgreSQL | 15+ |

Install pnpm if you don't have it:
```bash
npm install -g pnpm
```

### 1. Clone the repo

```bash
git clone https://github.com/<your-username>/haven.git
cd haven
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Create the PostgreSQL database

Create a local database (adjust the user/password to match your local Postgres setup):

```bash
createdb haven
# or via psql:
psql -U postgres -c "CREATE DATABASE haven;"
```

Then create the tables by running the included SQL schema file:

```bash
psql -U postgres -d haven -f schema.sql
```

> **Alternative:** If you prefer Drizzle to manage the schema, skip the SQL file and run `pnpm --filter @workspace/db run push` after setting up your `.env` (step 4).

### 4. Set environment variables

```bash
cp .env.example .env
```

Edit `.env`:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/haven
SESSION_SECRET=any_long_random_string_here
```

Generate a secure `SESSION_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 5. Run the development servers (no `start.bat`)

You need **two terminals** (this is what `start.bat` does, but without using it):

**Terminal 1 — API server** (port 8080):
```bat
set "NODE_ENV=development"
for /f "tokens=1,2 delims==" %%A in (.env) do (
  if /i "%%A"=="DATABASE_URL" set "DATABASE_URL=%%B"
  if /i "%%A"=="SESSION_SECRET" set "SESSION_SECRET=%%B"
)
pnpm --filter @workspace/api-server run dev
```

**Terminal 2 — Web app** (port 5173):
```bat
pnpm --filter @workspace/property-platform run dev
```

Then open **http://localhost:5173** in your browser.

> Notes:
> - The API server expects `DATABASE_URL` and `SESSION_SECRET` to be present in your `.env`.
> - If you prefer PowerShell, the equivalent is available as `start.ps1` in the repo (if present).

---

## Project Structure

```
haven/
├── artifacts/
│   ├── api-server/          # Express 5 REST API
│   │   └── src/
│   │       ├── routes/      # auth, properties, maintenance, amenities, bookings, dashboard
│   │       └── lib/         # auth (JWT), serialize (Date→string fix)
│   └── property-platform/   # React + Vite frontend
│       └── src/
│           ├── pages/       # dashboard, maintenance, amenities, bookings, users
│           └── hooks/       # use-auth (JWT storage + context)
├── lib/
│   ├── db/                  # Drizzle ORM schema + client (@workspace/db)
│   ├── api-spec/            # OpenAPI spec + Orval codegen
│   ├── api-zod/             # Generated Zod schemas
│   └── api-client-react/    # Generated React Query hooks
├── schema.sql               # Raw SQL to create all tables locally
└── .env.example             # Environment variable template
```

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, Tailwind CSS, shadcn/ui, wouter |
| State / Data | TanStack Query + Orval-generated hooks |
| API | Express 5, TypeScript |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Database | PostgreSQL + Drizzle ORM |
| Validation | Zod v4 + drizzle-zod |
| Monorepo | pnpm workspaces |

## Useful commands

```bash
# Typecheck everything
pnpm run typecheck

# Regenerate API hooks + Zod schemas from OpenAPI spec
pnpm --filter @workspace/api-spec run codegen

# Push Drizzle schema changes to the DB (dev only)
pnpm --filter @workspace/db run push
```
