import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { pickLang } from '../utils/i18n';
import { SafeImage } from '../components/SafeImage';
import { SafeMarkdown } from '../components/SafeMarkdown';
import { SeoHead } from '../components/SeoHead';

function parseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function WorkDetailPage() {
  const { slug } = useParams();
  const { lang, bootstrap } = useSite();
  const project = bootstrap?.projects.find((p) => p.slug === slug);

  if (!project) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 space-y-4">
        <h1 className="font-display text-3xl font-extrabold">
          {lang === 'id' ? 'Karya tidak ditemukan' : 'Case study not found'}
        </h1>
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-mono text-sm text-[#2438d6] underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'id' ? 'Kembali ke beranda' : 'Back home'}</span>
        </Link>
      </div>
    );
  }

  const title = pickLang(project as unknown as Record<string, unknown>, 'title', lang);
  const tagline = pickLang(project as unknown as Record<string, unknown>, 'tagline', lang);
  const body = pickLang(project as unknown as Record<string, unknown>, 'body_md', lang);
  const links = parseJson<Array<{ label: string; url: string }>>(project.links_json, []);

  return (
    <div className="bg-graph-light py-12 sm:py-16">
      <SeoHead
        title={`${title} — Case Study | Rifki Aria Nugraha`}
        description={tagline}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-mono text-xs text-[#10143a] hover:text-[#2438d6]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'id' ? 'Beranda' : 'Home'}</span>
        </Link>

        <div className="space-y-3">
          <p className="font-mono text-xs text-[#2438d6]">{project.tags}</p>
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight">
            {title}
          </h1>
          <p className="text-lg sm:text-xl text-[#10143a]/80">{tagline}</p>
        </div>

        <div className="neo-card rounded-2xl overflow-hidden bg-white">
          <SafeImage
            src={project.cover_key}
            alt={title}
            width={1000}
            height={650}
            priority
            className="w-full h-auto object-cover aspect-[16/10]"
          />
        </div>

        <div className="neo-card rounded-2xl bg-white p-6 sm:p-10 space-y-6">
          <SafeMarkdown content={body} />

          {links.length > 0 && (
            <div className="pt-4 border-t border-[#10143a]/15 flex flex-wrap gap-3">
              {links.map((lk, idx) => (
                <a
                  key={idx}
                  href={lk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neo-btn px-5 py-2.5 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full inline-flex items-center gap-2"
                >
                  <span>{lk.label}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
