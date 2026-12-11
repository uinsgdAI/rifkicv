import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { UI_COPY } from '../utils/i18n';

export function Header() {
  const { lang, setLang, triggerWipe } = useSite();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const t = UI_COPY[lang];

  const handleAnchorNav = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      window.setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const goRoute = (to: string, colour?: string) => {
    setMobileOpen(false);
    if (colour) {
      triggerWipe(colour, () => navigate(to));
    } else {
      navigate(to);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#f6f7ff]/95 backdrop-blur-sm border-b-[2.5px] border-[#10143a]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-extrabold tracking-tight text-[#10143a] whitespace-nowrap shrink-0 hover:text-[#2438d6] transition-colors"
        >
          Rifki Aria
        </Link>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#10143a]"
        >
          <button
            type="button"
            onClick={() => handleAnchorNav('ventures')}
            className="hover:text-[#2438d6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nav.ventures}
          </button>
          <button
            type="button"
            onClick={() => handleAnchorNav('playground')}
            className="hover:text-[#2438d6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nav.playground}
          </button>
          <Link
            to="/journey"
            className={`hover:text-[#2438d6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              location.pathname === '/journey' ? 'text-[#2438d6] font-bold underline' : ''
            }`}
          >
            {t.nav.journey}
          </Link>
          <Link
            to="/contact"
            className={`hover:text-[#2438d6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              location.pathname === '/contact' ? 'text-[#2438d6] font-bold underline' : ''
            }`}
          >
            {t.nav.contact}
          </Link>
        </nav>

        {/* Zone 3: Language toggle + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Language switch"
            className="inline-flex items-center border-2 border-[#10143a] bg-white p-0.5 rounded-md"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-2.5 py-1 font-mono text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'en'
                  ? 'bg-[#2438d6] text-white'
                  : 'text-[#10143a] hover:bg-[#f6f7ff]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('id')}
              aria-pressed={lang === 'id'}
              className={`px-2.5 py-1 font-mono text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'id'
                  ? 'bg-[#2438d6] text-white'
                  : 'text-[#10143a] hover:bg-[#f6f7ff]'
              }`}
            >
              ID
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden w-11 h-11 flex items-center justify-center border-2 border-[#10143a] bg-[#ffd23f] text-[#10143a] rounded-md cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t-2 border-[#10143a] bg-[#f6f7ff] px-4 py-4 space-y-2"
        >
          <button
            type="button"
            onClick={() => handleAnchorNav('ventures')}
            className="block w-full text-left py-2.5 px-3 font-medium text-[#10143a] hover:bg-[#ffd23f] border-2 border-transparent hover:border-[#10143a] rounded-md"
          >
            {t.nav.ventures}
          </button>
          <button
            type="button"
            onClick={() => handleAnchorNav('playground')}
            className="block w-full text-left py-2.5 px-3 font-medium text-[#10143a] hover:bg-[#ffd23f] border-2 border-transparent hover:border-[#10143a] rounded-md"
          >
            {t.nav.playground}
          </button>
          <button
            type="button"
            onClick={() => goRoute('/journey')}
            className="block w-full text-left py-2.5 px-3 font-medium text-[#10143a] hover:bg-[#ffd23f] border-2 border-transparent hover:border-[#10143a] rounded-md"
          >
            {t.nav.journey}
          </button>
          <button
            type="button"
            onClick={() => goRoute('/contact')}
            className="block w-full text-left py-2.5 px-3 font-medium text-[#10143a] hover:bg-[#ffd23f] border-2 border-transparent hover:border-[#10143a] rounded-md"
          >
            {t.nav.contact}
          </button>
          <div className="pt-2 border-t border-[#10143a]/15 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => goRoute('/fourseasons', '#ff6b4a')}
              className="px-3 py-2 text-xs font-mono border-2 border-[#10143a] bg-white rounded-md"
            >
              Fourseasons
            </button>
            <button
              type="button"
              onClick={() => goRoute('/pascal-journey', '#10b981')}
              className="px-3 py-2 text-xs font-mono border-2 border-[#10143a] bg-white rounded-md"
            >
              Pascal Journey
            </button>
            <button
              type="button"
              onClick={() => goRoute('/pascal-academy', '#2438d6')}
              className="px-3 py-2 text-xs font-mono border-2 border-[#10143a] bg-white rounded-md"
            >
              Pascal Academy
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
