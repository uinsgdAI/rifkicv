import type { GearRecord, Lang, TripRecord } from '../../shared/types';

export interface RentalSelection {
  gear: GearRecord;
  quantity: number;
}

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateRentalTotal(
  selections: RentalSelection[],
  days: number
): { dailyTotal: number; grandTotal: number; safeDays: number } {
  const safeDays = Math.max(1, Math.min(60, Math.floor(days) || 1));
  let dailyTotal = 0;
  for (const item of selections) {
    const qty = Math.max(0, Math.min(item.gear.stock, Math.floor(item.quantity)));
    dailyTotal += item.gear.price_per_day_idr * qty;
  }
  return {
    dailyTotal,
    grandTotal: dailyTotal * safeDays,
    safeDays,
  };
}

export function buildWhatsAppBookingUrl(params: {
  whatsappNumber: string;
  lang: Lang;
  trip?: TripRecord | null;
  selections?: RentalSelection[];
  days?: number;
}): string | null {
  const cleanPhone = params.whatsappNumber.replace(/[^0-9]/g, '');
  if (!cleanPhone) return null;

  const lines: string[] = [];
  if (params.lang === 'id') {
    lines.push('Halo Pascal Journey! Saya ingin bertanya / memesan:');
  } else {
    lines.push('Hello Pascal Journey! I would like to inquire / book:');
  }

  if (params.trip) {
    const title = params.lang === 'id' ? params.trip.title_id : params.trip.title_en;
    lines.push(
      `- Open Trip: ${title} (${params.trip.start_date} – ${params.trip.end_date}) — ${formatIdr(params.trip.price_idr)}`
    );
  }

  if (params.selections && params.selections.length > 0) {
    const { safeDays, grandTotal } = calculateRentalTotal(
      params.selections,
      params.days || 1
    );
    const active = params.selections.filter((s) => s.quantity > 0);
    if (active.length > 0) {
      lines.push(
        params.lang === 'id'
          ? `- Sewa Alat (${safeDays} hari):`
          : `- Gear Rental (${safeDays} days):`
      );
      for (const s of active) {
        const name = params.lang === 'id' ? s.gear.name_id : s.gear.name_en;
        lines.push(`  • ${s.quantity}x ${name} (${formatIdr(s.gear.price_per_day_idr)}/day)`);
      }
      lines.push(
        params.lang === 'id'
          ? `  Estimasi total: ${formatIdr(grandTotal)}`
          : `  Estimated total: ${formatIdr(grandTotal)}`
      );
    }
  }

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}
