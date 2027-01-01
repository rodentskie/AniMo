// Checks what the AniMo Assistant's database role can and can't do. Needs ASSISTANT_DATABASE_URL. Doesn't call the model.
// Run with `npm run check:chat-db`.
import "dotenv/config";
import { Client, DatabaseError } from "pg";
import { createChatDb } from "../src/lib/chat-db";
import { CHAT_TABLES } from "../src/lib/chat-schema";

const INSUFFICIENT_PRIVILEGE = "42501";

// Run directly as the role, in a read-write transaction that is rolled back, so only the grants can stop them.
const DENIED = [
  `SELECT "email" FROM users`,
  `SELECT "passwordHash" FROM users`,
  `SELECT "email" FROM login_attempts`,
  `SELECT "message" FROM contact_messages`,
  `SELECT "newData" FROM audit_logs`,
  `SELECT "createdById" FROM predictions`,
  `SELECT "comment" FROM feedback`,
  `INSERT INTO locations ("id", "province", "updatedAt") VALUES ('check', 'check', now())`,
  `UPDATE production_records SET "production" = 0`,
  `DELETE FROM production_records`,
  `DROP TABLE feedback`,
  `CREATE TABLE public.assistant_check (id int)`,
];

// Run through the assistant's own query function, which must return an error for each.
const REJECTED = [
  `SELECT 1; SELECT 2`,
  `SELECT 1) AS result; DELETE FROM feedback; --`,
  `DELETE FROM feedback`,
  `WITH gone AS (DELETE FROM feedback RETURNING "id") SELECT * FROM gone`,
  `SELECT pg_sleep(10)`,
  `SELECT * FROM users`,
];

let failures = 0;

function report(isCorrect: boolean, label: string, detail = "") {
  if (!isCorrect) failures++;
  console.log(`${isCorrect ? "PASS" : "FAIL"} ${label}${!isCorrect && detail ? `\n  ${detail}` : ""}`);
}

async function checkColumns(client: Client) {
  const { rows } = await client.query<{ column: string }>(
    `SELECT c.relname || '.' || a.attname AS column
     FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid
     WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
       AND a.attnum > 0 AND NOT a.attisdropped AND has_column_privilege(c.oid, a.attnum, 'SELECT')`,
  );
  const readable = new Set(rows.map(({ column }) => column));
  const described = new Set(CHAT_TABLES.flatMap(({ name, columns }) => Object.keys(columns).map((column) => `${name}.${column}`)));
  const undescribed = [...readable].filter((column) => !described.has(column));
  const ungranted = [...described].filter((column) => !readable.has(column));
  report(
    undescribed.length === 0 && ungranted.length === 0,
    "readable columns match chat-schema.ts",
    `Readable but not described: ${undescribed.join(", ") || "none"}. Described but not readable: ${ungranted.join(", ") || "none"}.`,
  );
}

async function checkDenied(client: Client, sql: string) {
  await client.query("BEGIN READ WRITE");
  const code = await client.query(sql).then(
    () => "none, it ran",
    (error: unknown) => (error instanceof DatabaseError ? error.code : String(error)),
  );
  await client.query("ROLLBACK");
  report(code === INSUFFICIENT_PRIVILEGE, `denied: ${sql}`, `Error code: ${code}`);
}

async function checkRunner() {
  const db = createChatDb();
  try {
    const allowed = await db.query(`SELECT count(*) AS "count" FROM locations;`);
    report(!allowed.isError, "a normal query runs", allowed.content);
    const long = await db.query("SELECT generate_series(1, 1000) AS n");
    report(long.content.split("\n").length === 51 && long.content.includes("incomplete"), "long results are cut and marked", long.content);
  } finally {
    await db.close();
  }
  await Promise.all(
    REJECTED.map(async (sql) => {
      const own = createChatDb();
      const { isError, content } = await own.query(sql);
      await own.close();
      // "isn't available" would mean it never reached Postgres, so it proves nothing.
      report(isError && !content.includes("isn't available"), `rejected: ${sql}`, content);
    }),
  );
}

async function main() {
  const connectionString = process.env.ASSISTANT_DATABASE_URL;
  if (!connectionString) throw new Error("ASSISTANT_DATABASE_URL is not set");

  const client = new Client({ connectionString });
  await client.connect();
  try {
    await checkColumns(client);
    for (const sql of DENIED) await checkDenied(client, sql);
  } finally {
    await client.end();
  }
  await checkRunner();
  console.log(failures === 0 ? "All checks passed." : `${failures} checks failed.`);
  process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
