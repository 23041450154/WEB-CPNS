// PostgreSQL untuk development, disimpan di ./data/postgres. Jalankan: npm run db
// Bukan untuk production. Di VPS, pasang PostgreSQL dari sistem operasinya.
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";

const databaseDir = "./data/postgres";
const port = 5433;
const postgres = new EmbeddedPostgres({
  databaseDir,
  port,
  user: "cpns",
  password: "cpns",
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
  onLog: () => {},
});

const isNew = !existsSync(`${databaseDir}/PG_VERSION`);
if (isNew) await postgres.initialise();
await postgres.start();
if (isNew) await postgres.createDatabase("cpns");
console.log(`PostgreSQL siap: postgresql://cpns:cpns@localhost:${port}/cpns (Ctrl+C untuk berhenti)`);
