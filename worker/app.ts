import { Hono } from 'hono';
import type { Context } from 'hono';
import { z } from 'zod';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  GearInputSchema,
  MAX_UPLOAD_BYTES,
  MediaMetaSchema,
  PackageInputSchema,
  PasscodeInputSchema,
  ProjectInputSchema,
  ReorderSchema,
  SiteSettingsSchema,
  TestimonialInputSchema,
  TimelineInputSchema,
  TripInputSchema,
  VentureSlugSchema,
  VentureUpdateSchema,
} from '../shared/schemas';
import type { DbLike, WorkerEnv } from './db-types';
import {
  authenticateAdminRequest,
  hashPasscode,
  issueSessionToken,
  verifyPasscodeHash,
} from './auth';
import { parseJsonSafe, sanitizeMarkdownText, sanitizePlainText } from './sanitize';
import { ensureSchema } from './schema';

type AppEnv = {
  Bindings: WorkerEnv;
  Variables: {
    adminEmail: string;
    authMode: string;
  };
};

const PUBLIC_CACHE_PATHS = [
  '/api/public/bootstrap',
  '/api/public/trips',
  '/api/public/gear',
  '/api/public/packages',
  '/api/public/timeline',
  '/api/public/settings',
];

async function purgePublicCache(requestUrl: string): Promise<void> {
  try {
    const cacheStorage = (globalThis as unknown as { caches?: { default?: Cache } }).caches;
    if (!cacheStorage?.default) return;
    const origin = new URL(requestUrl).origin;
    await Promise.all(
      PUBLIC_CACHE_PATHS.map((path) =>
        cacheStorage.default!.delete(new Request(`${origin}${path}`))
      )
    );
  } catch {
    // Cache API unavailable in Node dev
  }
}

function jsonError(
  c: Context<AppEnv>,
  status: 400 | 401 | 403 | 404 | 409 | 500,
  code: string,
  message: string,
  details?: Record<string, string[]>
) {
  return c.json({ ok: false, error: { code, message, details } }, status);
}

function formatZodErrors(err: z.ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_root';
    if (!details[key]) details[key] = [];
    details[key].push(issue.message);
  }
  return details;
}

async function saveRevision(
  db: DbLike,
  tableName: string,
  recordId: string | number,
  snapshot: unknown
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO revisions (table_name, record_id, snapshot_json) VALUES (?, ?, ?)'
    )
    .bind(tableName, String(recordId), JSON.stringify(snapshot))
    .run();

  // Keep only the last 10 revisions per (table_name, record_id)
  await db
    .prepare(
      `DELETE FROM revisions
       WHERE table_name = ? AND record_id = ?
       AND id NOT IN (
         SELECT id FROM revisions
         WHERE table_name = ? AND record_id = ?
         ORDER BY id DESC LIMIT 10
       )`
    )
    .bind(tableName, String(recordId), tableName, String(recordId))
    .run();
}

const DEFAULT_SITE_SETTINGS = {
  publicEmail: '',
  linkedinUrl: 'https://linkedin.com/in/rfkaryan',
  whatsappNumber: '',
  location: 'Bandung, Indonesia',
  seoDefaultTitle: 'Rifki Aria Nugraha — Maths Educator, Builder & Founder',
  seoDefaultDesc:
    'Bandung-based Mathematics Education student, IGCSE maths tutor, creator of Numerion, and founder of Fourseasons, Pascal Journey, and Pascal Academy.',
  isDevSample: true,
};

