import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Check, Copy, ExternalLink, Mail } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { UI_COPY, pickLang } from '../utils/i18n';
import { IntroLoader } from '../components/IntroLoader';
import { DraggableStickers } from '../components/DraggableStickers';
import { ParabolaPlayground } from '../components/ParabolaPlayground';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

gsap.registerPlugin(ScrollTrigger);

export function HomePage() {
  const { lang, bootstrap, reducedMotion, triggerWipe } = useSite();
  const navigate = useNavigate();
  const t = UI_COPY[lang];

  const [introDone, setIntroDone] = useState(false);
  const [activeVisitor, setActiveVisitor] = useState('parent');
  const [timelineFilter, setTimelineFilter] = useState<'all' | 'teaching' | 'tech' | 'education'>('all');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [hoveredVenture, setHoveredVenture] = useState<string | null>(null);

  const pageRef = useRef<HTMLDivElement>(null);
  const heroBoundsRef = useRef<HTMLDivElement>(null);
  const marqueeTrackRef = useRef<HTMLDivElement>(null);
  const aboutSectionRef = useRef<HTMLElement>(null);

  // Hero staggered headline reveal once loader completes
  useEffect(() => {
    if (!introDone || reducedMotion || !pageRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-line]', {
        y: 32,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, pageRef);
    return () => ctx.revert();
  }, [introDone, reducedMotion]);

  // Marquee velocity & direction + About word-by-word scroll reveal + below-fold reveals
  useEffect(() => {
    if (reducedMotion || !pageRef.current) return;

    const ctx = gsap.context(() => {
      // Marquee scroll-velocity modulation
      if (marqueeTrackRef.current) {
        const tween = gsap.to(marqueeTrackRef.current, {
          xPercent: -50,
          duration: 24,
          ease: 'none',
          repeat: -1,
        });

        ScrollTrigger.create({
          trigger: document.body,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => {
            const vel = Math.abs(self.getVelocity());
            const boost = Math.min(3.5, 1 + vel / 700);
            const dir = self.direction === -1 ? -1 : 1;
            tween.timeScale(boost * dir);
          },
        });
      }

      // About words opacity 15% -> 100% on scroll
      if (aboutSectionRef.current) {
        const words = aboutSectionRef.current.querySelectorAll('[data-about-word]');
        if (words.length > 0) {
          gsap.fromTo(
            words,
            { opacity: 0.15 },
            {
              opacity: 1,
              stagger: 0.08,
              ease: 'none',
              scrollTrigger: {
                trigger: aboutSectionRef.current,
                start: 'top 78%',
                end: 'bottom 58%',
                scrub: 0.4,
              },
            }
          );
        }
      }

      // Below-the-fold one-shot reveals (only elements starting below the fold)
      const revealEls = pageRef.current?.querySelectorAll<HTMLElement>('[data-reveal]') || [];
      revealEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.92) {
          gsap.from(el, {
            y: 44,
            opacity: 0.25,
            duration: 0.6,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          });
        }
      });
    }, pageRef);

    return () => ctx.revert();
  }, [reducedMotion, bootstrap]);

  const visitorCard = useMemo(
    () =>
      t.visitors.options.find((opt) => opt.id === activeVisitor) ||
      t.visitors.options[0],
    [activeVisitor, t.visitors.options]
  );

  const ventures = bootstrap?.ventures || [];
  const projects = bootstrap?.projects || [];
  const timelineItems = useMemo(() => {
    const items = bootstrap?.timeline || [];
    if (timelineFilter === 'all') return items;
    return items.filter((item) => item.category === timelineFilter);
  }, [bootstrap?.timeline, timelineFilter]);

  const publicEmail = bootstrap?.settings?.publicEmail || '';
  const linkedinUrl = bootstrap?.settings?.linkedinUrl || 'https://linkedin.com/in/rfkaryan';

  const handleCopyEmail = async () => {
    if (!publicEmail) return;
    try {
      await navigator.clipboard.writeText(publicEmail);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const navigateWithVentureWipe = (to: string, colour: string) => {
    if (to.startsWith('/fourseasons') || to.startsWith('/pascal-')) {
      triggerWipe(colour, () => navigate(to));
    } else {
      navigate(to);
    }
  };

  const aboutWords = t.about.paragraph.split(' ');

  const personJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Rifki Aria Nugraha',
      jobTitle: 'Mathematics Educator, Game Creator & Venture Founder',
      affiliation: {
        '@type': 'CollegeOrUniversity',
        name: 'UIN Sunan Gunung Djati Bandung',
      },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Bandung',
        addressCountry: 'ID',
      },
      sameAs: [linkedinUrl],
      ...(publicEmail ? { email: publicEmail } : {}),
    }),
    [linkedinUrl, publicEmail]
  );

  return (
    <div ref={pageRef}>
      <SeoHead
        title={
          bootstrap?.settings?.seoDefaultTitle ||
          'Rifki Aria Nugraha — Maths Educator, Builder & Founder'
        }
        description={
          bootstrap?.settings?.seoDefaultDesc ||
          'Portfolio of Rifki Aria Nugraha in Bandung: IGCSE tutoring (Pascal Academy), outdoor trips (Pascal Journey), Fourseasons, and Numerion.'
        }
        jsonLd={personJsonLd}
      />

      <IntroLoader onComplete={() => setIntroDone(true)} />

      {/* 2. HERO */}
      <section className="bg-graph-blue text-white border-b-[3px] border-[#10143a] overflow-hidden">
        <div
          ref={heroBoundsRef}
          className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center"
        >
          <div className="lg:col-span-7 space-y-6 relative z-10">
            <p className="font-mono text-xs sm:text-sm text-[#7ce8bf] tracking-wide">
              {t.hero.kicker}
            </p>

            <h1 className="font-display text-[clamp(2.9rem,8vw,6.2rem)] font-extrabold uppercase leading-[0.9] tracking-tight text-balance">
              <span data-hero-line className="block">
                {t.hero.headlineLine1}
              </span>
              <span data-hero-line className="block text-[#ffd23f]">
                {t.hero.headlineLine2}
              </span>
              <span data-hero-line className="block">
                {t.hero.headlineLine3}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#f6f7ff]/90 max-w-xl leading-relaxed">
              {t.hero.lead}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#ventures"
                className="neo-btn px-6 py-3.5 bg-[#ffd23f] text-[#10143a] font-bold text-sm sm:text-base rounded-full inline-flex items-center gap-2"
              >
                <span>{t.hero.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#playground"
                className="neo-btn px-6 py-3.5 bg-white text-[#10143a] font-bold text-sm sm:text-base rounded-full inline-flex items-center gap-2"
              >
                <span>{t.hero.ctaSecondary}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-[340px] sm:max-w-[380px]">
              <div className="neo-card rounded-2xl overflow-hidden bg-[#f6f7ff]">
                <SafeImage
                  src="/src/assets/images/hero_rifki_portrait_1797021524589.jpg"
                  alt="Portrait of Rifki Aria Nugraha in Bandung"
                  width={760}
                  height={1013}
                  priority
                  className="w-full h-auto object-cover aspect-[3/4]"
                />
              </div>
              <DraggableStickers boundsRef={heroBoundsRef} />
            </div>
          </div>
        </div>
      </section>

      {/* 3. MARQUEE STRIP */}
      <div
        aria-hidden="true"
        className="bg-[#ffd23f] text-[#10143a] border-b-[3px] border-[#10143a] py-3.5 overflow-hidden select-none"
      >
        <div
          ref={marqueeTrackRef}
          className="flex w-max whitespace-nowrap font-display text-xl sm:text-2xl font-extrabold uppercase tracking-tight"
        >
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center">
              {t.marquee.map((word, idx) => (
                <span key={`${dup}-${idx}`} className="inline-flex items-center">
                  <span className="px-5">{word}</span>
                  <span className="text-[#ff6b4a] font-mono text-lg">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 4. ABOUT (WORD-BY-WORD SCROLL OPACITY) */}
      <section
        ref={aboutSectionRef}
        className="bg-graph-light border-b-[3px] border-[#10143a] py-16 sm:py-24"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          <p className="font-mono text-xs uppercase tracking-wider text-[#2438d6] font-medium">
            {t.about.heading}
          </p>
          <p className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-[1.18] tracking-tight text-[#10143a]">
            {aboutWords.map((word, i) => (
              <span
                key={i}
                data-about-word
                className="inline-block mr-[0.28em]"
                style={{ opacity: reducedMotion ? 1 : 0.15 }}
              >
                {word}
              </span>
            ))}
          </p>
        </div>
      </section>

      {/* 5. WHO IS VISITING? */}
      <section className="bg-white border-b-[3px] border-[#10143a] py-16 sm:py-20">
        <div data-reveal className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#10143a]">
                {t.visitors.heading}
              </h2>
              <p className="text-[#10143a]/75 mt-1">{t.visitors.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5" role="tablist" aria-label={t.visitors.heading}>
            {t.visitors.options.map((opt) => {
              const active = opt.id === activeVisitor;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveVisitor(opt.id)}
                  className={`px-4 py-2.5 rounded-full border-2 border-[#10143a] font-medium text-sm transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#10143a] text-[#ffd23f] shadow-[3px_3px_0_0_#2438d6]'
                      : 'bg-[#f6f7ff] text-[#10143a] hover:bg-[#ffd23f]'
                  }`}
                >
                  {opt.chip}
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            className="neo-card rounded-2xl p-6 sm:p-8 bg-[#f6f7ff] flex flex-col md:flex-row md:items-center justify-between gap-6"
          >
            <div className="space-y-2 max-w-2xl">
              <div
                className="inline-block w-8 h-2 rounded-full border border-[#10143a]"
                style={{ backgroundColor: visitorCard.accent }}
                aria-hidden="true"
              />
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#10143a]">
                {visitorCard.title}
              </h3>
              <p className="text-[#10143a]/80 leading-relaxed">{visitorCard.body}</p>
            </div>
            <button
              type="button"
              onClick={() =>
                navigateWithVentureWipe(visitorCard.to, visitorCard.accent)
              }
              className="neo-btn px-6 py-3.5 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full inline-flex items-center gap-2 shrink-0 self-start md:self-center cursor-pointer"
            >
              <span>{visitorCard.cta}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 6. VENTURES */}
      <section
        id="ventures"
        className="bg-graph-light border-b-[3px] border-[#10143a] py-16 sm:py-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div data-reveal className="max-w-2xl space-y-2">
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#10143a]">
              {t.venturesSection.heading}
            </h2>
            <p className="text-[#10143a]/80">{t.venturesSection.sub}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {ventures.map((venture, vIdx) => {
              const title = pickLang(venture as unknown as Record<string, unknown>, 'hero_title', lang);
              const heroText = pickLang(venture as unknown as Record<string, unknown>, 'hero_text', lang);
              const offer = pickLang(venture as unknown as Record<string, unknown>, 'offer', lang);
              const isHovered = hoveredVenture === venture.slug;

              return (
                <article
                  key={venture.slug}
                  data-reveal
                  data-cursor-grow
                  onMouseEnter={() => setHoveredVenture(venture.slug)}
                  onMouseLeave={() => setHoveredVenture(null)}
                  className="neo-card rounded-2xl bg-white overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
                >
                  <div>
                    <div
                      className="h-3 border-b-2 border-[#10143a]"
                      style={{ backgroundColor: venture.accent_colour }}
                    />
                    <div className="relative aspect-[4/3] border-b-2 border-[#10143a] overflow-hidden bg-[#f6f7ff]">
                      <SafeImage
                        src={venture.logo_key}
                        alt={venture.name}
                        width={800}
                        height={600}
                        accentColour={venture.accent_colour}
                        className="w-full h-full object-cover transition-transform duration-300"
                      />
                      {isHovered && offer && (
                        <div className="hidden sm:flex absolute inset-0 bg-[#10143a]/90 text-[#f6f7ff] p-5 flex-col justify-end transition-opacity">
                          <span className="font-mono text-xs text-[#ffd23f] mb-1">
                            {t.venturesSection.previewLabel}
                          </span>
                          <p className="text-sm leading-relaxed">{offer}</p>
                        </div>
                      )}
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-2xl font-extrabold text-[#10143a]">
                          {venture.name}
                        </h3>
                        <span
                          className="font-mono text-xs font-bold shrink-0"
                          style={{ color: venture.accent_colour }}
                        >
                          0{vIdx + 1}
                        </span>
                      </div>
                      <p className="font-medium text-[#10143a] leading-snug">{title}</p>
                      <p className="text-sm text-[#10143a]/75 leading-relaxed">{heroText}</p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        triggerWipe(venture.accent_colour, () =>
                          navigate(`/${venture.slug}`)
                        )
                      }
                      className="neo-btn w-full py-3 px-4 font-bold text-sm rounded-full inline-flex items-center justify-center gap-2 text-[#10143a] cursor-pointer"
                      style={{ backgroundColor: '#ffd23f' }}
                    >
                      <span>{t.venturesSection.explore}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. PARABOLA PLAYGROUND */}
      <section
        id="playground"
        className="bg-graph-blue border-b-[3px] border-[#10143a] py-16 sm:py-24"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div data-reveal className="text-white max-w-2xl space-y-2">
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight">
              {t.playground.heading}
            </h2>
            <p className="text-[#f6f7ff]/85">{t.playground.sub}</p>
          </div>
          <ParabolaPlayground />
        </div>
      </section>

      {/* 8. SELECTED WORK (STICKY STACKING CARDS) */}
      <section className="bg-white border-b-[3px] border-[#10143a] py-16 sm:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
          <div data-reveal className="max-w-2xl space-y-2">
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#10143a]">
              {t.workSection.heading}
            </h2>
            <p className="text-[#10143a]/75">{t.workSection.sub}</p>
          </div>

          <div className="space-y-8">
            {projects.map((project, idx) => {
              const title = pickLang(project as unknown as Record<string, unknown>, 'title', lang);
              const tagline = pickLang(project as unknown as Record<string, unknown>, 'tagline', lang);
              const cardColors = ['#f6f7ff', '#fff9db', '#ecfdf5'];
              const bg = cardColors[idx % cardColors.length];

              return (
                <article
                  key={project.id}
                  data-cursor-grow
                  className="md:sticky neo-card rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch group"
                  style={{
                    backgroundColor: bg,
                    top: `${84 + idx * 24}px`,
                  }}
                >
                  <div className="md:col-span-5 overflow-hidden border-b-2 md:border-b-0 md:border-r-2 border-[#10143a] bg-white">
                    <SafeImage
                      src={project.cover_key}
                      alt={title}
                      width={800}
                      height={600}
                      className="w-full h-full object-cover aspect-[4/3] group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                    <div className="space-y-3">
                      <p className="font-mono text-xs text-[#10143a]/70">
                        0{idx + 1}. {project.tags}
                      </p>
                      <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#10143a]">
                        {title}
                      </h3>
                      <p className="text-[#10143a]/80 leading-relaxed">{tagline}</p>
                    </div>
                    <div>
                      <Link
                        to={`/work/${project.slug}`}
                        className="neo-btn px-5 py-2.5 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full inline-flex items-center gap-2"
                      >
                        <span>{t.workSection.readMore}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. PATH SO FAR */}
      <section className="bg-graph-light border-b-[3px] border-[#10143a] py-16 sm:py-24">
        <div data-reveal className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#10143a]">
                {t.pathSection.heading}
              </h2>
              <p className="text-[#10143a]/75 mt-1">{t.pathSection.sub}</p>
            </div>
            <Link
              to="/journey"
              className="font-mono text-sm font-medium text-[#2438d6] hover:underline underline-offset-4 inline-flex items-center gap-1"
            >
              <span>{t.pathSection.viewAll}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Timeline filters">
            {(['all', 'teaching', 'tech', 'education'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setTimelineFilter(cat)}
                aria-pressed={timelineFilter === cat}
                className={`px-4 py-2 rounded-full border-2 border-[#10143a] font-mono text-xs font-medium transition-colors cursor-pointer ${
                  timelineFilter === cat
                    ? 'bg-[#2438d6] text-white'
                    : 'bg-white text-[#10143a] hover:bg-[#ffd23f]'
                }`}
              >
                {t.pathSection.filters[cat]}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {timelineItems.map((item) => (
              <div
                key={item.id}
                className="neo-card-sm rounded-xl bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="font-mono text-xs text-[#2438d6]">
                    {item.period} · {item.category}
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#10143a]">
                    {pickLang(item as unknown as Record<string, unknown>, 'title', lang)}
                  </h3>
                  <p className="text-sm text-[#10143a]/80">
                    {pickLang(item as unknown as Record<string, unknown>, 'detail', lang)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. CONTACT */}
      <section className="bg-graph-dark text-[#f6f7ff] py-16 sm:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-3 max-w-2xl">
            <h2 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight text-[#ffd23f]">
              {t.contactSection.heading}
            </h2>
            <p className="text-[#f6f7ff]/85 text-lg">{t.contactSection.sub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {publicEmail ? (
              <>
                <a
                  href={`mailto:${publicEmail}`}
                  className="neo-btn px-6 py-3.5 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full inline-flex items-center gap-2"
                >
                  <Mail className="w-4 h-4" />
                  <span>{publicEmail}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="neo-btn px-5 py-3.5 bg-white text-[#10143a] font-bold text-sm rounded-full inline-flex items-center gap-2 cursor-pointer"
                >
                  {copiedEmail ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedEmail ? t.contactSection.copied : t.contactSection.copyEmail}</span>
                </button>
              </>
            ) : (
              import.meta.env.DEV && (
                <div className="px-4 py-3 border-2 border-[#ffd23f] rounded-xl font-mono text-xs text-[#ffd23f]">
                  {t.contactSection.emailMissing}
                </div>
              )
            )}

            <a
              href={linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="neo-btn px-6 py-3.5 bg-[#7ce8bf] text-[#10143a] font-bold text-sm rounded-full inline-flex items-center gap-2"
            >
              <span>LinkedIn</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            <Link
              to="/contact"
              className="font-mono text-sm text-[#f6f7ff] underline underline-offset-4 hover:text-[#ffd23f]"
            >
              {t.contactSection.openContact}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
