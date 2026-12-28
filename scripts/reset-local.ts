import { sql } from "drizzle-orm"; import { db } from "../src/db/client";
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) throw new Error("Only for local databases");
await db.execute(sql`drop schema public cascade; create schema public; drop schema if exists drizzle cascade`); process.exit(0);
