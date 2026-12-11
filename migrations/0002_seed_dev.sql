-- Development-only sample seed data.
-- Clearly marked as sample / placeholder records for local testing.
-- Replace or remove these in /admin before production launch.

INSERT OR IGNORE INTO settings (key, value_json) VALUES
  ('site', '{"publicEmail":"","linkedinUrl":"https://linkedin.com/in/rfkaryan","whatsappNumber":"","location":"Bandung, Indonesia","isDevSample":true,"seoDefaultTitle":"Rifki Aria Nugraha — Maths Educator, Builder & Founder","seoDefaultDesc":"Bandung-based Mathematics Education student, IGCSE maths tutor, creator of Numerion, and founder of Fourseasons, Pascal Journey, and Pascal Academy."}');

INSERT OR IGNORE INTO ventures (id, slug, name, accent_colour, logo_key, hero_title_en, hero_title_id, hero_text_en, hero_text_id, story_en, story_id, offer_en, offer_id, meta_json, faq_json) VALUES
  (
    1,
    'fourseasons',
    'Fourseasons',
    '#ff6b4a',
    '/src/assets/images/venture_fourseasons_cover_1797021527062.jpg',
    'Built around the rhythm of four seasons.',
    'Dibangun mengikuti ritme empat musim.',
    '[DEV SAMPLE] Personal creative brand by Rifki Aria Nugraha. Fill in your two-sentence brand summary in Admin > Ventures.',
    '[CONTOH DEV] Merek kreatif pribadi karya Rifki Aria Nugraha. Lengkapi ringkasan dua kalimat merek Anda di Admin > Ventures.',
    '[DEV SAMPLE] Add the name story and meaning of the four seasons here via the Admin dashboard.',
    '[CONTOH DEV] Tambahkan kisah nama dan makna empat musim di sini melalui dasbor Admin.',
    '[DEV SAMPLE] List your core Fourseasons products or collections in Admin.',
    '[CONTOH DEV] Daftarkan produk atau koleksi Fourseasons di Admin.',
    '{"isDevSample":true,"tagline":"[ISI: Brand tagline]","palette":[{"name":"Coral","hex":"#ff6b4a"},{"name":"Cobalt","hex":"#2438d6"},{"name":"Sun","hex":"#ffd23f"},{"name":"Mint","hex":"#7ce8bf"}],"collections":[],"storyTimeline":[{"step":"Idea","detail":"[ISI: Idea milestone]"},{"step":"Prototype","detail":"[ISI: First prototype]"},{"step":"Launch","detail":"[ISI: Launch milestone]"}],"links":[]}',
    '[{"q_en":"[DEV SAMPLE] Where can customers order?","q_id":"[CONTOH DEV] Di mana pelanggan dapat memesan?","a_en":"Add official store links and FAQ answers in Admin > Ventures.","a_id":"Tambahkan tautan toko resmi dan jawaban FAQ di Admin > Ventures."}]'
  ),
  (
    2,
    'pascal-journey',
    'Pascal Journey',
    '#10b981',
    '/src/assets/images/venture_pascal_journey_1797021527159.jpg',
    'Open trips & outdoor gear rental from Bandung.',
    'Open trip & sewa alat outdoor dari Bandung.',
    '[DEV SAMPLE] Thoughtfully paced mountain trips and reliable camping gear based in Bandung. Edit operating areas and meeting points in Admin.',
    '[CONTOH DEV] Perjalanan gunung yang terukur dan perlengkapan kemah terpercaya berbasis di Bandung. Ubah area operasi dan titik kumpul di Admin.',
    '[DEV SAMPLE] Named after the mathematical beauty of Pascal’s triangle—every trail climb builds step by step on solid preparation.',
    '[CONTOH DEV] Dinamai dari keindahan segitiga Pascal—setiap pendakian dibangun langkah demi langkah dengan persiapan yang matang.',
    '[DEV SAMPLE] Open trips across West Java & beyond, plus daily outdoor gear rentals.',
    '[CONTOH DEV] Open trip Jawa Barat & sekitarnya, serta penyewaan alat outdoor harian.',
    '{"isDevSample":true,"operatingArea":"Bandung & West Java [ISI: exact area]","meetingPoint":"[ISI: Meeting point]","safetyPolicy":"[ISI: Rules, safety, and cancellation policy]","whatsappTemplate":"Halo Pascal Journey! Saya ingin bertanya tentang pemesanan:"}',
    '[{"q_en":"How do I book an open trip or gear?","q_id":"Bagaimana cara memesan open trip atau alat?","a_en":"Choose a trip or calculate your gear rental below, then send the prefilled WhatsApp message.","a_id":"Pilih trip atau hitung estimasi sewa alat di bawah, lalu kirim pesan WhatsApp otomatis."}]'
  ),
  (
    3,
    'pascal-academy',
    'Pascal Academy',
    '#2438d6',
    '/src/assets/images/venture_pascal_academy_1797021527720.jpg',
    'Clear, visual mathematics tutoring for IGCSE & National curricula.',
    'Bimbingan belajar matematika yang jernih untuk kurikulum IGCSE & Nasional.',
    'Private and small-group mathematics tutoring led by Rifki Aria Nugraha in Bandung and online.',
    'Les privat dan kelompok kecil matematika bersama Rifki Aria Nugraha di Bandung maupun daring.',
    'Built from hands-on classroom teaching experience and interactive tools like Numerion so students see why formulas work, not just how to memorise them.',
    'Lahir dari pengalaman mengajar langsung dan alat bantu visual seperti Numerion agar siswa memahami alasan di balik rumus, bukan sekadar menghafal.',
    'IGCSE Mathematics & Indonesian National Curriculum maths with diagnostic pacing.',
    'Matematika IGCSE & Kurikulum Nasional Indonesia dengan pendampingan terukur.',
    '{"isDevSample":true,"igcseCodes":"[ISI: e.g. 0580 / 0607]","nationalGrades":"[ISI: e.g. SMP & SMA]","formatSummary":"[ISI: 1-on-1 / small group, online / in-person, session length]","showPrices":false}',
    '[{"q_en":"Can we start with a short diagnostic session?","q_id":"Apakah bisa mulai dengan sesi asesmen awal?","a_en":"Yes. Book a free introductory diagnostic call to map current topics and exam goals.","a_id":"Ya. Jadwalkan sesi asesmen awal gratis untuk memetakan materi dan target ujian."}]'
  );

