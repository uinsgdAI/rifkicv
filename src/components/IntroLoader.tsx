import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useSite } from '../context/SiteContext';
import { UI_COPY } from '../utils/i18n';

const LOADER_STORAGE_KEY = 'rifki_intro_seen_v1';

interface IntroLoaderProps {
  onComplete: () => void;
}

export function IntroLoader({ onComplete }: IntroLoaderProps) {
  const { lang, reducedMotion } = useSite();
  const t = UI_COPY[lang].loader;
  const overlayRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);

  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return false;
    if (window.location.pathname.startsWith('/admin')) return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      if (window.sessionStorage.getItem(LOADER_STORAGE_KEY) === '1') {
        return false;
      }
    } catch {
      // ignore sessionStorage error
    }
    return true;
  });

  const [count, setCount] = useState(0);
  const [captionIndex, setCaptionIndex] = useState(0);

  const finishIntro = () => {
    try {
      window.sessionStorage.setItem(LOADER_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    setVisible(false);
    onComplete();
  };

  useEffect(() => {
    if (!visible) {
      onComplete();
      return;
    }
    if (reducedMotion) {
      finishIntro();
      return;
    }

    const ctx = gsap.context(() => {
      const counterObj = { val: 0 };
      const path = pathRef.current;
      const totalLen = path ? path.getTotalLength() : 420;
      if (path) {
        gsap.set(path, { strokeDasharray: totalLen, strokeDashoffset: totalLen });
      }

      const tl = gsap.timeline({
        onComplete: () => {
          finishIntro();
        },
      });

      tl.to(
        counterObj,
        {
          val: 100,
          duration: 1.45,
          ease: 'power2.out',
          onUpdate: () => {
            const rounded = Math.round(counterObj.val);
            setCount(rounded);
            if (rounded < 45) setCaptionIndex(0);
            else if (rounded < 90) setCaptionIndex(1);
            else setCaptionIndex(2);
          },
        },
        0
      );

      if (path) {
        tl.to(
          path,
          {
            strokeDashoffset: 0,
            duration: 1.4,
            ease: 'power2.inOut',
          },
          0
        );
      }

      if (overlayRef.current) {
        tl.to(
          overlayRef.current,
          {
            yPercent: -100,
            duration: 0.45,
            ease: 'power3.inOut',
          },
          1.5
        );
      }
    }, overlayRef);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, reducedMotion]);

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] bg-graph-dark text-[#f6f7ff] flex flex-col justify-between p-6 sm:p-10"
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs sm:text-sm text-[#7ce8bf]">
          y = a(x - h)^2 + k
        </span>
        <button
          type="button"
          onClick={finishIntro}
          className="px-4 py-2 font-mono text-xs font-medium bg-[#ffd23f] text-[#10143a] border-2 border-[#f6f7ff] rounded-full hover:bg-white transition-colors cursor-pointer"
        >
          {t.skip}
        </button>
      </div>

      <div className="max-w-3xl w-full mx-auto flex flex-col items-center gap-6">
        <svg
          viewBox="0 0 360 180"
          className="w-full max-w-md overflow-visible"
          aria-hidden="true"
        >
          <line x1="20" y1="150" x2="340" y2="150" stroke="#f6f7ff" strokeOpacity="0.28" strokeWidth="2" />
          <line x1="180" y1="15" x2="180" y2="165" stroke="#f6f7ff" strokeOpacity="0.28" strokeWidth="2" />
          <path
            ref={pathRef}
            d="M 40 28 Q 180 245 320 28"
            fill="none"
            stroke="#ff6b4a"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="180" cy="136.5" r="7" fill="#ffd23f" stroke="#10143a" strokeWidth="2.5" />
        </svg>

        <div className="flex items-baseline gap-4">
          <span className="font-display text-6xl sm:text-8xl font-extrabold text-[#ffd23f] tabular-nums leading-none">
            {String(count).padStart(2, '0')}
          </span>
          <span className="font-mono text-sm sm:text-base text-[#f6f7ff]/85">
            {t.steps[captionIndex]}
          </span>
        </div>
      </div>

      <div className="font-mono text-xs text-[#f6f7ff]/60 flex justify-between">
        <span>Rifki Aria Nugraha</span>
        <span>Bandung, ID</span>
      </div>
    </div>
  );
}
