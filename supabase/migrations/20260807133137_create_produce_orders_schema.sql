/*
# Create produce order management schema (single-tenant, no auth)

1. New Tables
- products: catalog of fruits/vegetables the seller offers.
  - id (uuid, primary key)
  - name (text, not null) - product name
  - unit (text, not null) - unit of measure e.g. kg or piece
  - default_price (numeric, not null default 0) - default price per unit
  - category (text) - optional category e.g. fruit, vegetable
  - created_at (timestamptz)
- orders: a customer order.
  - id (uuid, primary key)
  - customer_name (text, not null) - full name
  - payment_method (text, not null) - bit, paybox, or cash
  - total (numeric, not null default 0) - computed order total
  - arrived (boolean, not null default false) - whether order arrived
  - paid (boolean, not null default false) - whether order was paid
  - notes (text) - optional notes
  - created_at (timestamptz)
- order_items: line items belonging to an order.
  - id (uuid, primary key)
  - order_id (uuid, not null, references orders, cascade delete)
  - product_id (uuid, references products, nullable) - null for one-time items
  - name (text, not null) - item name (copied from product or entered for one-time)
  - quantity (numeric, not null default 1)
  - unit_price (numeric, not null default 0) - price per unit
  - line_total (numeric, not null default 0) - quantity times unit_price
  - is_one_time (boolean, not null default false) - true for ad-hoc items like discounts
  - created_at (timestamptz)
2. Security
- Enable RLS on all three tables.
- Single-tenant app with no sign-in: allow anon + authenticated full CRUD.
3. Notes
- order_items.product_id is nullable to support one-time/ad-hoc items (e.g. discount).
- order_items.line_total is stored for historical accuracy even if product price changes.
- orders.total is stored as the sum of line totals at creation/edit time.
*/

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  unit text NOT NULL DEFAULT 'יחידה',
  default_price numeric(10,2) NOT NULL DEFAULT 0,
  category text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_products" ON products;
CREATE POLICY "anon_select_products" ON products FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_products" ON products;
CREATE POLICY "anon_insert_products" ON products FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_products" ON products;
CREATE POLICY "anon_update_products" ON products FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_products" ON products;
CREATE POLICY "anon_delete_products" ON products FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  payment_method text NOT NULL DEFAULT 'cash',
  total numeric(10,2) NOT NULL DEFAULT 0,
  arrived boolean NOT NULL DEFAULT false,
  paid boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_orders" ON orders;
CREATE POLICY "anon_select_orders" ON orders FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_orders" ON orders;
CREATE POLICY "anon_insert_orders" ON orders FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_orders" ON orders;
CREATE POLICY "anon_update_orders" ON orders FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_orders" ON orders;
CREATE POLICY "anon_delete_orders" ON orders FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  name text NOT NULL,
  quantity numeric(10,2) NOT NULL DEFAULT 1,
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  line_total numeric(10,2) NOT NULL DEFAULT 0,
  is_one_time boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_order_items" ON order_items;
CREATE POLICY "anon_select_order_items" ON order_items FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_order_items" ON order_items;
CREATE POLICY "anon_insert_order_items" ON order_items FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_order_items" ON order_items;
CREATE POLICY "anon_update_order_items" ON order_items FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_order_items" ON order_items;
CREATE POLICY "anon_delete_order_items" ON order_items FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
