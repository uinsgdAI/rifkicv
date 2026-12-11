import type {
  GearRecord,
  MediaRecord,
  PackageRecord,
  ProjectRecord,
  RevisionRecord,
  SiteSettings,
  TestimonialRecord,
  TimelineRecord,
  TripRecord,
  VentureRecord,
} from '../../shared/types';

export interface AdminOverviewData {
  adminEmail: string;
  authMode: string;
  settings: SiteSettings;
  ventures: VentureRecord[];
  trips: TripRecord[];
  gear: GearRecord[];
  packages: PackageRecord[];
  testimonials: TestimonialRecord[];
  projects: ProjectRecord[];
  timeline: TimelineRecord[];
  media: MediaRecord[];
  revisions: RevisionRecord[];
}

export async function adminFetch<T>(
  url: string,
  token: string | null,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...init, headers });
  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    data?: T;
    error?: { message?: string; details?: Record<string, string[]> };
  };

  if (!res.ok || json.ok === false) {
    const detailMsg = json.error?.details
      ? Object.entries(json.error.details)
          .map(([k, v]) => `${k}: ${v.join(', ')}`)
          .join(' | ')
      : '';
    throw new Error(
      [json.error?.message || `Request failed (${res.status})`, detailMsg]
        .filter(Boolean)
        .join(' — ')
    );
  }
  return (json.data ?? json) as T;
}
