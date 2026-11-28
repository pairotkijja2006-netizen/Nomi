import fs from "node:fs";
import path from "node:path";

export type AddResult = "created" | "exists";

interface WaitlistStore {
  add(email: string): Promise<AddResult>;
}

let storePromise: Promise<WaitlistStore> | undefined;

/**
 * Uses Postgres when DATABASE_URL is set (recommended for serverless hosts),
 * otherwise a local SQLite file at WAITLIST_DB_PATH (default: data/waitlist.db).
 */
export function getWaitlistStore(): Promise<WaitlistStore> {
  storePromise ??= createStore().catch((error) => {
    storePromise = undefined;
    throw error;
  });
  return storePromise;
}

async function createStore(): Promise<WaitlistStore> {
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) return createPostgresStore(databaseUrl);

  const file =
    process.env.WAITLIST_DB_PATH ??
    path.join(process.cwd(), "data", "waitlist.db");
  return createSqliteStore(file);
}

async function createPostgresStore(url: string): Promise<WaitlistStore> {
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, { max: 3, idle_timeout: 20 });

  await sql`
    create table if not exists waitlist (
      id bigserial primary key,
      email text not null unique,
      created_at timestamptz not null default now()
    )
  `;

  return {
    async add(email) {
      const rows = await sql`
        insert into waitlist (email) values (${email})
        on conflict (email) do nothing
        returning id
      `;
      return rows.length > 0 ? "created" : "exists";
    },
  };
}

async function createSqliteStore(file: string): Promise<WaitlistStore> {
  const { default: Database } = await import("better-sqlite3");
  fs.mkdirSync(path.dirname(file), { recursive: true });

  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.exec(`
    create table if not exists waitlist (
      id integer primary key autoincrement,
      email text not null unique collate nocase,
      created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    )
  `);

  const insert = db.prepare(
    "insert into waitlist (email) values (?) on conflict(email) do nothing",
  );

  return {
    async add(email) {
      return insert.run(email).changes > 0 ? "created" : "exists";
    },
  };
}
