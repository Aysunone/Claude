// Runs a real PostgreSQL server for local development, without Docker or an installer.
// Data lives in ./.pgdata and survives restarts. Production uses DATABASE_URL instead.
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const databaseDir = resolve(".pgdata");
const pg = new EmbeddedPostgres({
  databaseDir,
  user: "anbera",
  password: "anbera_local",
  port: Number(process.env.LOCAL_PG_PORT ?? 54329),
  persistent: true,
  // UTF-8 everywhere: the catalogue holds Azerbaijani and Russian text.
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
  onLog: () => {},
});
const fresh = !existsSync(resolve(databaseDir, "PG_VERSION"));
if (fresh) await pg.initialise();
await pg.start();
if (fresh) {
  await pg.createDatabase("anbera");
  await pg.createDatabase("anbera_test");
}
console.log("PostgreSQL ready on 127.0.0.1:54329 (Ctrl+C to stop)");
const stop = async () => { await pg.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
