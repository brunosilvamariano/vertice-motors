-- Preserve a instalação existente como uma revenda, sem copiar dados entre empresas.
BEGIN;
CREATE FUNCTION clarideias_company_id() RETURNS uuid LANGUAGE sql STABLE AS
  $$ SELECT NULLIF(current_setting('clarideias.company_id', true), '')::uuid $$;
CREATE TABLE erp_companies (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL,
 slug text NOT NULL UNIQUE, active boolean NOT NULL DEFAULT true,
 public_data jsonb NOT NULL DEFAULT '{}', created_at timestamptz(6) NOT NULL DEFAULT now()
);
INSERT INTO erp_companies(id,name,slug,public_data) VALUES
 ('00000000-0000-4000-8000-000000000001','Vértice Motors','vertice-motors',
 '{"whatsapp":"5547991597258","logoUrl":"/logo.svg","facebook":"https://www.facebook.com/","instagram":"https://www.instagram.com/","address":"Rua Visconde de Taunay, 235 — Centro, Joinville/SC · CEP 89201-908","locationName":"Shopping Mueller · Joinville","mapsUrl":"https://www.google.com/maps/search/?api=1&query=Shopping+Mueller+Joinville"}');
CREATE TABLE erp_company_domains (
 hostname text PRIMARY KEY, company_id uuid NOT NULL REFERENCES erp_companies(id),
 CONSTRAINT normalized_hostname CHECK(hostname=lower(hostname) AND hostname !~ '[/:[:space:]]')
);
INSERT INTO erp_company_domains(hostname,company_id) VALUES
 ('localhost','00000000-0000-4000-8000-000000000001'),
 ('127.0.0.1','00000000-0000-4000-8000-000000000001'),
 ('verticemotors-alpha.vercel.app','00000000-0000-4000-8000-000000000001');

DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['erp_customers','erp_entries','erp_operations','erp_payments','erp_photos','erp_settings','erp_vehicles','erp_audit','erp_members','erp_invitations'] LOOP
  EXECUTE format('ALTER TABLE %I ADD COLUMN company_id uuid REFERENCES erp_companies(id)',t);
  EXECUTE format('UPDATE %I SET company_id=%L::uuid',t,'00000000-0000-4000-8000-000000000001');
  IF t <> 'erp_members' THEN
   EXECUTE format('ALTER TABLE %I ALTER COLUMN company_id SET DEFAULT clarideias_company_id()',t);
  END IF;
  IF t NOT IN ('erp_audit','erp_members','erp_invitations') THEN
   EXECUTE format('ALTER TABLE %I ALTER COLUMN company_id SET NOT NULL',t);
  END IF;
  EXECUTE format('CREATE INDEX %I ON %I(company_id)',t||'_company_idx',t);
 END LOOP;
END $$;
UPDATE erp_members SET company_id=NULL WHERE role='support';
UPDATE erp_invitations SET company_id=NULL WHERE role='support';
UPDATE erp_audit SET company_id=NULL WHERE actor IN (SELECT user_id FROM erp_members WHERE role='support');
ALTER TABLE erp_members ADD CONSTRAINT member_company_scope CHECK((role='support' AND company_id IS NULL) OR (role<>'support' AND company_id IS NOT NULL));
ALTER TABLE erp_invitations ADD CONSTRAINT invitation_company_scope CHECK((role='support' AND company_id IS NULL) OR (role<>'support' AND company_id IS NOT NULL));

