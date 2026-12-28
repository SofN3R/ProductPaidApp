-- CREATE DATABASE product_paid_app_db;
-- DROP DATABASE IF EXISTS product_paid_app_db;

-- Create CUSTOMER table
  CREATE TABLE CUSTOMER (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) UNIQUE NOT NULL,
      phone_number VARCHAR(20)
  );

  -- Create CATEGORY table
  CREATE TABLE CATEGORY (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(255) NOT NULL,
      code VARCHAR(50) UNIQUE NOT NULL
  );

  -- Create PRODUCT table
  CREATE TABLE PRODUCT (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      category_id UUID NOT NULL,
      name VARCHAR(255) NOT NULL,
      brand VARCHAR(100) NOT NULL,
      description TEXT NOT NULL,
      image_url VARCHAR(255) NOT NULL,
      unit_price_cop BIGINT NOT NULL,
      stock_quantity INTEGER NOT NULL,
      is_active BOOLEAN NOT NULL,
      FOREIGN KEY (category_id) REFERENCES CATEGORY(id)
  );

  -- Create ORDERS table
  CREATE TABLE ORDERS (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      customer_id UUID NOT NULL,
      order_number VARCHAR(50) UNIQUE NOT NULL,
      status VARCHAR(50) NOT NULL,
      items_subtotal_cop BIGINT NOT NULL,
      base_fee_cop BIGINT NOT NULL,
      delivery_fee_cop BIGINT NOT NULL,
      total_amount_cop BIGINT NOT NULL,
      created_at TIMESTAMP NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES CUSTOMER(id)
  );

  -- Create ORDER_ITEM table
  CREATE TABLE ORDER_ITEM (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id UUID NOT NULL,
      product_id UUID NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price_at_purchase_cop BIGINT NOT NULL,
      total_price_cop BIGINT NOT NULL,
      created_at TIMESTAMP NOT NULL,
      FOREIGN KEY (order_id) REFERENCES ORDERS(id),
      FOREIGN KEY (product_id) REFERENCES PRODUCT(id)
  );

  -- Create DELIVERY table
  CREATE TABLE DELIVERY (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id UUID UNIQUE NOT NULL,
      country VARCHAR(100) NOT NULL,
      city VARCHAR(100) NOT NULL,
      department VARCHAR(100),
      locality VARCHAR(100),
      address VARCHAR(255) NOT NULL,
      postal_code VARCHAR(20),
      unit_details VARCHAR(255),
      customer_full_name VARCHAR(255) NOT NULL,
      customer_phone VARCHAR(20) NOT NULL,
      created_at TIMESTAMP NOT NULL,
      updated_at TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES ORDERS(id)
  );

  -- Create PAYMENT table
  CREATE TABLE PAYMENT (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id UUID NOT NULL,
      transaction_number VARCHAR(100) UNIQUE NOT NULL,
      external_transaction_number VARCHAR(100) UNIQUE,
      status VARCHAR(50) NOT NULL,
      payment_method_type VARCHAR(50) NOT NULL,
      card_brand VARCHAR(50),
      card_last_digits VARCHAR(4),
	  installments INTEGER NOT NULL DEFAULT 1 CHECK (installments > 0),
      amount_cop BIGINT NOT NULL,
      provider_status_message VARCHAR(255),
      created_at TIMESTAMP NOT NULL,
      updated_at TIMESTAMP,
      approved_at TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES ORDERS(id)
  );

	ALTER TABLE product
	  ADD CONSTRAINT product_unit_price_cop_non_negative CHECK (unit_price_cop >= 0),
	  ADD CONSTRAINT product_stock_quantity_non_negative CHECK (stock_quantity >= 0);
	
	ALTER TABLE orders
	  ADD CONSTRAINT orders_amounts_non_negative CHECK (
	    items_subtotal_cop >= 0 AND
	    base_fee_cop >= 0 AND
	    delivery_fee_cop >= 0 AND
	    total_amount_cop >= 0
	  ),
	  ADD CONSTRAINT orders_total_matches_amounts CHECK (
	    total_amount_cop = items_subtotal_cop + base_fee_cop + delivery_fee_cop
	  );
	
	ALTER TABLE order_item
	  ADD CONSTRAINT order_item_quantity_positive CHECK (quantity > 0),
	  ADD CONSTRAINT order_item_prices_non_negative CHECK (
	    unit_price_at_purchase_cop >= 0 AND total_price_cop >= 0
	  );
