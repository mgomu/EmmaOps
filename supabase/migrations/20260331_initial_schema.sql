-- EmmaOps: Laundry Order & Cost Intelligence System
-- Initial schema

-- Customers (for B2B and subscription identity)
CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  business_unit text NOT NULL CHECK (business_unit IN ('b2b', 'subscription')),
  phone text,
  address text,
  created_at timestamptz DEFAULT now()
);

-- Machines (washers and dryers)
CREATE TABLE machines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('washer', 'dryer')),
  maintenance_threshold int DEFAULT 500,
  created_at timestamptz DEFAULT now()
);

-- Orders
CREATE TABLE orders (
  id serial PRIMARY KEY,
  customer_id uuid REFERENCES customers(id),
  customer_name text NOT NULL,
  kg_amount decimal NOT NULL,
  price decimal NOT NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('efectivo', 'tarjeta', 'transferencia')),
  business_unit text NOT NULL CHECK (business_unit IN ('walkin', 'b2b', 'subscription')),
  delivery_method text NOT NULL DEFAULT 'pickup' CHECK (delivery_method IN ('pickup', 'delivery')),
  address text,
  observations text,
  status text NOT NULL DEFAULT 'recibido' CHECK (status IN ('recibido', 'lavando', 'secando', 'doblado', 'listo', 'finalizado')),
  created_at timestamptz DEFAULT now()
);

-- Stage transitions (the core measurement data)
CREATE TABLE order_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id int NOT NULL REFERENCES orders(id),
  stage text NOT NULL CHECK (stage IN ('recibido', 'lavando', 'secando', 'doblado', 'listo', 'finalizado')),
  machine_id uuid REFERENCES machines(id),
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz
);

-- Machine cycles: derived view
CREATE VIEW machine_cycles AS
  SELECT id, machine_id, order_id, started_at, ended_at
  FROM order_stages
  WHERE machine_id IS NOT NULL;

-- Indexes for performance
CREATE INDEX idx_orders_status ON orders(status) WHERE status != 'finalizado';
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_order_stages_order_id ON order_stages(order_id);
CREATE INDEX idx_order_stages_ended_at ON order_stages(ended_at) WHERE ended_at IS NULL;
CREATE INDEX idx_order_stages_machine_id ON order_stages(machine_id) WHERE machine_id IS NOT NULL;

-- Enable RLS
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_stages ENABLE ROW LEVEL SECURITY;

-- Permissive policies (internal tool, anon key access)
CREATE POLICY "Allow all for anon" ON customers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON machines FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON orders FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON order_stages FOR ALL USING (true) WITH CHECK (true);

-- Enable Realtime for orders and order_stages
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE order_stages;

-- Atomic stage transition function
CREATE OR REPLACE FUNCTION advance_stage(
  p_order_id int,
  p_target_stage text,
  p_machine_id uuid DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
  v_current_stage text;
  v_rows_updated int;
BEGIN
  -- Close the current open stage (guard: WHERE ended_at IS NULL)
  UPDATE order_stages
  SET ended_at = now()
  WHERE order_id = p_order_id
    AND ended_at IS NULL
  RETURNING stage INTO v_current_stage;

  GET DIAGNOSTICS v_rows_updated = ROW_COUNT;

  -- If no open stage found, the order was already advanced (concurrent tap)
  IF v_rows_updated = 0 THEN
    RAISE EXCEPTION 'No open stage found for order %. Already advanced?', p_order_id;
  END IF;

  -- Create the new stage
  INSERT INTO order_stages (order_id, stage, machine_id, started_at)
  VALUES (p_order_id, p_target_stage, p_machine_id, now());

  -- Update the denormalized status on the order
  UPDATE orders
  SET status = p_target_stage
  WHERE id = p_order_id;

  RETURN json_build_object(
    'success', true,
    'from_stage', v_current_stage,
    'to_stage', p_target_stage
  );
END;
$$;
