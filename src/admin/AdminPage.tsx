import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  History,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { SeoHead } from '../components/SeoHead';
import { adminFetch, type AdminOverviewData } from './adminApi';
import { MediaManager } from './MediaManager';
import {
  GearInputSchema,
  PackageInputSchema,
  ProjectInputSchema,
  SiteSettingsSchema,
  TestimonialInputSchema,
  TimelineInputSchema,
  TripInputSchema,
  VentureUpdateSchema,
} from '../../shared/schemas';

type AdminTab =
  | 'overview'
  | 'ventures'
  | 'trips'
  | 'gear'
  | 'packages'
  | 'projects'
  | 'timeline'
  | 'testimonials'
  | 'media'
  | 'revisions'
  | 'settings';

export function AdminPage() {
  const { adminToken, setAdminToken, refreshBootstrap } = useSite();
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    mode: string;
    hasPasscode: boolean;
    authenticated: boolean;
    email: string | null;
  }>({
    loading: true,
    mode: 'local-session',
    hasPasscode: false,
    authenticated: false,
    email: null,
  });

  const [passcodeInput, setPasscodeInput] = useState('');
  const [emailInput, setEmailInput] = useState('rfkaryan@gmail.com');
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<number | null>(null);

  const checkAuthStatus = useCallback(async () => {
    try {
      const headers: HeadersInit = {};
      if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;
      const res = await fetch('/api/auth/status', { headers });
      const json = (await res.json()) as {
        mode: string;
        hasPasscode: boolean;
        authenticated: boolean;
        email: string | null;
      };
      setAuthStatus({
        loading: false,
        mode: json.mode,
        hasPasscode: json.hasPasscode,
        authenticated: json.authenticated,
        email: json.email,
      });
    } catch {
      setAuthStatus((prev) => ({ ...prev, loading: false }));
    }
  }, [adminToken]);

  const loadOverview = useCallback(async () => {
    try {
      setErrorMsg(null);
      const data = await adminFetch<AdminOverviewData>('/api/admin/overview', adminToken);
      setOverview(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load admin overview');
    }
  }, [adminToken]);

  useEffect(() => {
    void checkAuthStatus();
  }, [checkAuthStatus]);

  useEffect(() => {
    if (authStatus.authenticated) {
      void loadOverview();
    }
  }, [authStatus.authenticated, loadOverview]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const endpoint = authStatus.hasPasscode ? '/api/auth/login' : '/api/auth/setup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput, email: emailInput }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        token?: string;
        error?: { message?: string };
      };
      if (!res.ok || !json.token) {
        setAuthError(json.error?.message || 'Authentication failed');
        return;
      }
      setAdminToken(json.token);
      setPasscodeInput('');
      await checkAuthStatus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Request failed');
    }
  };

  const syncAll = async (message?: string) => {
    await Promise.all([loadOverview(), refreshBootstrap()]);
    if (message) {
      setBusyMsg(message);
      window.setTimeout(() => setBusyMsg(null), 2500);
    }
  };

  const handleReorder = async (
    table: 'trips' | 'gear' | 'packages' | 'projects' | 'timeline',
    ids: number[]
  ) => {
    try {
      await adminFetch(`/api/admin/reorder/${table}`, adminToken, {
        method: 'PATCH',
        body: JSON.stringify({ ids }),
      });
      await syncAll('Order saved');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Reorder failed');
    }
  };

  const moveItem = async (
    table: 'trips' | 'gear' | 'packages' | 'projects' | 'timeline',
    list: Array<{ id: number }>,
    index: number,
    dir: -1 | 1
  ) => {
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const ids = list.map((x) => x.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    await handleReorder(table, ids);
  };

  const handleDropReorder = async (
    table: 'trips' | 'gear' | 'packages' | 'projects' | 'timeline',
    list: Array<{ id: number }>,
    targetId: number
  ) => {
    if (draggedId === null || draggedId === targetId) return;
    const ids = list.map((x) => x.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    setDraggedId(null);
    await handleReorder(table, ids);
  };

  // --- Auth Gate ---
  if (authStatus.loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 font-mono text-sm">
        <SeoHead title="Admin — Loading" description="Admin dashboard" noindex />
        Checking authentication...
      </div>
    );
  }

  if (!authStatus.authenticated) {
    return (
      <div className="bg-graph-light min-h-[75vh] flex items-center justify-center px-4 py-12">
        <SeoHead title="Admin Sign In" description="Protected admin dashboard" noindex />
        <form
          onSubmit={handleAuthSubmit}
          className="neo-card rounded-2xl bg-white p-6 sm:p-8 max-w-md w-full space-y-5"
        >
          <div className="flex items-center gap-2 text-[#2438d6]">
            <Lock className="w-5 h-5" />
            <span className="font-mono text-xs uppercase tracking-wider">
              {authStatus.mode === 'cloudflare-access'
                ? 'Cloudflare Access Required'
                : authStatus.hasPasscode
                ? 'Admin Sign In'
                : 'First-Run Admin Setup'}
            </span>
          </div>

          <h1 className="font-display text-2xl font-extrabold text-[#10143a]">
            {authStatus.hasPasscode
              ? 'Sign in to Admin Dashboard'
              : 'Claim Your Local Admin Passcode'}
          </h1>

          <p className="text-sm text-[#10143a]/75">
            {authStatus.mode === 'cloudflare-access'
              ? 'This endpoint requires a valid Cf-Access-Jwt-Assertion header from Cloudflare Zero Trust.'
              : authStatus.hasPasscode
              ? 'Enter your allow-listed email and admin passcode. Session stays in memory only.'
              : 'Set an admin passcode (min 8 characters) to protect /api/admin/* in this environment.'}
          </p>

          {authStatus.mode !== 'cloudflare-access' && (
            <>
              <div>
                <label htmlFor="admin-email" className="block font-mono text-xs mb-1">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 border-2 border-[#10143a] rounded-xl text-sm"
                />
              </div>

              <div>
                <label htmlFor="admin-passcode" className="block font-mono text-xs mb-1">
                  Passcode
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  required
                  minLength={8}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2.5 border-2 border-[#10143a] rounded-xl text-sm"
                />
              </div>

              {authError && (
                <p role="alert" className="text-sm font-medium text-[#dc2626]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                className="neo-btn w-full py-3 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full cursor-pointer"
              >
                {authStatus.hasPasscode ? 'Sign In' : 'Create Passcode & Enter'}
              </button>
            </>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="bg-graph-light min-h-screen py-8 sm:py-12">
      <SeoHead title="Admin Dashboard — Rifki Aria Nugraha" description="CMS Admin" noindex />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Header bar */}
        <div className="neo-card rounded-2xl bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-[#2438d6]">
              Signed in as {overview?.adminEmail || authStatus.email} ({authStatus.mode})
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
              Content &amp; Ventures Admin
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="px-4 py-2 border-2 border-[#10143a] rounded-full text-xs font-bold bg-[#f6f7ff] hover:bg-[#ffd23f] inline-flex items-center gap-1.5"
            >
              <span>Preview Live Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            {authStatus.mode === 'local-session' && (
              <button
                type="button"
                onClick={() => {
                  setAdminToken(null);
                  setOverview(null);
                  void checkAuthStatus();
                }}
                className="px-4 py-2 border-2 border-[#10143a] rounded-full text-xs font-mono hover:bg-[#fee2e2] cursor-pointer"
              >
                Sign out
              </button>
            )}
          </div>
        </div>

        {busyMsg && (
          <div role="status" className="px-4 py-3 rounded-xl bg-[#7ce8bf] border-2 border-[#10143a] font-mono text-xs font-medium">
            {busyMsg}
          </div>
        )}
        {errorMsg && (
          <div role="alert" className="px-4 py-3 rounded-xl bg-[#fee2e2] border-2 border-[#dc2626] font-mono text-xs text-[#dc2626]">
            {errorMsg}
          </div>
        )}

        {/* Navigation tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['overview', 'Overview'],
              ['ventures', 'Ventures'],
              ['trips', 'Trips'],
              ['gear', 'Gear'],
              ['packages', 'Packages'],
              ['projects', 'Projects'],
              ['timeline', 'Timeline'],
              ['testimonials', 'Testimonials'],
              ['media', 'Media (R2)'],
              ['revisions', 'Revisions'],
              ['settings', 'Settings'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2 rounded-full border-2 border-[#10143a] font-mono text-xs font-medium cursor-pointer ${
                tab === key
                  ? 'bg-[#10143a] text-[#ffd23f]'
                  : 'bg-white text-[#10143a] hover:bg-[#ffd23f]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {!overview ? (
          <div className="p-8 font-mono text-sm">Loading database records...</div>
        ) : (
          <div>
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {(
                    [
                      ['Ventures', overview.ventures.length, 'ventures'],
                      ['Open Trips', overview.trips.length, 'trips'],
                      ['Gear Items', overview.gear.length, 'gear'],
                      ['Packages', overview.packages.length, 'packages'],
                      ['Projects', overview.projects.length, 'projects'],
                      ['Timeline', overview.timeline.length, 'timeline'],
                      ['Testimonials', overview.testimonials.length, 'testimonials'],
                      ['Media Files', overview.media.length, 'media'],
                    ] as Array<[string, number, AdminTab]>
                  ).map(([label, count, targetTab]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setTab(targetTab)}
                      className="neo-card-sm rounded-xl bg-white p-5 text-left hover:bg-[#ffd23f]/30 cursor-pointer"
                    >
                      <p className="font-mono text-xs text-[#10143a]/70">{label}</p>
                      <p className="font-display text-3xl font-extrabold tabular-nums mt-1">
                        {count}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="neo-card-sm rounded-2xl bg-white p-6 space-y-3">
                  <h2 className="font-display text-xl font-bold">Quick Public Previews</h2>
                  <div className="flex flex-wrap gap-3 text-sm font-mono">
                    <Link to="/fourseasons" className="underline text-[#ff6b4a]">/fourseasons</Link>
                    <Link to="/pascal-journey" className="underline text-[#10b981]">/pascal-journey</Link>
                    <Link to="/pascal-academy" className="underline text-[#2438d6]">/pascal-academy</Link>
                    <Link to="/journey" className="underline">/journey</Link>
                    <Link to="/contact" className="underline">/contact</Link>
                  </div>
                </div>
              </div>
            )}

            {tab === 'ventures' && (
              <VenturesEditor
                ventures={overview.ventures}
                token={adminToken}
                onSaved={() => syncAll('Venture updated')}
                onError={setErrorMsg}
              />
            )}

            {tab === 'trips' && (
              <TripsEditor
                trips={overview.trips}
                token={adminToken}
                onSaved={() => syncAll('Trips updated')}
                onError={setErrorMsg}
                onMove={(idx, dir) => moveItem('trips', overview.trips, idx, dir)}
                onDragStart={setDraggedId}
                onDrop={(id) => handleDropReorder('trips', overview.trips, id)}
              />
            )}

            {tab === 'gear' && (
              <GearEditor
                gear={overview.gear}
                token={adminToken}
                onSaved={() => syncAll('Gear updated')}
                onError={setErrorMsg}
                onMove={(idx, dir) => moveItem('gear', overview.gear, idx, dir)}
                onDragStart={setDraggedId}
                onDrop={(id) => handleDropReorder('gear', overview.gear, id)}
              />
            )}

            {tab === 'packages' && (
              <PackagesEditor
                packages={overview.packages}
                token={adminToken}
                onSaved={() => syncAll('Packages updated')}
                onError={setErrorMsg}
                onMove={(idx, dir) => moveItem('packages', overview.packages, idx, dir)}
              />
            )}

            {tab === 'projects' && (
              <ProjectsEditor
                projects={overview.projects}
                token={adminToken}
                onSaved={() => syncAll('Projects updated')}
                onError={setErrorMsg}
                onMove={(idx, dir) => moveItem('projects', overview.projects, idx, dir)}
              />
            )}

            {tab === 'timeline' && (
              <TimelineEditor
                timeline={overview.timeline}
                token={adminToken}
                onSaved={() => syncAll('Timeline updated')}
                onError={setErrorMsg}
                onMove={(idx, dir) => moveItem('timeline', overview.timeline, idx, dir)}
              />
            )}

            {tab === 'testimonials' && (
              <TestimonialsEditor
                testimonials={overview.testimonials}
                token={adminToken}
                onSaved={() => syncAll('Testimonials updated')}
                onError={setErrorMsg}
              />
            )}

            {tab === 'media' && (
              <MediaManager
                media={overview.media}
                token={adminToken}
                onChanged={() => syncAll('Media library updated')}
              />
            )}

            {tab === 'revisions' && (
              <div className="space-y-3">
                <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                  <History className="w-5 h-5" />
                  <span>Recent Revisions (Last 10 per record)</span>
                </h2>
                {overview.revisions.length === 0 ? (
                  <p className="font-mono text-sm text-[#10143a]/70">
                    No revisions saved yet. Editing or deleting a record creates an undo snapshot automatically.
                  </p>
                ) : (
                  overview.revisions.map((rev) => (
                    <div
                      key={rev.id}
                      className="neo-card-sm rounded-xl bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <p className="font-mono text-xs text-[#2438d6]">
                          {rev.table_name} #{rev.record_id} · {rev.created_at}
                        </p>
                        <p className="font-mono text-xs text-[#10143a]/70 truncate max-w-2xl">
                          {rev.snapshot_json}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await adminFetch(`/api/admin/revisions/${rev.id}/restore`, adminToken, {
                              method: 'POST',
                            });
                            await syncAll('Revision restored');
                          } catch (err) {
                            setErrorMsg(err instanceof Error ? err.message : 'Restore failed');
                          }
                        }}
                        className="neo-btn px-4 py-2 bg-[#ffd23f] text-[#10143a] text-xs font-bold rounded-full inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restore</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'settings' && (
              <SettingsEditor
                settings={overview.settings}
                token={adminToken}
                onSaved={() => syncAll('Settings saved')}
                onError={setErrorMsg}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// --- Sub-Editors ---

function VenturesEditor({
  ventures,
  token,
  onSaved,
  onError,
}: {
  ventures: AdminOverviewData['ventures'];
  token: string | null;
  onSaved: () => Promise<void>;
  onError: (msg: string | null) => void;
}) {
  const baseTemplates: AdminOverviewData['ventures'] = [
    {
      id: 0,
      slug: 'fourseasons',
      name: 'Fourseasons',
      accent_colour: '#ff6b4a',
      logo_key: null,
      hero_title_en: '',
      hero_title_id: '',
      hero_text_en: '',
      hero_text_id: '',
      story_en: '',
      story_id: '',
      offer_en: '',
      offer_id: '',
      meta_json: '{}',
      faq_json: '[]',
      updated_at: '',
    },
    {
      id: 0,
      slug: 'pascal-journey',
      name: 'Pascal Journey',
      accent_colour: '#10b981',
      logo_key: null,
      hero_title_en: '',
      hero_title_id: '',
      hero_text_en: '',
      hero_text_id: '',
      story_en: '',
      story_id: '',
      offer_en: '',
      offer_id: '',
      meta_json: '{}',
      faq_json: '[]',
      updated_at: '',
    },
    {
      id: 0,
      slug: 'pascal-academy',
      name: 'Pascal Academy',
      accent_colour: '#2438d6',
      logo_key: null,
      hero_title_en: '',
      hero_title_id: '',
      hero_text_en: '',
      hero_text_id: '',
      story_en: '',
      story_id: '',
      offer_en: '',
      offer_id: '',
      meta_json: '{}',
      faq_json: '[]',
      updated_at: '',
    },
  ];
  const mergedVentures = baseTemplates.map(
    (tpl) => ventures.find((v) => v.slug === tpl.slug) || tpl
  );

  const [selectedSlug, setSelectedSlug] = useState<string>(mergedVentures[0].slug);
  const current = mergedVentures.find((v) => v.slug === selectedSlug) || mergedVentures[0];
  const [form, setForm] = useState(() => ({ ...current }));

  useEffect(() => {
    const match = mergedVentures.find((v) => v.slug === selectedSlug);
    if (match) setForm({ ...match });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSlug, ventures]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const parsed = VentureUpdateSchema.safeParse({
      name: form.name,
      accent_colour: form.accent_colour,
      logo_key: form.logo_key || '',
      hero_title_en: form.hero_title_en,
      hero_title_id: form.hero_title_id,
      hero_text_en: form.hero_text_en,
      hero_text_id: form.hero_text_id,
      story_en: form.story_en,
      story_id: form.story_id,
      offer_en: form.offer_en,
      offer_id: form.offer_id,
      meta_json: form.meta_json,
      faq_json: form.faq_json,
    });
    if (!parsed.success) {
      onError(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' | '));
      return;
    }
    try {
      await adminFetch(`/api/admin/ventures/${current.slug}`, token, {
        method: 'PUT',
        body: JSON.stringify(parsed.data),
      });
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {mergedVentures.map((v) => (
          <button
            key={v.slug}
            type="button"
            onClick={() => setSelectedSlug(v.slug)}
            className={`px-4 py-2 rounded-full border-2 border-[#10143a] text-xs font-bold cursor-pointer ${
              selectedSlug === v.slug ? 'bg-[#ffd23f]' : 'bg-white'
            }`}
          >
            {v.name}
          </button>
        ))}
      </div>

      <form onSubmit={save} className="neo-card-sm rounded-2xl bg-white p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-mono text-xs mb-1">Venture Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-xs mb-1">Accent Colour</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.accent_colour}
                onChange={(e) => setForm({ ...form, accent_colour: e.target.value })}
                className="w-10 h-10 border-2 border-[#10143a] rounded cursor-pointer"
              />
              <input
                type="text"
                value={form.accent_colour}
                onChange={(e) => setForm({ ...form, accent_colour: e.target.value })}
                className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block font-mono text-xs mb-1">Cover / Logo URL</label>
            <input
              type="text"
              value={form.logo_key || ''}
              onChange={(e) => setForm({ ...form, logo_key: e.target.value })}
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-xs mb-1">Hero Title (EN)</label>
            <input
              type="text"
              value={form.hero_title_en}
              onChange={(e) => setForm({ ...form, hero_title_en: e.target.value })}
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-xs mb-1">Hero Title (ID)</label>
            <input
              type="text"
              value={form.hero_title_id}
              onChange={(e) => setForm({ ...form, hero_title_id: e.target.value })}
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-xs mb-1">Hero Summary (EN)</label>
            <textarea
              rows={2}
              value={form.hero_text_en}
              onChange={(e) => setForm({ ...form, hero_text_en: e.target.value })}
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-xs mb-1">Hero Summary (ID)</label>
            <textarea
              rows={2}
              value={form.hero_text_id}
              onChange={(e) => setForm({ ...form, hero_text_id: e.target.value })}
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-xs mb-1">Story (EN)</label>
            <textarea
              rows={4}
              value={form.story_en}
              onChange={(e) => setForm({ ...form, story_en: e.target.value })}
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-xs mb-1">Story (ID)</label>
            <textarea
              rows={4}
              value={form.story_id}
              onChange={(e) => setForm({ ...form, story_id: e.target.value })}
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-xs mb-1">Structured Meta JSON</label>
            <textarea
              rows={4}
              value={form.meta_json}
              onChange={(e) => setForm({ ...form, meta_json: e.target.value })}
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-xs"
            />
          </div>
          <div>
            <label className="block font-mono text-xs mb-1">FAQ JSON</label>
            <textarea
              rows={4}
              value={form.faq_json}
              onChange={(e) => setForm({ ...form, faq_json: e.target.value })}
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-xs"
            />
          </div>
        </div>

        <button
          type="submit"
          className="neo-btn px-5 py-2.5 bg-[#2438d6] text-white font-bold text-sm rounded-full inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Venture</span>
        </button>
      </form>
    </div>
  );
}

function TripsEditor({
  trips,
  token,
  onSaved,
  onError,
  onMove,
  onDragStart,
  onDrop,
}: {
  trips: AdminOverviewData['trips'];
  token: string | null;
  onSaved: () => Promise<void>;
  onError: (msg: string | null) => void;
  onMove: (idx: number, dir: -1 | 1) => void;
  onDragStart: (id: number) => void;
  onDrop: (id: number) => void;
}) {
  const [titleEn, setTitleEn] = useState('');
  const [titleId, setTitleId] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('2027-04-12');
  const [endDate, setEndDate] = useState('2027-04-13');
  const [priceIdr, setPriceIdr] = useState(350000);
  const [quota, setQuota] = useState(12);
  const [status, setStatus] = useState<'draft' | 'open' | 'full' | 'finished'>('open');

  const createTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const parsed = TripInputSchema.safeParse({
      title_en: titleEn,
      title_id: titleId || titleEn,
      destination,
      start_date: startDate,
      end_date: endDate,
      price_idr: Number(priceIdr),
      quota: Number(quota),
      seats_left: Number(quota),
      status,
      difficulty: 'moderate',
      includes_json: '[]',
      itinerary_json: '[]',
      sort_order: trips.length + 1,
    });
    if (!parsed.success) {
      onError(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' | '));
      return;
    }
    try {
      await adminFetch('/api/admin/trips', token, {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setTitleEn('');
      setTitleId('');
      setDestination('');
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Create trip failed');
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={createTrip} className="neo-card-sm rounded-2xl bg-white p-6 space-y-4">
        <h3 className="font-display text-xl font-bold flex items-center gap-2">
          <Plus className="w-5 h-5" />
          <span>Add Open Trip</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="text"
            required
            placeholder="Title (EN)"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Judul (ID)"
            value={titleId}
            onChange={(e) => setTitleId(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Destination (e.g. Garut, West Java)"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm"
          />
          <input
            type="number"
            min={0}
            placeholder="Price IDR"
            value={priceIdr}
            onChange={(e) => setPriceIdr(Number(e.target.value))}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm"
          />
          <input
            type="number"
            min={1}
            placeholder="Quota"
            value={quota}
            onChange={(e) => setQuota(Number(e.target.value))}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'draft' | 'open' | 'full' | 'finished')}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm bg-white"
          >
            <option value="draft">draft (hidden)</option>
            <option value="open">open</option>
            <option value="full">full</option>
            <option value="finished">finished</option>
          </select>
        </div>
        <button
          type="submit"
          className="neo-btn px-5 py-2.5 bg-[#10b981] text-[#10143a] font-bold text-sm rounded-full cursor-pointer"
        >
          Add Trip
        </button>
      </form>

      <div className="space-y-3">
        {trips.map((trip, idx) => (
          <div
            key={trip.id}
            draggable
            onDragStart={() => onDragStart(trip.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onDrop(trip.id)}
            className="neo-card-sm rounded-xl bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-grab"
          >
            <div>
              <p className="font-mono text-xs text-[#10143a]/70">
                #{trip.id} · {trip.status} · {trip.start_date} · IDR {trip.price_idr.toLocaleString('id-ID')}
              </p>
              <p className="font-display text-lg font-bold">{trip.title_en}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const nextStatus = trip.status === 'draft' ? 'open' : 'draft';
                  await adminFetch(`/api/admin/trips/${trip.id}`, token, {
                    method: 'PUT',
                    body: JSON.stringify({ ...trip, status: nextStatus }),
                  });
                  await onSaved();
                }}
                className="px-3 py-1.5 border-2 border-[#10143a] rounded-full font-mono text-xs bg-[#f6f7ff] cursor-pointer"
              >
                {trip.status === 'draft' ? 'Publish' : 'Set Draft'}
              </button>
              <button
                type="button"
                aria-label="Move up"
                onClick={() => onMove(idx, -1)}
                className="p-2 border border-[#10143a] rounded-lg cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Move down"
                onClick={() => onMove(idx, 1)}
                className="p-2 border border-[#10143a] rounded-lg cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Delete ${trip.title_en}`}
                onClick={async () => {
                  await adminFetch(`/api/admin/trips/${trip.id}`, token, { method: 'DELETE' });
                  await onSaved();
                }}
                className="p-2 text-[#dc2626] hover:bg-[#fee2e2] rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function GearEditor({
  gear,
  token,
  onSaved,
  onError,
  onMove,
  onDragStart,
  onDrop,
}: {
  gear: AdminOverviewData['gear'];
  token: string | null;
  onSaved: () => Promise<void>;
  onError: (msg: string | null) => void;
  onMove: (idx: number, dir: -1 | 1) => void;
  onDragStart: (id: number) => void;
  onDrop: (id: number) => void;
}) {
  const [nameEn, setNameEn] = useState('');
  const [nameId, setNameId] = useState('');
  const [category, setCategory] = useState('tent');
  const [price, setPrice] = useState(30000);
  const [stock, setStock] = useState(5);

  const createGear = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const parsed = GearInputSchema.safeParse({
      name_en: nameEn,
      name_id: nameId || nameEn,
      category,
      price_per_day_idr: Number(price),
      stock: Number(stock),
      available: 1,
      sort_order: gear.length + 1,
    });
    if (!parsed.success) {
      onError(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' | '));
      return;
    }
    await adminFetch('/api/admin/gear', token, {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
    setNameEn('');
    setNameId('');
    await onSaved();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={createGear} className="neo-card-sm rounded-2xl bg-white p-6 space-y-4">
        <h3 className="font-display text-xl font-bold">Add Outdoor Gear Item</h3>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input
            type="text"
            required
            placeholder="Name (EN)"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Nama (ID)"
            value={nameId}
            onChange={(e) => setNameId(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Category (tent, carrier...)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <input
            type="number"
            min={0}
            placeholder="Price/day IDR"
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm"
          />
          <input
            type="number"
            min={0}
            placeholder="Stock"
            value={stock}
            onChange={(e) => setStock(Number(e.target.value))}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm"
          />
        </div>
        <button
          type="submit"
          className="neo-btn px-5 py-2.5 bg-[#10b981] text-[#10143a] font-bold text-sm rounded-full cursor-pointer"
        >
          Add Gear
        </button>
      </form>

      <div className="space-y-3">
        {gear.map((g, idx) => (
          <div
            key={g.id}
            draggable
            onDragStart={() => onDragStart(g.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onDrop(g.id)}
            className="neo-card-sm rounded-xl bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-grab"
          >
            <div>
              <p className="font-mono text-xs text-[#10143a]/70">
                {g.category} · IDR {g.price_per_day_idr.toLocaleString('id-ID')}/day · Stock {g.stock} · {g.available ? 'Available' : 'Hidden'}
              </p>
              <p className="font-display text-lg font-bold">{g.name_en}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/gear/${g.id}`, token, {
                    method: 'PUT',
                    body: JSON.stringify({ ...g, available: g.available ? 0 : 1 }),
                  });
                  await onSaved();
                }}
                className="px-3 py-1.5 border-2 border-[#10143a] rounded-full font-mono text-xs bg-[#f6f7ff] cursor-pointer"
              >
                {g.available ? 'Hide' : 'Publish'}
              </button>
              <button type="button" onClick={() => onMove(idx, -1)} className="p-2 border border-[#10143a] rounded-lg cursor-pointer">
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => onMove(idx, 1)} className="p-2 border border-[#10143a] rounded-lg cursor-pointer">
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/gear/${g.id}`, token, { method: 'DELETE' });
                  await onSaved();
                }}
                className="p-2 text-[#dc2626] hover:bg-[#fee2e2] rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PackagesEditor({
  packages,
  token,
  onSaved,
  onError,
  onMove,
}: {
  packages: AdminOverviewData['packages'];
  token: string | null;
  onSaved: () => Promise<void>;
  onError: (msg: string | null) => void;
  onMove: (idx: number, dir: -1 | 1) => void;
}) {
  const [programme, setProgramme] = useState<'igcse' | 'national'>('igcse');
  const [titleEn, setTitleEn] = useState('');
  const [titleId, setTitleId] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descId, setDescId] = useState('');
  const [format, setFormat] = useState('1-on-1 · Online / Bandung');
  const [priceStr, setPriceStr] = useState('');

  const createPkg = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const parsed = PackageInputSchema.safeParse({
      programme,
      title_en: titleEn,
      title_id: titleId || titleEn,
      description_en: descEn,
      description_id: descId || descEn,
      format,
      price_idr: priceStr.trim() === '' ? null : Number(priceStr),
      published: 1,
      sort_order: packages.length + 1,
    });
    if (!parsed.success) {
      onError(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' | '));
      return;
    }
    await adminFetch('/api/admin/packages', token, {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
    setTitleEn('');
    setTitleId('');
    setDescEn('');
    setDescId('');
    setPriceStr('');
    await onSaved();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={createPkg} className="neo-card-sm rounded-2xl bg-white p-6 space-y-4">
        <h3 className="font-display text-xl font-bold">Add Tutoring Package</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={programme}
            onChange={(e) => setProgramme(e.target.value as 'igcse' | 'national')}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm bg-white"
          >
            <option value="igcse">igcse</option>
            <option value="national">national</option>
          </select>
          <input
            type="text"
            required
            placeholder="Title (EN)"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Judul (ID)"
            value={titleId}
            onChange={(e) => setTitleId(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Format"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <input
            type="number"
            min={0}
            placeholder="Price IDR (leave empty to hide)"
            value={priceStr}
            onChange={(e) => setPriceStr(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <textarea
            rows={2}
            required
            placeholder="Description (EN)"
            value={descEn}
            onChange={(e) => setDescEn(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <textarea
            rows={2}
            placeholder="Deskripsi (ID)"
            value={descId}
            onChange={(e) => setDescId(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
        </div>
        <button
          type="submit"
          className="neo-btn px-5 py-2.5 bg-[#2438d6] text-white font-bold text-sm rounded-full cursor-pointer"
        >
          Add Package
        </button>
      </form>

      <div className="space-y-3">
        {packages.map((p, idx) => (
          <div key={p.id} className="neo-card-sm rounded-xl bg-white p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-[#2438d6]">
                {p.programme} · {p.format} · {p.published ? 'Published' : 'Draft'}
              </p>
              <p className="font-display text-lg font-bold">{p.title_en}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/packages/${p.id}`, token, {
                    method: 'PUT',
                    body: JSON.stringify({ ...p, published: p.published ? 0 : 1 }),
                  });
                  await onSaved();
                }}
                className="px-3 py-1.5 border-2 border-[#10143a] rounded-full font-mono text-xs bg-[#f6f7ff] cursor-pointer"
              >
                {p.published ? 'Unpublish' : 'Publish'}
              </button>
              <button type="button" onClick={() => onMove(idx, -1)} className="p-2 border border-[#10143a] rounded-lg cursor-pointer">
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => onMove(idx, 1)} className="p-2 border border-[#10143a] rounded-lg cursor-pointer">
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/packages/${p.id}`, token, { method: 'DELETE' });
                  await onSaved();
                }}
                className="p-2 text-[#dc2626] hover:bg-[#fee2e2] rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProjectsEditor({
  projects,
  token,
  onSaved,
  onError,
  onMove,
}: {
  projects: AdminOverviewData['projects'];
  token: string | null;
  onSaved: () => Promise<void>;
  onError: (msg: string | null) => void;
  onMove: (idx: number, dir: -1 | 1) => void;
}) {
  const [slug, setSlug] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleId, setTitleId] = useState('');
  const [taglineEn, setTaglineEn] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [tags, setTags] = useState('');

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const parsed = ProjectInputSchema.safeParse({
      slug,
      title_en: titleEn,
      title_id: titleId || titleEn,
      tagline_en: taglineEn,
      tagline_id: taglineEn,
      body_md_en: bodyEn,
      body_md_id: bodyEn,
      tags,
      published: 1,
      sort_order: projects.length + 1,
    });
    if (!parsed.success) {
      onError(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' | '));
      return;
    }
    await adminFetch('/api/admin/projects', token, {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
    setSlug('');
    setTitleEn('');
    setTitleId('');
    setTaglineEn('');
    setBodyEn('');
    setTags('');
    await onSaved();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={createProject} className="neo-card-sm rounded-2xl bg-white p-6 space-y-4">
        <h3 className="font-display text-xl font-bold">Add Case Study Project</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="slug (lowercase-hyphens)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm"
          />
          <input
            type="text"
            required
            placeholder="Title (EN)"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Tags (e.g. Unity · Maths Ed)"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
        </div>
        <input
          type="text"
          required
          placeholder="Tagline (EN)"
          value={taglineEn}
          onChange={(e) => setTaglineEn(e.target.value)}
          className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
        />
        <textarea
          rows={3}
          required
          placeholder="Body Markdown (EN)"
          value={bodyEn}
          onChange={(e) => setBodyEn(e.target.value)}
          className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
        />
        <button
          type="submit"
          className="neo-btn px-5 py-2.5 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full cursor-pointer"
        >
          Add Project
        </button>
      </form>

      <div className="space-y-3">
        {projects.map((p, idx) => (
          <div key={p.id} className="neo-card-sm rounded-xl bg-white p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-[#2438d6]">
                /work/{p.slug} · {p.published ? 'Published' : 'Draft'}
              </p>
              <p className="font-display text-lg font-bold">{p.title_en}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/projects/${p.id}`, token, {
                    method: 'PUT',
                    body: JSON.stringify({ ...p, published: p.published ? 0 : 1 }),
                  });
                  await onSaved();
                }}
                className="px-3 py-1.5 border-2 border-[#10143a] rounded-full font-mono text-xs bg-[#f6f7ff] cursor-pointer"
              >
                {p.published ? 'Unpublish' : 'Publish'}
              </button>
              <button type="button" onClick={() => onMove(idx, -1)} className="p-2 border border-[#10143a] rounded-lg cursor-pointer">
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => onMove(idx, 1)} className="p-2 border border-[#10143a] rounded-lg cursor-pointer">
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/projects/${p.id}`, token, { method: 'DELETE' });
                  await onSaved();
                }}
                className="p-2 text-[#dc2626] hover:bg-[#fee2e2] rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimelineEditor({
  timeline,
  token,
  onSaved,
  onError,
  onMove,
}: {
  timeline: AdminOverviewData['timeline'];
  token: string | null;
  onSaved: () => Promise<void>;
  onError: (msg: string | null) => void;
  onMove: (idx: number, dir: -1 | 1) => void;
}) {
  const [period, setPeriod] = useState('2026');
  const [category, setCategory] = useState<'teaching' | 'tech' | 'education'>('teaching');
  const [titleEn, setTitleEn] = useState('');
  const [detailEn, setDetailEn] = useState('');

  const createEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const parsed = TimelineInputSchema.safeParse({
      period,
      category,
      title_en: titleEn,
      title_id: titleEn,
      detail_en: detailEn,
      detail_id: detailEn,
      sort_order: timeline.length + 1,
    });
    if (!parsed.success) {
      onError(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' | '));
      return;
    }
    await adminFetch('/api/admin/timeline', token, {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
    setTitleEn('');
    setDetailEn('');
    await onSaved();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={createEntry} className="neo-card-sm rounded-2xl bg-white p-6 space-y-4">
        <h3 className="font-display text-xl font-bold">Add Timeline Milestone</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="Period (e.g. 2024–Present)"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as 'teaching' | 'tech' | 'education')}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm bg-white"
          >
            <option value="teaching">teaching</option>
            <option value="tech">tech</option>
            <option value="education">education</option>
          </select>
          <input
            type="text"
            required
            placeholder="Title (EN)"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
        </div>
        <textarea
          rows={2}
          required
          placeholder="Detail (EN)"
          value={detailEn}
          onChange={(e) => setDetailEn(e.target.value)}
          className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
        />
        <button
          type="submit"
          className="neo-btn px-5 py-2.5 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full cursor-pointer"
        >
          Add Milestone
        </button>
      </form>

      <div className="space-y-3">
        {timeline.map((item, idx) => (
          <div key={item.id} className="neo-card-sm rounded-xl bg-white p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-[#2438d6]">
                {item.period} · {item.category}
              </p>
              <p className="font-display text-lg font-bold">{item.title_en}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => onMove(idx, -1)} className="p-2 border border-[#10143a] rounded-lg cursor-pointer">
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => onMove(idx, 1)} className="p-2 border border-[#10143a] rounded-lg cursor-pointer">
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/timeline/${item.id}`, token, { method: 'DELETE' });
                  await onSaved();
                }}
                className="p-2 text-[#dc2626] hover:bg-[#fee2e2] rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TestimonialsEditor({
  testimonials,
  token,
  onSaved,
  onError,
}: {
  testimonials: AdminOverviewData['testimonials'];
  token: string | null;
  onSaved: () => Promise<void>;
  onError: (msg: string | null) => void;
}) {
  const [venture, setVenture] = useState('pascal-academy');
  const [authorName, setAuthorName] = useState('');
  const [role, setRole] = useState('');
  const [quoteEn, setQuoteEn] = useState('');
  const [quoteId, setQuoteId] = useState('');
  const [consent, setConsent] = useState(false);

  const createTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const parsed = TestimonialInputSchema.safeParse({
      venture,
      author_name: authorName,
      role,
      quote_en: quoteEn,
      quote_id: quoteId || quoteEn,
      consent: consent ? 1 : 0,
      published: 1,
    });
    if (!parsed.success) {
      onError(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' | '));
      return;
    }
    await adminFetch('/api/admin/testimonials', token, {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
    setAuthorName('');
    setRole('');
    setQuoteEn('');
    setQuoteId('');
    setConsent(false);
    await onSaved();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={createTestimonial} className="neo-card-sm rounded-2xl bg-white p-6 space-y-4">
        <h3 className="font-display text-xl font-bold">Add Real Testimonial</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={venture}
            onChange={(e) => setVenture(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm bg-white"
          >
            <option value="pascal-academy">pascal-academy</option>
            <option value="pascal-journey">pascal-journey</option>
            <option value="fourseasons">fourseasons</option>
          </select>
          <input
            type="text"
            required
            placeholder="Author name"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Role (e.g. IGCSE Parent)"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <textarea
            rows={2}
            required
            placeholder="Quote (EN)"
            value={quoteEn}
            onChange={(e) => setQuoteEn(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
          <textarea
            rows={2}
            placeholder="Kutipan (ID)"
            value={quoteId}
            onChange={(e) => setQuoteId(e.target.value)}
            className="px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="w-4 h-4 accent-[#2438d6]"
          />
          <span>Written permission granted to display publicly (consent = 1)</span>
        </label>
        <button
          type="submit"
          className="neo-btn px-5 py-2.5 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full cursor-pointer"
        >
          Save Testimonial
        </button>
      </form>

      <div className="space-y-3">
        {testimonials.map((t) => (
          <div key={t.id} className="neo-card-sm rounded-xl bg-white p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-[#2438d6]">
                {t.venture} · {t.consent ? 'Consent OK' : 'No Consent'} · {t.published ? 'Published' : 'Draft'}
              </p>
              <p className="font-bold">{t.author_name} ({t.role})</p>
              <p className="text-sm text-[#10143a]/80">“{t.quote_en}”</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await adminFetch(`/api/admin/testimonials/${t.id}`, token, { method: 'DELETE' });
                await onSaved();
              }}
              className="p-2 text-[#dc2626] hover:bg-[#fee2e2] rounded-lg cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingsEditor({
  settings,
  token,
  onSaved,
  onError,
}: {
  settings: AdminOverviewData['settings'];
  token: string | null;
  onSaved: () => Promise<void>;
  onError: (msg: string | null) => void;
}) {
  const [form, setForm] = useState(settings);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const parsed = SiteSettingsSchema.safeParse(form);
    if (!parsed.success) {
      onError(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' | '));
      return;
    }
    await adminFetch('/api/admin/settings', token, {
      method: 'PUT',
      body: JSON.stringify(parsed.data),
    });
    await onSaved();
  };

  return (
    <form onSubmit={save} className="neo-card-sm rounded-2xl bg-white p-6 space-y-4 max-w-2xl">
      <h2 className="font-display text-2xl font-bold">Site &amp; Contact Settings</h2>
      <div>
        <label className="block font-mono text-xs mb-1">Public Contact Email</label>
        <input
          type="email"
          value={form.publicEmail}
          onChange={(e) => setForm({ ...form, publicEmail: e.target.value })}
          placeholder="you@domain.com"
          className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
        />
      </div>
      <div>
        <label className="block font-mono text-xs mb-1">WhatsApp Number (digits only, e.g. 628123456789)</label>
        <input
          type="text"
          value={form.whatsappNumber}
          onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
          placeholder="6281234567890"
          className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg font-mono text-sm"
        />
      </div>
      <div>
        <label className="block font-mono text-xs mb-1">LinkedIn URL</label>
        <input
          type="url"
          value={form.linkedinUrl}
          onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
          className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
        />
      </div>
      <div>
        <label className="block font-mono text-xs mb-1">Location</label>
        <input
          type="text"
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
          className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
        />
      </div>
      <div>
        <label className="block font-mono text-xs mb-1">Default SEO Title</label>
        <input
          type="text"
          value={form.seoDefaultTitle}
          onChange={(e) => setForm({ ...form, seoDefaultTitle: e.target.value })}
          className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
        />
      </div>
      <div>
        <label className="block font-mono text-xs mb-1">Default SEO Description</label>
        <textarea
          rows={2}
          value={form.seoDefaultDesc}
          onChange={(e) => setForm({ ...form, seoDefaultDesc: e.target.value })}
          className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
        />
      </div>
      <button
        type="submit"
        className="neo-btn px-5 py-2.5 bg-[#2438d6] text-white font-bold text-sm rounded-full inline-flex items-center gap-2 cursor-pointer"
      >
        <Save className="w-4 h-4" />
        <span>Save Settings</span>
      </button>
    </form>
  );
}
