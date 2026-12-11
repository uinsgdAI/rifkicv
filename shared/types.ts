export type Lang = 'en' | 'id';

export type VentureSlug = 'fourseasons' | 'pascal-journey' | 'pascal-academy';

export interface FaqItem {
  q_en: string;
  q_id: string;
  a_en: string;
  a_id: string;
}

export interface VentureRecord {
  id: number;
  slug: VentureSlug;
  name: string;
  accent_colour: string;
  logo_key: string | null;
  hero_title_en: string;
  hero_title_id: string;
  hero_text_en: string;
  hero_text_id: string;
  story_en: string;
  story_id: string;
  offer_en: string;
  offer_id: string;
  meta_json: string;
  faq_json: string;
  updated_at: string;
}

export interface TripRecord {
  id: number;
  title_en: string;
  title_id: string;
  destination: string;
  start_date: string;
  end_date: string;
  price_idr: number;
  quota: number;
  seats_left: number;
  includes_json: string;
  itinerary_json: string;
  difficulty: string;
  status: 'draft' | 'open' | 'full' | 'finished';
  cover_key: string | null;
  sort_order: number;
  updated_at: string;
}

export interface GearRecord {
  id: number;
  name_en: string;
  name_id: string;
  category: string;
  price_per_day_idr: number;
  stock: number;
  photo_key: string | null;
  available: 0 | 1;
  sort_order: number;
  updated_at: string;
}

export interface PackageRecord {
  id: number;
  programme: 'igcse' | 'national';
  title_en: string;
  title_id: string;
  description_en: string;
  description_id: string;
  format: string;
  price_idr: number | null;
  sort_order: number;
  published: 0 | 1;
  updated_at: string;
}

export interface TestimonialRecord {
  id: number;
  venture: string;
  author_name: string;
  role: string;
  quote_en: string;
  quote_id: string;
  photo_key: string | null;
  consent: 0 | 1;
  published: 0 | 1;
  updated_at: string;
}

export interface ProjectRecord {
  id: number;
  slug: string;
  title_en: string;
  title_id: string;
  tagline_en: string;
  tagline_id: string;
  body_md_en: string;
  body_md_id: string;
  cover_key: string | null;
  gallery_json: string;
  links_json: string;
  tags: string;
  sort_order: number;
  published: 0 | 1;
  updated_at: string;
}

export interface TimelineRecord {
  id: number;
  period: string;
  title_en: string;
  title_id: string;
  detail_en: string;
  detail_id: string;
  category: 'teaching' | 'tech' | 'education';
  sort_order: number;
  updated_at: string;
}

export interface MediaRecord {
  id: number;
  r2_key: string;
  alt_en: string;
  alt_id: string;
  width: number;
  height: number;
  created_at: string;
}

export interface SiteSettings {
  publicEmail: string;
  linkedinUrl: string;
  whatsappNumber: string;
  location: string;
  seoDefaultTitle: string;
  seoDefaultDesc: string;
  isDevSample?: boolean;
}

export interface RevisionRecord {
  id: number;
  table_name: string;
  record_id: string;
  snapshot_json: string;
  created_at: string;
}

export interface PublicBootstrap {
  settings: SiteSettings;
  ventures: VentureRecord[];
  trips: TripRecord[];
  gear: GearRecord[];
  packages: PackageRecord[];
  testimonials: TestimonialRecord[];
  projects: ProjectRecord[];
  timeline: TimelineRecord[];
  media: MediaRecord[];
}
