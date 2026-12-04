import 'server-only';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import postgres from 'postgres';
export type Row = Record<string, any>;
export type Connection = { query: (sql: string, args?: any[]) => Promise<Row[]> };
let sqlClient: ReturnType<typeof postgres> | undefined;
let sqlite: DatabaseSync | undefined;
let ready: Promise<void> | undefined;
let queue = Promise.resolve();
function pgQuery(sql: string) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}
export async function connection(): Promise<Connection> {
  if (process.env.DATABASE_URL) {
    sqlClient ??= postgres(process.env.DATABASE_URL, {
      max: 5,
      prepare: false,
      ssl: process.env.DATABASE_URL.includes('localhost') ? false : 'require',
    });
    return { query: async (s, a = []) => [...(await sqlClient!.unsafe(pgQuery(s), a))] };
  }
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_LOCAL_DB !== 'true')
    throw new Error('Configure DATABASE_URL para produção.');
  if (!sqlite) {
    const path = resolve(
      /* turbopackIgnore: true */ process.env.LOCAL_DB_PATH || '.data/dezembro-mix.sqlite',
    );
    mkdirSync(dirname(path), { recursive: true });
    sqlite = new DatabaseSync(path);
    sqlite.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
  }
  return {
    query: async (s, a = []) =>
      sqlite!.prepare(s).all(...a.map((x) => (x === undefined ? null : x))) as Row[],
  };
}
export async function migrate() {
  const c = await connection();
  const core = readFileSync(resolve('migrations/001_core.sql'), 'utf8');
  if (sqlClient) {
    await sqlClient.begin(async (sql) => {
      await sql`SELECT pg_advisory_xact_lock(26401225)`;
      await sql.unsafe(core);
      await sql.unsafe(readFileSync(resolve('migrations/002_supabase_security.sql'), 'utf8'));
      await sql.unsafe(readFileSync(resolve('migrations/003_sku_images.sql'), 'utf8'));
    });
  } else {
    sqlite!.exec(core);
    const columns = sqlite!.prepare('PRAGMA table_info(skus)').all();
    if (!columns.some((x) => x.name === 'image'))
      sqlite!.exec('ALTER TABLE skus ADD COLUMN image TEXT');
  }
  await c.query("INSERT INTO counters(id,value) VALUES('order',0) ON CONFLICT(id) DO NOTHING");
}
export async function ensureDb() {
  ready ??= migrate();
  await ready;
  return connection();
}
export async function transaction<T>(fn: (c: Connection) => Promise<T>): Promise<T> {
  await ensureDb();
  if (sqlClient) {
    return (await sqlClient.begin(async (sql) => {
      await sql`SELECT pg_advisory_xact_lock(26401226)`;
      return fn({ query: async (s, a = []) => [...(await sql.unsafe(pgQuery(s), a))] });
    })) as T;
  }
  const previous = queue;
  let release!: () => void;
  queue = new Promise<void>((r) => (release = r));
  await previous;
  sqlite!.exec('BEGIN IMMEDIATE');
  try {
    const result = await fn(await connection());
    sqlite!.exec('COMMIT');
    return result;
  } catch (e) {
    sqlite!.exec('ROLLBACK');
    throw e;
  } finally {
    release();
  }
}
export async function closeDb() {
  if (sqlClient) await sqlClient.end();
  sqlite?.close();
  sqlite = undefined;
  sqlClient = undefined;
  ready = undefined;
}
