-- Move the pgvector extension from `public` to `extensions`
-- (2026-12-24, Saif approved; Supabase advisor warning
-- "Extension in Public").
--
-- HOW TO RUN: paste this whole file into Supabase Dashboard ->
-- project `saifmas` -> SQL Editor -> New query -> Run. It deletes
-- nothing: the extension, its types and every embedding value stay
-- exactly as they are, only the schema they live in changes.
-- Reversible at any time with:
--   alter extension vector set schema public;
--
-- The app reads/writes `bookmarks.embedding` through PostgREST as a
-- JSON array; that keeps working because the column type moves with
-- the extension and `extensions` is added to the API roles'
-- search_path below. Any database function that mentions vector
-- operators gets `extensions` on its search_path too.

-- 0) Before picture (also printed in the result grid when run alone):
--    select extname, extnamespace::regnamespace as schema
--      from pg_extension where extname = 'vector';
--    select table_name, column_name, udt_schema, udt_name
--      from information_schema.columns where udt_name = 'vector';

create schema if not exists extensions;

grant usage on schema extensions to postgres, anon, authenticated, service_role;

alter extension vector set schema extensions;

-- PostgREST casts JSON arrays to the vector type using the API
-- role's search_path; make sure `extensions` is on it.
alter role anon set search_path = public, extensions;
alter role authenticated set search_path = public, extensions;
alter role service_role set search_path = public, extensions;

-- Any public function whose body uses vector types/operators needs
-- the same search_path so unqualified references keep resolving.
do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and (p.prosrc ilike '%<=>%' or p.prosrc ilike '%vector%')
  loop
    execute format(
      'alter function %s set search_path = public, extensions',
      fn.signature
    );
  end loop;
end $$;

-- 1) After picture — expect schema = extensions:
select extname, extnamespace::regnamespace as schema
  from pg_extension
 where extname = 'vector';
