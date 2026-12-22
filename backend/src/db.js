import pg from 'pg';
import { readFile, readdir } from 'node:fs/promises';
import { loadCatalog } from '../../problems/catalog.js';

export const databaseUrl = process.env.DATABASE_URL ?? 'postgres://pattern_battle:pattern_battle_local@127.0.0.1:5433/pattern_battle';
export const pool = new pg.Pool({ connectionString: databaseUrl, max: 10 });
export const query = (sql, values = []) => pool.query(sql, values);

export async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const res = await fn(client);
    await client.query('COMMIT');
    return res;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function initialize() {
  const dir = new URL('../sql/', import.meta.url);
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  const sql = await Promise.all(files.map((f) => readFile(new URL(f, dir), 'utf8')));
  const catalog = await loadCatalog();
  await transaction(async (db) => {
    await db.query('SELECT pg_advisory_xact_lock(7284101)');
    for (const migration of sql) await db.query(migration);
    for (const pattern of catalog.patterns) {
      await db.query('INSERT INTO patterns(id,data) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET data=excluded.data', [pattern.id, pattern]);
    }
    for (const { problem } of [...catalog.packages, ...catalog.demo]) {
      await db.query('INSERT INTO problems(id,pattern_id,data) VALUES($1,$2,$3) ON CONFLICT(id) DO UPDATE SET data=excluded.data', [problem.id, problem.patternId, problem]);
    }
    for (const draft of catalog.drafts) {
      const patternName = catalog.patterns.find((p) => p.id === draft.patternId).name;
      const data = { ...draft, slug: draft.id, patternName, source: 'DRAFT', timeLimitMs: 5000, memoryLimitMb: 256 };
      await db.query('INSERT INTO problems(id,pattern_id,data) VALUES($1,$2,$3) ON CONFLICT(id) DO UPDATE SET data=excluded.data', [draft.id, draft.patternId, data]);
    }
  });
}
