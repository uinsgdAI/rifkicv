import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, ExternalLink, Mail, MapPin, MessageCircle } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { SeoHead } from '../components/SeoHead';

export function ContactPage() {
  const { lang, bootstrap } = useSite();
  const [copied, setCopied] = useState(false);

  const settings = bootstrap?.settings;
  const email = settings?.publicEmail || '';
  const linkedin = settings?.linkedinUrl || 'https://linkedin.com/in/rfkaryan';
  const whatsapp = settings?.whatsappNumber || '';
  const location = settings?.location || 'Bandung, Indonesia';

  const handleCopy = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="bg-graph-light py-14 sm:py-20">
      <SeoHead
        title={`Contact — Rifki Aria Nugraha`}
        description="Contact Rifki Aria Nugraha in Bandung for IGCSE tutoring, school workshops, graphic design, IT/data work, or Pascal Journey trips."
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="space-y-3">
          <p className="font-mono text-xs text-[#2438d6] inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4" />
            <span>{location}</span>
          </p>
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight">
            {lang === 'id' ? 'Hubungi Saya' : 'Get in Touch'}
          </h1>
          <p className="text-lg text-[#10143a]/80 max-w-2xl">
            {lang === 'id'
              ? 'Tersedia untuk bimbingan IGCSE & Kurikulum Nasional, proyek desain/IT, kolaborasi Numerion, dan open trip Bandung.'
              : 'Available for IGCSE & National maths tutoring, design/IT builds, school collaborations, and Bandung open trips.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="neo-card rounded-2xl bg-white p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold">Email</h2>
            {email ? (
              <div className="space-y-3">
                <p className="font-mono text-sm break-all">{email}</p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`mailto:${email}`}
                    className="neo-btn px-4 py-2.5 bg-[#2438d6] text-white font-bold text-xs rounded-full inline-flex items-center gap-2"
                  >
                    <Mail className="w-4 h-4" />
                    <span>{lang === 'id' ? 'Kirim Email' : 'Send Email'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="neo-btn px-4 py-2.5 bg-[#ffd23f] text-[#10143a] font-bold text-xs rounded-full inline-flex items-center gap-2 cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? (lang === 'id' ? 'Tersalin' : 'Copied') : (lang === 'id' ? 'Salin' : 'Copy')}</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="font-mono text-xs text-[#10143a]/70">
                {lang === 'id'
                  ? 'Email publik belum diisi. Tambahkan melalui Admin > Pengaturan.'
                  : 'Public email not configured yet. Add it in Admin > Settings.'}
              </p>
            )}
          </div>

          <div className="neo-card rounded-2xl bg-white p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold">LinkedIn & WhatsApp</h2>
            <div className="flex flex-wrap gap-3">
              <a
                href={linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="neo-btn px-5 py-3 bg-[#7ce8bf] text-[#10143a] font-bold text-sm rounded-full inline-flex items-center gap-2"
              >
                <span>LinkedIn</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              {whatsapp && (
                <a
                  href={`https://wa.me/${whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neo-btn px-5 py-3 bg-[#ffd23f] text-[#10143a] font-bold text-sm rounded-full inline-flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="neo-card rounded-2xl bg-[#10143a] text-[#f6f7ff] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <p className="font-display text-xl font-bold">
            {lang === 'id' ? 'Butuh halaman usaha tertentu?' : 'Looking for a specific venture?'}
          </p>
          <div className="flex flex-wrap gap-3 text-sm font-mono">
            <Link to="/fourseasons" className="text-[#ff6b4a] hover:underline">
              Fourseasons
            </Link>
            <Link to="/pascal-journey" className="text-[#7ce8bf] hover:underline">
              Pascal Journey
            </Link>
            <Link to="/pascal-academy" className="text-[#ffd23f] hover:underline">
              Pascal Academy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
