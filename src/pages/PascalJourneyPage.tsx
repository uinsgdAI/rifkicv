import { useMemo, useState } from 'react';
import { Calendar, MapPin, MessageCircle, Minus, Plus, Search, ShieldCheck } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { pickLang } from '../utils/i18n';
import { buildWhatsAppBookingUrl, calculateRentalTotal, formatIdr } from '../utils/rental';
import { SafeImage } from '../components/SafeImage';
import { SafeMarkdown } from '../components/SafeMarkdown';
import { FaqAccordion } from '../components/FaqAccordion';
import { SeoHead } from '../components/SeoHead';
import type { FaqItem, TripRecord } from '../../shared/types';

interface JourneyMeta {
  operatingArea?: string;
  meetingPoint?: string;
  safetyPolicy?: string;
}

function parseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function PascalJourneyPage() {
  const { lang, bootstrap } = useSite();
  const [gearCategory, setGearCategory] = useState<string>('all');
  const [gearSearch, setGearSearch] = useState('');
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [rentalDays, setRentalDays] = useState(2);
  const [selectedTrip, setSelectedTrip] = useState<TripRecord | null>(null);

  const venture = bootstrap?.ventures.find((v) => v.slug === 'pascal-journey');
  const meta = parseJson<JourneyMeta>(venture?.meta_json, {});
  const faqs = parseJson<FaqItem[]>(venture?.faq_json, []);
  const trips = bootstrap?.trips || [];
  const gearList = bootstrap?.gear || [];
  const testimonials = (bootstrap?.testimonials || []).filter(
    (t) => t.venture === 'pascal-journey' && t.consent === 1 && t.published === 1
  );
  const whatsappNumber = bootstrap?.settings?.whatsappNumber || '';

  const accent = venture?.accent_colour || '#10b981';
  const heroTitle = venture
    ? pickLang(venture as unknown as Record<string, unknown>, 'hero_title', lang)
    : 'Pascal Journey';
  const heroText = venture
    ? pickLang(venture as unknown as Record<string, unknown>, 'hero_text', lang)
    : '';
  const story = venture
    ? pickLang(venture as unknown as Record<string, unknown>, 'story', lang)
    : '';

  const categories = useMemo(() => {
    const set = new Set(gearList.map((g) => g.category));
    return ['all', ...Array.from(set)];
  }, [gearList]);

  const filteredGear = useMemo(() => {
    const q = gearSearch.trim().toLowerCase();
    return gearList.filter((item) => {
      if (gearCategory !== 'all' && item.category !== gearCategory) return false;
      if (!q) return true;
      return (
        item.name_en.toLowerCase().includes(q) ||
        item.name_id.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [gearList, gearCategory, gearSearch]);

  const selections = useMemo(
    () =>
      gearList
        .map((gear) => ({ gear, quantity: quantities[gear.id] || 0 }))
        .filter((s) => s.quantity > 0),
    [gearList, quantities]
  );

  const rentalTotals = useMemo(
    () => calculateRentalTotal(selections, rentalDays),
    [selections, rentalDays]
  );

  const whatsappUrl = buildWhatsAppBookingUrl({
    whatsappNumber,
    lang,
    trip: selectedTrip,
    selections,
    days: rentalDays,
  });

  const localBusinessJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: 'Pascal Journey',
      description: heroText,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Bandung',
        addressCountry: 'ID',
      },
      areaServed: meta.operatingArea || 'Bandung & West Java',
    }),
    [heroText, meta.operatingArea]
  );

  const updateQty = (id: number, maxStock: number, delta: number) => {
    setQuantities((prev) => {
      const curr = prev[id] || 0;
      const next = Math.max(0, Math.min(maxStock, curr + delta));
      return { ...prev, [id]: next };
    });
  };

  return (
    <div>
      <SeoHead
        title={`Pascal Journey — Open Trips & Outdoor Gear | Rifki Aria Nugraha`}
        description={heroText || 'Open trips and outdoor gear rental based in Bandung, Indonesia.'}
        jsonLd={localBusinessJsonLd}
      />

      {/* Hero */}
      <section
        className="border-b-[3px] border-[#10143a] bg-graph-light"
        style={{ borderTop: `8px solid ${accent}` }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="font-mono text-xs uppercase tracking-wider text-[#10143a]/70">
              {meta.operatingArea || 'Bandung, Indonesia'}
            </p>
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight leading-[0.95]">
              {venture?.name || 'Pascal Journey'}
            </h1>
            <p className="font-display text-xl sm:text-2xl font-bold text-[#10143a]">
              {heroTitle}
            </p>
            <p className="text-base sm:text-lg text-[#10143a]/80 max-w-2xl">{heroText}</p>
            {meta.meetingPoint && (
              <p className="font-mono text-xs text-[#10143a]/75 inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#10b981]" />
                <span>{meta.meetingPoint}</span>
              </p>
            )}
          </div>
          <div className="lg:col-span-5 neo-card rounded-2xl overflow-hidden bg-white">
            <SafeImage
              src={venture?.logo_key}
              alt="Pascal Journey outdoor adventure"
              width={800}
              height={600}
              accentColour={accent}
              priority
              className="w-full h-auto object-cover aspect-[4/3]"
            />
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="bg-white border-b-[3px] border-[#10143a] py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            {lang === 'id' ? 'Kenapa Pascal Journey Ada' : 'Why Pascal Journey Exists'}
          </h2>
          <SafeMarkdown content={story} />
        </div>
      </section>

      {/* Open Trips */}
      <section className="bg-graph-light border-b-[3px] border-[#10143a] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-1">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight">
              {lang === 'id' ? 'Jadwal Open Trip' : 'Upcoming Open Trips'}
            </h2>
            <p className="text-sm text-[#10143a]/75">
              {lang === 'id'
                ? 'Pilih perjalanan untuk dimasukkan ke pesan WhatsApp otomatis.'
                : 'Select a trip to prefill your WhatsApp booking message.'}
            </p>
          </div>

          {trips.length === 0 ? (
            <div className="neo-card-sm rounded-xl bg-white p-6 font-mono text-sm text-[#10143a]/70">
              {lang === 'id'
                ? 'Belum ada jadwal open trip yang dipublikasikan.'
                : 'No open trips published right now.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {trips.map((trip) => {
                const title = pickLang(trip as unknown as Record<string, unknown>, 'title', lang);
                const includes = parseJson<string[]>(trip.includes_json, []);
                const itinerary = parseJson<string[]>(trip.itinerary_json, []);
                const isSelected = selectedTrip?.id === trip.id;

                return (
                  <article
                    key={trip.id}
                    className={`neo-card rounded-2xl bg-white overflow-hidden flex flex-col justify-between ${
                      isSelected ? 'ring-4 ring-[#ffd23f]' : ''
                    }`}
                  >
                    <div>
                      <div className="aspect-[16/9] border-b-2 border-[#10143a] bg-[#f6f7ff]">
                        <SafeImage
                          src={trip.cover_key}
                          alt={title}
                          width={800}
                          height={450}
                          accentColour={accent}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-6 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#10143a]/75">
                          <span>
                            {trip.destination} · {trip.difficulty}
                          </span>
                          <span className="font-bold uppercase text-[#10143a]">
                            {trip.status} ({trip.seats_left}/{trip.quota} {lang === 'id' ? 'kursi' : 'seats'})
                          </span>
                        </div>

                        <h3 className="font-display text-2xl font-extrabold text-[#10143a]">
                          {title}
                        </h3>

                        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#10143a]/80">
                            <Calendar className="w-4 h-4" />
                            <span>
                              {trip.start_date} – {trip.end_date}
                            </span>
                          </span>
                          <span className="font-mono text-lg font-bold text-[#2438d6] tabular-nums">
                            {formatIdr(trip.price_idr)}
                          </span>
                        </div>

                        {includes.length > 0 && (
                          <div className="text-sm space-y-1">
                            <p className="font-mono text-xs uppercase text-[#10143a]/65">
                              {lang === 'id' ? 'Termasuk' : 'Included'}
                            </p>
                            <ul className="list-disc pl-5 space-y-0.5 text-[#10143a]/85">
                              {includes.map((inc, i) => (
                                <li key={i}>{inc}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {itinerary.length > 0 && (
                          <div className="text-sm space-y-1">
                            <p className="font-mono text-xs uppercase text-[#10143a]/65">
                              Itinerary
                            </p>
                            <ul className="space-y-1 text-[#10143a]/80">
                              {itinerary.map((step, i) => (
                                <li key={i} className="font-mono text-xs">
                                  {step}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-6 pb-6">
                      <button
                        type="button"
                        disabled={trip.status === 'full' || trip.status === 'finished'}
                        onClick={() => setSelectedTrip(isSelected ? null : trip)}
                        className={`neo-btn w-full py-3 px-4 rounded-full font-bold text-sm cursor-pointer disabled:opacity-50 ${
                          isSelected
                            ? 'bg-[#10143a] text-[#ffd23f]'
                            : 'bg-[#ffd23f] text-[#10143a]'
                        }`}
                      >
                        {isSelected
                          ? lang === 'id'
                            ? 'Dipilih untuk Pemesanan'
                            : 'Selected for Booking'
                          : lang === 'id'
                          ? 'Pilih Trip Ini'
                          : 'Select This Trip'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Gear Rental & Calculator */}
      <section className="bg-white border-b-[3px] border-[#10143a] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight">
                {lang === 'id' ? 'Sewa Alat & Kalkulator' : 'Gear Rental & Cost Calculator'}
              </h2>
              <p className="text-sm text-[#10143a]/75">
                {lang === 'id'
                  ? 'Pilih jumlah alat dan lama sewa untuk menghitung estimasi biaya.'
                  : 'Pick item quantities and rental days to calculate your total.'}
              </p>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#10143a]/50" />
              <input
                type="search"
                aria-label={lang === 'id' ? 'Cari alat outdoor' : 'Search outdoor gear'}
                placeholder={lang === 'id' ? 'Cari tenda, carrier...' : 'Search tent, carrier...'}
                value={gearSearch}
                onChange={(e) => setGearSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border-2 border-[#10143a] rounded-full bg-[#f6f7ff] text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setGearCategory(cat)}
                aria-pressed={gearCategory === cat}
                className={`px-4 py-2 rounded-full border-2 border-[#10143a] font-mono text-xs capitalize cursor-pointer ${
                  gearCategory === cat
                    ? 'bg-[#10143a] text-[#ffd23f]'
                    : 'bg-[#f6f7ff] text-[#10143a] hover:bg-[#ffd23f]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredGear.map((item) => {
                const name = pickLang(item as unknown as Record<string, unknown>, 'name', lang);
                const qty = quantities[item.id] || 0;
                return (
                  <div
                    key={item.id}
                    className="neo-card-sm rounded-xl bg-[#f6f7ff] p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="flex gap-4 items-start">
                      <div className="w-20 h-20 rounded-lg overflow-hidden border-2 border-[#10143a] shrink-0 bg-white">
                        <SafeImage
                          src={item.photo_key}
                          alt={name}
                          width={160}
                          height={160}
                          accentColour={accent}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="space-y-1">
                        <p className="font-mono text-xs text-[#10143a]/65">
                          {item.category} · {lang === 'id' ? 'Stok' : 'Stock'}: {item.stock}
                        </p>
                        <h3 className="font-display text-lg font-bold text-[#10143a]">
                          {name}
                        </h3>
                        <p className="font-mono text-sm font-bold text-[#2438d6] tabular-nums">
                          {formatIdr(item.price_per_day_idr)} / {lang === 'id' ? 'hari' : 'day'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#10143a]/15 pt-3">
                      <span className="font-mono text-xs text-[#10143a]/70">
                        {lang === 'id' ? 'Jumlah' : 'Quantity'}
                      </span>
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Decrease ${name}`}
                          onClick={() => updateQty(item.id, item.stock, -1)}
                          className="w-9 h-9 rounded-lg border-2 border-[#10143a] bg-white flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span
                          data-testid={`gear-qty-${item.id}`}
                          className="font-mono text-sm font-bold w-6 text-center tabular-nums"
                        >
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase ${name}`}
                          onClick={() => updateQty(item.id, item.stock, 1)}
                          className="w-9 h-9 rounded-lg border-2 border-[#10143a] bg-[#ffd23f] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Calculator & WhatsApp Booking Box */}
            <aside className="lg:col-span-4 neo-card rounded-2xl bg-[#ffd23f] p-6 space-y-5 lg:sticky lg:top-24">
              <h3 className="font-display text-2xl font-extrabold text-[#10143a]">
                {lang === 'id' ? 'Ringkasan Pemesanan' : 'Booking Summary'}
              </h3>

              <div className="space-y-2">
                <label htmlFor="rental-days-input" className="block font-mono text-xs font-medium">
                  {lang === 'id' ? 'Lama sewa (hari)' : 'Rental duration (days)'}
                </label>
                <input
                  id="rental-days-input"
                  type="number"
                  min={1}
                  max={60}
                  value={rentalDays}
                  onChange={(e) => setRentalDays(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3.5 py-2.5 border-2 border-[#10143a] rounded-xl bg-white font-mono text-base font-bold tabular-nums"
                />
              </div>

              <div className="bg-white border-2 border-[#10143a] rounded-xl p-4 space-y-2 text-sm">
                {selectedTrip && (
                  <div className="flex justify-between gap-2 pb-2 border-b border-[#10143a]/15">
                    <span className="font-medium">
                      {pickLang(selectedTrip as unknown as Record<string, unknown>, 'title', lang)}
                    </span>
                    <span className="font-mono font-bold tabular-nums">
                      {formatIdr(selectedTrip.price_idr)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between gap-2">
                  <span>{lang === 'id' ? 'Sewa alat / hari' : 'Gear daily rate'}</span>
                  <span className="font-mono tabular-nums">
                    {formatIdr(rentalTotals.dailyTotal)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 font-bold text-base pt-2 border-t border-[#10143a]/15">
                  <span>{lang === 'id' ? 'Estimasi total alat' : 'Gear total'}</span>
                  <span data-testid="rental-grand-total" className="font-mono tabular-nums">
                    {formatIdr(rentalTotals.grandTotal)}
                  </span>
                </div>
              </div>

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neo-btn w-full py-3.5 px-4 bg-[#10143a] text-[#ffd23f] font-bold text-sm rounded-full inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{lang === 'id' ? 'Pesan via WhatsApp' : 'Book via WhatsApp'}</span>
                </a>
              ) : (
                <p className="font-mono text-xs text-[#10143a]/80 bg-white/70 p-3 rounded-lg border border-[#10143a]/30">
                  {lang === 'id'
                    ? 'Nomor WhatsApp belum diatur. Tambahkan di Admin > Pengaturan untuk mengaktifkan tombol pesan.'
                    : 'WhatsApp number not set yet. Add it in Admin > Settings to enable one-click booking.'}
                </p>
              )}
            </aside>
          </div>
        </div>
      </section>

      {/* Safety Policy, Testimonials & FAQ */}
      <section className="bg-graph-light py-14 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-12">
          {meta.safetyPolicy && (
            <div className="neo-card-sm rounded-2xl bg-white p-6 space-y-3">
              <div className="flex items-center gap-2 font-display text-xl font-bold">
                <ShieldCheck className="w-5 h-5 text-[#10b981]" />
                <span>
                  {lang === 'id'
                    ? 'Aturan, Keselamatan & Kebijakan Pembatalan'
                    : 'Rules, Safety & Cancellation Policy'}
                </span>
              </div>
              <p className="text-sm text-[#10143a]/80 leading-relaxed">{meta.safetyPolicy}</p>
            </div>
          )}

          {testimonials.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-3xl font-extrabold">
                {lang === 'id' ? 'Cerita Pendaki' : 'Traveller Notes'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {testimonials.map((t) => (
                  <blockquote key={t.id} className="neo-card-sm rounded-xl bg-white p-5 space-y-2">
                    <p className="text-sm">
                      “{pickLang(t as unknown as Record<string, unknown>, 'quote', lang)}”
                    </p>
                    <footer className="font-mono text-xs text-[#10143a]/70">
                      {t.author_name} · {t.role}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          )}

          {faqs.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-3xl font-extrabold">FAQ</h2>
              <FaqAccordion items={faqs} lang={lang} />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
