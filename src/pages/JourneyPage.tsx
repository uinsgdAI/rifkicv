import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { UI_COPY, pickLang } from '../utils/i18n';
import { SeoHead } from '../components/SeoHead';

export function JourneyPage() {
  const { lang, bootstrap } = useSite();
  const [filter, setFilter] = useState<'all' | 'teaching' | 'tech' | 'education'>('all');
  const t = UI_COPY[lang].pathSection;

  const items = useMemo(() => {
    const list = bootstrap?.timeline || [];
    if (filter === 'all') return list;
    return list.filter((i) => i.category === filter);
  }, [bootstrap?.timeline, filter]);

  return (
    <div className="bg-graph-light py-14 sm:py-20">
      <SeoHead
        title={`Journey & Career Timeline | Rifki Aria Nugraha`}
        description="Teaching experience, Unity & data projects, and Mathematics Education journey of Rifki Aria Nugraha in Bandung."
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2">
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight">
            {t.heading}
          </h1>
          <p className="text-[#10143a]/80 text-lg">{t.sub}</p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Career filters">
          {(['all', 'teaching', 'tech', 'education'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              aria-pressed={filter === cat}
              className={`px-4 py-2 rounded-full border-2 border-[#10143a] font-mono text-xs font-medium cursor-pointer ${
                filter === cat
                  ? 'bg-[#2438d6] text-white'
                  : 'bg-white text-[#10143a] hover:bg-[#ffd23f]'
              }`}
            >
              {t.filters[cat]}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {items.map((item) => (
            <article key={item.id} className="neo-card rounded-2xl bg-white p-6 space-y-2">
              <div className="font-mono text-xs text-[#2438d6]">
                {item.period} · {item.category}
              </div>
              <h2 className="font-display text-2xl font-bold text-[#10143a]">
                {pickLang(item as unknown as Record<string, unknown>, 'title', lang)}
              </h2>
              <p className="text-[#10143a]/80 leading-relaxed">
                {pickLang(item as unknown as Record<string, unknown>, 'detail', lang)}
              </p>
            </article>
          ))}
        </div>

        <div className="pt-4">
          <Link
            to="/contact"
            className="neo-btn px-6 py-3.5 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full inline-flex items-center gap-2"
          >
            <span>{lang === 'id' ? 'Diskusi & Kolaborasi' : 'Get in touch'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
