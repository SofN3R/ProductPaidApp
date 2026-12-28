# ProductPaidApp

A small store where a customer picks a product, pays for it with a credit card and gets the result, with the stock always up to date. It is a single-page React app and a NestJS API, deployed on AWS and connected to the **sandbox** of a payment provider: no real money is involved.

| | |
| --- | --- |
| **Live app** | https://d33xmvv2s9i401.cloudfront.net |
| **API docs (Swagger UI)** | https://d33xmvv2s9i401.cloudfront.net/api/docs |
| **OpenAPI collection** | [`openapi.json`](Backend/product-paid-app/docs/openapi.json), ready to import into Postman or Insomnia |

**Contents:** [Stack](#stack) · [How a purchase works](#how-a-purchase-works) · [Backend](#backend-architecture) · [Frontend](#frontend-architecture) · [Design decisions](#key-design-decisions) · [Security](#security-owasp-top-10) · [API](#api) · [Data model](#data-model) · [Run it locally](#run-it-locally) · [Tests](#tests) · [Deployment](#deployment) · [Limitations](#known-limitations-and-next-steps)

## Stack

- **Backend:** NestJS 12, TypeScript, TypeORM, PostgreSQL, Jest.
- **Frontend:** React 19, TypeScript, Vite, Redux Toolkit, Jest and Testing Library.
- **Infrastructure:** AWS CloudFront, S3, EC2, RDS and Systems Manager. GitHub Actions for backend CI.

## How a purchase works

Product page → card and delivery details → summary → final status → product page with the updated stock.

```mermaid
sequenceDiagram
    actor C as Customer
    participant F as Frontend
    participant B as Backend
    participant P as Payment provider

    C->>F: Card and delivery details
    F->>B: Get the encryption key
    F->>F: Encrypt the card
    F->>P: Send the encrypted card
    P-->>F: Card token
    F->>B: Create the order
    B-->>F: PENDING order with its amounts
    C->>F: Accept the contracts and pay
    F->>B: Pay with the card token
    B->>B: Reserve stock, save PENDING payment
    B->>P: Signed charge
    loop Until the status is final
        F->>B: Get the payment
        B->>P: Check the transaction
    end
    B->>B: Approved: order PAID. Failed: stock returned
    F-->>C: Result
```

The full card number and the CVC never reach our backend.

## Backend architecture

### Hexagonal architecture (ports and adapters)

Each module (`product`, `category`, `order`, `payment`) has the same three layers, and dependencies point inwards:

```text
src/payment/
├── domain/           Entities and value objects. No framework code.
├── application/      Use cases, typed errors and ports (interfaces).
└── infrastructure/   Adapters: HTTP controller, PostgreSQL repository,
                      payment provider client, scheduled job.
```

Use cases depend on ports such as `PaymentGatewayPort` or `PaymentRepositoryPort`, and Nest injects the adapter. Changing the payment provider means writing one new adapter, and use cases are tested without a database or a network.

### Railway Oriented Programming (ROP)

Expected failures are values, not exceptions. A use case returns a [`Result`](Backend/product-paid-app/src/shared/application/result.ts), and `andThenAsync` runs the next step only if the previous one succeeded:

```ts
return andThenAsync(this.validate(orderId, body), async (request) =>
  andThenAsync(await this.start(request), (started) => this.charge(request, started)),
);
```

The possible errors are part of the return type, and the controller is the only place that turns them into HTTP status codes.

## Frontend architecture

The code is grouped by feature (`products`, `categories`, `checkout`, `transaction`), with common pieces in `shared` and the store in `app`.

State follows the **Flux** one-way flow, implemented with **Redux Toolkit**:

```text
View ──dispatch──▶ Action ──▶ Reducer (slice) ──▶ Store ──selector──▶ View
```

There is one slice per feature. Reducers are pure, components never change the state directly, and API calls stay outside the reducers.

### Recovering from a page refresh

A refresh does not lose the purchase, and it can never cause a second charge:

1. The progress (product, quantity, delivery details and the order and payment ids) is kept in `localStorage` for 30 minutes since the last change.
2. When the page loads again, every saved field is validated. Damaged or expired data is deleted.
3. If there was an order, the app asks the backend for its real status (`GET /orders/:id`) before showing a step. **The backend decides, not the browser.**
4. If a payment exists, the customer goes back to its result. If not, they continue where they were and enter the card again.

Card data and card tokens are never saved. The delivery details are removed as soon as the payment is approved.

## Key design decisions

| Decision | Why |
| --- | --- |
| **The server calculates every amount.** | The client sends only product ids and quantities, so prices cannot be tampered with. |
| **Stock is reserved when the payment starts** and returned if it fails. | Two customers cannot buy the last unit. The check and the subtraction are a single `UPDATE`. |
| **One order, many payment attempts.** | After a declined card the order stays `PENDING` and the customer can retry. Each attempt has its own reference. |
| **The order row is locked when a payment starts.** | A double click finds the first payment and gets a `409` instead of charging twice. |
| **An uncertain charge stays `PENDING`.** | A timeout does not prove that the charge failed, so the provider is asked before deciding. |
| **Polling plus a reconciliation job every 60 seconds**, instead of a webhook. | The sandbox account is shared, so its webhook settings must not change. The job settles payments even if the customer closes the page. |
| **Prices are copied into each order item.** | A later price change does not alter past orders. |
| **Money is stored as whole pesos.** | No rounding errors. Amounts are converted to cents only for the provider. |

## Security (OWASP Top 10)

| Risk | What was done |
| --- | --- |
| **Broken access control** | Orders and payments use random UUIDs, and the order status returns no personal data. The database and the S3 bucket are private. The API server only accepts traffic from CloudFront and has no SSH port. |
| **Security misconfiguration** | Security headers with Helmet and CloudFront. CORS only allows known origins. The app does not start if a payment setting is missing. |
| **Supply chain failures** | Lockfiles with `npm ci`. `npm audit` reports 0 known vulnerabilities in production dependencies (December 2026). |
| **Cryptographic failures** | The card is encrypted in the browser (JWE, RSA-OAEP-256 and A256GCM) and exchanged for a token. HTTPS for customers, verified TLS to the database, encrypted storage. |
| **Injection** | Queries are parameterized by TypeORM, input is validated in the use cases, and React escapes what it renders. |
| **Insecure design** | Server-side prices, row locks against double payments, stock reservation, and database constraints as the last barrier. |
| **Integrity failures** | Each charge carries a SHA-256 signature created on the server. Data read from `localStorage` is never trusted. |
| **Logging failures** | Errors and traces go to an observability service. Tokenization errors drop the original error, so card data cannot leak through them. |
| **Exceptional conditions** | Typed errors with stable codes and no internal details, a time limit on provider calls, and transactions that roll back completely. |

**Secrets:** the private key and the integrity secret exist only on the server, in AWS Parameter Store (encrypted) or in a local `.env` that Git ignores. The frontend only receives public values.

**Authentication** is not included: the store works as a guest checkout.

## API

Full request and response schemas are in [Swagger UI](https://d33xmvv2s9i401.cloudfront.net/api/docs) and in [`openapi.json`](Backend/product-paid-app/docs/openapi.json).

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/products` | List the products with their stock |
| `GET` | `/products/:id` | Get a product |
| `GET` | `/categories` | List the categories |
| `POST` | `/orders` | Create a `PENDING` order with its customer and delivery |
| `GET` | `/orders/:id` | Order status and latest payment |
| `POST` | `/orders/:orderId/payments` | Pay an order |
| `GET` | `/payments/:id` | Payment status, refreshed with the provider |
| `GET` | `/payments/acceptance-contracts` | Contracts the customer must accept |
| `GET` | `/payments/tokenization-key` | Public key that encrypts the card |

- **Order statuses:** `PENDING`, `PAID`.
- **Payment statuses:** `PENDING`, `APPROVED`, `DECLINED`, `VOIDED`, `ERROR`.

In the deployed app, every path starts with `/api`.

## Data model

A product has one category, an order has one delivery, and an order can have several payment attempts. The schema is in [`script_db.sql`](Backend/product-paid-app/database/script_db.sql) and the sample products in [`seed.sql`](Backend/product-paid-app/database/seed.sql).

```mermaid
erDiagram
	direction TB
	CUSTOMER {
		UUID id PK ""  
		VARCHAR email UK ""
        VARCHAR phone_number ""  
	}

	PRODUCT {
		UUID id PK "DEFAULT gen_random_uuid()"
		UUID category_id FK
		VARCHAR name "NOT NULL"
		VARCHAR brand "NOT NULL"
		TEXT description "NOT NULL"
		VARCHAR image_url "NOT NULL"
		BIGINT unit_price_cop "NOT NULL"
		INTEGER stock_quantity "NOT NULL"
		BOOLEAN is_active "NOT NULL"
	}

	CATEGORY {
		UUID id PK ""  
		VARCHAR name  ""  
		VARCHAR code UK ""   
	}

	ORDERS {
		UUID id PK "DEFAULT gen_random_uuid()"
		UUID customer_id FK
		VARCHAR order_number UK
		VARCHAR status
		BIGINT items_subtotal_cop
		BIGINT base_fee_cop
		BIGINT delivery_fee_cop
		BIGINT total_amount_cop
		TIMESTAMP created_at
	}

	ORDER_ITEM {
		UUID id PK ""  
		UUID order_id FK ""  
		UUID product_id FK ""  
		INTEGER quantity  ""  
		BIGINT unit_price_at_purchase_cop  ""  
		BIGINT total_price_cop  ""   
		TIMESTAMP created_at  ""  
	}

	DELIVERY {
		UUID id PK ""  
		UUID order_id FK,UK ""  
		VARCHAR country ""  
		VARCHAR city  ""  
		VARCHAR department  ""  
		VARCHAR locality  ""  
		VARCHAR address  ""  
		VARCHAR postal_code  ""  
		VARCHAR unit_details  ""  
		VARCHAR customer_full_name  ""  
		VARCHAR customer_phone  ""  
		TIMESTAMP created_at  ""  
		TIMESTAMP updated_at  ""  
	}

	PAYMENT {
		UUID id PK "DEFAULT gen_random_uuid()"
		UUID order_id FK
		VARCHAR transaction_number UK
		VARCHAR external_transaction_number UK "NULLABLE"
		VARCHAR status
		VARCHAR payment_method_type
		VARCHAR card_brand
		VARCHAR card_last_digits
		INTEGER installments "DEFAULT 1; CHECK > 0"
		BIGINT amount_cop
		VARCHAR provider_status_message
		TIMESTAMP created_at
		TIMESTAMP updated_at
		TIMESTAMP approved_at
	}


	CUSTOMER||--o{ORDERS:"places"
	ORDERS||--|{ORDER_ITEM:"contains"
	PRODUCT||--o{ORDER_ITEM:"purchased_as"
    CATEGORY ||--o{ PRODUCT : categorizes 
	ORDERS||--||DELIVERY:"has"
	ORDERS||--o{PAYMENT:"has_attempts"
```

**Pricing (COP):** a base fee of 5,000 per order, plus delivery: 8,000 in Bogotá, 15,000 in the rest of Colombia and 40,000 abroad.

## Run it locally

You need Node.js 24 or later, PostgreSQL and sandbox keys from the payment provider.

**1. Database.** Create `product_paid_app_db`, then run `script_db.sql` and `seed.sql` from `Backend/product-paid-app/database`, in that order.

**2. Backend**, on http://localhost:3000 with its docs at http://localhost:3000/docs:

```bash
cd Backend/product-paid-app
cp .env.example .env    # fill in the database and sandbox values
npm ci
npm run start:dev
```

**3. Frontend**, on http://localhost:5173:

```bash
cd Frontend/product-paid-front
cp .env.example .env.local    # provider URL and public key only
npm ci
npm run dev
```

In development, Vite forwards `/api` to the backend.

## Tests

Run `npm run test:ci` in each project. Both fail if any metric drops below 85%.

| | Tests | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- | --- |
| **Backend** | 156 | 96.88% | 89.01% | 98.68% | 98.21% |
| **Frontend** | 168 | 98.85% | 95.38% | 99.46% | 99.81% |

GitHub Actions builds and tests the backend on every push and pull request to `develop`, and publishes its coverage in the run summary. Bootstrap, module wiring and ORM entities are excluded from the backend figures.

## Deployment

```mermaid
flowchart LR
    U([Customer]) -->|HTTPS| CF[CloudFront]
    CF -->|"/*"| S3[(S3<br/>React app)]
    CF -->|"/api/*"| EC2[EC2<br/>NestJS API]
    EC2 -->|TLS| RDS[(RDS<br/>PostgreSQL)]
    EC2 -->|HTTPS| P[Payment provider]
    SSM[Parameter Store<br/>secrets] -.-> EC2
```

One CloudFront domain serves the app and the API, so the browser needs no CORS in production. The server is managed through Session Manager, and the API connects to the database with a limited user.

## Known limitations and next steps

- Traffic between CloudFront and the API server is HTTP, restricted to CloudFront by a security group. The next step is a domain with its own certificate.
- There is no rate limiting yet. It would come first with real traffic, on order and payment creation.
- The API runs on a single server and is deployed by hand. Next: a load balancer, automatic deployment and frontend CI.
- With an account of our own, a signed webhook would confirm payments faster, keeping the reconciliation job as a backup.
