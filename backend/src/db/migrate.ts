import pg from "pg";
import { config } from "../config.js";
import { schemaSql } from "./schema.js";

/** Creates the target database if it doesn't exist, then applies the schema. */
async function ensureDatabase() {
  const url = new URL(config.databaseUrl);
  const dbName = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!dbName) throw new Error("DATABASE_URL must include a database name");

  const adminUrl = new URL(config.databaseUrl);
  adminUrl.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  try {
    await admin.connect();
    const { rowCount } = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
    if (!rowCount) {
      // Identifier can't be parameterised; quote it safely.
      await admin.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
      console.log(`[migrate] created database ${dbName}`);
    }
  } catch (err) {
    console.warn(`[migrate] could not verify/create database (continuing): ${(err as Error).message}`);
  } finally {
    await admin.end().catch(() => {});
  }
}

async function main() {
  await ensureDatabase();
  const client = new pg.Client({ connectionString: config.databaseUrl });
  await client.connect();
  try {
    await client.query(schemaSql);
    console.log("[migrate] schema is up to date");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("[migrate] failed:", err.message);
  process.exit(1);
});
