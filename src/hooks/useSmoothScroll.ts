import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSite } from '../context/SiteContext';

gsap.registerPlugin(ScrollTrigger);

export function useSmoothScroll(enabled = true) {
  const { reducedMotion } = useSite();

  useEffect(() => {
    if (!enabled || reducedMotion) return;

    // Keep native scrolling on coarse touch devices for crisp responsiveness
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (isCoarsePointer) return;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [enabled, reducedMotion]);
}
