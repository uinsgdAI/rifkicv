import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { DbLike, DbPreparedStatement, MediaBucketLike } from './db-types';

/**
 * Local Node.js adapter wrapping `node:sqlite` (DatabaseSync) into the async Cloudflare D1 API,
 * and `.data/media/` into the Cloudflare R2 bucket API.
 */
export function createLocalD1(dbPath: string): DbLike {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  return {
    prepare(query: string): DbPreparedStatement {
      let boundValues: unknown[] = [];
      const stmtApi: DbPreparedStatement = {
        bind(...values: unknown[]) {
          boundValues = values.map((v) => (v === undefined ? null : v));
          return stmtApi;
        },
        async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
          const stmt = db.prepare(query);
          const row = stmt.get(...(boundValues as never[])) as Record<string, unknown> | undefined;
          if (!row) return null;
          if (colName) return (row[colName] as T) ?? null;
          return row as T;
        },
        async all<T = Record<string, unknown>>(): Promise<{ results: T[] }> {
          const stmt = db.prepare(query);
          const rows = stmt.all(...(boundValues as never[])) as T[];
          return { results: rows };
        },
        async run() {
          const stmt = db.prepare(query);
          const info = stmt.run(...(boundValues as never[])) as {
            lastInsertRowid?: number | bigint;
            changes?: number;
          };
          return {
            meta: {
              last_row_id:
                info.lastInsertRowid !== undefined ? Number(info.lastInsertRowid) : undefined,
              changes: info.changes ?? 0,
            },
          };
        },
      };
      return stmtApi;
    },
  };
}

export function bootstrapLocalDatabase(dbPath: string, migrationsDir: string): DbLike {
  const db = createLocalD1(dbPath);
  const rawDb = new DatabaseSync(dbPath);

  const initSql = fs.readFileSync(path.join(migrationsDir, '0001_init.sql'), 'utf8');
  rawDb.exec(initSql);

  // Only seed dev sample data in non-production environments when DB is empty
  const isProd = process.env.NODE_ENV === 'production' && process.env.SEED_DEV_SAMPLE !== 'true';
  if (!isProd) {
    const countRow = rawDb.prepare('SELECT COUNT(*) AS cnt FROM ventures').get() as { cnt: number };
    if (countRow.cnt === 0) {
      const seedSql = fs.readFileSync(path.join(migrationsDir, '0002_seed_dev.sql'), 'utf8');
      rawDb.exec(seedSql);
    }
  }

  rawDb.close();
  return db;
}

export function createLocalMediaBucket(baseDir: string): MediaBucketLike {
  const resolvedBase = path.resolve(baseDir);
  fs.mkdirSync(resolvedBase, { recursive: true });

  function safeResolve(key: string): string {
    const normalized = key.replace(/^\/+/, '');
    const target = path.resolve(resolvedBase, normalized);
    if (!target.startsWith(resolvedBase + path.sep)) {
      throw new Error('Invalid media key path');
    }
    return target;
  }

  return {
    async put(key, value, options) {
      const target = safeResolve(key);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      const buf = value instanceof ArrayBuffer ? Buffer.from(value) : Buffer.from(value);
      fs.writeFileSync(target, buf);
      const metaPath = `${target}.meta.json`;
      fs.writeFileSync(
        metaPath,
        JSON.stringify({ contentType: options?.httpMetadata?.contentType || 'image/webp' })
      );
    },
    async get(key) {
      const target = safeResolve(key);
      if (!fs.existsSync(target)) return null;
      const bytes = fs.readFileSync(target);
      const metaPath = `${target}.meta.json`;
      let contentType = 'image/webp';
      if (fs.existsSync(metaPath)) {
        try {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as { contentType?: string };
          if (meta.contentType) contentType = meta.contentType;
        } catch {
          // ignore
        }
      }
      return {
        body: new Uint8Array(bytes),
        httpMetadata: { contentType },
      };
    },
    async delete(key) {
      const target = safeResolve(key);
      if (fs.existsSync(target)) fs.unlinkSync(target);
      if (fs.existsSync(`${target}.meta.json`)) fs.unlinkSync(`${target}.meta.json`);
    },
  };
}
