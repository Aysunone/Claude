// npm run admin:create -- you@example.com   Creates or promotes a super admin with a random password printed once.
import { randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { db, schema } from "../src/db/client";
import { hashPassword } from "../src/server/security";
const email = process.argv[2]?.trim().toLowerCase();
if (!email?.includes("@")) { console.error("Usage: npm run admin:create -- you@example.com"); process.exit(1); }
const password = randomBytes(12).toString("base64url"), passwordHash = await hashPassword(password);
const [old] = await db.select().from(schema.users).where(sql`lower(email) = ${email}`);
if (old) { await db.update(schema.users).set({ role: "super_admin", passwordHash }).where(sql`id = ${old.id}`); await db.delete(schema.sessions).where(sql`user_id = ${old.id}`); }
else await db.insert(schema.users).values({ email, passwordHash, firstName: "Admin", role: "super_admin" });
console.log(`Super admin: ${email}\nPassword:    ${password}\nChange it after signing in.`);
process.exit(0);
