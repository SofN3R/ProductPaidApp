# Product Store: backend

REST API for the catalog, the orders and the card payments of the store. For the whole project (architecture, security, data model and deployment), see the [main README](../../README.md).

**Stack:** NestJS 12, TypeScript, TypeORM, PostgreSQL, Swagger and Jest.

## Run it locally

You need Node.js 24 or later, PostgreSQL and sandbox keys from the payment provider.

1. Create the database `product_paid_app_db` and run [`script_db.sql`](database/script_db.sql) and [`seed.sql`](database/seed.sql), in that order.
2. Start the API:

```bash
cp .env.example .env    # fill in the database and sandbox values
npm ci
npm run start:dev
```

The API opens on http://localhost:3000 and its docs on http://localhost:3000/docs. The same documentation is in [`openapi.json`](docs/openapi.json), ready to import into Postman.

The private key and the integrity secret belong only in `.env`, which Git ignores.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run start:dev` | Starts the API and reloads it on every change |
| `npm run build` | Compiles the API into `dist` |
| `npm run lint` | Runs oxlint |
| `npm test` | Runs the unit tests |
| `npm run test:ci` | Runs the unit tests with coverage and fails below 85% |
| `npm run test:e2e` | Runs the HTTP tests of the products API, without a database |

## Structure

```text
src/
├── product, category, order, payment    Modules with an HTTP API
├── customer, delivery, order_item       Parts of an order
└── shared                               Result type (ROP) and common value objects
```

Each module follows the hexagonal architecture: `domain` (entities and value objects), `application` (use cases, errors and ports) and `infrastructure` (controllers, repositories and external clients).
