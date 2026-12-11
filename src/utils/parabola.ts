import type { Lang } from '../../shared/types';

export interface ParabolaParams {
  a: number;
  h: number;
  k: number;
}

function formatNum(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

/**
 * Formats y = a(x - h)^2 + k cleanly:
 * - Omits a = 1 as 1, handles a = -1 as -
 * - Handles a = 0 as y = k
 * - Handles h = 0 as x^2 instead of (x - 0)^2
 * - Handles negative h as (x + |h|)^2
 * - Handles k = 0 cleanly
 */
export function formatParabolaEquation(a: number, h: number, k: number): string {
  const cleanA = Math.round(a * 100) / 100;
  const cleanH = Math.round(h * 100) / 100;
  const cleanK = Math.round(k * 100) / 100;

  if (cleanA === 0) {
    return `y = ${formatNum(cleanK)}`;
  }

  let aPart = '';
  if (cleanA === 1) {
    aPart = '';
  } else if (cleanA === -1) {
    aPart = '-';
  } else {
    aPart = formatNum(cleanA);
  }

  let xPart = '';
  if (cleanH === 0) {
    xPart = 'x^2';
  } else if (cleanH > 0) {
    xPart = `(x - ${formatNum(cleanH)})^2`;
  } else {
    xPart = `(x + ${formatNum(Math.abs(cleanH))})^2`;
  }

  let kPart = '';
  if (cleanK > 0) {
    kPart = ` + ${formatNum(cleanK)}`;
  } else if (cleanK < 0) {
    kPart = ` - ${formatNum(Math.abs(cleanK))}`;
  }

  return `y = ${aPart}${xPart}${kPart}`;
}

export function evaluateParabola(
  a: number,
  h: number,
  k: number,
  x: number
): number {
  return a * (x - h) * (x - h) + k;
}

export function isParabolaMatch(
  player: ParabolaParams,
  target: ParabolaParams
): boolean {
  return (
    Math.abs(player.a - target.a) < 0.01 &&
    Math.abs(player.h - target.h) < 0.01 &&
    Math.abs(player.k - target.k) < 0.01
  );
}

export function getParabolaHint(
  player: ParabolaParams,
  target: ParabolaParams,
  lang: Lang
): string {
  if (isParabolaMatch(player, target)) {
    return lang === 'id'
      ? 'Tepat! Kurva kamu berimpit sempurna dengan target.'
      : 'Exact match! Your curve locks right onto the target.';
  }

  const hints: string[] = [];
  const dh = target.h - player.h;
  const dk = target.k - player.k;
  const da = target.a - player.a;

  if (Math.abs(dh) >= 0.5) {
    if (lang === 'id') {
      hints.push(dh > 0 ? 'Geser titik puncak ke kanan' : 'Geser titik puncak ke kiri');
    } else {
      hints.push(dh > 0 ? 'Drag the vertex right' : 'Drag the vertex left');
    }
  }

  if (Math.abs(dk) >= 0.5) {
    if (lang === 'id') {
      hints.push(dk > 0 ? 'naikkan ke atas' : 'turunkan ke bawah');
    } else {
      hints.push(dk > 0 ? 'move it up' : 'move it down');
    }
  }

  if (Math.abs(da) >= 0.1) {
    if (player.a * target.a < 0) {
      hints.push(
        lang === 'id'
          ? 'balikkan arah bukaan kurva (ubah tanda a)'
          : 'flip the opening direction (change sign of a)'
      );
    } else if (Math.abs(player.a) < Math.abs(target.a)) {
      hints.push(
        lang === 'id'
          ? 'persempit kurva (perbesar |a|)'
          : 'make the curve narrower (increase |a|)'
      );
    } else {
      hints.push(
        lang === 'id'
          ? 'perlebar kurva (perkecil |a|)'
          : 'make the curve wider (decrease |a|)'
      );
    }
  }

  if (hints.length === 0) {
    return lang === 'id' ? 'Hampir pas! Sesuaikan sedikit lagi.' : 'Almost there! Fine-tune the curve.';
  }

  const joined = hints.join(', ');
  return joined.charAt(0).toUpperCase() + joined.slice(1) + '.';
}

const VALID_A_VALUES = [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2];

export function generateTargetParabola(exclude?: ParabolaParams): ParabolaParams {
  for (let attempt = 0; attempt < 15; attempt++) {
    const a = VALID_A_VALUES[Math.floor(Math.random() * VALID_A_VALUES.length)];
    const h = Math.floor(Math.random() * 11) - 5; // -5 to 5
    const k = Math.floor(Math.random() * 11) - 5; // -5 to 5
    if (
      !exclude ||
      a !== exclude.a ||
      h !== exclude.h ||
      k !== exclude.k
    ) {
      return { a, h, k };
    }
  }
  return { a: 0.5, h: 2, k: -3 };
}
