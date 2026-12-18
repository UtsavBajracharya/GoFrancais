import pg from "pg";
import { config } from "../config.js";

// Return BIGINT/COUNT(*) results as numbers instead of strings.
pg.types.setTypeParser(20, (v) => Number(v));
// NUMERIC (AVG etc.) as numbers.
pg.types.setTypeParser(1700, (v) => Number(v));
// DATE → keep "YYYY-MM-DD" (a JS Date would shift by the server's timezone).
pg.types.setTypeParser(1082, (v) => v);

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 10,
});

pool.on("error", (err) => {
  console.error("[db] unexpected pool error", err);
});

export async function query<T extends pg.QueryResultRow = any>(
  text: string,
  params: unknown[] = [],
): Promise<pg.QueryResult<T>> {
  return pool.query<T>(text, params);
}

export async function withTransaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
