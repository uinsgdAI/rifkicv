import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { Lang, PublicBootstrap } from '../../shared/types';

interface SiteContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  bootstrap: PublicBootstrap | null;
  loading: boolean;
  error: string | null;
  refreshBootstrap: () => Promise<void>;
  reducedMotion: boolean;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
  wipeState: { active: boolean; colour: string };
  triggerWipe: (colour: string, onMidpoint: () => void) => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

function readInitialLang(): Lang {
  try {
    const saved = window.localStorage.getItem('rifki_lang');
    if (saved === 'id' || saved === 'en') return saved;
  } catch {
    // ignore storage restriction
  }
  return 'en';
}

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);
  const [bootstrap, setBootstrap] = useState<PublicBootstrap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [wipeState, setWipeState] = useState<{ active: boolean; colour: string }>({
    active: false,
    colour: '#2438d6',
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      window.localStorage.setItem('rifki_lang', next);
    } catch {
      // ignore
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'id' : 'en');
  }, [lang, setLang]);

  const refreshBootstrap = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as { ok: boolean; data: PublicBootstrap };
      if (json.ok && json.data) {
        setBootstrap(json.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load site data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const triggerWipe = useCallback(
    (colour: string, onMidpoint: () => void) => {
      if (reducedMotion) {
        onMidpoint();
        return;
      }
      setWipeState({ active: true, colour });
      window.setTimeout(() => {
        onMidpoint();
      }, 240);
      window.setTimeout(() => {
        setWipeState({ active: false, colour });
      }, 540);
    },
    [reducedMotion]
  );

  return (
    <SiteContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        bootstrap,
        loading,
        error,
        refreshBootstrap,
        reducedMotion,
        adminToken,
        setAdminToken,
        wipeState,
        triggerWipe,
      }}
    >
      {children}
      {wipeState.active && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[90] pointer-events-none transition-transform duration-300 ease-out"
          style={{ backgroundColor: wipeState.colour }}
        />
      )}
    </SiteContext.Provider>
  );
}

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used within SiteProvider');
  return ctx;
}
