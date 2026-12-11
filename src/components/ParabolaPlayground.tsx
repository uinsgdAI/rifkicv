import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import {
  evaluateParabola,
  formatParabolaEquation,
  generateTargetParabola,
  getParabolaHint,
  isParabolaMatch,
  type ParabolaParams,
} from '../utils/parabola';
import { UI_COPY } from '../utils/i18n';

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  symbol: string;
  colour: string;
  alpha: number;
  rot: number;
  vRot: number;
}

const MATH_SYMBOLS = ['π', '∑', '∫', '√', 'Δ', '∞', 'x²'];
const CONFETTI_COLOURS = ['#ffd23f', '#ff6b4a', '#7ce8bf', '#2438d6'];

export function ParabolaPlayground({ compact = false }: { compact?: boolean }) {
  const { lang, reducedMotion } = useSite();
  const t = UI_COPY[lang].playground;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);
  const confettiRef = useRef<ConfettiParticle[]>([]);
  const rafRef = useRef<number | null>(null);

  const [target, setTarget] = useState<ParabolaParams>({ a: 0.5, h: 2, k: -3 });
  const [player, setPlayer] = useState<ParabolaParams>({ a: 1, h: 0, k: 0 });
  const [solvedCount, setSolvedCount] = useState(0);
  const [hasCelebratedCurrent, setHasCelebratedCurrent] = useState(false);

  const matched = isParabolaMatch(player, target);

  const GRID_MIN = -10;
  const GRID_MAX = 10;

  const spawnConfetti = useCallback(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const particles: ConfettiParticle[] = [];
    for (let i = 0; i < 28; i++) {
      particles.push({
        x: canvas.clientWidth / 2 + (Math.random() - 0.5) * 80,
        y: canvas.clientHeight / 2 + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 7,
        vy: -Math.random() * 6 - 2,
        symbol: MATH_SYMBOLS[i % MATH_SYMBOLS.length],
        colour: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
        alpha: 1,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.14,
      });
    }
    confettiRef.current = particles;
  }, [reducedMotion]);

  useEffect(() => {
    if (matched && !hasCelebratedCurrent) {
      setHasCelebratedCurrent(true);
      setSolvedCount((c) => c + 1);
      spawnConfetti();
    }
  }, [matched, hasCelebratedCurrent, spawnConfetti]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = canvas.clientWidth;
    if (size === 0) return;

    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);

    const toPxX = (x: number) => ((x - GRID_MIN) / (GRID_MAX - GRID_MIN)) * size;
    const toPxY = (y: number) => ((GRID_MAX - y) / (GRID_MAX - GRID_MIN)) * size;

    // 20x20 Grid lines
    for (let v = GRID_MIN; v <= GRID_MAX; v++) {
      const px = toPxX(v);
      const py = toPxY(v);
      ctx.strokeStyle = v === 0 ? '#10143a' : 'rgba(16, 20, 58, 0.1)';
      ctx.lineWidth = v === 0 ? 1.8 : 1;

      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(size, py);
      ctx.stroke();
    }

    // Axis ticks
    ctx.fillStyle = 'rgba(16, 20, 58, 0.55)';
    ctx.font = '11px "DM Mono", monospace';
    for (let v = -8; v <= 8; v += 4) {
      if (v === 0) continue;
      ctx.fillText(String(v), toPxX(v) + 3, toPxY(0) - 4);
      ctx.fillText(String(v), toPxX(0) + 5, toPxY(v) + 4);
    }

    // Dashed coral target curve
    ctx.save();
    ctx.strokeStyle = '#ff6b4a';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    let started = false;
    for (let px = 0; px <= size; px += 2) {
      const x = GRID_MIN + (px / size) * (GRID_MAX - GRID_MIN);
      const y = evaluateParabola(target.a, target.h, target.k, x);
      const py = toPxY(y);
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.restore();

    // Solid blue player curve
    ctx.save();
    ctx.strokeStyle = matched ? '#10b981' : '#2438d6';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    started = false;
    for (let px = 0; px <= size; px += 2) {
      const x = GRID_MIN + (px / size) * (GRID_MAX - GRID_MIN);
      const y = evaluateParabola(player.a, player.h, player.k, x);
      const py = toPxY(y);
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.restore();

    // Yellow draggable vertex handle
    const vx = toPxX(player.h);
    const vy = toPxY(player.k);
    ctx.save();
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#10143a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(vx, vy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#10143a';
    ctx.font = '600 11px "DM Mono", monospace';
    ctx.fillText(`(${player.h}, ${player.k})`, Math.min(size - 64, vx + 14), Math.max(16, vy - 12));
    ctx.restore();

    // Math confetti particles
    if (confettiRef.current.length > 0) {
      const next: ConfettiParticle[] = [];
      for (const p of confettiRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.18;
        p.rot += p.vRot;
        p.alpha -= 0.015;
        if (p.alpha > 0.02) {
          next.push(p);
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.colour;
          ctx.font = '700 20px "Bricolage Grotesque", sans-serif';
          ctx.fillText(p.symbol, -8, 6);
          ctx.restore();
        }
      }
      confettiRef.current = next;
    }

    ctx.restore();
  }, [matched, player, target]);

  useEffect(() => {
    let active = true;
    const renderLoop = () => {
      if (!active) return;
      drawCanvas();
      if (confettiRef.current.length > 0) {
        rafRef.current = requestAnimationFrame(renderLoop);
      } else {
        rafRef.current = null;
      }
    };
    renderLoop();
    return () => {
      active = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [drawCanvas, matched]);

  useEffect(() => {
    const onResize = () => drawCanvas();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [drawCanvas]);

  const updateVertexFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const relY = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const gridX = Math.round(GRID_MIN + (relX / rect.width) * (GRID_MAX - GRID_MIN));
    const gridY = Math.round(GRID_MAX - (relY / rect.height) * (GRID_MAX - GRID_MIN));
    const clampedX = Math.max(-8, Math.min(8, gridX));
    const clampedY = Math.max(-8, Math.min(8, gridY));
    setPlayer((prev) => ({ ...prev, h: clampedX, k: clampedY }));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateVertexFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    updateVertexFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingRef.current) {
      draggingRef.current = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleNewTarget = () => {
    setTarget((prev) => generateTargetParabola(prev));
    setHasCelebratedCurrent(false);
    confettiRef.current = [];
  };

  const handleReset = () => {
    setPlayer({ a: 1, h: 0, k: 0 });
    setHasCelebratedCurrent(false);
  };

  const playerEq = formatParabolaEquation(player.a, player.h, player.k);
  const targetEq = formatParabolaEquation(target.a, target.h, target.k);
  const hintText = getParabolaHint(player, target, lang);

  return (
    <div
      data-testid="parabola-playground"
      className="bg-white neo-card rounded-2xl p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* Interactive Canvas */}
      <div className={compact ? 'lg:col-span-6' : 'lg:col-span-7'}>
        <div className="relative w-full max-w-[520px] mx-auto aspect-square border-[2.5px] border-[#10143a] rounded-xl overflow-hidden bg-white">
          <canvas
            ref={canvasRef}
            data-testid="parabola-canvas"
            aria-label="Interactive 20 by 20 coordinate grid for dragging parabola vertex"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-full block cursor-crosshair"
            style={{ touchAction: 'none' }}
          />
        </div>
      </div>

      {/* Controls & Live Equations */}
      <div className={`${compact ? 'lg:col-span-6' : 'lg:col-span-5'} space-y-5`}>
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#10143a]/15 pb-3">
          <span className="font-mono text-xs uppercase tracking-wider text-[#10143a]/70">
            20 × 20 Grid Lab
          </span>
          <div className="font-mono text-sm font-medium bg-[#ffd23f] border-2 border-[#10143a] px-3 py-1 rounded-full tabular-nums">
            {t.solvedCount}: {solvedCount}
          </div>
        </div>

        {/* Live equations */}
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl border-2 border-[#10143a] bg-[#f6f7ff]">
            <div className="font-mono text-xs text-[#2438d6] font-medium mb-1">
              {t.yourCurve}
            </div>
            <div
              data-testid="player-equation"
              className="font-mono text-lg sm:text-xl font-medium text-[#10143a] tabular-nums"
            >
              {playerEq}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border-2 border-dashed border-[#ff6b4a] bg-[#ff6b4a]/5">
            <div className="font-mono text-xs text-[#ff6b4a] font-medium mb-1">
              {t.targetCurve}
            </div>
            <div
              data-testid="target-equation"
              className="font-mono text-lg sm:text-xl font-medium text-[#10143a] tabular-nums"
            >
              {targetEq}
            </div>
          </div>
        </div>

        {/* Curvature slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="parabola-a-slider"
              className="font-mono text-sm font-medium text-[#10143a]"
            >
              {t.aLabel}: <span className="tabular-nums font-bold">{player.a}</span>
            </label>
          </div>
          <input
            id="parabola-a-slider"
            type="range"
            min={-2}
            max={2}
            step={0.5}
            value={player.a}
            onChange={(e) =>
              setPlayer((prev) => ({ ...prev, a: Number(e.target.value) }))
            }
            className="w-full accent-[#2438d6] h-2.5 cursor-pointer"
          />
          <div className="flex justify-between font-mono text-xs text-[#10143a]/60 tabular-nums">
            <span>-2</span>
            <span>-1</span>
            <span>0</span>
            <span>1</span>
            <span>2</span>
          </div>
        </div>

        {/* Keyboard-accessible vertex nudge controls */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-[#10143a]/70 mr-1">
            Vertex ({player.h}, {player.k}):
          </span>
          <button
            type="button"
            aria-label="Move vertex left"
            onClick={() => setPlayer((p) => ({ ...p, h: Math.max(-8, p.h - 1) }))}
            className="w-10 h-10 border-2 border-[#10143a] rounded-lg bg-white hover:bg-[#ffd23f] font-mono text-sm cursor-pointer"
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Move vertex up"
            onClick={() => setPlayer((p) => ({ ...p, k: Math.min(8, p.k + 1) }))}
            className="w-10 h-10 border-2 border-[#10143a] rounded-lg bg-white hover:bg-[#ffd23f] font-mono text-sm cursor-pointer"
          >
            ↑
          </button>
          <button
            type="button"
            aria-label="Move vertex down"
            onClick={() => setPlayer((p) => ({ ...p, k: Math.max(-8, p.k - 1) }))}
            className="w-10 h-10 border-2 border-[#10143a] rounded-lg bg-white hover:bg-[#ffd23f] font-mono text-sm cursor-pointer"
          >
            ↓
          </button>
          <button
            type="button"
            aria-label="Move vertex right"
            onClick={() => setPlayer((p) => ({ ...p, h: Math.min(8, p.h + 1) }))}
            className="w-10 h-10 border-2 border-[#10143a] rounded-lg bg-white hover:bg-[#ffd23f] font-mono text-sm cursor-pointer"
          >
            →
          </button>
        </div>

        {/* Hint / Success box */}
        <div
          role="status"
          aria-live="polite"
          className={`p-3.5 rounded-xl border-2 border-[#10143a] text-sm font-medium flex items-start gap-2.5 ${
            matched ? 'bg-[#7ce8bf] text-[#10143a]' : 'bg-[#ffd23f]/25 text-[#10143a]'
          }`}
        >
          {matched && <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />}
          <span>{matched ? t.solvedBanner : hintText}</span>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleNewTarget}
            className="neo-btn px-5 py-2.5 bg-[#2438d6] text-white font-medium text-sm rounded-full inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t.newTarget}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="neo-btn px-5 py-2.5 bg-white text-[#10143a] font-medium text-sm rounded-full inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.reset}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