DROP INDEX erp_unique_plate;
DROP INDEX erp_unique_vin;
CREATE UNIQUE INDEX erp_unique_plate ON erp_vehicles(company_id,(internal->>'plate')) WHERE (internal->>'plate')<>'';
CREATE UNIQUE INDEX erp_unique_vin ON erp_vehicles(company_id,(internal->>'vin')) WHERE (internal->>'vin')<>'';
ALTER TABLE erp_vehicles DROP CONSTRAINT IF EXISTS "erp_vehicles_slug_key";
DROP INDEX IF EXISTS "erp_vehicles_slug_key";
ALTER TABLE erp_customers DROP CONSTRAINT IF EXISTS "erp_customers_document_key";
DROP INDEX IF EXISTS "erp_customers_document_key";
CREATE UNIQUE INDEX "erp_vehicles_company_id_slug_key" ON erp_vehicles(company_id,slug);
CREATE UNIQUE INDEX "erp_customers_company_id_document_key" ON erp_customers(company_id,document);
DROP INDEX erp_pending_invite_email;
CREATE UNIQUE INDEX erp_pending_invite_email ON erp_invitations(lower(email)) WHERE status IN ('pending','ready');
ALTER TABLE erp_settings DROP CONSTRAINT erp_settings_pkey;
ALTER TABLE erp_settings ADD PRIMARY KEY(company_id,id);
ALTER TABLE erp_vehicles ADD CONSTRAINT erp_vehicles_company_id_id_key UNIQUE(company_id,id);
ALTER TABLE erp_customers ADD CONSTRAINT erp_customers_company_id_id_key UNIQUE(company_id,id);
ALTER TABLE erp_operations ADD CONSTRAINT erp_operations_company_id_id_key UNIQUE(company_id,id);
ALTER TABLE erp_entries ADD CONSTRAINT erp_entries_company_id_id_key UNIQUE(company_id,id);
ALTER TABLE erp_operations ADD CONSTRAINT operation_vehicle_same_company FOREIGN KEY(company_id,vehicle_id) REFERENCES erp_vehicles(company_id,id);
ALTER TABLE erp_operations ADD CONSTRAINT operation_customer_same_company FOREIGN KEY(company_id,customer_id) REFERENCES erp_customers(company_id,id);
ALTER TABLE erp_operations ADD CONSTRAINT operation_parent_same_company FOREIGN KEY(company_id,parent_id) REFERENCES erp_operations(company_id,id);
ALTER TABLE erp_entries ADD CONSTRAINT entry_operation_same_company FOREIGN KEY(company_id,operation_id) REFERENCES erp_operations(company_id,id);
ALTER TABLE erp_payments ADD CONSTRAINT payment_entry_same_company FOREIGN KEY(company_id,entry_id) REFERENCES erp_entries(company_id,id);
ALTER TABLE erp_photos ADD CONSTRAINT photo_vehicle_same_company FOREIGN KEY(company_id,vehicle_id) REFERENCES erp_vehicles(company_id,id);

-- Papéis sem login: escopo privado e catálogo público têm permissões distintas.
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='clarideias_tenant') THEN CREATE ROLE clarideias_tenant NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='clarideias_catalog') THEN CREATE ROLE clarideias_catalog NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN ('clarideias_tenant','clarideias_catalog') AND (rolsuper OR rolbypassrls OR rolcanlogin)) THEN RAISE EXCEPTION 'Os papéis de isolamento precisam ser restritos, sem login e sem BYPASSRLS'; END IF;
 EXECUTE format('GRANT clarideias_tenant, clarideias_catalog TO %I',current_user);
END $$;
GRANT USAGE ON SCHEMA public TO clarideias_tenant,clarideias_catalog;
GRANT EXECUTE ON FUNCTION clarideias_company_id() TO clarideias_tenant,clarideias_catalog;
GRANT SELECT,INSERT,UPDATE,DELETE ON erp_customers,erp_entries,erp_operations,erp_payments,erp_photos,erp_settings,erp_vehicles TO clarideias_tenant;
GRANT SELECT,INSERT ON erp_audit TO clarideias_tenant;
GRANT SELECT(id,name) ON "user" TO clarideias_tenant;
GRANT SELECT ON erp_members TO clarideias_tenant;
GRANT SELECT ON erp_vehicles,erp_photos TO clarideias_catalog;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['erp_customers','erp_entries','erp_operations','erp_payments','erp_photos','erp_settings','erp_vehicles','erp_audit'] LOOP
  EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('CREATE POLICY company_scope ON %I TO clarideias_tenant USING(company_id=clarideias_company_id()) WITH CHECK(company_id=clarideias_company_id())',t);
 END LOOP;
END $$;
CREATE POLICY published_catalog ON erp_vehicles FOR SELECT TO clarideias_catalog
 USING(company_id=clarideias_company_id() AND published AND status='available');
CREATE POLICY published_photos ON erp_photos FOR SELECT TO clarideias_catalog
 USING(company_id=clarideias_company_id() AND EXISTS(SELECT 1 FROM erp_vehicles v WHERE v.id=vehicle_id AND v.company_id=erp_photos.company_id));
COMMIT;
