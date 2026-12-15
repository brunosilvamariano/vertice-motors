BEGIN;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='clarideias_platform') THEN CREATE ROLE clarideias_platform NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='clarideias_platform' AND (rolsuper OR rolbypassrls OR rolcanlogin)) THEN RAISE EXCEPTION 'Papel de auditoria precisa ser restrito'; END IF;
 EXECUTE format('GRANT clarideias_platform TO %I',current_user);
END $$;
GRANT USAGE ON SCHEMA public TO clarideias_platform;
GRANT SELECT,INSERT ON erp_audit TO clarideias_platform;
GRANT SELECT(id,name) ON "user" TO clarideias_platform;
GRANT SELECT(id,name) ON erp_invitations,erp_companies TO clarideias_platform;
CREATE POLICY technical_audit ON erp_audit TO clarideias_platform
 USING(action LIKE 'security.%' OR action LIKE 'team.%' OR action LIKE 'company.%' OR action='member.provisioned')
 WITH CHECK(action LIKE 'security.%' OR action LIKE 'team.%' OR action LIKE 'company.%' OR action='member.provisioned');
COMMIT;
