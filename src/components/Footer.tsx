import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { UI_COPY } from '../utils/i18n';

export function Footer() {
  const { lang, setLang, bootstrap } = useSite();
  const t = UI_COPY[lang];
  const linkedin = bootstrap?.settings?.linkedinUrl || 'https://linkedin.com/in/rfkaryan';

  return (
    <footer className="bg-[#10143a] text-[#f6f7ff] border-t-[3px] border-[#10143a]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <p className="font-display text-lg font-bold tracking-tight">Rifki Aria Nugraha</p>
          <p className="font-mono text-xs text-[#f6f7ff]/70">{t.footer.rights}</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <Link to="/fourseasons" className="hover:text-[#ffd23f] transition-colors">
            Fourseasons
          </Link>
          <Link to="/pascal-journey" className="hover:text-[#ffd23f] transition-colors">
            Pascal Journey
          </Link>
          <Link to="/pascal-academy" className="hover:text-[#ffd23f] transition-colors">
            Pascal Academy
          </Link>
          <Link to="/journey" className="hover:text-[#ffd23f] transition-colors">
            {t.nav.journey}
          </Link>
          <Link to="/contact" className="hover:text-[#ffd23f] transition-colors">
            {t.nav.contact}
          </Link>
          <a
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#ffd23f] transition-colors"
          >
            LinkedIn
          </a>
          <Link
            to="/admin"
            className="font-mono text-xs text-[#7ce8bf] hover:underline underline-offset-4"
          >
            {t.footer.adminLink}
          </Link>
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'id' : 'en')}
            className="font-mono text-xs border border-[#f6f7ff]/40 px-2.5 py-1 rounded hover:bg-[#f6f7ff]/10 cursor-pointer"
          >
            {lang === 'en' ? 'Bahasa ID' : 'English'}
          </button>
        </div>
      </div>
    </footer>
  );
}