INSERT OR IGNORE INTO trips (id, title_en, title_id, destination, start_date, end_date, price_idr, quota, seats_left, includes_json, itinerary_json, difficulty, status, cover_key, sort_order) VALUES
  (
    1,
    '[DEV SAMPLE] Mount Papandayan Sunrise Camp',
    '[CONTOH DEV] Kemah Matahari Terbit Gunung Papandayan',
    'Garut, West Java',
    '2027-02-14',
    '2027-02-15',
    385000,
    12,
    5,
    '["[DEV SAMPLE] Transport from Bandung","[DEV SAMPLE] Tent & sleeping mat","[DEV SAMPLE] Trip leader & first aid"]',
    '["Day 1: Meet in Bandung, hike to Pondok Saladah camp","Day 2: Sunrise at Tegal Alun, return to Bandung"]',
    'beginner',
    'open',
    '/src/assets/images/venture_pascal_journey_1797021527159.jpg',
    1
  ),
  (
    2,
    '[DEV SAMPLE] Prau Ridge Weekend Traverse',
    '[CONTOH DEV] Lintas Puncak Gunung Prau Akhir Pekan',
    'Wonosobo, Central Java',
    '2027-03-07',
    '2027-03-09',
    650000,
    10,
    2,
    '["[DEV SAMPLE] Round-trip shuttle","[DEV SAMPLE] Shared dome tent","[DEV SAMPLE] Warm summit breakfast"]',
    '["Night 1: Depart Bandung","Day 1: Ascend via Patak Banteng","Day 2: Golden sunrise & descend"]',
    'moderate',
    'open',
    '/src/assets/images/venture_pascal_journey_1797021527159.jpg',
    2
  );

INSERT OR IGNORE INTO gear (id, name_en, name_id, category, price_per_day_idr, stock, photo_key, available, sort_order) VALUES
  (1, '[DEV SAMPLE] Ultralight Dome Tent 2P', '[CONTOH DEV] Tenda Dome Ultralight 2P', 'tent', 45000, 6, '/src/assets/images/venture_pascal_journey_1797021527159.jpg', 1, 1),
  (2, '[DEV SAMPLE] Trekking Carrier 60L', '[CONTOH DEV] Carrier Gunung 60L', 'carrier', 35000, 8, '', 1, 2),
  (3, '[DEV SAMPLE] Insulated Sleeping Bag', '[CONTOH DEV] Sleeping Bag Hangat', 'sleeping bag', 20000, 12, '', 1, 3),
  (4, '[DEV SAMPLE] Compact Windproof Stove', '[CONTOH DEV] Kompor Portable Windproof', 'stove', 15000, 10, '', 1, 4);

INSERT OR IGNORE INTO packages (id, programme, title_en, title_id, description_en, description_id, format, price_idr, sort_order, published) VALUES
  (1, 'igcse', '[DEV SAMPLE] IGCSE Mathematics Focus', '[CONTOH DEV] Fokus Matematika IGCSE', 'Structured topic mastery, past-paper walkthroughs, and visual algebra intuition. Edit syllabus codes & fees in Admin.', 'Penguasaan topik terstruktur, pembahasan soal tahun lalu, dan intuisi aljabar visual. Ubah kode silabus & biaya di Admin.', '1-on-1 · Online / Bandung', NULL, 1, 1),
  (2, 'national', '[DEV SAMPLE] National Curriculum Maths', '[CONTOH DEV] Matematika Kurikulum Nasional', 'Concept-first guidance for school exams and university entrance readiness. Edit grades & fees in Admin.', 'Pendampingan berbasis konsep untuk ujian sekolah dan persiapan seleksi masuk PTN. Ubah jenjang & biaya di Admin.', 'Small group / 1-on-1', NULL, 2, 1);

