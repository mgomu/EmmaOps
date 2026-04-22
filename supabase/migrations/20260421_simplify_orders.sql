-- Simplify order creation: add order_number, drop NOT NULL from unused fields
ALTER TABLE orders ADD COLUMN order_number text;
ALTER TABLE orders ALTER COLUMN customer_name DROP NOT NULL;
ALTER TABLE orders ALTER COLUMN kg_amount DROP NOT NULL;
ALTER TABLE orders ALTER COLUMN price DROP NOT NULL;
ALTER TABLE orders ALTER COLUMN payment_method DROP NOT NULL;
ALTER TABLE orders ALTER COLUMN delivery_method DROP NOT NULL;
