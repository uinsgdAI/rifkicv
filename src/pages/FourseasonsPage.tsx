import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { pickLang } from '../utils/i18n';
import { SafeImage } from '../components/SafeImage';
import { SafeMarkdown } from '../components/SafeMarkdown';
import { FaqAccordion } from '../components/FaqAccordion';
import { SeoHead } from '../components/SeoHead';
import type { FaqItem } from '../../shared/types';

interface FourMeta {
  isDevSample?: boolean;
  tagline?: string;
  palette?: Array<{ name: string; hex: string }>;
  collections?: Array<{ title: string; detail: string; image?: string }>;
  storyTimeline?: Array<{ step: string; detail: string }>;
  links?: Array<{ label: string; url: string }>;
}

function parseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function FourseasonsPage() {
  const { lang, bootstrap } = useSite();
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<{ src: string; alt: string } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxSrc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const venture = bootstrap?.ventures.find((v) => v.slug === 'fourseasons');
  const meta = parseJson<FourMeta>(venture?.meta_json, {});
  const faqs = parseJson<FaqItem[]>(venture?.faq_json, []);
  const testimonials = (bootstrap?.testimonials || []).filter(
    (t) => t.venture === 'fourseasons' && t.consent === 1 && t.published === 1
  );

  const accent = venture?.accent_colour || '#ff6b4a';
  const heroTitle = venture
    ? pickLang(venture as unknown as Record<string, unknown>, 'hero_title', lang)
    : 'Fourseasons';
  const heroText = venture
    ? pickLang(venture as unknown as Record<string, unknown>, 'hero_text', lang)
    : '';
  const story = venture
    ? pickLang(venture as unknown as Record<string, unknown>, 'story', lang)
    : '';
  const offer = venture
    ? pickLang(venture as unknown as Record<string, unknown>, 'offer', lang)
    : '';

  const palette = meta.palette && meta.palette.length > 0
    ? meta.palette
    : [
        { name: 'Coral', hex: '#ff6b4a' },
        { name: 'Cobalt', hex: '#2438d6' },
        { name: 'Sun', hex: '#ffd23f' },
        { name: 'Mint', hex: '#7ce8bf' },
      ];

  const handleCopySwatch = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div>
      <SeoHead
        title={`Fourseasons — Brand Case Study | Rifki Aria Nugraha`}
        description={heroText || 'Fourseasons brand identity, seasonal story, palette, and collections by Rifki Aria Nugraha.'}
      />

      {/* Hero */}
      <section
        className="border-b-[3px] border-[#10143a] text-[#10143a] bg-graph-light"
        style={{ borderTop: `8px solid ${accent}` }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="font-mono text-xs uppercase tracking-wider text-[#10143a]/70">
              {lang === 'id' ? 'Studi Kasus Merek · Bandung' : 'Brand Case Study · Bandung'}
            </p>
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight leading-[0.95]">
              {venture?.name || 'Fourseasons'}
            </h1>
            <p className="font-display text-xl sm:text-2xl font-bold text-[#10143a]">
              {heroTitle}
            </p>
            <p className="text-base sm:text-lg text-[#10143a]/80 max-w-2xl">{heroText}</p>
          </div>
          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={() =>
                venture?.logo_key &&
                setLightboxSrc({ src: venture.logo_key, alt: 'Fourseasons showcase' })
              }
              className="neo-card rounded-2xl overflow-hidden bg-white w-full block cursor-zoom-in"
            >
              <SafeImage
                src={venture?.logo_key}
                alt="Fourseasons brand identity"
                width={800}
                height={600}
                accentColour={accent}
                priority
                className="w-full h-auto object-cover aspect-[4/3]"
              />
            </button>
          </div>
        </div>
      </section>

      {/* Story & Logo Construction */}
      <section className="bg-white border-b-[3px] border-[#10143a] py-14 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-display text-3xl font-extrabold text-[#10143a]">
              {lang === 'id' ? 'Kisah & Makna Empat Musim' : 'Name Story & Meaning'}
            </h2>
            <SafeMarkdown content={story} />
            {offer && (
              <div className="pt-2">
                <h3 className="font-display text-xl font-bold text-[#10143a] mb-2">
                  {lang === 'id' ? 'Penawaran & Produk' : 'What Fourseasons Makes'}
                </h3>
                <SafeMarkdown content={offer} />
              </div>
            )}
          </div>

          {/* Geometric Logo Construction Grid */}
          <div className="lg:col-span-5 neo-card rounded-2xl p-6 bg-[#f6f7ff] space-y-4">
            <p className="font-mono text-xs text-[#10143a]/70">
              {lang === 'id' ? 'Konstruksi Geometri 2×2' : '2×2 Geometric Construction'}
            </p>
            <svg viewBox="0 0 240 240" className="w-full max-w-[240px] mx-auto" aria-label="Fourseasons geometric grid mark">
              <rect x="20" y="20" width="90" height="90" rx="16" fill="#7ce8bf" stroke="#10143a" strokeWidth="4" />
              <circle cx="175" cy="65" r="45" fill="#ffd23f" stroke="#10143a" strokeWidth="4" />
              <polygon points="65,130 110,220 20,220" fill="#ff6b4a" stroke="#10143a" strokeWidth="4" />
              <rect x="130" y="130" width="90" height="90" fill="#2438d6" stroke="#10143a" strokeWidth="4" />
              <line x1="120" y1="10" x2="120" y2="230" stroke="#10143a" strokeDasharray="4 4" strokeWidth="1.5" />
              <line x1="10" y1="120" x2="230" y2="120" stroke="#10143a" strokeDasharray="4 4" strokeWidth="1.5" />
            </svg>
            <p className="text-xs font-mono text-center text-[#10143a]/70">
              Bricolage Grotesque · DM Sans · DM Mono
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Palette Swatches */}
      <section className="bg-graph-light border-b-[3px] border-[#10143a] py-14 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-[#10143a]">
              {lang === 'id' ? 'Palet Warna (Klik untuk Salin)' : 'Palette Swatches (Click to Copy)'}
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {palette.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => handleCopySwatch(swatch.hex)}
                className="neo-card-sm rounded-xl bg-white overflow-hidden text-left group cursor-pointer"
              >
                <div
                  className="h-24 border-b-2 border-[#10143a]"
                  style={{ backgroundColor: swatch.hex }}
                />
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-[#10143a]">{swatch.name}</p>
                    <p className="font-mono text-xs text-[#10143a]/70">{swatch.hex}</p>
                  </div>
                  {copiedHex === swatch.hex ? (
                    <Check className="w-4 h-4 text-[#10b981]" />
                  ) : (
                    <Copy className="w-4 h-4 text-[#10143a]/50 group-hover:text-[#10143a]" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Brand Story Timeline & Collections (hidden if empty in production) */}
      {((meta.collections && meta.collections.length > 0) ||
        (meta.storyTimeline && meta.storyTimeline.length > 0)) && (
        <section className="bg-white border-b-[3px] border-[#10143a] py-14 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
            {meta.collections && meta.collections.length > 0 && (
              <div className="space-y-5">
                <h2 className="font-display text-3xl font-extrabold text-[#10143a]">
                  {lang === 'id' ? 'Produk & Koleksi' : 'Products & Collections'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {meta.collections.map((item, idx) => (
                    <div key={idx} className="neo-card-sm rounded-xl bg-[#f6f7ff] overflow-hidden">
                      {item.image && (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxSrc({ src: item.image!, alt: item.title })
                          }
                          className="w-full block cursor-zoom-in border-b-2 border-[#10143a]"
                        >
                          <SafeImage
                            src={item.image}
                            alt={item.title}
                            width={600}
                            height={450}
                            className="w-full aspect-[4/3] object-cover"
                          />
                        </button>
                      )}
                      <div className="p-4 space-y-1">
                        <h3 className="font-display text-lg font-bold">{item.title}</h3>
                        <p className="text-sm text-[#10143a]/80">{item.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {meta.storyTimeline && meta.storyTimeline.length > 0 && (
              <div className="space-y-5">
                <h2 className="font-display text-3xl font-extrabold text-[#10143a]">
                  {lang === 'id' ? 'Linimasa Merek' : 'Brand Story Timeline'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {meta.storyTimeline.map((st, idx) => (
                    <div key={idx} className="neo-card-sm rounded-xl bg-[#f6f7ff] p-5 space-y-1.5">
                      <span className="font-mono text-xs text-[#2438d6]">0{idx + 1}</span>
                      <h3 className="font-display text-xl font-bold">{st.step}</h3>
                      <p className="text-sm text-[#10143a]/80">{st.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Testimonials (only if real & consented) */}
      {testimonials.length > 0 && (
        <section className="bg-graph-light border-b-[3px] border-[#10143a] py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            <h2 className="font-display text-3xl font-extrabold">
              {lang === 'id' ? 'Kata Pelanggan' : 'Customer Notes'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {testimonials.map((item) => (
                <blockquote key={item.id} className="neo-card-sm rounded-xl bg-white p-6 space-y-3">
                  <p className="text-[#10143a] leading-relaxed">
                    “{pickLang(item as unknown as Record<string, unknown>, 'quote', lang)}”
                  </p>
                  <footer className="font-mono text-xs text-[#10143a]/70">
                    {item.author_name} · {item.role}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Links & FAQ */}
      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-10">
          {meta.links && meta.links.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {meta.links.map((lk, idx) => (
                <a
                  key={idx}
                  href={lk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neo-btn px-5 py-3 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full inline-flex items-center gap-2"
                >
                  <span>{lk.label}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ))}
            </div>
          )}

          {faqs.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-3xl font-extrabold">FAQ</h2>
              <FaqAccordion items={faqs} lang={lang} />
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxSrc.alt}
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-[100] bg-[#10143a]/90 p-4 sm:p-8 flex items-center justify-center"
        >
          <button
            type="button"
            aria-label="Close lightbox"
            onClick={() => setLightboxSrc(null)}
            className="fixed top-5 right-5 w-11 h-11 rounded-full bg-[#ffd23f] text-[#10143a] border-2 border-[#10143a] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full neo-card rounded-2xl overflow-hidden bg-white"
          >
            <img
              src={lightboxSrc.src}
              alt={lightboxSrc.alt}
              referrerPolicy="no-referrer"
              className="w-full max-h-[80vh] object-contain bg-[#10143a]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
