import "server-only";
import { Client, DatabaseError, type QueryConfig } from "pg";

const MAX_SQL_LENGTH = 2000;
const MAX_ROWS = 50;
const MAX_ROW_LENGTH = 2000;
const MAX_RESULT_LENGTH = 8000;
const STATEMENT_TIMEOUT_MS = 5000;
const CONNECTION_TIMEOUT_MS = 5000;

const UNAVAILABLE = "The database isn't available right now. Don't try again.";

export interface ChatQueryResult {
  // Written for the model, never shown to the user.
  content: string;
  isError: boolean;
}

export interface ChatDb {
  query: (sql: string) => Promise<ChatQueryResult>;
  close: () => Promise<void>;
}

const connectionString = () => process.env.ASSISTANT_DATABASE_URL?.trim();

export const isChatDbConfigured = () => Boolean(connectionString());

const failure = (content: string): ChatQueryResult => ({ content, isError: true });

// Only a SELECT is valid inside a subquery, so anything else fails to parse. Each row is cut in Postgres, before it is sent.
function wrap(sql: string): string {
  return `SELECT left(row_to_json(result)::text, ${MAX_ROW_LENGTH + 1}) AS row FROM (\n${sql}\n) AS result LIMIT ${MAX_ROWS + 1}`;
}

function format(rows: string[]): string {
  if (rows.length === 0) return "No rows.";

  const lines: string[] = [];
  let length = 0;
  let isCut = rows.length > MAX_ROWS;
  for (const row of rows.slice(0, MAX_ROWS)) {
    if (length + row.length > MAX_RESULT_LENGTH) {
      isCut = true;
      break;
    }
    if (row.length > MAX_ROW_LENGTH) isCut = true;
    lines.push(row.slice(0, MAX_ROW_LENGTH));
    length += row.length;
  }
  if (isCut) lines.push("The result was cut, so this is incomplete. Aggregate or filter in SQL instead.");
  return lines.join("\n");
}

async function connect(): Promise<Client> {
  const client = new Client({
    connectionString: connectionString(),
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    // A little longer than the Postgres timeout, for a server that stops answering.
    query_timeout: STATEMENT_TIMEOUT_MS + 2000,
  });
  // Without a listener, a dropped connection would crash the process.
  client.on("error", () => console.error("Chat database connection lost"));

  try {
    await client.connect();
    const { rows } = await client.query<{ exposed: boolean }>(
      "SELECT has_table_privilege('public.users', 'SELECT') AS exposed",
    );
    if (rows[0]?.exposed !== false) {
      throw new Error("ASSISTANT_DATABASE_URL must use the animo_assistant role, not the app's own database user");
    }
    return client;
  } catch (error) {
    await client.end().catch(() => undefined);
    throw error;
  }
}

async function run(client: Client, sql: string): Promise<ChatQueryResult> {
  await client.query("BEGIN READ ONLY");
  try {
    // Set here too, because a connection pooler may not keep the role's own settings.
    await client.query(`SET LOCAL statement_timeout = ${STATEMENT_TIMEOUT_MS}`);
    // The extended protocol rejects more than one statement. pg only uses it by default when a query has parameters.
    // @types/pg doesn't have queryMode yet.
    const config: QueryConfig & { queryMode: "extended" } = { text: wrap(sql), queryMode: "extended" };
    const { rows } = await client.query<{ row: string }>(config);
    return { content: format(rows.map(({ row }) => row)), isError: false };
  } finally {
    await client.query("ROLLBACK");
  }
}

// One connection per chat message, opened on the first query, so nothing a query leaves behind reaches another request.
export function createChatDb(): ChatDb {
  let connection: Promise<Client> | null = null;

  async function query(input: string): Promise<ChatQueryResult> {
    const sql = input.trim().replace(/[;\s]+$/, "");
    if (!sql) return failure("The query is empty.");
    if (sql.length > MAX_SQL_LENGTH) return failure(`The query is longer than ${MAX_SQL_LENGTH} characters.`);

    const startedAt = Date.now();
    let status = "ok";
    let isConnected = false;
    try {
      connection ??= connect();
      const client = await connection;
      isConnected = true;
      return await run(client, sql);
    } catch (error) {
      // The model can correct a query Postgres rejected, but not a connection problem.
      if (isConnected && error instanceof DatabaseError) {
        status = error.code ?? "unknown";
        return failure(error.message);
      }
      status = "unavailable";
      console.error("Chat database unavailable:", error instanceof Error ? error.message : "unknown error");
      return failure(UNAVAILABLE);
    } finally {
      // Never the SQL or the rows: the SQL can repeat the user's message.
      console.info(`Chat query: ${status}, ${Date.now() - startedAt} ms`);
    }
  }

  async function close(): Promise<void> {
    const client = await connection?.catch(() => null);
    await client?.end().catch(() => undefined);
  }

  return { query, close };
}
