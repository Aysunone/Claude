import { migrate } from "drizzle-orm/node-postgres/migrator";
import { sql } from "drizzle-orm";
import { db } from "../src/db/client";
await db.execute(sql`create extension if not exists pg_trgm`);
await migrate(db, { migrationsFolder: "./drizzle" });
// Deny-by-default for every table. The app connects as the table owner, which is not subject to
// these policies; Supabase's public anon/authenticated API roles are, and get nothing.
await db.execute(sql`do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop; end $$`);
console.log("Migrations applied, row level security on.");
process.exit(0);
