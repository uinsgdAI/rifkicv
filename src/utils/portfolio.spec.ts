import { describe, expect, it } from 'vitest';
import {
  evaluateParabola,
  formatParabolaEquation,
  getParabolaHint,
  isParabolaMatch,
} from './parabola';
import { buildWhatsAppBookingUrl, calculateRentalTotal } from './rental';
import { TripInputSchema, safeUrlSchema } from '../../shared/schemas';

describe('Parabola equation formatter & math', () => {
  it('formats standard, negative, zero-h, zero-k, and zero-a equations cleanly', () => {
    expect(formatParabolaEquation(1, 2, -3)).toBe('y = (x - 2)^2 - 3');
    expect(formatParabolaEquation(-1, -4, 0)).toBe('y = -(x + 4)^2');
    expect(formatParabolaEquation(1, 0, 0)).toBe('y = x^2');
    expect(formatParabolaEquation(0, 3, -5)).toBe('y = -5');
    expect(formatParabolaEquation(0.5, 2, -3)).toBe('y = 0.5(x - 2)^2 - 3');
  });

  it('evaluates parabola points and detects matches', () => {
    expect(evaluateParabola(0.5, 2, -3, 4)).toBe(-1);
    expect(isParabolaMatch({ a: 1, h: 2, k: 3 }, { a: 1, h: 2, k: 3 })).toBe(true);
    expect(getParabolaHint({ a: 1, h: 0, k: 0 }, { a: 1, h: 3, k: 0 }, 'en')).toMatch(/right/i);
  });
});

describe('Rental calculator & schema validation', () => {
  it('computes total and builds WhatsApp URL', () => {
    const totals = calculateRentalTotal(
      [
        {
          gear: {
            id: 1,
            name_en: 'Tent',
            name_id: 'Tenda',
            category: 'tent',
            price_per_day_idr: 45000,
            stock: 2,
            photo_key: null,
            available: 1,
            sort_order: 1,
            updated_at: '',
          },
          quantity: 3,
        },
      ],
      2
    );
    expect(totals.grandTotal).toBe(45000 * 2 * 2);

    const url = buildWhatsAppBookingUrl({
      whatsappNumber: '628123456789',
      lang: 'en',
      days: 2,
    });
    expect(url).toContain('https://wa.me/628123456789');
  });

  it('blocks unsafe javascript: URLs and invalid trip payloads', () => {
    expect(safeUrlSchema.safeParse('javascript:alert(1)').success).toBe(false);
    expect(safeUrlSchema.safeParse('https://linkedin.com/in/rfkaryan').success).toBe(true);
    expect(TripInputSchema.safeParse({ title_en: '' }).success).toBe(false);
  });
});
