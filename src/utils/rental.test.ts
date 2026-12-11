import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWhatsAppBookingUrl, calculateRentalTotal } from './rental';
import type { GearRecord } from '../../shared/types';

const sampleGear: GearRecord[] = [
  {
    id: 1,
    name_en: 'Dome Tent 2P',
    name_id: 'Tenda Dome 2P',
    category: 'tent',
    price_per_day_idr: 45000,
    stock: 3,
    photo_key: null,
    available: 1,
    sort_order: 1,
    updated_at: '',
  },
  {
    id: 2,
    name_en: 'Carrier 60L',
    name_id: 'Carrier 60L',
    category: 'carrier',
    price_per_day_idr: 35000,
    stock: 2,
    photo_key: null,
    available: 1,
    sort_order: 2,
    updated_at: '',
  },
];

test('calculateRentalTotal multiplies clamped quantities by days', () => {
  const res = calculateRentalTotal(
    [
      { gear: sampleGear[0], quantity: 2 },
      { gear: sampleGear[1], quantity: 5 }, // clamps to stock = 2
    ],
    3
  );
  assert.equal(res.dailyTotal, 45000 * 2 + 35000 * 2);
  assert.equal(res.grandTotal, 160000 * 3);
  assert.equal(res.safeDays, 3);
});

test('buildWhatsAppBookingUrl returns null without phone and builds valid wa.me URL with phone', () => {
  assert.equal(
    buildWhatsAppBookingUrl({ whatsappNumber: '', lang: 'en' }),
    null
  );
  const url = buildWhatsAppBookingUrl({
    whatsappNumber: '+62 812-3456-7890',
    lang: 'id',
    selections: [{ gear: sampleGear[0], quantity: 1 }],
    days: 2,
  });
  assert.ok(url?.startsWith('https://wa.me/6281234567890?text='));
  assert.ok(decodeURIComponent(url!).includes('Tenda Dome 2P'));
});
