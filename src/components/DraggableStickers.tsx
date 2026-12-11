import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { useSite } from '../context/SiteContext';
import { UI_COPY } from '../utils/i18n';

gsap.registerPlugin(Draggable);

interface StickerItem {
  id: string;
  label: string;
  bg: string;
  fg: string;
  initialClass: string;
  rotate: number;
  floatDelay: number;
}

export function DraggableStickers({
  boundsRef,
}: {
  boundsRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { lang, reducedMotion } = useSite();
  const rootRef = useRef<HTMLDivElement>(null);
  const [offsets, setOffsets] = useState<Record<string, { x: number; y: number }>>({});

  const stickers: StickerItem[] = [
    {
      id: 'linear',
      label: 'y = mx + c',
      bg: '#ffd23f',
      fg: '#10143a',
      initialClass: '-top-4 -left-4 sm:-left-8',
      rotate: -7,
      floatDelay: 0,
    },
    {
      id: 'area',
      label: 'πr²',
      bg: '#7ce8bf',
      fg: '#10143a',
      initialClass: 'top-10 -right-3 sm:-right-6',
      rotate: 9,
      floatDelay: 0.4,
    },
    {
      id: 'drag-me',
      label: UI_COPY[lang].hero.dragSticker,
      bg: '#ff6b4a',
      fg: '#ffffff',
      initialClass: '-bottom-4 left-4 sm:-left-6',
      rotate: -4,
      floatDelay: 0.8,
    },
    {
      id: 'quad',
      label: 'Δ = b² - 4ac',
      bg: '#ffffff',
      fg: '#10143a',
      initialClass: 'bottom-8 -right-3 sm:-right-8',
      rotate: 6,
      floatDelay: 1.1,
    },
  ];

  useEffect(() => {
    const container = boundsRef.current;
    const root = rootRef.current;
    if (!container || !root) return;

    const ctx = gsap.context(() => {
      // Bobbing animation stays strictly on outer wrapper
      if (!reducedMotion) {
        const wrappers = root.querySelectorAll<HTMLElement>('[data-sticker-float]');
        wrappers.forEach((el, index) => {
          gsap.to(el, {
            y: index % 2 === 0 ? -7 : 7,
            duration: 2.2 + index * 0.25,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: index * 0.2,
          });
        });
      }

      // Draggable stays strictly on inner element (always enabled even if reduced-motion!)
      const draggables = root.querySelectorAll<HTMLElement>('[data-sticker-drag]');
      Draggable.create(draggables, {
        type: 'x,y',
        bounds: container,
        edgeResistance: 0.65,
        zIndexBoost: true,
        allowEventDefault: false,
        onPress() {
          gsap.to(this.target, { scale: 1.07, duration: 0.12 });
        },
        onRelease() {
          gsap.to(this.target, { scale: 1, duration: 0.15 });
        },
      });
    }, rootRef);

    return () => ctx.revert();
  }, [boundsRef, reducedMotion]);

  const handleKeyNudge = (id: string, e: React.KeyboardEvent) => {
    const step = 12;
    let dx = 0;
    let dy = 0;
    if (e.key === 'ArrowLeft') dx = -step;
    else if (e.key === 'ArrowRight') dx = step;
    else if (e.key === 'ArrowUp') dy = -step;
    else if (e.key === 'ArrowDown') dy = step;
    else return;

    e.preventDefault();
    setOffsets((prev) => {
      const curr = prev[id] || { x: 0, y: 0 };
      const next = {
        x: Math.max(-120, Math.min(120, curr.x + dx)),
        y: Math.max(-120, Math.min(120, curr.y + dy)),
      };
      return { ...prev, [id]: next };
    });
  };

  return (
    <div ref={rootRef} className="pointer-events-none absolute inset-0 z-20">
      {stickers.map((st) => {
        const kb = offsets[st.id] || { x: 0, y: 0 };
        return (
          <div
            key={st.id}
            data-sticker-float
            className={`absolute ${st.initialClass}`}
            style={{
              transform: `translate3d(${kb.x}px, ${kb.y}px, 0)`,
            }}
          >
            <button
              type="button"
              data-sticker-drag
              data-testid={`sticker-${st.id}`}
              aria-label={`Draggable maths sticker: ${st.label}. Use mouse, touch, or arrow keys to move.`}
              onKeyDown={(e) => handleKeyNudge(st.id, e)}
              className="pointer-events-auto cursor-grab active:cursor-grabbing select-none px-3.5 py-2 font-mono text-xs sm:text-sm font-medium border-[2.5px] border-[#10143a] rounded-full shadow-[4px_4px_0_0_#10143a]"
              style={{
                backgroundColor: st.bg,
                color: st.fg,
                transform: `rotate(${st.rotate}deg)`,
                touchAction: 'none',
              }}
            >
              {st.label}
            </button>
          </div>
        );
      })}
    </div>
  );
}
