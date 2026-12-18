-- Supabase no longer auto-grants new public tables to the Data API roles, so the server-side
-- service_role (used only by Next.js route handlers) needs explicit privileges.
-- anon / authenticated are deliberately NOT granted anything: the browser can't touch the data.

grant usage on schema public to service_role;
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public grant all on tables    to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
