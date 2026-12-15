ALTER TABLE erp_members DROP CONSTRAINT erp_members_role_check;
ALTER TABLE erp_members ADD CONSTRAINT erp_members_role_check CHECK(role IN ('owner','sales','finance','support'));
CREATE TABLE erp_customers (
 id uuid PRIMARY KEY, name text NOT NULL, person_type text NOT NULL CHECK(person_type IN ('individual','company')),
 document text UNIQUE, phone text NOT NULL, email text NOT NULL DEFAULT '',
 address jsonb NOT NULL DEFAULT '{}', note text NOT NULL DEFAULT '',
 created_by text NOT NULL REFERENCES "user"(id), revision integer NOT NULL DEFAULT 1,
 archived boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE erp_operations ADD COLUMN customer_id uuid REFERENCES erp_customers(id);
ALTER TABLE erp_operations ADD COLUMN customer_snapshot jsonb;
CREATE INDEX erp_customer_creator ON erp_customers(created_by);
CREATE INDEX erp_operation_customer ON erp_operations(customer_id);
CREATE TABLE erp_invitations (
 id uuid PRIMARY KEY, email text NOT NULL, name text NOT NULL,
 role text NOT NULL CHECK(role IN ('owner','sales','finance','support')),
 status text NOT NULL CHECK(status IN ('pending','ready','accepted','revoked')),
 token_hash text UNIQUE, expires_at timestamptz,
 requested_by text NOT NULL REFERENCES "user"(id), approved_by text REFERENCES "user"(id),
 created_at timestamptz NOT NULL DEFAULT now(),accepted_at timestamptz
);
CREATE UNIQUE INDEX erp_pending_invite_email ON erp_invitations(lower(email)) WHERE status IN ('pending','ready');
CREATE INDEX erp_invitation_date ON erp_invitations(created_at);
CREATE TABLE erp_activation_limits (
 key text PRIMARY KEY, count integer NOT NULL, window_start timestamptz NOT NULL DEFAULT now()
);
