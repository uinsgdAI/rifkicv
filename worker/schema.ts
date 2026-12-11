import type { DbLike } from './db-types';

const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS ventures (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE CHECK (slug IN ('fourseasons', 'pascal-journey', 'pascal-academy')),
    name TEXT NOT NULL,
    accent_colour TEXT NOT NULL,
    logo_key TEXT,
    hero_title_en TEXT NOT NULL,
    hero_title_id TEXT NOT NULL,
    hero_text_en TEXT NOT NULL,
    hero_text_id TEXT NOT NULL,
    story_en TEXT NOT NULL,
    story_id TEXT NOT NULL,
    offer_en TEXT NOT NULL DEFAULT '',
    offer_id TEXT NOT NULL DEFAULT '',
    meta_json TEXT NOT NULL DEFAULT '{}',
    faq_json TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title_en TEXT NOT NULL,
    title_id TEXT NOT NULL,
    destination TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    price_idr INTEGER NOT NULL,
    quota INTEGER NOT NULL,
    seats_left INTEGER NOT NULL,
    includes_json TEXT NOT NULL DEFAULT '[]',
    itinerary_json TEXT NOT NULL DEFAULT '[]',
    difficulty TEXT NOT NULL DEFAULT 'moderate',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'full', 'finished')),
    cover_key TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS gear (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name_en TEXT NOT NULL,
    name_id TEXT NOT NULL,
    category TEXT NOT NULL,
    price_per_day_idr INTEGER NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    photo_key TEXT,
    available INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0, 1)),
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS packages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    programme TEXT NOT NULL CHECK (programme IN ('igcse', 'national')),
    title_en TEXT NOT NULL,
    title_id TEXT NOT NULL,
    description_en TEXT NOT NULL,
    description_id TEXT NOT NULL,
    format TEXT NOT NULL,
    price_idr INTEGER,
    sort_order INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS testimonials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venture TEXT NOT NULL,
    author_name TEXT NOT NULL,
    role TEXT NOT NULL,
    quote_en TEXT NOT NULL,
    quote_id TEXT NOT NULL,
    photo_key TEXT,
    consent INTEGER NOT NULL DEFAULT 0 CHECK (consent IN (0, 1)),
    published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title_en TEXT NOT NULL,
    title_id TEXT NOT NULL,
    tagline_en TEXT NOT NULL,
    tagline_id TEXT NOT NULL,
    body_md_en TEXT NOT NULL,
    body_md_id TEXT NOT NULL,
    cover_key TEXT,
    gallery_json TEXT NOT NULL DEFAULT '[]',
    links_json TEXT NOT NULL DEFAULT '[]',
    tags TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS timeline (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    period TEXT NOT NULL,
    title_en TEXT NOT NULL,
    title_id TEXT NOT NULL,
    detail_en TEXT NOT NULL,
    detail_id TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('teaching', 'tech', 'education')),
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS media (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    r2_key TEXT NOT NULL UNIQUE,
    alt_en TEXT NOT NULL,
    alt_id TEXT NOT NULL,
    width INTEGER NOT NULL DEFAULT 1200,
    height INTEGER NOT NULL DEFAULT 900,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS revisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_name TEXT NOT NULL,
    record_id TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_revisions_lookup ON revisions (table_name, record_id, id DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_trips_status ON trips (status, sort_order)`,
  `CREATE INDEX IF NOT EXISTS idx_gear_category ON gear (category, available, sort_order)`,
  `CREATE INDEX IF NOT EXISTS idx_packages_published ON packages (published, sort_order)`,
  `CREATE INDEX IF NOT EXISTS idx_projects_published ON projects (published, sort_order)`,
];

const initializedDbs = new WeakSet<DbLike>();
const inflightInit = new WeakMap<DbLike, Promise<void>>();

/**
 * Ensures all D1/SQLite tables exist cleanly even on a brand-new auto-provisioned
 * Cloudflare D1 database before manual migrations have been run.
 * Leaves all tables empty (zero invented placeholder rows).
 */
export async function ensureSchema(db: DbLike): Promise<void> {
  if (initializedDbs.has(db)) return;

  const existingPromise = inflightInit.get(db);
  if (existingPromise) {
    await existingPromise;
    return;
  }

  const run = (async () => {
    const check = await db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'revisions'")
      .first<{ name: string }>();

    if (!check) {
      for (const stmt of SCHEMA_STATEMENTS) {
        await db.prepare(stmt).run();
      }
    }
    initializedDbs.add(db);
  })();

  inflightInit.set(db, run);
  try {
    await run;
  } finally {
    inflightInit.delete(db);
  }
}
