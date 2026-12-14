CREATE TABLE IF NOT EXISTS erp_members (
 user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
 role text NOT NULL CHECK (role IN ('owner','sales','finance')),
 active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS erp_vehicles (
 id uuid PRIMARY KEY, slug text UNIQUE NOT NULL,
 data jsonb NOT NULL,
 price bigint NOT NULL CHECK(price > 0 AND price <= 100000000000),
 status text NOT NULL DEFAULT 'preparation' CHECK(status IN ('preparation','available','reserved','sold','returned')),
 published boolean NOT NULL DEFAULT false,
 revision integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS erp_operations (
 id uuid PRIMARY KEY, kind text NOT NULL CHECK(kind IN ('purchase','sale','expense','sale_return','purchase_return')),
 vehicle_id uuid REFERENCES erp_vehicles(id), parent_id uuid UNIQUE REFERENCES erp_operations(id),
 amount bigint NOT NULL CHECK(amount > 0 AND amount <= 100000000000),
 party text NOT NULL, category text NOT NULL DEFAULT '', occurred_on date NOT NULL,
 note text NOT NULL DEFAULT '', actor text NOT NULL REFERENCES "user"(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS erp_one_purchase ON erp_operations(vehicle_id) WHERE kind='purchase';
CREATE TABLE IF NOT EXISTS erp_entries (
 id uuid PRIMARY KEY, operation_id uuid NOT NULL REFERENCES erp_operations(id),
 direction text NOT NULL CHECK(direction IN ('in','out')),
 amount bigint NOT NULL CHECK(amount>0), due_on date NOT NULL,
 cancelled boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS erp_payments (
 id uuid PRIMARY KEY, entry_id uuid NOT NULL REFERENCES erp_entries(id),
 amount bigint NOT NULL CHECK(amount>0), paid_on date NOT NULL,
 method text NOT NULL, note text NOT NULL DEFAULT '', actor text NOT NULL REFERENCES "user"(id),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS erp_photos (
 id uuid PRIMARY KEY, vehicle_id uuid NOT NULL REFERENCES erp_vehicles(id),
 storage_key text NOT NULL, storage_url text NOT NULL, position integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS erp_audit (
 id uuid PRIMARY KEY, actor text NOT NULL REFERENCES "user"(id), action text NOT NULL,
 entity_id text NOT NULL, detail jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS erp_settings (
 id integer PRIMARY KEY CHECK(id=1), stock_min integer NOT NULL DEFAULT 3 CHECK(stock_min BETWEEN 0 AND 10000)
);
INSERT INTO erp_settings(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE INDEX IF NOT EXISTS erp_vehicle_status ON erp_vehicles(status, published);
CREATE INDEX IF NOT EXISTS erp_operation_date ON erp_operations(occurred_on);
CREATE INDEX IF NOT EXISTS erp_operation_vehicle ON erp_operations(vehicle_id);
CREATE INDEX IF NOT EXISTS erp_entry_operation ON erp_entries(operation_id);
CREATE INDEX IF NOT EXISTS erp_payment_entry ON erp_payments(entry_id);
CREATE INDEX IF NOT EXISTS erp_photo_vehicle ON erp_photos(vehicle_id,position);
ALTER TABLE erp_payments ADD COLUMN IF NOT EXISTS voided boolean NOT NULL DEFAULT false;
ALTER TABLE erp_payments ADD COLUMN IF NOT EXISTS void_reason text NOT NULL DEFAULT '';
ALTER TABLE erp_vehicles ADD COLUMN IF NOT EXISTS internal jsonb NOT NULL DEFAULT '{}';
CREATE UNIQUE INDEX IF NOT EXISTS erp_unique_plate ON erp_vehicles((internal->>'plate')) WHERE internal->>'plate' <> '';
CREATE UNIQUE INDEX IF NOT EXISTS erp_unique_vin ON erp_vehicles((internal->>'vin')) WHERE internal->>'vin' <> '';
