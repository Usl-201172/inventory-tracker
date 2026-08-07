/*
# Add warehouse, weight, phone fields

1. Modified Tables
- products: add weight_kg (numeric, nullable) - optional weight in kg per unit
- orders: add customer_phone (text, nullable) - optional customer phone number
2. New Tables
- warehouse_entries: records of inventory brought into the warehouse.
  - id (uuid, primary key)
  - product_id (uuid, references products, nullable) - linked product
  - name (text, not null) - product name (copied for history)
  - quantity (numeric, not null default 0) - how many units brought in
  - weight_kg (numeric, nullable) - total weight in kg
  - cost_per_unit (numeric, not null default 0) - purchase cost per unit
  - sell_price_per_unit (numeric, not null default 0) - sell price per unit
  - total_cost (numeric, not null default 0) - quantity * cost_per_unit
  - created_at (timestamptz)
3. Security
- Enable RLS on warehouse_entries.
- Single-tenant no-auth: allow anon + authenticated full CRUD.
4. Notes
- weight_kg on products is optional and represents weight per single unit.
- warehouse_entries.total_cost is stored for accurate expense tracking.
- sell_price_per_unit is recorded at entry time for historical accuracy.
*/

ALTER TABLE products ADD COLUMN IF NOT EXISTS weight_kg numeric(10,3);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_phone text;

CREATE TABLE IF NOT EXISTS warehouse_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  name text NOT NULL,
  quantity numeric(10,2) NOT NULL DEFAULT 0,
  weight_kg numeric(10,3),
  cost_per_unit numeric(10,2) NOT NULL DEFAULT 0,
  sell_price_per_unit numeric(10,2) NOT NULL DEFAULT 0,
  total_cost numeric(10,2) NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE warehouse_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_warehouse" ON warehouse_entries;
CREATE POLICY "anon_select_warehouse" ON warehouse_entries FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_warehouse" ON warehouse_entries;
CREATE POLICY "anon_insert_warehouse" ON warehouse_entries FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_warehouse" ON warehouse_entries;
CREATE POLICY "anon_update_warehouse" ON warehouse_entries FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_warehouse" ON warehouse_entries;
CREATE POLICY "anon_delete_warehouse" ON warehouse_entries FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_warehouse_created_at ON warehouse_entries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_warehouse_product_id ON warehouse_entries(product_id);
