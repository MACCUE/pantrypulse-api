# PantryPulse

PantryPulse is a full-stack food-surplus sharing platform aligned with **UN SDG 2: Zero Hunger**. It connects food donors with recipients, provides reservation and pickup workflows, and reports the environmental and meal-impact of completed pickups.

## Features

- Donor and recipient user profiles with role validation
- Create, browse, and search surplus-food listings
- Quantity-aware reservation workflow with pickup codes
- Atomic stock updates to prevent over-reserving
- Listing expiry and pickup-window validation
- Completed-pickup impact logging
- Impact dashboard for kilograms saved and meals equivalent
- Responsive React interface
- OpenAPI-ready REST endpoints and health check

## Advanced feature

**Live waste-impact dashboard:** every completed reservation automatically calculates estimated kilograms saved and meals equivalent, while the dashboard aggregates completed pickups for a real-time SDG impact view.

## Tech stack

- Backend: NestJS, TypeScript
- Database: PostgreSQL, Prisma ORM
- Frontend: React, Vite
- Validation: class-validator / class-transformer
- Testing: Vitest
- Observability: NestJS Observe

## Project structure

```text
pantrypulse-api/
├── src/
│   ├── users/
│   ├── listings/
│   ├── reservations/
│   ├── impact-logs/
│   └── prisma/
├── prisma/schema.prisma
├── test/
client/
├── src/
├── package.json
└── .env.example
```

## Local setup

### Prerequisites

- Node.js 20+
- PostgreSQL 14+

### API

```bash
cd pantrypulse-api
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```

Required environment variables:

```text
DATABASE_URL=postgresql://user:password@localhost:5432/pantrypulse
CORS_ORIGINS=http://localhost:5173
PORT=3000
```

### Frontend

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL=http://localhost:3000` in `client/.env`.

## Tests

```bash
cd pantrypulse-api
npm test
npm run build
```

## API examples

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Service health |
| GET | `/listings` | Browse listings |
| POST | `/listings` | Publish surplus food |
| POST | `/reservations` | Reserve a quantity |
| PATCH | `/reservations/:id/complete` | Complete pickup with code |
| GET | `/impact-logs/summary` | SDG impact totals |

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for production instructions and environment configuration.

## Screenshots

Add final screenshots of the dashboard, listing flow, reservation flow, and impact summary before submission.

## Live URLs
Repository: https://github.com/MACCUE/pantrypulse-api

Deployed frontend/API URLs: replace these placeholders after Azure deployment is approved.