INSERT OR IGNORE INTO projects (id, slug, title_en, title_id, tagline_en, tagline_id, body_md_en, body_md_id, cover_key, gallery_json, links_json, tags, sort_order, published) VALUES
  (
    1,
    'numerion',
    'Numerion',
    'Numerion',
    'Educational mathematics card game built in Unity.',
    'Permainan kartu edukasi matematika yang dibangun dengan Unity.',
    'Numerion turns algebraic operations and number sense into fast tactical decisions on a card table.\n\nDesigned and developed in Unity by Rifki Aria Nugraha to help learners practise mental arithmetic, equation balancing, and strategic thinking without worksheet fatigue.',
    'Numerion mengubah operasi aljabar dan kepekaan bilangan menjadi keputusan taktis cepat di atas meja kartu.\n\nDirancang dan dikembangkan dengan Unity oleh Rifki Aria Nugraha untuk membantu pelajar melatih berhitung cepat, penyetaraan persamaan, dan berpikir strategis tanpa rasa jenuh.',
    '/src/assets/images/work_numerion_cards_1797021528336.jpg',
    '["/src/assets/images/work_numerion_cards_1797021528336.jpg"]',
    '[]',
    'Unity · Game Design · Maths Ed',
    1,
    1
  ),
  (
    2,
    'teaching-materials',
    'IGCSE & National Maths Worksheets',
    'Modul & Lembar Kerja IGCSE & Nasional',
    'Visual problem sets, quadratics labs, and exam revision packs.',
    'Kumpulan soal visual, lab fungsi kuadrat, dan paket persiapan ujian.',
    'A growing shelf of printable and interactive mathematics materials crafted for Pascal Academy students.\n\nCovers quadratic graphs, coordinate geometry, trigonometry intuition, and structured past-paper drills.',
    'Koleksi materi matematika cetak maupun interaktif yang disusun khusus untuk siswa Pascal Academy.\n\nMencakup grafik kuadrat, geometri koordinat, intuisi trigonometri, dan latihan soal ujian terstruktur.',
    '/src/assets/images/venture_pascal_academy_1797021527720.jpg',
    '["/src/assets/images/venture_pascal_academy_1797021527720.jpg"]',
    '[]',
    'Curriculum · Typography · Pedagogy',
    2,
    1
  ),
  (
    3,
    'design-shelf',
    'Brand & Graphic Design Shelf',
    'Rak Desain Merek & Grafis',
    'Identity systems, packaging tags, and data-informed visual work.',
    'Sistem identitas visual, label kemasan, dan karya visual berbasis data.',
    'Selected graphic design, layout systems, and brand experiments spanning Fourseasons, Pascal ventures, and community initiatives in Bandung.',
    'Pilihan karya desain grafis, sistem tata letak, dan eksperimen merek untuk Fourseasons, unit Pascal, serta proyek komunitas di Bandung.',
    '/src/assets/images/venture_fourseasons_cover_1797021527062.jpg',
    '["/src/assets/images/venture_fourseasons_cover_1797021527062.jpg"]',
    '[]',
    'Graphic Design · Brand Identity · Print',
    3,
    1
  );

INSERT OR IGNORE INTO timeline (id, period, title_en, title_id, detail_en, detail_id, category, sort_order) VALUES
  (1, 'Present', 'Mathematics Education — UIN Sunan Gunung Djati Bandung', 'Pendidikan Matematika — UIN Sunan Gunung Djati Bandung', 'Studying mathematics pedagogy, curriculum design, and interactive teaching media in Bandung.', 'Menempuh studi pendidikan matematika, perancangan kurikulum, dan media ajar interaktif di Bandung.', 'education', 1),
  (2, 'Ongoing', 'IGCSE Maths Tutor — Pascal Academy', 'Tutor Matematika IGCSE — Pascal Academy', 'Guiding international and national-curriculum students to build intuitive, lasting confidence in maths.', 'Membimbing siswa kurikulum internasional dan nasional membangun pemahaman matematika yang kuat dan percaya diri.', 'teaching', 2),
  (3, 'Project', 'Creator of Numerion (Unity)', 'Kreator Numerion (Unity)', 'Designed and coded an educational mathematics card game combining Unity C# logic with classroom playtesting.', 'Merancang dan membangun gim kartu edukasi matematika berbasis Unity C# serta uji coba langsung bersama siswa.', 'tech', 3),
  (4, 'Ongoing', 'Graphic Design & IT / Data Background', 'Latar Belakang Desain Grafis & IT / Data', 'Applying visual communication, structured data workflows, and web engineering across three independent ventures.', 'Menerapkan komunikasi visual, pengolahan data terstruktur, dan pengembangan web untuk tiga unit usaha mandiri.', 'tech', 4);