export function createApiApp() {
  const app = new Hono<AppEnv>();

  // --- Auth status / setup / login (for local preview & standalone environments) ---
  app.use('/api/auth/*', async (c, next) => {
    await ensureSchema(c.env.DB);
    await next();
  });

  app.get('/api/auth/status', async (c) => {
    const cfEnabled = Boolean(c.env.TEAM_DOMAIN && c.env.POLICY_AUD);
    const authResult = await authenticateAdminRequest(c.req.raw, c.env);

    if (cfEnabled) {
      return c.json({
        ok: true,
        mode: 'cloudflare-access',
        hasPasscode: true,
        authenticated: Boolean(authResult),
        email: authResult?.email ?? null,
      });
    }

    const row = await c.env.DB.prepare('SELECT value_json FROM settings WHERE key = ?')
      .bind('admin_auth')
      .first<{ value_json: string }>();
    const hasPasscode = Boolean(c.env.ADMIN_PASSCODE?.trim() || row?.value_json);

    return c.json({
      ok: true,
      mode: 'local-session',
      hasPasscode,
      authenticated: Boolean(authResult),
      email: authResult?.email ?? null,
    });
  });

  app.post('/api/auth/setup', async (c) => {
    if (c.env.TEAM_DOMAIN && c.env.POLICY_AUD) {
      return jsonError(
        c,
        403,
        'ACCESS_MANAGED',
        'Admin authentication is managed by Cloudflare Access.'
      );
    }

    const existing = await c.env.DB.prepare('SELECT value_json FROM settings WHERE key = ?')
      .bind('admin_auth')
      .first<{ value_json: string }>();

    if (c.env.ADMIN_PASSCODE?.trim() || existing?.value_json) {
      return jsonError(
        c,
        409,
        'ALREADY_CONFIGURED',
        'Admin passcode is already configured. Please sign in.'
      );
    }

    const body = await c.req.json().catch(() => null);
    const parsed = PasscodeInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        c,
        400,
        'VALIDATION_ERROR',
        'Invalid passcode setup payload.',
        formatZodErrors(parsed.error)
      );
    }

    const allowList = (c.env.ADMIN_EMAILS || 'rfkaryan@gmail.com')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const email = (parsed.data.email || allowList[0] || 'rfkaryan@gmail.com').toLowerCase();
    if (allowList.length > 0 && !allowList.includes(email)) {
      return jsonError(c, 403, 'EMAIL_NOT_ALLOWED', 'Email is not on the admin allow-list.');
    }

    const hash = await hashPasscode(parsed.data.passcode);
    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO settings (key, value_json) VALUES (?, ?)'
    )
      .bind('admin_auth', JSON.stringify({ hash, email }))
      .run();

    const token = await issueSessionToken(email, c.env);
    return c.json({ ok: true, token, email });
  });

  app.post('/api/auth/login', async (c) => {
    if (c.env.TEAM_DOMAIN && c.env.POLICY_AUD) {
      return jsonError(
        c,
        403,
        'ACCESS_MANAGED',
        'Sign in through Cloudflare Access.'
      );
    }

    const body = await c.req.json().catch(() => null);
    const parsed = PasscodeInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        c,
        400,
        'VALIDATION_ERROR',
        'Passcode must be at least 8 characters.',
        formatZodErrors(parsed.error)
      );
    }

    const allowList = (c.env.ADMIN_EMAILS || 'rfkaryan@gmail.com')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const envPasscode = c.env.ADMIN_PASSCODE?.trim();
    let authorizedEmail = allowList[0] || 'rfkaryan@gmail.com';
    let valid = false;

    if (envPasscode) {
      valid = parsed.data.passcode === envPasscode;
    } else {
      const row = await c.env.DB.prepare('SELECT value_json FROM settings WHERE key = ?')
        .bind('admin_auth')
        .first<{ value_json: string }>();
      if (row?.value_json) {
        const stored = parseJsonSafe<{ hash?: string; email?: string }>(
          row.value_json,
          {}
        );
        if (stored.hash) {
          valid = await verifyPasscodeHash(parsed.data.passcode, stored.hash);
          if (stored.email) authorizedEmail = stored.email;
        }
      }
    }

    if (!valid) {
      return jsonError(c, 401, 'INVALID_PASSCODE', 'Invalid passcode.');
    }

    const requestedEmail = parsed.data.email?.toLowerCase();
    if (requestedEmail) {
      if (allowList.length > 0 && !allowList.includes(requestedEmail)) {
        return jsonError(c, 403, 'EMAIL_NOT_ALLOWED', 'Email is not on the admin allow-list.');
      }
      authorizedEmail = requestedEmail;
    }

    const token = await issueSessionToken(authorizedEmail, c.env);
    return c.json({ ok: true, token, email: authorizedEmail });
  });

  // --- Public Media Serving ---
  app.get('/api/media/*', async (c) => {
    const rawPath = c.req.path.replace(/^\/api\/media\//, '');
    const key = decodeURIComponent(rawPath);
    if (!key || key.includes('..') || key.startsWith('/')) {
      return jsonError(c, 400, 'INVALID_KEY', 'Invalid media key');
    }
    const obj = await c.env.MEDIA.get(key);
    if (!obj) {
      return jsonError(c, 404, 'NOT_FOUND', 'Media not found');
    }
    const headers = new Headers();
    headers.set('Content-Type', obj.httpMetadata?.contentType || 'image/webp');
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    return new Response(obj.body as BodyInit, { status: 200, headers });
  });

  // --- Public Read-Only API (cached 60s at edge, published/consented only) ---
  app.use('/api/public/*', async (c, next) => {
    await ensureSchema(c.env.DB);
    await next();
    if (c.req.method === 'GET' && c.res.status === 200) {
      c.res.headers.set('Cache-Control', 'public, max-age=60, s-maxage=60');
    }
  });

  app.get('/api/public/bootstrap', async (c) => {
    const [
      settingsRow,
      venturesRes,
      tripsRes,
      gearRes,
      packagesRes,
      testimonialsRes,
      projectsRes,
      timelineRes,
      mediaRes,
    ] = await Promise.all([
      c.env.DB.prepare('SELECT value_json FROM settings WHERE key = ?').bind('site').first<{ value_json: string }>(),
      c.env.DB.prepare('SELECT * FROM ventures ORDER BY id ASC').all(),
      c.env.DB.prepare("SELECT * FROM trips WHERE status != 'draft' ORDER BY sort_order ASC, id ASC").all(),
      c.env.DB.prepare('SELECT * FROM gear WHERE available = 1 ORDER BY sort_order ASC, id ASC').all(),
      c.env.DB.prepare('SELECT * FROM packages WHERE published = 1 ORDER BY sort_order ASC, id ASC').all(),
      c.env.DB.prepare('SELECT * FROM testimonials WHERE consent = 1 AND published = 1 ORDER BY id DESC').all(),
      c.env.DB.prepare('SELECT * FROM projects WHERE published = 1 ORDER BY sort_order ASC, id ASC').all(),
      c.env.DB.prepare('SELECT * FROM timeline ORDER BY sort_order ASC, id ASC').all(),
      c.env.DB.prepare('SELECT * FROM media ORDER BY id DESC').all(),
    ]);

    return c.json({
      ok: true,
      data: {
        settings: parseJsonSafe(settingsRow?.value_json, DEFAULT_SITE_SETTINGS),
        ventures: venturesRes.results,
        trips: tripsRes.results,
        gear: gearRes.results,
        packages: packagesRes.results,
        testimonials: testimonialsRes.results,
        projects: projectsRes.results,
        timeline: timelineRes.results,
        media: mediaRes.results,
      },
    });
  });

  app.get('/api/public/ventures/:slug', async (c) => {
    const slugParsed = VentureSlugSchema.safeParse(c.req.param('slug'));
    if (!slugParsed.success) {
      return jsonError(c, 404, 'NOT_FOUND', 'Venture not found');
    }
    const venture = await c.env.DB.prepare('SELECT * FROM ventures WHERE slug = ?')
      .bind(slugParsed.data)
      .first();
    if (!venture) return jsonError(c, 404, 'NOT_FOUND', 'Venture not found');
    return c.json({ ok: true, data: venture });
  });

  app.get('/api/public/trips', async (c) => {
    const { results } = await c.env.DB.prepare(
      "SELECT * FROM trips WHERE status != 'draft' ORDER BY sort_order ASC, id ASC"
    ).all();
    return c.json({ ok: true, data: results });
  });

  app.get('/api/public/gear', async (c) => {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM gear WHERE available = 1 ORDER BY sort_order ASC, id ASC'
    ).all();
    return c.json({ ok: true, data: results });
  });

  app.get('/api/public/packages', async (c) => {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM packages WHERE published = 1 ORDER BY sort_order ASC, id ASC'
    ).all();
    return c.json({ ok: true, data: results });
  });

  app.get('/api/public/projects/:slug', async (c) => {
    const slug = c.req.param('slug');
    const project = await c.env.DB.prepare(
      'SELECT * FROM projects WHERE slug = ? AND published = 1'
    )
      .bind(slug)
      .first();
    if (!project) return jsonError(c, 404, 'NOT_FOUND', 'Project not found');
    return c.json({ ok: true, data: project });
  });

  app.get('/api/public/timeline', async (c) => {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM timeline ORDER BY sort_order ASC, id ASC'
    ).all();
    return c.json({ ok: true, data: results });
  });

  app.get('/api/public/settings', async (c) => {
    const row = await c.env.DB.prepare('SELECT value_json FROM settings WHERE key = ?')
      .bind('site')
      .first<{ value_json: string }>();
    return c.json({
      ok: true,
      data: parseJsonSafe(row?.value_json, DEFAULT_SITE_SETTINGS),
    });
  });

  // --- Protected Admin Routes (/api/admin/*) ---
  app.use('/api/admin/*', async (c, next) => {
    await ensureSchema(c.env.DB);
    const auth = await authenticateAdminRequest(c.req.raw, c.env);
    if (!auth) {
      return jsonError(
        c,
        401,
        'UNAUTHORIZED',
        'Valid Cloudflare Access JWT or admin session token required.'
      );
    }
    c.set('adminEmail', auth.email);
    c.set('authMode', auth.mode);
    await next();
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(c.req.method) && c.res.status < 400) {
      await purgePublicCache(c.req.url);
    }
  });

  app.get('/api/admin/overview', async (c) => {
    const [
      ventures,
      trips,
      gear,
      packages,
      testimonials,
      projects,
      timeline,
      media,
      revisions,
      settingsRow,
    ] = await Promise.all([
      c.env.DB.prepare('SELECT * FROM ventures ORDER BY id ASC').all(),
      c.env.DB.prepare('SELECT * FROM trips ORDER BY sort_order ASC, id ASC').all(),
      c.env.DB.prepare('SELECT * FROM gear ORDER BY sort_order ASC, id ASC').all(),
      c.env.DB.prepare('SELECT * FROM packages ORDER BY sort_order ASC, id ASC').all(),
      c.env.DB.prepare('SELECT * FROM testimonials ORDER BY id DESC').all(),
      c.env.DB.prepare('SELECT * FROM projects ORDER BY sort_order ASC, id ASC').all(),
      c.env.DB.prepare('SELECT * FROM timeline ORDER BY sort_order ASC, id ASC').all(),
      c.env.DB.prepare('SELECT * FROM media ORDER BY id DESC').all(),
      c.env.DB.prepare('SELECT * FROM revisions ORDER BY id DESC LIMIT 30').all(),
      c.env.DB.prepare('SELECT value_json FROM settings WHERE key = ?')
        .bind('site')
        .first<{ value_json: string }>(),
    ]);

    return c.json({
      ok: true,
      data: {
        adminEmail: c.get('adminEmail'),
        authMode: c.get('authMode'),
        settings: parseJsonSafe(settingsRow?.value_json, DEFAULT_SITE_SETTINGS),
        ventures: ventures.results,
        trips: trips.results,
        gear: gear.results,
        packages: packages.results,
        testimonials: testimonials.results,
        projects: projects.results,
        timeline: timeline.results,
        media: media.results,
        revisions: revisions.results,
      },
    });
  });

  // Ventures Update / Upsert
  app.put('/api/admin/ventures/:slug', async (c) => {
    const slugParsed = VentureSlugSchema.safeParse(c.req.param('slug'));
    if (!slugParsed.success) return jsonError(c, 404, 'NOT_FOUND', 'Venture not found');
    const slug = slugParsed.data;

    const existing = await c.env.DB.prepare('SELECT * FROM ventures WHERE slug = ?')
      .bind(slug)
      .first();

    const body = await c.req.json().catch(() => null);
    const parsed = VentureUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        c,
        400,
        'VALIDATION_ERROR',
        'Invalid venture data.',
        formatZodErrors(parsed.error)
      );
    }

    const d = parsed.data;
    if (existing) {
      await saveRevision(c.env.DB, 'ventures', slug, existing);
      await c.env.DB.prepare(
        `UPDATE ventures SET
          name = ?, accent_colour = ?, logo_key = ?,
          hero_title_en = ?, hero_title_id = ?,
          hero_text_en = ?, hero_text_id = ?,
          story_en = ?, story_id = ?,
          offer_en = ?, offer_id = ?,
          meta_json = ?, faq_json = ?,
          updated_at = datetime('now')
        WHERE slug = ?`
      )
        .bind(
          sanitizePlainText(d.name),
          d.accent_colour,
          d.logo_key ?? null,
          sanitizePlainText(d.hero_title_en),
          sanitizePlainText(d.hero_title_id),
          sanitizePlainText(d.hero_text_en),
          sanitizePlainText(d.hero_text_id),
          sanitizeMarkdownText(d.story_en),
          sanitizeMarkdownText(d.story_id),
          sanitizeMarkdownText(d.offer_en),
          sanitizeMarkdownText(d.offer_id),
          d.meta_json,
          d.faq_json,
          slug
        )
        .run();
    } else {
      await c.env.DB.prepare(
        `INSERT INTO ventures (
          slug, name, accent_colour, logo_key,
          hero_title_en, hero_title_id,
          hero_text_en, hero_text_id,
          story_en, story_id,
          offer_en, offer_id,
          meta_json, faq_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          slug,
          sanitizePlainText(d.name),
          d.accent_colour,
          d.logo_key ?? null,
          sanitizePlainText(d.hero_title_en),
          sanitizePlainText(d.hero_title_id),
          sanitizePlainText(d.hero_text_en),
          sanitizePlainText(d.hero_text_id),
          sanitizeMarkdownText(d.story_en),
          sanitizeMarkdownText(d.story_id),
          sanitizeMarkdownText(d.offer_en),
          sanitizeMarkdownText(d.offer_id),
          d.meta_json,
          d.faq_json
        )
        .run();
    }

    const updated = await c.env.DB.prepare('SELECT * FROM ventures WHERE slug = ?')
      .bind(slug)
      .first();
    return c.json({ ok: true, data: updated });
  });

  // Trips CRUD
  app.post('/api/admin/trips', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = TripInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid trip data.', formatZodErrors(parsed.error));
    }
    const d = parsed.data;
    const res = await c.env.DB.prepare(
      `INSERT INTO trips (title_en, title_id, destination, start_date, end_date, price_idr, quota, seats_left, includes_json, itinerary_json, difficulty, status, cover_key, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        sanitizePlainText(d.title_en),
        sanitizePlainText(d.title_id),
        sanitizePlainText(d.destination),
        d.start_date,
        d.end_date,
        d.price_idr,
        d.quota,
        Math.min(d.seats_left, d.quota),
        d.includes_json,
        d.itinerary_json,
        sanitizePlainText(d.difficulty),
        d.status,
        d.cover_key ?? null,
        d.sort_order
      )
      .run();

    const id = res.meta.last_row_id;
    const created = await c.env.DB.prepare('SELECT * FROM trips WHERE id = ?').bind(id).first();
    return c.json({ ok: true, data: created }, 201);
  });

  app.put('/api/admin/trips/:id', async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) return jsonError(c, 400, 'INVALID_ID', 'Invalid trip ID');
    const existing = await c.env.DB.prepare('SELECT * FROM trips WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Trip not found');

    const body = await c.req.json().catch(() => null);
    const parsed = TripInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid trip data.', formatZodErrors(parsed.error));
    }
    await saveRevision(c.env.DB, 'trips', id, existing);
    const d = parsed.data;
    await c.env.DB.prepare(
      `UPDATE trips SET
        title_en = ?, title_id = ?, destination = ?, start_date = ?, end_date = ?,
        price_idr = ?, quota = ?, seats_left = ?, includes_json = ?, itinerary_json = ?,
        difficulty = ?, status = ?, cover_key = ?, sort_order = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(
        sanitizePlainText(d.title_en),
        sanitizePlainText(d.title_id),
        sanitizePlainText(d.destination),
        d.start_date,
        d.end_date,
        d.price_idr,
        d.quota,
        Math.min(d.seats_left, d.quota),
        d.includes_json,
        d.itinerary_json,
        sanitizePlainText(d.difficulty),
        d.status,
        d.cover_key ?? null,
        d.sort_order,
        id
      )
      .run();
    const updated = await c.env.DB.prepare('SELECT * FROM trips WHERE id = ?').bind(id).first();
    return c.json({ ok: true, data: updated });
  });

  app.delete('/api/admin/trips/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM trips WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Trip not found');
    await saveRevision(c.env.DB, 'trips', id, existing);
    await c.env.DB.prepare('DELETE FROM trips WHERE id = ?').bind(id).run();
    return c.json({ ok: true });
  });

  // Gear CRUD
  app.post('/api/admin/gear', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = GearInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid gear data.', formatZodErrors(parsed.error));
    }
    const d = parsed.data;
    const res = await c.env.DB.prepare(
      `INSERT INTO gear (name_en, name_id, category, price_per_day_idr, stock, photo_key, available, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        sanitizePlainText(d.name_en),
        sanitizePlainText(d.name_id),
        sanitizePlainText(d.category.toLowerCase()),
        d.price_per_day_idr,
        d.stock,
        d.photo_key ?? null,
        d.available,
        d.sort_order
      )
      .run();
    const created = await c.env.DB.prepare('SELECT * FROM gear WHERE id = ?')
      .bind(res.meta.last_row_id)
      .first();
    return c.json({ ok: true, data: created }, 201);
  });

  app.put('/api/admin/gear/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM gear WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Gear not found');
    const body = await c.req.json().catch(() => null);
    const parsed = GearInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid gear data.', formatZodErrors(parsed.error));
    }
    await saveRevision(c.env.DB, 'gear', id, existing);
    const d = parsed.data;
    await c.env.DB.prepare(
      `UPDATE gear SET
        name_en = ?, name_id = ?, category = ?, price_per_day_idr = ?, stock = ?,
        photo_key = ?, available = ?, sort_order = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(
        sanitizePlainText(d.name_en),
        sanitizePlainText(d.name_id),
        sanitizePlainText(d.category.toLowerCase()),
        d.price_per_day_idr,
        d.stock,
        d.photo_key ?? null,
        d.available,
        d.sort_order,
        id
      )
      .run();
    const updated = await c.env.DB.prepare('SELECT * FROM gear WHERE id = ?').bind(id).first();
    return c.json({ ok: true, data: updated });
  });

  app.delete('/api/admin/gear/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM gear WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Gear not found');
    await saveRevision(c.env.DB, 'gear', id, existing);
    await c.env.DB.prepare('DELETE FROM gear WHERE id = ?').bind(id).run();
    return c.json({ ok: true });
  });

  // Packages CRUD
  app.post('/api/admin/packages', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = PackageInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid package data.', formatZodErrors(parsed.error));
    }
    const d = parsed.data;
    const res = await c.env.DB.prepare(
      `INSERT INTO packages (programme, title_en, title_id, description_en, description_id, format, price_idr, sort_order, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        d.programme,
        sanitizePlainText(d.title_en),
        sanitizePlainText(d.title_id),
        sanitizePlainText(d.description_en),
        sanitizePlainText(d.description_id),
        sanitizePlainText(d.format),
        d.price_idr ?? null,
        d.sort_order,
        d.published
      )
      .run();
    const created = await c.env.DB.prepare('SELECT * FROM packages WHERE id = ?')
      .bind(res.meta.last_row_id)
      .first();
    return c.json({ ok: true, data: created }, 201);
  });

  app.put('/api/admin/packages/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM packages WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Package not found');
    const body = await c.req.json().catch(() => null);
    const parsed = PackageInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid package data.', formatZodErrors(parsed.error));
    }
    await saveRevision(c.env.DB, 'packages', id, existing);
    const d = parsed.data;
    await c.env.DB.prepare(
      `UPDATE packages SET
        programme = ?, title_en = ?, title_id = ?, description_en = ?, description_id = ?,
        format = ?, price_idr = ?, sort_order = ?, published = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(
        d.programme,
        sanitizePlainText(d.title_en),
        sanitizePlainText(d.title_id),
        sanitizePlainText(d.description_en),
        sanitizePlainText(d.description_id),
        sanitizePlainText(d.format),
        d.price_idr ?? null,
        d.sort_order,
        d.published,
        id
      )
      .run();
    const updated = await c.env.DB.prepare('SELECT * FROM packages WHERE id = ?').bind(id).first();
    return c.json({ ok: true, data: updated });
  });

  app.delete('/api/admin/packages/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM packages WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Package not found');
    await saveRevision(c.env.DB, 'packages', id, existing);
    await c.env.DB.prepare('DELETE FROM packages WHERE id = ?').bind(id).run();
    return c.json({ ok: true });
  });

  // Testimonials CRUD
  app.post('/api/admin/testimonials', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = TestimonialInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid testimonial.', formatZodErrors(parsed.error));
    }
    const d = parsed.data;
    const res = await c.env.DB.prepare(
      `INSERT INTO testimonials (venture, author_name, role, quote_en, quote_id, photo_key, consent, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        sanitizePlainText(d.venture),
        sanitizePlainText(d.author_name),
        sanitizePlainText(d.role),
        sanitizePlainText(d.quote_en),
        sanitizePlainText(d.quote_id),
        d.photo_key ?? null,
        d.consent,
        d.published
      )
      .run();
    const created = await c.env.DB.prepare('SELECT * FROM testimonials WHERE id = ?')
      .bind(res.meta.last_row_id)
      .first();
    return c.json({ ok: true, data: created }, 201);
  });

  app.put('/api/admin/testimonials/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM testimonials WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Testimonial not found');
    const body = await c.req.json().catch(() => null);
    const parsed = TestimonialInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid testimonial.', formatZodErrors(parsed.error));
    }
    await saveRevision(c.env.DB, 'testimonials', id, existing);
    const d = parsed.data;
    await c.env.DB.prepare(
      `UPDATE testimonials SET
        venture = ?, author_name = ?, role = ?, quote_en = ?, quote_id = ?,
        photo_key = ?, consent = ?, published = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(
        sanitizePlainText(d.venture),
        sanitizePlainText(d.author_name),
        sanitizePlainText(d.role),
        sanitizePlainText(d.quote_en),
        sanitizePlainText(d.quote_id),
        d.photo_key ?? null,
        d.consent,
        d.published,
        id
      )
      .run();
    const updated = await c.env.DB.prepare('SELECT * FROM testimonials WHERE id = ?').bind(id).first();
    return c.json({ ok: true, data: updated });
  });

  app.delete('/api/admin/testimonials/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM testimonials WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Testimonial not found');
    await saveRevision(c.env.DB, 'testimonials', id, existing);
    await c.env.DB.prepare('DELETE FROM testimonials WHERE id = ?').bind(id).run();
    return c.json({ ok: true });
  });

  // Projects CRUD
  app.post('/api/admin/projects', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = ProjectInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid project.', formatZodErrors(parsed.error));
    }
    const d = parsed.data;
    const res = await c.env.DB.prepare(
      `INSERT INTO projects (slug, title_en, title_id, tagline_en, tagline_id, body_md_en, body_md_id, cover_key, gallery_json, links_json, tags, sort_order, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        d.slug,
        sanitizePlainText(d.title_en),
        sanitizePlainText(d.title_id),
        sanitizePlainText(d.tagline_en),
        sanitizePlainText(d.tagline_id),
        sanitizeMarkdownText(d.body_md_en),
        sanitizeMarkdownText(d.body_md_id),
        d.cover_key ?? null,
        d.gallery_json,
        d.links_json,
        sanitizePlainText(d.tags),
        d.sort_order,
        d.published
      )
      .run();
    const created = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?')
      .bind(res.meta.last_row_id)
      .first();
    return c.json({ ok: true, data: created }, 201);
  });

  app.put('/api/admin/projects/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Project not found');
    const body = await c.req.json().catch(() => null);
    const parsed = ProjectInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid project.', formatZodErrors(parsed.error));
    }
    await saveRevision(c.env.DB, 'projects', id, existing);
    const d = parsed.data;
    await c.env.DB.prepare(
      `UPDATE projects SET
        slug = ?, title_en = ?, title_id = ?, tagline_en = ?, tagline_id = ?,
        body_md_en = ?, body_md_id = ?, cover_key = ?, gallery_json = ?, links_json = ?,
        tags = ?, sort_order = ?, published = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(
        d.slug,
        sanitizePlainText(d.title_en),
        sanitizePlainText(d.title_id),
        sanitizePlainText(d.tagline_en),
        sanitizePlainText(d.tagline_id),
        sanitizeMarkdownText(d.body_md_en),
        sanitizeMarkdownText(d.body_md_id),
        d.cover_key ?? null,
        d.gallery_json,
        d.links_json,
        sanitizePlainText(d.tags),
        d.sort_order,
        d.published,
        id
      )
      .run();
    const updated = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first();
    return c.json({ ok: true, data: updated });
  });

  app.delete('/api/admin/projects/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Project not found');
    await saveRevision(c.env.DB, 'projects', id, existing);
    await c.env.DB.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();
    return c.json({ ok: true });
  });

  // Timeline CRUD
  app.post('/api/admin/timeline', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = TimelineInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid timeline entry.', formatZodErrors(parsed.error));
    }
    const d = parsed.data;
    const res = await c.env.DB.prepare(
      `INSERT INTO timeline (period, title_en, title_id, detail_en, detail_id, category, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        sanitizePlainText(d.period),
        sanitizePlainText(d.title_en),
        sanitizePlainText(d.title_id),
        sanitizePlainText(d.detail_en),
        sanitizePlainText(d.detail_id),
        d.category,
        d.sort_order
      )
      .run();
    const created = await c.env.DB.prepare('SELECT * FROM timeline WHERE id = ?')
      .bind(res.meta.last_row_id)
      .first();
    return c.json({ ok: true, data: created }, 201);
  });

  app.put('/api/admin/timeline/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM timeline WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Timeline item not found');
    const body = await c.req.json().catch(() => null);
    const parsed = TimelineInputSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid timeline entry.', formatZodErrors(parsed.error));
    }
    await saveRevision(c.env.DB, 'timeline', id, existing);
    const d = parsed.data;
    await c.env.DB.prepare(
      `UPDATE timeline SET
        period = ?, title_en = ?, title_id = ?, detail_en = ?, detail_id = ?,
        category = ?, sort_order = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(
        sanitizePlainText(d.period),
        sanitizePlainText(d.title_en),
        sanitizePlainText(d.title_id),
        sanitizePlainText(d.detail_en),
        sanitizePlainText(d.detail_id),
        d.category,
        d.sort_order,
        id
      )
      .run();
    const updated = await c.env.DB.prepare('SELECT * FROM timeline WHERE id = ?').bind(id).first();
    return c.json({ ok: true, data: updated });
  });

  app.delete('/api/admin/timeline/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM timeline WHERE id = ?').bind(id).first();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Timeline item not found');
    await saveRevision(c.env.DB, 'timeline', id, existing);
    await c.env.DB.prepare('DELETE FROM timeline WHERE id = ?').bind(id).run();
    return c.json({ ok: true });
  });

  // Reorder lists (trips, gear, packages, projects, timeline)
  app.patch('/api/admin/reorder/:table', async (c) => {
    const table = c.req.param('table');
    const allowedTables = new Set(['trips', 'gear', 'packages', 'projects', 'timeline']);
    if (!allowedTables.has(table)) {
      return jsonError(c, 400, 'INVALID_TABLE', 'Cannot reorder this table.');
    }
    const body = await c.req.json().catch(() => null);
    const parsed = ReorderSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid IDs list.', formatZodErrors(parsed.error));
    }
    for (let idx = 0; idx < parsed.data.ids.length; idx++) {
      await c.env.DB.prepare(`UPDATE ${table} SET sort_order = ? WHERE id = ?`)
        .bind(idx + 1, parsed.data.ids[idx])
        .run();
    }
    return c.json({ ok: true });
  });

  // Settings update
  app.put('/api/admin/settings', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = SiteSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(c, 400, 'VALIDATION_ERROR', 'Invalid site settings.', formatZodErrors(parsed.error));
    }
    const existing = await c.env.DB.prepare('SELECT value_json FROM settings WHERE key = ?')
      .bind('site')
      .first<{ value_json: string }>();
    if (existing) {
      await saveRevision(c.env.DB, 'settings', 'site', parseJsonSafe(existing.value_json, DEFAULT_SITE_SETTINGS));
    }
    await c.env.DB.prepare('INSERT OR REPLACE INTO settings (key, value_json) VALUES (?, ?)')
      .bind('site', JSON.stringify(parsed.data))
      .run();
    return c.json({ ok: true, data: parsed.data });
  });

  // Media upload to R2
  app.post('/api/admin/media', async (c) => {
    const form = await c.req.formData().catch(() => null);
    if (!form) {
      return jsonError(c, 400, 'INVALID_FORM', 'Expected multipart/form-data.');
    }
    const file = form.get('file');
    if (!(file instanceof File)) {
      return jsonError(c, 400, 'MISSING_FILE', 'Image file is required.');
    }
    if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.type as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number])) {
      return jsonError(
        c,
        400,
        'UNSUPPORTED_TYPE',
        'Only JPEG, PNG, and WebP images are allowed.'
      );
    }
    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return jsonError(c, 400, 'FILE_TOO_LARGE', 'Image must be 5 MB or smaller.');
    }

    const metaParsed = MediaMetaSchema.safeParse({
      alt_en: String(form.get('alt_en') || ''),
      alt_id: String(form.get('alt_id') || ''),
      width: Number(form.get('width') || 0),
      height: Number(form.get('height') || 0),
    });
    if (!metaParsed.success) {
      return jsonError(
        c,
        400,
        'VALIDATION_ERROR',
        'Alt text (EN & ID) and dimensions are required.',
        formatZodErrors(metaParsed.error)
      );
    }

    const ext = file.type === 'image/webp' ? 'webp' : file.type === 'image/png' ? 'png' : 'jpg';
    const baseName = (file.name || 'upload')
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'image';
    const r2Key = `uploads/${Date.now()}-${baseName}.${ext}`;
    const bytes = await file.arrayBuffer();

    await c.env.MEDIA.put(r2Key, bytes, {
      httpMetadata: { contentType: file.type },
    });

    const res = await c.env.DB.prepare(
      'INSERT INTO media (r2_key, alt_en, alt_id, width, height) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(
        r2Key,
        sanitizePlainText(metaParsed.data.alt_en),
        sanitizePlainText(metaParsed.data.alt_id),
        metaParsed.data.width,
        metaParsed.data.height
      )
      .run();

    const record = await c.env.DB.prepare('SELECT * FROM media WHERE id = ?')
      .bind(res.meta.last_row_id)
      .first();

    return c.json({ ok: true, data: record, url: `/api/media/${r2Key}` }, 201);
  });

  app.delete('/api/admin/media/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT * FROM media WHERE id = ?')
      .bind(id)
      .first<{ id: number; r2_key: string }>();
    if (!existing) return jsonError(c, 404, 'NOT_FOUND', 'Media record not found.');
    await c.env.MEDIA.delete(existing.r2_key);
    await c.env.DB.prepare('DELETE FROM media WHERE id = ?').bind(id).run();
    return c.json({ ok: true });
  });

  // Restore revision
  app.post('/api/admin/revisions/:id/restore', async (c) => {
    const id = Number(c.req.param('id'));
    const rev = await c.env.DB.prepare('SELECT * FROM revisions WHERE id = ?')
      .bind(id)
      .first<{ id: number; table_name: string; record_id: string; snapshot_json: string }>();
    if (!rev) return jsonError(c, 404, 'NOT_FOUND', 'Revision not found');

    const snap = parseJsonSafe<Record<string, unknown>>(rev.snapshot_json, {});

    if (rev.table_name === 'settings' && rev.record_id === 'site') {
      const current = await c.env.DB.prepare('SELECT value_json FROM settings WHERE key = ?')
        .bind('site')
        .first<{ value_json: string }>();
      if (current) {
        await saveRevision(c.env.DB, 'settings', 'site', parseJsonSafe(current.value_json, {}));
      }
      await c.env.DB.prepare('INSERT OR REPLACE INTO settings (key, value_json) VALUES (?, ?)')
        .bind('site', JSON.stringify(snap))
        .run();
      return c.json({ ok: true, restored: rev.table_name });
    }

    const numericTables = new Set([
      'trips',
      'gear',
      'packages',
      'testimonials',
      'projects',
      'timeline',
    ]);

    if (rev.table_name === 'ventures') {
      const current = await c.env.DB.prepare('SELECT * FROM ventures WHERE slug = ?')
        .bind(rev.record_id)
        .first();
      if (current) await saveRevision(c.env.DB, 'ventures', rev.record_id, current);
      await c.env.DB.prepare(
        `UPDATE ventures SET
          name = ?, accent_colour = ?, logo_key = ?,
          hero_title_en = ?, hero_title_id = ?, hero_text_en = ?, hero_text_id = ?,
          story_en = ?, story_id = ?, offer_en = ?, offer_id = ?,
          meta_json = ?, faq_json = ?, updated_at = datetime('now')
         WHERE slug = ?`
      )
        .bind(
          snap.name,
          snap.accent_colour,
          snap.logo_key ?? null,
          snap.hero_title_en,
          snap.hero_title_id,
          snap.hero_text_en,
          snap.hero_text_id,
          snap.story_en,
          snap.story_id,
          snap.offer_en ?? '',
          snap.offer_id ?? '',
          snap.meta_json ?? '{}',
          snap.faq_json ?? '[]',
          rev.record_id
        )
        .run();
      return c.json({ ok: true, restored: 'ventures' });
    }

    if (!numericTables.has(rev.table_name)) {
      return jsonError(c, 400, 'UNSUPPORTED_RESTORE', 'Cannot restore this table.');
    }

    const recId = Number(rev.record_id);
    const current = await c.env.DB.prepare(`SELECT * FROM ${rev.table_name} WHERE id = ?`)
      .bind(recId)
      .first();
    if (current) {
      await saveRevision(c.env.DB, rev.table_name, recId, current);
    }

    const keys = Object.keys(snap).filter((k) => k !== 'id' && k !== 'updated_at');
    if (keys.length === 0) {
      return jsonError(c, 400, 'EMPTY_SNAPSHOT', 'Revision snapshot has no fields.');
    }

    if (current) {
      const sets = keys.map((k) => `${k} = ?`).join(', ');
      await c.env.DB.prepare(
        `UPDATE ${rev.table_name} SET ${sets}, updated_at = datetime('now') WHERE id = ?`
      )
        .bind(...keys.map((k) => snap[k]), recId)
        .run();
    } else {
      const cols = ['id', ...keys].join(', ');
      const placeholders = ['?', ...keys.map(() => '?')].join(', ');
      await c.env.DB.prepare(
        `INSERT INTO ${rev.table_name} (${cols}) VALUES (${placeholders})`
      )
        .bind(recId, ...keys.map((k) => snap[k]))
        .run();
    }

    return c.json({ ok: true, restored: rev.table_name });
  });

  return app;
}
