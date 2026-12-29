-- The role of the application in the production database. Run once, by the owner, after the first
-- migration: see docs/deploy.md. Safe to run again: it also sets a new password.
--
-- The application can only add to the journal. It cannot change tables, triggers or history, even
-- if somebody takes over its connection.
\set ON_ERROR_STOP on
BEGIN;

SELECT 'CREATE ROLE sochtemsya_app LOGIN' WHERE NOT EXISTS
  (SELECT FROM pg_roles WHERE rolname = 'sochtemsya_app') \gexec
ALTER ROLE sochtemsya_app PASSWORD :'password' CONNECTION LIMIT 40;
ALTER ROLE sochtemsya_app SET statement_timeout = '10s';
ALTER ROLE sochtemsya_app SET idle_in_transaction_session_timeout = '10s';

-- The roles of the REST interface of Supabase: this product does not use it.
REVOKE ALL ON SCHEMA public FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON FUNCTIONS FROM anon, authenticated, service_role;

GRANT USAGE ON SCHEMA public TO sochtemsya_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO sochtemsya_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO sochtemsya_app;
REVOKE UPDATE, DELETE ON expenses, expense_shares, expense_voids, transfers, transfer_voids
  FROM sochtemsya_app;
-- A table of a future migration is available at once. A new journal needs its own REVOKE.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO sochtemsya_app;

COMMIT;
