# ProductPaidApp

## Project status

The initial codebase was generated for both the backend and frontend. This first commit contains the starter code and project configuration; no product-specific payment or ordering flow has been implemented yet.

## Technology stack

- **Backend:** NestJS and TypeScript.
- **Frontend:** React, TypeScript, and Vite.

## Initial commit

The backend and frontend starter code was pushed in the first commit, `f34448c` (`first commit, NestJs and React code base`).

## Database design

After creating the application base, a preliminary relational database model was designed for customers, products, categories, orders, deliveries, and payments. The model currently represents one category per product, one delivery per order, and allows multiple payment attempts per order. This is a design proposal and has not yet been implemented in the applications.

```mermaid
erDiagram
    direction TB

    CUSTOMER {
        UUID id PK
        VARCHAR email UK
        VARCHAR phone_number
    }

    PRODUCT {
        UUID id PK
        UUID category_id FK
        VARCHAR name
        VARCHAR brand
        TEXT description
        VARCHAR image_url
        BIGINT unit_price_cop
        INTEGER stock_quantity
        BOOLEAN is_active
    }

    CATEGORY {
        UUID id PK
        VARCHAR name
        VARCHAR code UK
    }

    ORDERS {
        UUID id PK
        UUID customer_id FK
        VARCHAR order_number UK
        VARCHAR status
        BIGINT items_subtotal
        BIGINT base_fee_cop
        BIGINT delivery_fee_cop
        BIGINT total_amount_cop
        TIMESTAMP created_at
    }

    ORDER_ITEM {
        UUID id PK
        UUID order_id FK
        UUID product_id FK
        INTEGER quantity
        BIGINT unit_price_at_purchase_cop
        BIGINT total_price_cop
        TIMESTAMP created_at
    }

    DELIVERY {
        UUID id PK
        UUID order_id FK, UK
        VARCHAR country
        VARCHAR city
        VARCHAR department
        VARCHAR locality
        VARCHAR address
        VARCHAR postal_code
        VARCHAR unit_details
        VARCHAR customer_full_name
        VARCHAR customer_phone
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    PAYMENT {
        UUID id PK
        UUID order_id FK
        VARCHAR transaction_number UK
        VARCHAR external_transaction_number UK
        VARCHAR status
        VARCHAR payment_method_type
        VARCHAR card_brand
        VARCHAR card_last_digits
        BIGINT amount_cop
        VARCHAR provider_status_message
        TIMESTAMP created_at
        TIMESTAMP updated_at
        TIMESTAMP approved_at
    }

    CUSTOMER ||--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEM : contains
    PRODUCT ||--o{ ORDER_ITEM : purchased_as
    CATEGORY ||--o{ PRODUCT : categorizes
    ORDERS ||--|| DELIVERY : has
    ORDERS ||--o{ PAYMENT : has_attempts
```

The planned pricing rules are a base fee of COP 5,000 per order and a delivery fee based on destination: COP 8,000 within Bogotá, COP 15,000 for another city in Colombia, and COP 40,000 for an international destination.
