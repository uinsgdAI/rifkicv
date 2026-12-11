import { useEffect, useState } from 'react';
import { useSite } from '../context/SiteContext';

export function CustomCursor() {
  const { reducedMotion } = useSite();
  const [enabled, setEnabled] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [grown, setGrown] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      setEnabled(false);
      return;
    }
    const fine = window.matchMedia('(pointer: fine)').matches;
    if (!fine) {
      setEnabled(false);
      return;
    }
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest('a, button, [data-cursor-grow]');
      setGrown(Boolean(interactive));
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [reducedMotion]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 pointer-events-none z-[120] rounded-full transition-transform duration-150 ease-out"
      style={{
        width: grown ? 36 : 16,
        height: grown ? 36 : 16,
        backgroundColor: '#ffd23f',
        mixBlendMode: 'difference',
        transform: `translate3d(${pos.x - (grown ? 18 : 8)}px, ${pos.y - (grown ? 18 : 8)}px, 0)`,
      }}
    />
  );
}
