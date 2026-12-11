import { z } from 'zod';

export const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val === '') return true;
      if (val.startsWith('/') && !val.startsWith('//')) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'URL must be a relative /path or http(s):// URL' }
  );

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Must be a 6-digit hex colour such as #2438d6');

export const binaryFlagSchema = z.union([z.literal(0), z.literal(1)]);

export const VentureSlugSchema = z.enum([
  'fourseasons',
  'pascal-journey',
  'pascal-academy',
]);

export const FaqItemSchema = z.object({
  q_en: z.string().trim().min(1).max(300),
  q_id: z.string().trim().min(1).max(300),
  a_en: z.string().trim().min(1).max(2000),
  a_id: z.string().trim().min(1).max(2000),
});

export const VentureUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  accent_colour: hexColorSchema,
  logo_key: safeUrlSchema.nullable().optional(),
  hero_title_en: z.string().trim().min(1).max(240),
  hero_title_id: z.string().trim().min(1).max(240),
  hero_text_en: z.string().trim().min(1).max(1000),
  hero_text_id: z.string().trim().min(1).max(1000),
  story_en: z.string().trim().min(1).max(5000),
  story_id: z.string().trim().min(1).max(5000),
  offer_en: z.string().trim().max(3000).default(''),
  offer_id: z.string().trim().max(3000).default(''),
  meta_json: z.string().default('{}'),
  faq_json: z.string().default('[]'),
});

export const TripStatusSchema = z.enum(['draft', 'open', 'full', 'finished']);

export const TripInputSchema = z.object({
  title_en: z.string().trim().min(1).max(180),
  title_id: z.string().trim().min(1).max(180),
  destination: z.string().trim().min(1).max(160),
  start_date: z.string().trim().min(4).max(40),
  end_date: z.string().trim().min(4).max(40),
  price_idr: z.number().int().min(0).max(500_000_000),
  quota: z.number().int().min(1).max(500),
  seats_left: z.number().int().min(0).max(500),
  includes_json: z.string().default('[]'),
  itinerary_json: z.string().default('[]'),
  difficulty: z.string().trim().min(1).max(60).default('moderate'),
  status: TripStatusSchema.default('draft'),
  cover_key: safeUrlSchema.nullable().optional(),
  sort_order: z.number().int().min(0).max(10000).default(0),
});

export const GearInputSchema = z.object({
  name_en: z.string().trim().min(1).max(160),
  name_id: z.string().trim().min(1).max(160),
  category: z.string().trim().min(1).max(80),
  price_per_day_idr: z.number().int().min(0).max(50_000_000),
  stock: z.number().int().min(0).max(1000),
  photo_key: safeUrlSchema.nullable().optional(),
  available: binaryFlagSchema.default(1),
  sort_order: z.number().int().min(0).max(10000).default(0),
});

export const PackageInputSchema = z.object({
  programme: z.enum(['igcse', 'national']),
  title_en: z.string().trim().min(1).max(180),
  title_id: z.string().trim().min(1).max(180),
  description_en: z.string().trim().min(1).max(2000),
  description_id: z.string().trim().min(1).max(2000),
  format: z.string().trim().min(1).max(160),
  price_idr: z.number().int().min(0).max(100_000_000).nullable().optional(),
  sort_order: z.number().int().min(0).max(10000).default(0),
  published: binaryFlagSchema.default(0),
});

export const TestimonialInputSchema = z.object({
  venture: z.string().trim().min(1).max(80),
  author_name: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120),
  quote_en: z.string().trim().min(1).max(1500),
  quote_id: z.string().trim().min(1).max(1500),
  photo_key: safeUrlSchema.nullable().optional(),
  consent: binaryFlagSchema.default(0),
  published: binaryFlagSchema.default(0),
});

export const ProjectInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, or hyphens'),
  title_en: z.string().trim().min(1).max(180),
  title_id: z.string().trim().min(1).max(180),
  tagline_en: z.string().trim().min(1).max(300),
  tagline_id: z.string().trim().min(1).max(300),
  body_md_en: z.string().trim().min(1).max(15000),
  body_md_id: z.string().trim().min(1).max(15000),
  cover_key: safeUrlSchema.nullable().optional(),
  gallery_json: z.string().default('[]'),
  links_json: z.string().default('[]'),
  tags: z.string().trim().max(300).default(''),
  sort_order: z.number().int().min(0).max(10000).default(0),
  published: binaryFlagSchema.default(0),
});

export const TimelineInputSchema = z.object({
  period: z.string().trim().min(1).max(80),
  title_en: z.string().trim().min(1).max(180),
  title_id: z.string().trim().min(1).max(180),
  detail_en: z.string().trim().min(1).max(1200),
  detail_id: z.string().trim().min(1).max(1200),
  category: z.enum(['teaching', 'tech', 'education']),
  sort_order: z.number().int().min(0).max(10000).default(0),
});

export const SiteSettingsSchema = z.object({
  publicEmail: z.union([z.string().email(), z.literal('')]).default(''),
  linkedinUrl: safeUrlSchema.default('https://linkedin.com/in/rfkaryan'),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^[0-9]*$/, 'Digits only, e.g. 6281234567890')
    .max(20)
    .default(''),
  location: z.string().trim().min(1).max(120).default('Bandung, Indonesia'),
  seoDefaultTitle: z.string().trim().min(1).max(120),
  seoDefaultDesc: z.string().trim().min(1).max(260),
  isDevSample: z.boolean().optional().default(false),
});

export const ReorderSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(500),
});

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export const MediaMetaSchema = z.object({
  alt_en: z.string().trim().min(2, 'English alt text is required').max(300),
  alt_id: z.string().trim().min(2, 'Indonesian alt text is required').max(300),
  width: z.number().int().min(1).max(10000),
  height: z.number().int().min(1).max(10000),
});

export const PasscodeInputSchema = z.object({
  passcode: z.string().min(8, 'Passcode must be at least 8 characters').max(128),
  email: z.string().email().optional(),
});
