import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createApiApp } from './app';
import { createLocalD1, createLocalMediaBucket } from './local-adapter';
import { issueSessionToken } from './auth';
import type { WorkerEnv } from './db-types';

function createTestEnv(): { env: WorkerEnv; cleanup: () => void } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rifki-test-'));
  const dbPath = path.join(dir, 'test.sqlite');
  const db = createLocalD1(dbPath);
  const raw = new DatabaseSync(dbPath);
  raw.exec(fs.readFileSync(path.resolve('migrations/0001_init.sql'), 'utf8'));
  raw.close();

  const media = createLocalMediaBucket(path.join(dir, 'media'));
  const env: WorkerEnv = {
    DB: db,
    MEDIA: media,
    ADMIN_EMAILS: 'rfkaryan@gmail.com',
    ADMIN_SESSION_SECRET: 'test-session-secret-at-least-32-chars-long',
    ADMIN_PASSCODE: 'secret-passcode-123',
  };
  return {
    env,
    cleanup: () => fs.rmSync(dir, { recursive: true, force: true }),
  };
}

test('admin routes reject unauthenticated requests with 401', async () => {
  const { env, cleanup } = createTestEnv();
  try {
    const app = createApiApp();
    const res = await app.fetch(new Request('http://localhost/api/admin/overview'), env);
    assert.equal(res.status, 401);

    const postRes = await app.fetch(
      new Request('http://localhost/api/admin/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title_en: 'Test' }),
      }),
      env
    );
    assert.equal(postRes.status, 401);
  } finally {
    cleanup();
  }
});

test('admin routes validate input with Zod and filter draft/unconsented records on public API', async () => {
  const { env, cleanup } = createTestEnv();
  try {
    const app = createApiApp();
    const token = await issueSessionToken('rfkaryan@gmail.com', env);
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    // 1. Zod validation error on missing required fields
    const badRes = await app.fetch(
      new Request('http://localhost/api/admin/trips', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ title_en: '' }),
      }),
      env
    );
    assert.equal(badRes.status, 400);
    const badJson = (await badRes.json()) as { ok: boolean; error: { code: string } };
    assert.equal(badJson.ok, false);
    assert.equal(badJson.error.code, 'VALIDATION_ERROR');

    // 2. Insert a draft trip and an open trip
    const draftRes = await app.fetch(
      new Request('http://localhost/api/admin/trips', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title_en: 'Draft Trip',
          title_id: 'Trip Draf',
          destination: 'Bandung',
          start_date: '2027-01-10',
          end_date: '2027-01-11',
          price_idr: 100000,
          quota: 10,
          seats_left: 10,
          status: 'draft',
        }),
      }),
      env
    );
    assert.equal(draftRes.status, 201);

    const openRes = await app.fetch(
      new Request('http://localhost/api/admin/trips', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title_en: 'Open Trip',
          title_id: 'Trip Terbuka',
          destination: 'Garut',
          start_date: '2027-02-10',
          end_date: '2027-02-11',
          price_idr: 250000,
          quota: 10,
          seats_left: 4,
          status: 'open',
        }),
      }),
      env
    );
    assert.equal(openRes.status, 201);

    // 3. Insert testimonial without consent vs with consent
    await app.fetch(
      new Request('http://localhost/api/admin/testimonials', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          venture: 'pascal-academy',
          author_name: 'No Consent',
          role: 'Parent',
          quote_en: 'Hidden',
          quote_id: 'Tersembunyi',
          consent: 0,
          published: 1,
        }),
      }),
      env
    );
    await app.fetch(
      new Request('http://localhost/api/admin/testimonials', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          venture: 'pascal-academy',
          author_name: 'Consented Parent',
          role: 'Parent',
          quote_en: 'Visible quote',
          quote_id: 'Kutipan terlihat',
          consent: 1,
          published: 1,
        }),
      }),
      env
    );

    // 4. Public bootstrap only returns open trip & consented published testimonial
    const pubRes = await app.fetch(new Request('http://localhost/api/public/bootstrap'), env);
    assert.equal(pubRes.status, 200);
    assert.ok(pubRes.headers.get('cache-control')?.includes('max-age=60'));
    const pubJson = (await pubRes.json()) as {
      ok: boolean;
      data: {
        trips: Array<{ title_en: string }>;
        testimonials: Array<{ author_name: string }>;
      };
    };
    assert.equal(pubJson.data.trips.length, 1);
    assert.equal(pubJson.data.trips[0].title_en, 'Open Trip');
    assert.equal(pubJson.data.testimonials.length, 1);
    assert.equal(pubJson.data.testimonials[0].author_name, 'Consented Parent');
  } finally {
    cleanup();
  }
});
