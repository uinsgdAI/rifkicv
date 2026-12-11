import type { Lang } from '../../shared/types';

export function pickLang<T extends Record<string, unknown>>(
  row: T,
  baseKey: string,
  lang: Lang
): string {
  const preferred = row[`${baseKey}_${lang}`];
  const fallback = row[`${baseKey}_${lang === 'en' ? 'id' : 'en'}`];
  return String(preferred || fallback || '');
}

export const UI_COPY = {
  en: {
    nav: {
      ventures: 'Ventures',
      playground: 'Playground',
      journey: 'Journey',
      contact: 'Contact',
      admin: 'Admin',
    },
    loader: {
      steps: ['plotting points', 'joining the curve', 'solved'],
      skip: 'Skip intro',
    },
    hero: {
      kicker: 'Bandung, Indonesia · Maths Education · Builder',
      headlineLine1: 'MATHS,',
      headlineLine2: 'VENTURES',
      headlineLine3: '& PLAY.',
      lead: 'Rifki Aria Nugraha — Mathematics Education student at UIN Sunan Gunung Djati Bandung, IGCSE maths tutor, creator of Numerion (Unity), and founder of Fourseasons, Pascal Journey, and Pascal Academy.',
      ctaPrimary: 'Explore ventures',
      ctaSecondary: 'Try parabola lab',
      dragSticker: 'drag me!',
    },
    marquee: [
      'IGCSE MATHS',
      'NUMERION UNITY',
      'PASCAL ACADEMY',
      'PASCAL JOURNEY',
      'FOURSEASONS',
      'BANDUNG',
      'DATA & DESIGN',
      'OPEN TRIPS',
    ],
    about: {
      heading: 'Where numbers meet craft.',
      paragraph:
        'I teach mathematics so students feel the geometry behind every formula, build educational games like Numerion in Unity, design visual systems, and run three independent ventures out of Bandung.',
    },
    visitors: {
      heading: 'Who is visiting?',
      subtitle: 'Pick your lane for the quickest route.',
      options: [
        {
          id: 'parent',
          chip: 'Parent / Student',
          title: 'Looking for clear IGCSE or National maths tutoring?',
          body: 'Pascal Academy turns dense exam topics into visual intuition—1-on-1 or small groups in Bandung and online.',
          cta: 'Visit Pascal Academy',
          to: '/pascal-academy',
          accent: '#2438d6',
        },
        {
          id: 'school',
          chip: 'School / Institution',
          title: 'Need maths workshops, curriculum media, or Numerion?',
          body: 'I build interactive classroom tools, educational Unity games, and structured worksheet packs.',
          cta: 'See Numerion case study',
          to: '/work/numerion',
          accent: '#ff6b4a',
        },
        {
          id: 'client',
          chip: 'Design / IT Client',
          title: 'Hiring for graphic identity, data workflows, or web builds?',
          body: 'Explore Fourseasons brand systems, print assets, and full-stack digital builds.',
          cta: 'Explore Fourseasons',
          to: '/fourseasons',
          accent: '#ffd23f',
        },
        {
          id: 'traveller',
          chip: 'Traveller',
          title: 'Joining an open trip or renting mountain gear from Bandung?',
          body: 'Check upcoming schedules, gear stock, and calculate your daily rental total on Pascal Journey.',
          cta: 'Visit Pascal Journey',
          to: '/pascal-journey',
          accent: '#10b981',
        },
      ],
    },
    venturesSection: {
      heading: 'Three ventures.',
      sub: 'Independent initiatives built from Bandung—each editable live from the admin dashboard.',
      explore: 'Open page',
      previewLabel: 'Quick preview',
    },
    playground: {
      heading: 'Parabola playground.',
      sub: 'Drag the yellow vertex handle on the grid and tune coefficient a to lock onto the dashed coral target.',
      aLabel: 'Curvature a',
      yourCurve: 'Your curve',
      targetCurve: 'Target curve',
      newTarget: 'New target',
      reset: 'Reset',
      solvedCount: 'Solved',
      solvedBanner: 'Solved! Try another target.',
    },
    workSection: {
      heading: 'Selected work.',
      sub: 'Case studies spanning Unity game development, maths pedagogy, and graphic design.',
      readMore: 'Read case study',
    },
    pathSection: {
      heading: 'Path so far.',
      sub: 'Teaching, technology, and formal mathematics education.',
      viewAll: 'Full timeline',
      filters: {
        all: 'All',
        teaching: 'Teaching',
        tech: 'Tech & data',
        education: 'Education',
      },
    },
    contactSection: {
      heading: 'Say hello.',
      sub: 'Based in Bandung, Indonesia. Open for tutoring inquiries, schools, design/IT projects, and outdoor trips.',
      copyEmail: 'Copy email',
      copied: 'Copied!',
      emailMissing: 'Public email not set yet — configure in Admin > Settings.',
      openContact: 'Contact page',
    },
    footer: {
      rights: 'Rifki Aria Nugraha · Bandung, Indonesia',
      adminLink: 'Admin',
    },
  },
  id: {
    nav: {
      ventures: 'Usaha',
      playground: 'Lab Kurva',
      journey: 'Perjalanan',
      contact: 'Kontak',
      admin: 'Admin',
    },
    loader: {
      steps: ['memetakan titik', 'menghubungkan kurva', 'selesai'],
      skip: 'Lewati intro',
    },
    hero: {
      kicker: 'Bandung, Indonesia · Pendidikan Matematika · Kreator',
      headlineLine1: 'MATEMATIKA,',
      headlineLine2: 'KARYA',
      headlineLine3: '& EKSPLORASI.',
      lead: 'Rifki Aria Nugraha — Mahasiswa Pendidikan Matematika UIN Sunan Gunung Djati Bandung, tutor matematika IGCSE, kreator gim kartu Numerion (Unity), serta pendiri Fourseasons, Pascal Journey, dan Pascal Academy.',
      ctaPrimary: 'Lihat tiga usaha',
      ctaSecondary: 'Coba lab parabola',
      dragSticker: 'geser aku!',
    },
    marquee: [
      'MATEMATIKA IGCSE',
      'NUMERION UNITY',
      'PASCAL ACADEMY',
      'PASCAL JOURNEY',
      'FOURSEASONS',
      'BANDUNG',
      'DATA & DESAIN',
      'OPEN TRIP',
    ],
    about: {
      heading: 'Ketika angka bertemu karya.',
      paragraph:
        'Saya mengajar matematika agar siswa memahami logika visual di balik rumus, membangun gim edukasi seperti Numerion di Unity, merancang identitas grafis, dan mengelola tiga unit usaha dari Bandung.',
    },
    visitors: {
      heading: 'Siapa yang berkunjung?',
      subtitle: 'Pilih kebutuhan Anda untuk langsung menuju halaman terkait.',
      options: [
        {
          id: 'parent',
          chip: 'Orang Tua / Siswa',
          title: 'Mencari bimbingan matematika IGCSE atau Kurikulum Nasional?',
          body: 'Pascal Academy mengubah materi sulit menjadi pemahaman visual—privat maupun kelompok kecil di Bandung dan daring.',
          cta: 'Buka Pascal Academy',
          to: '/pascal-academy',
          accent: '#2438d6',
        },
        {
          id: 'school',
          chip: 'Sekolah / Lembaga',
          title: 'Butuh lokakarya matematika, modul ajar, atau Numerion?',
          body: 'Saya merancang media ajar interaktif, gim edukasi Unity, dan lembar kerja terstruktur.',
          cta: 'Lihat studi kasus Numerion',
          to: '/work/numerion',
          accent: '#ff6b4a',
        },
        {
          id: 'client',
          chip: 'Klien Desain / IT',
          title: 'Mencari jasa desain merek, alur data, atau pengembangan web?',
          body: 'Jelajahi identitas merek Fourseasons, aset cetak, dan karya digital terstruktur.',
          cta: 'Jelajahi Fourseasons',
          to: '/fourseasons',
          accent: '#ffd23f',
        },
        {
          id: 'traveller',
          chip: 'Pendaki / Traveller',
          title: 'Ingin ikut open trip atau sewa alat gunung dari Bandung?',
          body: 'Cek jadwal pendakian, stok alat, dan hitung estimasi biaya sewa harian di Pascal Journey.',
          cta: 'Buka Pascal Journey',
          to: '/pascal-journey',
          accent: '#10b981',
        },
      ],
    },
    venturesSection: {
      heading: 'Tiga unit usaha.',
      sub: 'Inisiatif mandiri dari Bandung—seluruh konten dapat diperbarui langsung dari dasbor admin.',
      explore: 'Buka halaman',
      previewLabel: 'Pratinjau singkat',
    },
    playground: {
      heading: 'Lab kurva parabola.',
      sub: 'Geser titik puncak kuning pada bidang koordinat dan atur koefisien a hingga menyamai kurva target.',
      aLabel: 'Kelengkungan a',
      yourCurve: 'Kurva kamu',
      targetCurve: 'Kurva target',
      newTarget: 'Target baru',
      reset: 'Atur ulang',
      solvedCount: 'Selesai',
      solvedBanner: 'Berhasil! Coba target berikutnya.',
    },
    workSection: {
      heading: 'Karya pilihan.',
      sub: 'Studi kasus pengembangan gim Unity, media ajar matematika, dan desain grafis.',
      readMore: 'Baca studi kasus',
    },
    pathSection: {
      heading: 'Jejak langkah.',
      sub: 'Pengajaran, teknologi, dan pendidikan matematika.',
      viewAll: 'Lihat lini masa',
      filters: {
        all: 'Semua',
        teaching: 'Mengajar',
        tech: 'Teknologi & data',
        education: 'Pendidikan',
      },
    },
    contactSection: {
      heading: 'Mari terhubung.',
      sub: 'Berbasis di Bandung, Indonesia. Terbuka untuk les matematika, kolaborasi sekolah, proyek desain/IT, dan open trip.',
      copyEmail: 'Salin email',
      copied: 'Tersalin!',
      emailMissing: 'Email publik belum diatur — isi melalui Admin > Pengaturan.',
      openContact: 'Halaman kontak',
    },
    footer: {
      rights: 'Rifki Aria Nugraha · Bandung, Indonesia',
      adminLink: 'Admin',
    },
  },
} as const;
