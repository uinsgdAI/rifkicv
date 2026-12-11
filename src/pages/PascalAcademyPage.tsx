import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2 } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { pickLang } from '../utils/i18n';
import { formatIdr } from '../utils/rental';
import { SafeImage } from '../components/SafeImage';
import { SafeMarkdown } from '../components/SafeMarkdown';
import { ParabolaPlayground } from '../components/ParabolaPlayground';
import { FaqAccordion } from '../components/FaqAccordion';
import { SeoHead } from '../components/SeoHead';
import type { FaqItem } from '../../shared/types';

interface AcademyMeta {
  igcseCodes?: string;
  nationalGrades?: string;
  formatSummary?: string;
  showPrices?: boolean;
}

function parseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function PascalAcademyPage() {
  const { lang, bootstrap } = useSite();
  const venture = bootstrap?.ventures.find((v) => v.slug === 'pascal-academy');
  const meta = parseJson<AcademyMeta>(venture?.meta_json, {});
  const faqs = parseJson<FaqItem[]>(venture?.faq_json, []);
  const packages = bootstrap?.packages || [];
  const testimonials = (bootstrap?.testimonials || []).filter(
    (t) => t.venture === 'pascal-academy' && t.consent === 1 && t.published === 1
  );

  const accent = venture?.accent_colour || '#2438d6';
  const heroTitle = venture
    ? pickLang(venture as unknown as Record<string, unknown>, 'hero_title', lang)
    : 'Pascal Academy';
  const heroText = venture
    ? pickLang(venture as unknown as Record<string, unknown>, 'hero_text', lang)
    : '';
  const story = venture
    ? pickLang(venture as unknown as Record<string, unknown>, 'story', lang)
    : '';

  const courseJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: 'Pascal Academy — IGCSE & National Curriculum Mathematics',
      description: heroText,
      provider: {
        '@type': 'Person',
        name: 'Rifki Aria Nugraha',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Bandung',
          addressCountry: 'ID',
        },
      },
    }),
    [heroText]
  );

  return (
    <div>
      <SeoHead
        title={`Pascal Academy — IGCSE & National Maths Tutoring | Rifki Aria Nugraha`}
        description={heroText || 'Private and small-group IGCSE and National mathematics tutoring by Rifki Aria Nugraha.'}
        jsonLd={courseJsonLd}
      />

      {/* Hero */}
      <section
        className="border-b-[3px] border-[#10143a] bg-graph-blue text-white"
        style={{ borderTop: `8px solid ${accent}` }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="font-mono text-xs uppercase tracking-wider text-[#7ce8bf]">
              IGCSE Mathematics · Kurikulum Nasional
            </p>
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight leading-[0.95]">
              {venture?.name || 'Pascal Academy'}
            </h1>
            <p className="font-display text-xl sm:text-2xl font-bold text-[#ffd23f]">
              {heroTitle}
            </p>
            <p className="text-base sm:text-lg text-[#f6f7ff]/90 max-w-2xl">{heroText}</p>
            <div className="pt-2">
              <Link
                to="/contact"
                className="neo-btn px-6 py-3.5 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full inline-flex items-center gap-2"
              >
                <span>
                  {lang === 'id' ? 'Jadwalkan Asesmen Awal Gratis' : 'Book a Free Diagnostic Call'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 neo-card rounded-2xl overflow-hidden bg-white">
            <SafeImage
              src={venture?.logo_key}
              alt="Pascal Academy study notebook"
              width={800}
              height={600}
              accentColour={accent}
              priority
              className="w-full h-auto object-cover aspect-[4/3]"
            />
          </div>
        </div>
      </section>

      {/* Programmes & Format */}
      <section className="bg-white border-b-[3px] border-[#10143a] py-14 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="neo-card-sm rounded-2xl bg-[#f6f7ff] p-6 space-y-2">
              <span className="font-mono text-xs text-[#2438d6]">01. IGCSE</span>
              <h2 className="font-display text-xl font-bold">IGCSE Mathematics</h2>
              <p className="text-sm text-[#10143a]/80">
                {meta.igcseCodes || (lang === 'id' ? 'Atur kode silabus di Admin' : 'Configure syllabus codes in Admin')}
              </p>
            </div>
            <div className="neo-card-sm rounded-2xl bg-[#f6f7ff] p-6 space-y-2">
              <span className="font-mono text-xs text-[#2438d6]">02. Nasional</span>
              <h2 className="font-display text-xl font-bold">
                {lang === 'id' ? 'Kurikulum Nasional' : 'National Curriculum'}
              </h2>
              <p className="text-sm text-[#10143a]/80">
                {meta.nationalGrades || (lang === 'id' ? 'Atur jenjang kelas di Admin' : 'Configure grade levels in Admin')}
              </p>
            </div>
            <div className="neo-card-sm rounded-2xl bg-[#f6f7ff] p-6 space-y-2">
              <span className="font-mono text-xs text-[#2438d6]">03. Format</span>
              <h2 className="font-display text-xl font-bold">
                {lang === 'id' ? 'Format Sesi' : 'Session Format'}
              </h2>
              <p className="text-sm text-[#10143a]/80">
                {meta.formatSummary || (lang === 'id' ? 'Atur format les di Admin' : 'Configure session format in Admin')}
              </p>
            </div>
          </div>

          <div className="max-w-3xl space-y-4">
            <h2 className="font-display text-3xl font-extrabold">
              {lang === 'id' ? 'Cara Saya Mengajar' : 'How I Teach'}
            </h2>
            <SafeMarkdown content={story} />
          </div>
        </div>
      </section>

      {/* Teaching Method Mini Demo */}
      <section className="bg-graph-light border-b-[3px] border-[#10143a] py-14 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="space-y-1 max-w-2xl">
            <p className="font-mono text-xs uppercase text-[#2438d6]">
              {lang === 'id' ? 'Contoh Metode Visual' : 'Interactive Method Demo'}
            </p>
            <h2 className="font-display text-3xl font-extrabold">
              {lang === 'id'
                ? 'Memahami grafik kuadrat dengan menggeser langsung.'
                : 'Seeing quadratic functions by moving them directly.'}
            </h2>
          </div>
          <ParabolaPlayground compact />
        </div>
      </section>

      {/* Packages */}
      <section className="bg-white border-b-[3px] border-[#10143a] py-14 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <h2 className="font-display text-3xl font-extrabold">
            {lang === 'id' ? 'Program & Paket Belajar' : 'Tutoring Programmes'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {packages.map((pkg) => (
              <div key={pkg.id} className="neo-card rounded-2xl bg-[#f6f7ff] p-6 space-y-3">
                <div className="flex items-center justify-between gap-2 font-mono text-xs text-[#2438d6]">
                  <span className="uppercase">{pkg.programme}</span>
                  <span>{pkg.format}</span>
                </div>
                <h3 className="font-display text-2xl font-bold">
                  {pickLang(pkg as unknown as Record<string, unknown>, 'title', lang)}
                </h3>
                <p className="text-sm text-[#10143a]/80 leading-relaxed">
                  {pickLang(pkg as unknown as Record<string, unknown>, 'description', lang)}
                </p>
                {pkg.price_idr !== null && (
                  <p className="font-mono text-lg font-bold text-[#10143a] tabular-nums pt-2">
                    {formatIdr(pkg.price_idr)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials & Parent FAQ */}
      <section className="bg-graph-light py-14 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-12">
          {testimonials.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-3xl font-extrabold">
                {lang === 'id' ? 'Hasil & Testimoni' : 'Student & Parent Notes'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {testimonials.map((t) => (
                  <blockquote key={t.id} className="neo-card-sm rounded-xl bg-white p-5 space-y-2">
                    <p className="text-sm">
                      “{pickLang(t as unknown as Record<string, unknown>, 'quote', lang)}”
                    </p>
                    <footer className="font-mono text-xs text-[#10143a]/70">
                      {t.author_name} · {t.role}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          )}

          <div className="neo-card rounded-2xl bg-[#ffd23f] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-medium">
                <BookOpen className="w-4 h-4" />
                <span>{lang === 'id' ? 'Sesi Perkenalan' : 'Diagnostic Session'}</span>
              </div>
              <h3 className="font-display text-2xl font-extrabold">
                {lang === 'id'
                  ? 'Mulai dengan asesmen awal gratis 20 menit.'
                  : 'Start with a free 20-minute assessment call.'}
              </h3>
            </div>
            <Link
              to="/contact"
              className="neo-btn px-6 py-3.5 bg-[#10143a] text-[#ffd23f] font-bold text-sm rounded-full inline-flex items-center gap-2 shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{lang === 'id' ? 'Hubungi Rifki' : 'Contact Rifki'}</span>
            </Link>
          </div>

          {faqs.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-3xl font-extrabold">
                {lang === 'id' ? 'Pertanyaan Orang Tua' : 'FAQ for Parents'}
              </h2>
              <FaqAccordion items={faqs} lang={lang} />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
