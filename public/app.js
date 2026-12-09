"use strict";

/* LactaSmart AI — aplikasi web untuk ibu bekerja yang menyusui.
   Memakai API yang sama dengan aplikasi Android (/api). */

const TZ = "Asia/Jakarta";
const TOKEN_KEY = "lactasmart_token";

const SCHEDULE = [
  { time: "06:30", label: "Menyusui sebelum berangkat kerja", type: "Menyusui" },
  { time: "10:30", label: "Pumping di tempat kerja", type: "Pumping" },
  { time: "13:30", label: "Pumping setelah makan siang", type: "Pumping" },
  { time: "16:30", label: "Pumping sebelum pulang", type: "Pumping" },
  { time: "20:00", label: "Menyusui dan waktu tenang", type: "Menyusui" },
];

const BARRIERS = ["Tidak Ada", "Lupa", "Tidak Ada Ruang", "Pekerjaan", "Kelelahan", "ASI Terasa Berkurang", "Nyeri"];
const WORK_STATUSES = ["Sudah kembali bekerja", "Masih cuti melahirkan", "Bekerja dari rumah", "Belum bekerja"];
const CONFIDENCE_LABELS = { 1: "Belum yakin", 2: "Kurang yakin", 3: "Cukup yakin", 4: "Sangat yakin" };
const TYPES = [
  { value: "Menyusui", key: "menyusui", icon: "smile", cls: "q-nurse" },
  { value: "Pumping", key: "pumping", icon: "bottle", cls: "q-pump" },
  { value: "Terlewat", key: "terlewat", icon: "calendarX", cls: "q-miss" },
];

const ARTICLES = [
  {
    slug: "kembali-bekerja",
    title: "Tetap Menyusui Saat Kembali Bekerja",
    tag: "Kembali Bekerja",
    icon: "briefcase",
    tone: "q-pump",
    minutes: 4,
    summary: "Buat jadwal pumping yang realistis dan siapkan perlengkapan kecil sebelum berangkat kerja.",
    barriers: ["Lupa", "Pekerjaan"],
    body: [
      { p: "Kembali bekerja tidak harus berarti berhenti menyusui. Kuncinya ada pada jadwal yang realistis dan persiapan kecil sejak malam sebelumnya." },
      { h: "Susun ritme harian" },
      {
        ul: [
          "Susui bayi sebelum berangkat dan segera setelah pulang.",
          "Selama di kantor, pumping kira-kira setiap 3 jam, mengikuti jam menyusu bayi di rumah.",
          "Masukkan waktu pumping ke kalender kerja seperti janji rapat agar tidak tergeser.",
          "Kaitkan setiap sesi dengan kegiatan yang pasti terjadi, misalnya setelah rapat pagi atau setelah makan siang. Cara ini membantu bila Ibu sering lupa.",
        ],
      },
      { h: "Siapkan tas pumping" },
      { ul: ["Pompa, corong, dan suku cadang yang bersih.", "Botol atau kantong ASI berlabel tanggal.", "Cooler bag dengan ice pack.", "Air minum dan camilan."] },
      { p: "Mulai latihan pumping 2–3 minggu sebelum cuti berakhir supaya Ibu terbiasa dan punya sedikit stok ASI perah." },
    ],
  },
  {
    slug: "ruang-terbatas",
    title: "Pumping di Ruang Terbatas",
    tag: "Tempat Kerja",
    icon: "home",
    tone: "q-nurse",
    minutes: 3,
    summary: "Gunakan sudut yang bersih dan privat, bra hands-free, tas pendingin, dan waktu yang konsisten.",
    barriers: ["Tidak Ada Ruang"],
    body: [
      { p: "Tidak semua kantor punya ruang laktasi. Ibu tetap bisa pumping dengan nyaman bila menyiapkan beberapa hal." },
      {
        ul: [
          "Tanyakan ke HRD ruangan yang bisa dikunci, misalnya ruang rapat kecil, ruang kesehatan, atau ruang arsip.",
          "Pakai apron menyusui dan bra hands-free agar tangan tetap bebas.",
          "Pompa elektrik portabel atau wearable memudahkan pumping di ruang sempit.",
          "Cuci tangan sebelum pumping. Bawa tisu basah dan kantong bersih untuk corong bila wastafel jauh.",
          "Simpan ASI di cooler bag dengan ice pack bila tidak ada kulkas.",
        ],
      },
      { p: "Bila tempat kerja belum menyediakan ruang, Ibu berhak memintanya. Baca juga bacaan tentang hak ibu menyusui di tempat kerja." },
    ],
  },
  {
    slug: "istirahat",
    title: "Istirahat dan Produksi ASI",
    tag: "Produksi ASI",
    icon: "moon",
    tone: "q-miss",
    minutes: 3,
    summary: "Kurang istirahat bisa memengaruhi kelancaran ASI. Coba tambah minum dan jeda istirahat singkat.",
    barriers: ["Kelelahan"],
    body: [
      { p: "Tubuh yang lelah membuat menyusui dan pumping terasa lebih berat. Istirahat bukan kemewahan, melainkan bagian dari merawat bayi." },
      {
        ul: [
          "Tidur sebentar saat bayi tidur bila memungkinkan.",
          "Minum segelas air setiap kali menyusui atau pumping.",
          "Makan teratur dengan menu bergizi seimbang. Tidak perlu makanan khusus.",
          "Bagi tugas rumah dan jaga malam dengan pasangan atau keluarga.",
          "Tarik napas dalam dan rilekskan bahu sebelum pumping. Melihat foto atau video bayi bisa membantu ASI mengalir.",
        ],
      },
      { callout: "Bila rasa lelah sangat berat, Ibu terus-menerus sedih, atau sulit tidur walau ada kesempatan, bicarakan dengan bidan atau dokter." },
    ],
  },
  {
    slug: "puting-nyeri",
    title: "Pertolongan Awal Saat Puting Nyeri",
    tag: "Nyaman",
    icon: "bandage",
    tone: "q-nurse",
    minutes: 4,
    summary: "Periksa pelekatan bayi atau ukuran corong pompa. Jika nyeri berlanjut, hubungi bidan atau konselor laktasi.",
    barriers: ["Nyeri"],
    body: [
      { p: "Rasa tidak nyaman di awal menyusui cukup umum, tetapi nyeri yang menetap biasanya punya penyebab yang bisa diperbaiki." },
      { h: "Yang bisa dicek" },
      {
        ul: [
          "Pelekatan: mulut bayi terbuka lebar dan mencakup sebagian besar areola, bukan hanya puting.",
          "Ukuran corong pompa: puting bergerak bebas di lorong corong tanpa tergesek.",
          "Daya hisap pompa: mulai dari level rendah, naikkan sampai nyaman, bukan sampai sakit.",
          "Posisi menyusui: ganti posisi agar tekanan tidak selalu di titik yang sama.",
        ],
      },
      { h: "Merawat puting" },
      { ul: ["Oleskan sedikit ASI pada puting setelah menyusui dan biarkan kering.", "Lepaskan isapan bayi dengan memasukkan jari kelingking ke sudut mulutnya."] },
      { callout: "Segera hubungi bidan, dokter, atau konselor laktasi bila puting lecet berdarah, payudara merah dan panas, ada benjolan yang nyeri, atau Ibu demam." },
    ],
  },
  {
    slug: "hak-ibu",
    title: "Hak Ibu Menyusui di Tempat Kerja",
    tag: "Hak Ibu",
    icon: "shield",
    tone: "q-pump",
    minutes: 4,
    summary: "Sampaikan kebutuhan dengan jelas dan diskusikan waktu pumping yang tetap dengan tempat kerja.",
    barriers: ["Pekerjaan", "Tidak Ada Ruang"],
    body: [
      { p: "Di Indonesia, kesempatan ibu untuk menyusui dan memerah ASI di tempat kerja dilindungi peraturan." },
      {
        ul: [
          "UU No. 13 Tahun 2003 tentang Ketenagakerjaan, Pasal 83: pekerja perempuan yang anaknya masih menyusu berhak mendapat kesempatan menyusui bila harus dilakukan selama jam kerja.",
          "PP No. 33 Tahun 2012 tentang Pemberian ASI Eksklusif: tempat kerja diminta menyediakan fasilitas untuk menyusui atau memerah ASI dan memberi kesempatan kepada ibu untuk melakukannya.",
        ],
      },
      { h: "Cara menyampaikan" },
      {
        ul: [
          "Ajukan jadwal yang konkret, misalnya 2–3 kali pumping selama 20–30 menit.",
          "Usulkan tempat yang bisa dipakai bila belum ada ruang laktasi.",
          "Tunjukkan bahwa pekerjaan tetap berjalan, misalnya dengan menggeser jam istirahat.",
          "Cek juga peraturan perusahaan atau perjanjian kerja bersama di tempat Ibu.",
        ],
      },
    ],
  },
  {
    slug: "produksi-asi",
    title: "Saat ASI Terasa Berkurang",
    tag: "Produksi ASI",
    icon: "drop",
    tone: "q-pump",
    minutes: 4,
    summary: "Produksi ASI mengikuti seberapa sering payudara dikosongkan. Lihat pola beberapa hari, bukan satu sesi.",
    barriers: ["ASI Terasa Berkurang"],
    body: [
      { p: "Hasil pumping yang naik-turun itu wajar. Jumlah ASI di botol tidak selalu sama dengan jumlah yang bisa diminum bayi langsung dari payudara." },
      { h: "Yang membantu" },
      {
        ul: [
          "Susui atau pumping lebih sering, termasuk saat malam dan akhir pekan.",
          "Pijat lembut payudara dan kompres hangat sebelum pumping.",
          "Lanjutkan pumping 2–5 menit setelah aliran berhenti.",
          "Cukup minum, makan, dan istirahat.",
          "Periksa bagian pompa yang aus, seperti katup dan membran.",
        ],
      },
      { h: "Tanda bayi cukup ASI" },
      { ul: ["Popok basah sedikitnya 6 kali sehari setelah bayi berusia sekitar 5 hari.", "Berat badan naik sesuai grafik di buku KIA."] },
      { callout: "Bila popok basah berkurang, bayi tampak lemas, atau berat badannya tidak naik, segera periksakan ke bidan atau dokter." },
    ],
  },
  {
    slug: "simpan-asi",
    title: "Menyimpan dan Membawa ASI Perah",
    tag: "Penyimpanan",
    icon: "snow",
    tone: "q-miss",
    minutes: 3,
    summary: "Batas aman menyimpan ASI perah di suhu ruang, cooler bag, kulkas, dan freezer.",
    barriers: [],
    body: [
      { p: "Pedoman umum CDC untuk ASI perah bagi bayi sehat:" },
      {
        ul: [
          "Suhu ruang (sampai 25°C): paling lama 4 jam.",
          "Cooler bag dengan ice pack: paling lama 24 jam.",
          "Kulkas (4°C): paling lama 4 hari. Simpan di bagian belakang, bukan di pintu.",
          "Freezer (-18°C): sebaiknya dipakai dalam 6 bulan, paling lama 12 bulan.",
        ],
      },
      { h: "Tips praktis" },
      {
        ul: [
          "Tulis tanggal dan jam pada setiap kantong, lalu pakai yang paling lama lebih dulu.",
          "Simpan dalam porsi kecil (60–120 ml) agar tidak banyak terbuang.",
          "Cairkan di kulkas atau rendam di air hangat. Jangan memakai microwave.",
          "ASI yang sudah dicairkan dipakai dalam 24 jam dan jangan dibekukan lagi.",
        ],
      },
    ],
  },
  {
    slug: "percaya-diri",
    title: "Membangun Rasa Percaya Diri Menyusui",
    tag: "Percaya Diri",
    icon: "star",
    tone: "q-nurse",
    minutes: 3,
    summary: "Rasa ragu itu wajar. Mulai dari satu sesi yang paling mudah, lalu hargai setiap kemajuan.",
    barriers: [],
    lowConfidence: true,
    body: [
      { p: "Banyak ibu merasa ragu, terutama saat kembali bekerja. Keyakinan tumbuh dari pengalaman kecil yang berhasil, bukan dari hasil sempurna setiap hari." },
      {
        ul: [
          "Pilih satu sesi yang paling mudah dijaga hari ini, lalu lindungi sesi itu.",
          "Catat setiap sesi agar Ibu bisa melihat kemajuan dari hari ke hari.",
          "Bandingkan dengan diri sendiri minggu lalu, bukan dengan ibu lain.",
          "Cari dukungan dari pasangan, teman sesama ibu menyusui, atau kelompok pendukung ASI.",
          "Setiap tetes ASI berarti, termasuk bila Ibu juga memberi susu formula.",
        ],
      },
      { p: "Konselor laktasi di puskesmas atau rumah sakit bisa membantu menyusun rencana yang sesuai dengan kondisi Ibu." },
    ],
  },
];

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  calendarX: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="m10 13.5 4 4M14 13.5l-4 4"/>',
  calendarPlus: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="M12 13v5M9.5 15.5h5"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 10h6M9 14h6M9 18h4"/>',
  book: '<path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5C17 4 14 4.5 12 6Z"/><path d="M12 6v14.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  drop: '<path d="M12 3c-3.5 4.6-7 9-7 12.5a7 7 0 0 0 14 0C19 12 15.5 7.6 12 3Z"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  bottle: '<path d="M9 3h6v3l2 3v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V9l2-3V3Z"/><path d="M7 13h10"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  chevronLeft: '<path d="m15 6-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4M6 12h10"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z"/>',
  shield: '<path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6l-7-3Z"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12h18"/>',
  bandage: '<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M10.5 10.5h.01M13.5 13.5h.01M10.5 13.5h.01M13.5 10.5h.01"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
};

const NAV = [
  { name: "beranda", label: "Beranda", icon: "home" },
  { name: "jadwal", label: "Jadwal", icon: "calendar" },
  { name: "catatan", label: "Catatan", icon: "clipboard" },
  { name: "edukasi", label: "Edukasi", icon: "book" },
  { name: "profil", label: "Profil", icon: "user" },
];
const PRIVATE_ROUTES = NAV.map((item) => item.name);

const store = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* penyimpanan tidak tersedia */ }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* penyimpanan tidak tersedia */ }
  },
};

const state = {
  token: store.get(TOKEN_KEY),
  user: null,
  activities: [],
  activitiesAt: 0,
  config: { googleWebClientId: null },
  pendingGoogle: null,
  bootError: null,
  lastRouteKey: null,
  search: "",
};

const appEl = document.getElementById("app");
const toastEl = document.getElementById("toast");

/* ---------- Utilitas ---------- */

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

function icon(name, cls = "icon") {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function jakartaNow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return { y: get("year"), m: get("month"), d: get("day"), hour: get("hour"), minutes: get("hour") * 60 + get("minute") };
}

function toMinutes(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function formatClock(iso) {
  return new Intl.DateTimeFormat("id-ID", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

function todayLabel() {
  return new Intl.DateTimeFormat("id-ID", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date());
}

function greeting() {
  const { hour } = jakartaNow();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

function initials(name) {
  const words = String(name || "Ibu").trim().split(/\s+/).filter(Boolean);
  return (words[0]?.[0] || "I").concat(words[1]?.[0] || "").toUpperCase();
}

function firstName(name) {
  return String(name || "Ibu").trim().split(/\s+/)[0] || "Ibu";
}

function babyAgeText(months) {
  const n = Number(months) || 0;
  return n < 1 ? "berusia di bawah 1 bulan" : `berusia ${n} bulan`;
}

function durationText(minutes) {
  if (minutes < 60) return `${minutes} menit lagi`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} jam ${m} menit lagi` : `${h} jam lagi`;
}

function toast(message, type = "info") {
  toastEl.textContent = message;
  toastEl.className = `toast show${type === "error" ? " error" : ""}`;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { toastEl.className = "toast"; }, 3200);
}

function setBusy(button, busy, busyText = "Menyimpan…") {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.innerHTML;
    button.disabled = true;
    button.textContent = busyText;
  } else {
    button.disabled = false;
    if (button.dataset.label) button.innerHTML = button.dataset.label;
  }
}

function showFormError(form, message) {
  const box = form.querySelector(".form-error");
  if (box) box.textContent = message || "";
}

/* ---------- API ---------- */

async function api(path, { method = "GET", body, auth = true } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && state.token) headers.Authorization = `Bearer ${state.token}`;
  let response;
  try {
    response = await fetch(`/api${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    const error = new Error("Tidak bisa terhubung ke server. Periksa koneksi internet Ibu.");
    error.network = true;
    throw error;
  }
  let data = {};
  try { data = await response.json(); } catch { /* respons kosong */ }
  if (!response.ok) {
    if (response.status === 401 && auth && state.token) {
      clearSession();
      toast("Sesi sudah berakhir. Silakan masuk lagi.", "error");
      go("masuk", true);
    }
    const error = new Error(data.message || "Terjadi kesalahan. Coba lagi sebentar.");
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

function clearSession() {
  state.token = null;
  state.user = null;
  state.activities = [];
  state.activitiesAt = 0;
  store.remove(TOKEN_KEY);
}

async function setSession(token, user) {
  state.token = token;
  state.user = user;
  store.set(TOKEN_KEY, token);
  state.pendingGoogle = null;
  try { await refreshActivities(); } catch { /* beranda tetap tampil */ }
  go("beranda");
}

async function refreshActivities() {
  const { activities } = await api("/activities/today");
  state.activities = activities || [];
  state.activitiesAt = Date.now();
}

async function loadSession() {
  const [{ user }, { activities }] = await Promise.all([api("/me"), api("/activities/today")]);
  state.user = user;
  state.activities = activities || [];
  state.activitiesAt = Date.now();
}

/* ---------- Ringkasan & saran ---------- */

function loggedCount() {
  return state.activities.filter((a) => a.activity_type !== "Terlewat").length;
}

function missedCount() {
  return state.activities.filter((a) => a.activity_type === "Terlewat").length;
}

function lastBarrier() {
  return state.activities[0]?.barrier || "Tidak Ada";
}

function progressLabel(logged, target) {
  if (logged >= target) return "Target hari ini tercapai.";
  if (logged >= target / 2) return "Sudah setengah jalan menuju target.";
  if (logged === 0) return "Belum ada sesi tercatat hari ini.";
  return "Langkah kecil tetap berarti. Lanjutkan di sesi berikutnya.";
}

function buildAdvice() {
  const user = state.user;
  const target = Number(user.targetSessions) || 8;
  const logged = loggedCount();
  const missed = missedCount();
  const confidence = Number(user.confidence) || 3;
  const barrier = lastBarrier();
  const lowCompliance = logged < Math.ceil(target * 0.7);
  const hl = (text) => `<span class="hl">${esc(text)}</span>`;

  if (state.activities.length === 0) {
    return { html: "Belum ada catatan hari ini. Catat sesi pertama Ibu, sekecil apa pun, supaya saran bisa menyesuaikan.", slug: "kembali-bekerja" };
  }
  if (barrier === "Nyeri") {
    return { html: `Ada catatan ${hl("nyeri")}. Periksa pelekatan bayi atau ukuran corong pompa. Jika berlanjut, sebaiknya konsultasi dengan bidan atau konselor laktasi.`, slug: "puting-nyeri" };
  }
  if (lowCompliance && barrier === "Lupa") {
    return { html: `Catatan hari ini masih di bawah target dan Ibu sempat ${hl("lupa")}. Coba pasang satu pengingat tambahan dan kaitkan pumping dengan rutinitas harian.`, slug: "kembali-bekerja" };
  }
  if (lowCompliance && barrier === "Tidak Ada Ruang") {
    return { html: `Ibu mencatat kendala ${hl("tidak ada ruang")}. Coba siapkan perlengkapan pumping ringkas dan sepakati waktu atau ruang privat dengan tempat kerja.`, slug: "ruang-terbatas" };
  }
  if (confidence <= 2) {
    return { html: `Rasa percaya diri hari ini ${hl(`${confidence}/4`)}. Mulai dari satu sesi yang paling mudah dilakukan, lalu baca panduan singkat untuk menambah keyakinan.`, slug: "percaya-diri" };
  }
  if (barrier === "ASI Terasa Berkurang") {
    return { html: `Ibu mencatat ${hl("ASI terasa berkurang")}. Utamakan jadwal yang teratur, cukup minum, dan istirahat. Lihat pola beberapa hari, bukan hanya satu sesi.`, slug: "produksi-asi" };
  }
  if (barrier === "Kelelahan") {
    return { html: `Ibu mencatat ${hl("kelelahan")}. Istirahat singkat, makan dan minum yang cukup, serta bantuan orang terdekat ikut menjaga kelancaran ASI.`, slug: "istirahat" };
  }
  if (barrier === "Pekerjaan") {
    return { html: `${hl("Pekerjaan")} sempat menghambat sesi. Coba blok waktu pumping di kalender kerja seperti rapat, dan sampaikan kebutuhan ini kepada atasan.`, slug: "hak-ibu" };
  }
  if (missed >= 2) {
    return { html: `Ada ${hl(`${missed} sesi terlewat`)} hari ini. Tidak apa-apa. Pilih satu sesi berikutnya yang paling mungkin dijalankan, lalu pasang pengingat.`, slug: "kembali-bekerja" };
  }
  if (logged >= target) {
    return { html: "Target hari ini tercapai. Pertahankan ritme ini dan sempatkan istirahat malam ini.", slug: "istirahat" };
  }
  return { html: "Ibu sudah berada di jalur yang baik. Pasang pengingat sesi berikutnya dan catat setiap sesi agar pola harian mudah dipantau.", slug: "simpan-asi" };
}

function nextSession() {
  const now = jakartaNow().minutes;
  const index = SCHEDULE.findIndex((item) => toMinutes(item.time) > now);
  if (index >= 0) return { item: SCHEDULE[index], index, dayOffset: 0, inMinutes: toMinutes(SCHEDULE[index].time) - now };
  return { item: SCHEDULE[0], index: 0, dayOffset: 1, inMinutes: 24 * 60 - now + toMinutes(SCHEDULE[0].time) };
}

function calendarUrl(item, dayOffset = 0) {
  const { y, m, d } = jakartaNow();
  const date = new Date(Date.UTC(y, m - 1, d + dayOffset));
  const ymd = date.toISOString().slice(0, 10).replace(/-/g, "");
  const start = toMinutes(item.time);
  const end = start + 20;
  const stamp = (mins) => `${ymd}T${pad(Math.floor(mins / 60))}${pad(mins % 60)}00`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `LactaSmart: ${item.label}`,
    dates: `${stamp(start)}/${stamp(end)}`,
    ctz: TZ,
    recur: "RRULE:FREQ=DAILY",
    details: `Pengingat harian dari LactaSmart AI. Setelah selesai, catat sesinya di ${location.origin}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function recommendedArticles() {
  const barrier = lastBarrier();
  const confidence = Number(state.user?.confidence) || 3;
  const picks = [];
  if (barrier !== "Tidak Ada") {
    ARTICLES.filter((a) => a.barriers.includes(barrier)).forEach((a) => picks.push({ article: a, why: `Dari catatan: ${barrier}` }));
  }
  if (confidence <= 2) {
    picks.push({ article: ARTICLES.find((a) => a.lowConfidence), why: `Rasa percaya diri ${confidence}/4` });
  }
  if (picks.length === 0) {
    picks.push({ article: ARTICLES.find((a) => a.slug === "simpan-asi"), why: "Bekal harian ibu bekerja" });
    picks.push({ article: ARTICLES.find((a) => a.slug === "percaya-diri"), why: "Untuk menjaga semangat" });
  }
  const seen = new Set();
  return picks.filter((p) => p.article && !seen.has(p.article.slug) && seen.add(p.article.slug)).slice(0, 2);
}

/* ---------- Router ---------- */

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [pathPart, query = ""] = raw.split("?");
  const parts = pathPart.split("/").filter(Boolean).map(decodeURIComponent);
  return { name: parts[0] || "", param: parts[1] || "", query: new URLSearchParams(query), key: raw };
}

function go(name, replace = false) {
  const hash = `#/${name}`;
  if (location.hash === hash) {
    render();
  } else if (replace) {
    location.replace(hash);
  } else {
    location.hash = hash;
  }
}

function render() {
  const route = parseRoute();
  closeModal();

  if (state.bootError) {
    appEl.innerHTML = errorView(state.bootError);
    return;
  }

  if (state.user) {
    if (!PRIVATE_ROUTES.includes(route.name)) {
      go("beranda", true);
      return;
    }
    const views = { beranda: homeView, jadwal: scheduleView, catatan: logView, edukasi: educationView, profil: profileView };
    appEl.innerHTML = shell(route, views[route.name](route));
    document.title = `${NAV.find((n) => n.name === route.name).label} · LactaSmart AI`;
    if (route.name === "beranda" && Date.now() - state.activitiesAt > 60_000) {
      refreshActivities().then(() => { if (parseRoute().name === "beranda") rerenderMain(); }).catch(() => {});
    }
  } else {
    if (PRIVATE_ROUTES.includes(route.name)) {
      go("masuk", true);
      return;
    }
    const views = { "": welcomeView, masuk: loginView, daftar: registerView, lengkapi: completeView };
    const view = views[route.name] || welcomeView;
    if (route.name === "lengkapi" && !state.pendingGoogle) {
      go("masuk", true);
      return;
    }
    appEl.innerHTML = view(route);
    document.title = "LactaSmart AI · Pendamping ibu menyusui";
    mountGoogleButton();
  }

  if (state.lastRouteKey !== route.key) {
    window.scrollTo(0, 0);
    state.lastRouteKey = route.key;
  }
  syncRanges();
}

function rerenderMain() {
  const route = parseRoute();
  const views = { beranda: homeView, jadwal: scheduleView, catatan: logView, edukasi: educationView, profil: profileView };
  const main = appEl.querySelector("main");
  if (main && views[route.name]) main.innerHTML = views[route.name](route);
  syncRanges();
}

/* ---------- Tampilan publik ---------- */

function welcomeArt() {
  return `<svg viewBox="0 0 320 320" role="img" aria-label="Ilustrasi tetes ASI">
    <defs>
      <linearGradient id="wbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffece2"/><stop offset="1" stop-color="#fbd8c7"/></linearGradient>
      <linearGradient id="wdrop" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="#71d7cd"/><stop offset="1" stop-color="#006a63"/></linearGradient>
      <radialGradient id="wshine" cx="0.32" cy="0.32" r="0.6"><stop offset="0" stop-color="#fff" stop-opacity="0.6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect x="10" y="10" width="300" height="300" rx="48" fill="url(#wbg)"/>
    <ellipse cx="160" cy="258" rx="84" ry="10" fill="#e3ad94" opacity="0.45"/>
    <path d="M160 50c-34 44-68 86-68 122a68 68 0 0 0 136 0c0-36-34-78-68-122Z" fill="url(#wdrop)"/>
    <path d="M160 50c-34 44-68 86-68 122a68 68 0 0 0 136 0c0-36-34-78-68-122Z" fill="url(#wshine)"/>
    <path d="M120 186a44 40 0 0 0 80 0" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" opacity="0.85"/>
    <path d="M160 196c-14-9-22-17-22-27a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 10-8 18-22 27Z" fill="#ffffff"/>
    <path d="M160 188c-8-5.5-12.5-10.5-12.5-16a6 6 0 0 1 12.5-2 6 6 0 0 1 12.5 2c0 5.5-4.5 10.5-12.5 16Z" fill="#fd6c9c"/>
    <circle cx="70" cy="248" r="14" fill="#f2a58d"/>
    <circle cx="250" cy="244" r="12" fill="#4db6ac"/>
    <circle cx="274" cy="252" r="7" fill="#f2a58d"/>
  </svg>`;
}

function publicFrame(content, { showTop = true } = {}) {
  return `<div class="public"><div class="public-inner">
    ${showTop ? `<header class="public-top"><a class="brand" href="#/"><span class="brand-mark" aria-hidden="true"></span><span><span class="brand-name">LactaSmart AI</span><br><span class="brand-tag">Tenang, terarah, setiap sesi</span></span></a></header>` : ""}
    ${content}
    <footer class="public-foot">LACTASMART AI © ${new Date().getFullYear()}</footer>
  </div></div>`;
}

function welcomeView() {
  return publicFrame(`<section class="welcome">
    <div class="welcome-art">${welcomeArt()}</div>
    <div class="welcome-copy">
      <h1>Dukungan untuk Perjalanan Menyusui Ibu</h1>
      <p class="lead">Jadwal pumping, catatan sesi yang cepat, dan saran harian untuk ibu yang menyusui sambil bekerja.</p>
      <ul class="feature-list">
        <li><span class="dot">${icon("clipboard", "icon-sm")}</span><span>Catat menyusui, pumping, atau sesi terlewat dalam kurang dari satu menit.</span></li>
        <li><span class="dot">${icon("calendar", "icon-sm")}</span><span>Jadwal harian dan pengingat lewat Google Calendar.</span></li>
        <li><span class="dot">${icon("bulb", "icon-sm")}</span><span>Saran otomatis berdasarkan target, kendala, dan rasa percaya diri.</span></li>
      </ul>
      <div class="welcome-actions">
        <a class="btn btn-primary btn-lg" href="#/daftar">Mulai Sekarang ${icon("arrowRight")}</a>
        <a class="btn btn-outline btn-lg" href="#/masuk">Masuk</a>
      </div>
    </div>
  </section>`);
}

function googleBlock(text) {
  return `<div class="stack hidden" data-google="${text}">
    <div class="divider">ATAU</div>
    <div class="google-slot" id="google-slot"></div>
  </div>`;
}

function loginView() {
  return publicFrame(`<div class="auth-wrap"><div class="auth-card">
    <div class="stack" style="gap:6px">
      <h1>Masuk</h1>
      <p class="muted">Lanjutkan catatan menyusui Ibu.</p>
    </div>
    <form class="form" data-form="login" novalidate>
      <label class="field"><span>Email</span><input class="input" type="email" name="email" autocomplete="email" required inputmode="email"></label>
      <label class="field"><span>Password</span><input class="input" type="password" name="password" autocomplete="current-password" required minlength="6"></label>
      <p class="form-error" role="alert"></p>
      <button class="btn btn-primary btn-block btn-lg" type="submit">Masuk</button>
    </form>
    ${googleBlock("signin_with")}
    <p class="auth-switch">Belum punya akun? <a href="#/daftar">Buat akun baru</a></p>
  </div></div>`);
}

function profileFields({ motherName = "" } = {}) {
  return `
    <label class="field"><span>Nama ibu</span><input class="input" name="motherName" autocomplete="name" required value="${esc(motherName)}"></label>
    <div class="form-row">
      <label class="field"><span>Nama bayi</span><input class="input" name="babyName" required></label>
      <label class="field"><span>Usia bayi (bulan)</span><input class="input" type="number" name="babyMonths" min="0" max="36" inputmode="numeric" required value="0"></label>
    </div>
    <div class="form-row">
      <label class="field"><span>Target sesi per hari</span><input class="input" type="number" name="targetSessions" min="1" max="15" inputmode="numeric" required value="8"></label>
      <label class="field"><span>Status kerja</span><select class="input" name="workStatus">${WORK_STATUSES.map((s) => `<option>${esc(s)}</option>`).join("")}</select></label>
    </div>`;
}

function registerView() {
  return publicFrame(`<div class="auth-wrap"><div class="auth-card">
    <div class="stack" style="gap:6px">
      <h1>Buat Akun Baru</h1>
      <p class="muted">Data ibu dan bayi dipakai untuk menyesuaikan target dan saran harian.</p>
    </div>
    <form class="form" data-form="register" novalidate>
      ${profileFields()}
      <label class="field"><span>Email</span><input class="input" type="email" name="email" autocomplete="email" required inputmode="email"></label>
      <div class="form-row">
        <label class="field"><span>Password</span><input class="input" type="password" name="password" autocomplete="new-password" required minlength="6"><small>Minimal 6 karakter</small></label>
        <label class="field"><span>Ulangi password</span><input class="input" type="password" name="password2" autocomplete="new-password" required minlength="6"></label>
      </div>
      <p class="form-error" role="alert"></p>
      <button class="btn btn-primary btn-block btn-lg" type="submit">Daftar</button>
    </form>
    ${googleBlock("signup_with")}
    <p class="auth-switch">Sudah punya akun? <a href="#/masuk">Masuk</a></p>
  </div></div>`);
}

function completeView() {
  const pending = state.pendingGoogle || {};
  return publicFrame(`<div class="auth-wrap"><div class="auth-card">
    <div class="stack" style="gap:6px">
      <h1>Lengkapi Data</h1>
      <p class="muted">Akun Google ${esc(pending.email || "")} belum terdaftar. Lengkapi data ibu dan bayi untuk mulai.</p>
    </div>
    <form class="form" data-form="complete" novalidate>
      ${profileFields({ motherName: pending.motherName || "" })}
      <p class="form-error" role="alert"></p>
      <button class="btn btn-primary btn-block btn-lg" type="submit">Simpan dan Mulai</button>
    </form>
    <p class="auth-switch"><a href="#/masuk">Batal</a></p>
  </div></div>`);
}

function errorView(message) {
  return `<div class="error-state">
    <span class="brand-mark" aria-hidden="true"></span>
    <h1 class="section-title">LactaSmart AI belum bisa dimuat</h1>
    <p class="muted">${esc(message)}</p>
    <button class="btn btn-primary" data-action="retry">${icon("refresh")} Coba lagi</button>
  </div>`;
}

/* ---------- Kerangka aplikasi ---------- */

function shell(route, content) {
  const user = state.user;
  return `<div class="shell">
    <header class="topbar">
      <a class="brand" href="#/beranda"><span class="brand-mark" aria-hidden="true"></span><span><span class="brand-name">LactaSmart AI</span><br><span class="brand-tag">Tenang, terarah, setiap sesi</span></span></a>
      <a class="avatar" href="#/profil" aria-label="Profil ${esc(user.motherName)}">${esc(initials(user.motherName))}</a>
    </header>
    <nav class="nav" aria-label="Menu utama">
      ${NAV.map((item) => `<a href="#/${item.name}" ${item.name === route.name ? 'aria-current="page"' : ""}>${icon(item.icon)}<span>${item.label}</span></a>`).join("")}
      <div class="nav-extra">Catat setiap sesi agar saran harian makin sesuai dengan kondisi Ibu.</div>
    </nav>
    <main class="main" id="main">${content}</main>
  </div>`;
}

function emptyArt() {
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#e6f6ff"/><path d="M26 16h12v6l4 6v20a2 2 0 0 1-2 2H24a2 2 0 0 1-2-2V28l4-6v-6Z" fill="#fff" stroke="#4db6ac" stroke-width="2.4" stroke-linejoin="round"/><path d="M22 36h20v12a2 2 0 0 1-2 2H24a2 2 0 0 1-2-2V36Z" fill="#ffd9e1"/></svg>`;
}

function activityItem(activity) {
  const type = TYPES.find((t) => t.value === activity.activity_type) || TYPES[0];
  const bits = [esc(activity.activity_type)];
  if (activity.duration_minutes > 0) bits.push(`${activity.duration_minutes} menit`);
  if (activity.volume_ml != null) bits.push(`${activity.volume_ml} ml`);
  const barrier = activity.barrier && activity.barrier !== "Tidak Ada" ? `Kendala: ${esc(activity.barrier)}` : "Tanpa kendala";
  return `<li>
    <span class="l-icon ${type.cls}">${icon(type.icon, "icon-sm")}</span>
    <span><strong>${bits.join(" · ")}</strong><br><span class="meta">${barrier} · Percaya diri ${esc(activity.confidence)}/4</span></span>
    <span class="time">${formatClock(activity.occurred_at)}</span>
  </li>`;
}

function todayLogCard(title = "Catatan Hari Ini") {
  const list = state.activities;
  return `<section class="card">
    <div class="card-head"><h2>${title}</h2>${list.length ? `<span class="pill">${list.length} catatan</span>` : ""}</div>
    ${list.length
      ? `<ul class="log-list">${list.map(activityItem).join("")}</ul>`
      : `<div class="empty">${emptyArt()}<p>Belum ada catatan hari ini.</p><a class="btn btn-ghost" href="#/catatan">${icon("plus", "icon-sm")} Catat sesi pertama</a></div>`}
  </section>`;
}

/* ---------- Beranda ---------- */

function homeView() {
  const user = state.user;
  const target = Number(user.targetSessions) || 8;
  const logged = loggedCount();
  const missed = missedCount();
  const ratio = Math.min(1, logged / target);
  const circumference = 2 * Math.PI * 52;
  const next = nextSession();
  const advice = buildAdvice();
  const adviceArticle = ARTICLES.find((a) => a.slug === advice.slug);
  const nextType = TYPES.find((t) => t.value === next.item.type);

  return `
    <div class="page-head greet">
      <p class="label">${esc(todayLabel())}</p>
      <h1>${greeting()}, ${esc(firstName(user.motherName))}!</h1>
      <p class="muted">Bayi ${esc(user.babyName)} ${babyAgeText(user.babyMonths)}.</p>
    </div>
    <div class="home-grid">
      <section class="card progress-card" aria-label="Kemajuan hari ini">
        <div class="ring">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle class="track" cx="60" cy="60" r="52" fill="none" stroke-width="10"/>
            <circle class="bar ${ratio >= 1 ? "done" : ""}" cx="60" cy="60" r="52" fill="none" stroke-width="10" stroke-linecap="round"
              stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${(circumference * (1 - ratio)).toFixed(2)}"/>
          </svg>
          <div class="ring-label"><strong>${logged}/${target}</strong><span>sesi</span></div>
        </div>
        <h2>Target Hari Ini</h2>
        <p class="muted small">${progressLabel(logged, target)}</p>
        <div class="stat-row">
          <span class="pill">${icon("check", "icon-sm")} ${logged} tercatat</span>
          ${missed ? `<span class="pill pill-violet">${missed} terlewat</span>` : ""}
          <span class="pill pill-rose">Percaya diri ${esc(user.confidence)}/4</span>
        </div>
      </section>
      <div class="stack" style="gap:20px">
        <section class="card next-card">
          <div class="row">
            <span class="icon-box">${icon("clock")}</span>
            <span class="pill pill-light">${next.dayOffset ? "BESOK" : "BERIKUTNYA"}</span>
          </div>
          <div>
            <p>${esc(next.item.label)}</p>
            <h2>${next.item.time} WIB</h2>
            <p class="small">${durationText(next.inMinutes)}</p>
          </div>
          <div class="actions">
            <a class="btn btn-light" href="#/catatan?tipe=${nextType.key}">${icon(nextType.icon, "icon-sm")} Catat</a>
            <a class="btn btn-outline-light" href="${esc(calendarUrl(next.item, next.dayOffset))}" target="_blank" rel="noopener">${icon("calendarPlus", "icon-sm")} Ingatkan</a>
          </div>
        </section>
        <section class="card advice-card">
          <span class="bulb">${icon("bulb")}</span>
          <div>
            <h2>Saran untuk Ibu</h2>
            <p>${advice.html}</p>
            ${adviceArticle ? `<a class="more" href="#/edukasi/${adviceArticle.slug}">Baca: ${esc(adviceArticle.title)} ${icon("chevronRight", "icon-sm")}</a>` : ""}
          </div>
        </section>
      </div>
      <section class="span-2 stack">
        <h2 class="section-title">Catat Cepat</h2>
        <div class="quick">
          ${TYPES.map((t) => `<a href="#/catatan?tipe=${t.key}"><span class="q-icon ${t.cls}">${icon(t.icon)}</span>${t.value}</a>`).join("")}
        </div>
      </section>
      <div class="span-2">${todayLogCard()}</div>
    </div>`;
}

/* ---------- Jadwal ---------- */

function scheduleView() {
  const now = jakartaNow().minutes;
  const next = nextSession();
  return `
    <div class="page-head">
      <h1>Jadwal</h1>
      <p class="muted">Contoh jadwal harian yang mudah diikuti saat bekerja. Di luar jam ini, susui bayi sesuai keinginannya.</p>
    </div>
    <ul class="sched-list">
      ${SCHEDULE.map((item, i) => {
        const isNext = next.dayOffset === 0 && next.index === i;
        const isPast = toMinutes(item.time) <= now;
        const type = TYPES.find((t) => t.value === item.type);
        return `<li class="card sched-item ${isNext ? "is-next" : ""} ${isPast ? "is-past" : ""}">
          <span class="clock">${item.time}</span>
          <div>
            <h3>${esc(item.label)}</h3>
            <div class="row">
              <span class="pill ${item.type === "Menyusui" ? "pill-rose" : ""}">${icon(type.icon, "icon-sm")} ${item.type}</span>
              ${isNext ? '<span class="pill">Berikutnya</span>' : ""}
              <a class="cal-link" href="${esc(calendarUrl(item, isPast ? 1 : 0))}" target="_blank" rel="noopener">${icon("calendarPlus", "icon-sm")} Pasang pengingat</a>
            </div>
          </div>
        </li>`;
      }).join("")}
    </ul>
    <div class="note">${icon("bulb")}<span>Pengingat dipasang sebagai acara harian di Google Calendar, jadi tetap berbunyi di ponsel walau halaman ini ditutup. Pengguna aplikasi Android juga bisa memakai notifikasi bawaan aplikasi.</span></div>`;
}

/* ---------- Catatan ---------- */

function logView(route) {
  const typeKey = route.query.get("tipe") || "menyusui";
  const selected = (TYPES.find((t) => t.key === typeKey) || TYPES[0]).value;
  const confidence = Number(state.user.confidence) || 3;
  return `
    <div class="page-head">
      <h1>Catat Aktivitas</h1>
      <p class="muted">Catat menyusui, pumping, atau sesi yang terlewat dengan cepat.</p>
    </div>
    <div class="two-col">
      <form class="card form" data-form="log" novalidate>
        <fieldset>
          <legend class="sr-only">Jenis aktivitas</legend>
          <div class="segmented">
            ${TYPES.map((t) => `<label><input type="radio" name="activityType" value="${t.value}" ${t.value === selected ? "checked" : ""}><span>${icon(t.icon, "icon-sm")} ${t.value}</span></label>`).join("")}
          </div>
        </fieldset>
        <div class="field" data-when="active">
          <div class="range-head"><span class="label">Durasi</span><span class="range-value"><output id="duration-out">15</output> menit</span></div>
          <input type="range" name="durationMinutes" min="1" max="60" step="1" value="15" aria-label="Durasi dalam menit" data-out="duration-out">
          <div class="range-scale"><span>1 m</span><span>30 m</span><span>60 m</span></div>
        </div>
        <label class="field" data-when="pumping">
          <span>Jumlah ASI (ml)</span>
          <input class="input" type="number" name="volumeMl" min="0" max="1000" inputmode="numeric" placeholder="Boleh dikosongkan">
        </label>
        <fieldset>
          <legend><span data-when="missed-label" class="hidden">Alasan sesi terlewat</span><span data-when="barrier-label">Ada kendala?</span></legend>
          <div class="chips">
            ${BARRIERS.map((b) => `<label class="chip"><input type="radio" name="barrier" value="${esc(b)}" ${b === "Tidak Ada" ? "checked" : ""}><span>${esc(b)}</span></label>`).join("")}
          </div>
        </fieldset>
        <fieldset>
          <legend>Seberapa yakin Ibu bisa terus menyusui?</legend>
          <div class="conf-scale">
            ${[1, 2, 3, 4].map((n) => `<label><input type="radio" name="confidence" value="${n}" ${n === confidence ? "checked" : ""}><span><b>${n}</b><em>${CONFIDENCE_LABELS[n]}</em></span></label>`).join("")}
          </div>
        </fieldset>
        <p class="form-error" role="alert"></p>
        <button class="btn btn-primary btn-block btn-lg" type="submit">${icon("check")} Simpan Catatan</button>
      </form>
      <div class="stack" style="gap:20px">
        ${todayLogCard()}
        <div class="note">${icon("heart")}<span>Catatan yang jujur, termasuk sesi terlewat, membantu saran harian lebih tepat. Tidak ada nilai benar atau salah.</span></div>
      </div>
    </div>`;
}

function syncLogForm(form) {
  if (!form) return;
  const type = form.querySelector('input[name="activityType"]:checked')?.value || "Menyusui";
  form.querySelectorAll('[data-when="active"]').forEach((el) => el.classList.toggle("hidden", type === "Terlewat"));
  form.querySelectorAll('[data-when="pumping"]').forEach((el) => el.classList.toggle("hidden", type !== "Pumping"));
  form.querySelectorAll('[data-when="missed-label"]').forEach((el) => el.classList.toggle("hidden", type !== "Terlewat"));
  form.querySelectorAll('[data-when="barrier-label"]').forEach((el) => el.classList.toggle("hidden", type === "Terlewat"));
}

function syncRanges() {
  document.querySelectorAll('input[type="range"]').forEach(updateRange);
  syncLogForm(document.querySelector('form[data-form="log"]'));
}

function updateRange(input) {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const pct = ((Number(input.value) - min) / (max - min)) * 100;
  input.style.setProperty("--fill", `${pct}%`);
  const out = input.dataset.out && document.getElementById(input.dataset.out);
  if (out) out.textContent = input.value;
}

/* ---------- Edukasi ---------- */

function articleItem(article) {
  return `<li><a class="article-item" href="#/edukasi/${article.slug}">
    <span class="thumb ${article.tone}">${icon(article.icon)}</span>
    <span><h3>${esc(article.title)}</h3><span class="meta">${esc(article.tag)} · ${article.minutes} menit baca</span></span>
    ${icon("chevronRight", "icon-sm")}
  </a></li>`;
}

function filteredArticles() {
  const q = state.search.trim().toLowerCase();
  if (!q) return ARTICLES;
  return ARTICLES.filter((a) => [a.title, a.summary, a.tag].join(" ").toLowerCase().includes(q));
}

function articleListHtml() {
  const list = filteredArticles();
  return list.length ? list.map(articleItem).join("") : `<li class="empty"><p>Tidak ada bacaan yang cocok dengan “${esc(state.search)}”.</p></li>`;
}

function educationView(route) {
  if (route.param) {
    const article = ARTICLES.find((a) => a.slug === route.param);
    if (article) return articleView(article);
  }
  const featured = ARTICLES[0];
  const reco = recommendedArticles();
  return `
    <div class="page-head">
      <h1>Edukasi Menyusui</h1>
      <p class="muted">Bacaan singkat dan praktis sesuai kendala yang sering dialami ibu.</p>
    </div>
    <label class="search"><span class="sr-only">Cari bacaan</span>${icon("search")}<input class="input" type="search" data-search placeholder="Cari panduan, tips, atau hak ibu…" value="${esc(state.search)}"></label>
    <div class="two-col">
      <a class="featured" href="#/edukasi/${featured.slug}">
        <span class="pill">PILIHAN</span>
        <h2>${esc(featured.title)}</h2>
        <p>${esc(featured.summary)}</p>
      </a>
      <section class="reco">
        <h2>Disarankan untuk Ibu</h2>
        ${reco.map(({ article, why }) => `<a class="article-item" href="#/edukasi/${article.slug}">
          <span class="thumb ${article.tone}">${icon(article.icon)}</span>
          <span><span class="why">${esc(why)}</span><h3>${esc(article.title)}</h3><span class="meta">${article.minutes} menit baca</span></span>
          ${icon("chevronRight", "icon-sm")}
        </a>`).join("")}
      </section>
    </div>
    <section class="stack">
      <h2 class="section-title">Semua Bacaan</h2>
      <ul class="article-list" id="article-list">${articleListHtml()}</ul>
    </section>`;
}

function articleView(article) {
  const others = ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);
  const body = article.body.map((block) => {
    if (block.p) return `<p>${esc(block.p)}</p>`;
    if (block.h) return `<h2>${esc(block.h)}</h2>`;
    if (block.ul) return `<ul>${block.ul.map((li) => `<li>${esc(li)}</li>`).join("")}</ul>`;
    if (block.callout) return `<p class="callout">${esc(block.callout)}</p>`;
    return "";
  }).join("");
  return `
    <article class="card article">
      <a class="back" href="#/edukasi">${icon("chevronLeft", "icon-sm")} Semua bacaan</a>
      <span class="pill">${esc(article.tag)}</span>
      <h1>${esc(article.title)}</h1>
      <p class="muted small">${icon("clock", "icon-sm")} ${article.minutes} menit baca</p>
      <div class="body">${body}</div>
    </article>
    <section class="stack">
      <h2 class="section-title">Bacaan Lain</h2>
      <ul class="article-list">${others.map(articleItem).join("")}</ul>
    </section>`;
}

/* ---------- Profil ---------- */

function profileView() {
  const user = state.user;
  const confidence = Number(user.confidence) || 3;
  return `
    <div class="page-head">
      <h1>Profil</h1>
      <p class="muted">Data ibu dan bayi untuk membuat saran lebih sesuai.</p>
    </div>
    <div class="two-col">
      <section class="card stack">
        <div class="profile-top">
          <span class="avatar">${esc(initials(user.motherName))}</span>
          <div><h2>${esc(user.motherName)}</h2><p class="muted small">${esc(user.email)}</p></div>
        </div>
        <dl class="kv">
          <div><dt>Bayi</dt><dd>${esc(user.babyName)}, ${Number(user.babyMonths) || 0} bulan</dd></div>
          <div><dt>Status kerja</dt><dd>${esc(user.workStatus)}</dd></div>
          <div><dt>Target</dt><dd>${esc(user.targetSessions)} sesi per hari</dd></div>
        </dl>
      </section>
      <div class="stack" style="gap:20px">
        <section class="card">
          <h2 class="section-title" style="color:var(--primary)">Rasa Percaya Diri</h2>
          <p class="big-num">${confidence} / 4 <span class="small muted" style="font-weight:500">${CONFIDENCE_LABELS[confidence]}</span></p>
          <div class="conf-meter" aria-hidden="true">${[1, 2, 3, 4].map((n) => `<i class="${n <= confidence ? "on" : ""}"></i>`).join("")}</div>
          <p class="muted small">Nilai dari catatan terakhir. Nilai ini membantu memilih saran: jadwal praktis atau dukungan semangat.</p>
        </section>
        <section class="card stack">
          <button class="btn btn-rose btn-block" data-action="reset-today">${icon("trash", "icon-sm")} Hapus Catatan Hari Ini</button>
          <button class="btn btn-outline btn-block" data-action="logout">${icon("logout", "icon-sm")} Keluar dari Akun</button>
        </section>
      </div>
    </div>`;
}

/* ---------- Modal ---------- */

function openModal(html) {
  closeModal();
  toastEl.className = "toast";
  const wrap = document.createElement("div");
  wrap.className = "modal-backdrop";
  wrap.dataset.action = "backdrop";
  wrap.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">${html}</div>`;
  document.body.appendChild(wrap);
  wrap.querySelector("button")?.focus();
}

function closeModal() {
  document.querySelectorAll(".modal-backdrop").forEach((el) => el.remove());
}

/* ---------- Login Google ---------- */

let gisPromise = null;

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => { gisPromise = null; reject(new Error("Google tidak bisa dimuat")); };
      document.head.appendChild(script);
    });
  }
  return gisPromise;
}

async function mountGoogleButton() {
  const block = document.querySelector("[data-google]");
  const slot = document.getElementById("google-slot");
  if (!block || !slot || !state.config.googleWebClientId) return;
  try {
    await loadGoogleScript();
    if (!document.body.contains(slot)) return;
    window.google.accounts.id.initialize({ client_id: state.config.googleWebClientId, callback: onGoogleCredential, ux_mode: "popup" });
    window.google.accounts.id.renderButton(slot, {
      theme: "outline", size: "large", shape: "rectangular", text: block.dataset.google, locale: "id",
      width: Math.min(Math.max(slot.clientWidth, 240), 400),
    });
    block.classList.remove("hidden");
  } catch {
    block.classList.add("hidden");
  }
}

async function onGoogleCredential(response) {
  try {
    const data = await api("/auth/google", { method: "POST", body: { idToken: response.credential }, auth: false });
    await setSession(data.token, data.user);
    toast(`Selamat datang, ${firstName(data.user.motherName)}!`);
  } catch (error) {
    if (error.status === 428 && error.data?.needsProfileSetup) {
      state.pendingGoogle = { idToken: response.credential, email: error.data.email, motherName: error.data.motherName };
      go("lengkapi");
      return;
    }
    toast(error.message, "error");
  }
}

/* ---------- Formulir ---------- */

function readProfile(fd) {
  return {
    motherName: String(fd.get("motherName") || "").trim(),
    babyName: String(fd.get("babyName") || "").trim(),
    babyMonths: Number(fd.get("babyMonths")),
    targetSessions: Number(fd.get("targetSessions")),
    workStatus: String(fd.get("workStatus") || WORK_STATUSES[0]),
  };
}

function validateProfile(profile) {
  if (!profile.motherName) return "Nama ibu wajib diisi.";
  if (!profile.babyName) return "Nama bayi wajib diisi.";
  if (!Number.isInteger(profile.babyMonths) || profile.babyMonths < 0 || profile.babyMonths > 36) return "Usia bayi diisi dalam bulan, 0 sampai 36.";
  if (!Number.isInteger(profile.targetSessions) || profile.targetSessions < 1 || profile.targetSessions > 15) return "Target sesi per hari diisi 1 sampai 15.";
  return "";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FORMS = {
  async login(form) {
    const fd = new FormData(form);
    const email = String(fd.get("email") || "").trim();
    const password = String(fd.get("password") || "");
    if (!EMAIL_RE.test(email)) return showFormError(form, "Format email belum benar.");
    if (password.length < 6) return showFormError(form, "Password minimal 6 karakter.");
    showFormError(form, "");
    const button = form.querySelector('button[type="submit"]');
    setBusy(button, true, "Masuk…");
    try {
      const data = await api("/auth/login", { method: "POST", body: { email, password }, auth: false });
      await setSession(data.token, data.user);
      toast(`Selamat datang kembali, ${firstName(data.user.motherName)}!`);
    } catch (error) {
      setBusy(button, false);
      showFormError(form, error.message);
    }
  },

  async register(form) {
    const fd = new FormData(form);
    const profile = readProfile(fd);
    const email = String(fd.get("email") || "").trim();
    const password = String(fd.get("password") || "");
    const problem = validateProfile(profile)
      || (!EMAIL_RE.test(email) && "Format email belum benar.")
      || (password.length < 6 && "Password minimal 6 karakter.")
      || (password !== String(fd.get("password2") || "") && "Ulangi password belum sama.");
    if (problem) return showFormError(form, problem);
    showFormError(form, "");
    const button = form.querySelector('button[type="submit"]');
    setBusy(button, true, "Mendaftarkan…");
    try {
      const data = await api("/auth/register", { method: "POST", body: { ...profile, email, password }, auth: false });
      await setSession(data.token, data.user);
      toast("Akun berhasil dibuat. Selamat datang!");
    } catch (error) {
      setBusy(button, false);
      showFormError(form, error.message);
    }
  },

  async complete(form) {
    if (!state.pendingGoogle) return go("masuk");
    const profile = readProfile(new FormData(form));
    const problem = validateProfile(profile);
    if (problem) return showFormError(form, problem);
    showFormError(form, "");
    const button = form.querySelector('button[type="submit"]');
    setBusy(button, true);
    try {
      const data = await api("/auth/google", { method: "POST", body: { idToken: state.pendingGoogle.idToken, ...profile }, auth: false });
      await setSession(data.token, data.user);
      toast("Akun berhasil dibuat. Selamat datang!");
    } catch (error) {
      setBusy(button, false);
      showFormError(form, error.status === 401 ? "Login Google sudah kedaluwarsa. Silakan masuk dengan Google lagi." : error.message);
    }
  },

  async log(form) {
    const fd = new FormData(form);
    const activityType = String(fd.get("activityType") || "Menyusui");
    const barrier = String(fd.get("barrier") || "Tidak Ada");
    const confidence = Number(fd.get("confidence") || 3);
    const volumeRaw = String(fd.get("volumeMl") || "").trim();
    if (activityType === "Terlewat" && barrier === "Tidak Ada") {
      return showFormError(form, "Pilih alasan sesi terlewat agar saran lebih tepat.");
    }
    if (activityType === "Pumping" && volumeRaw !== "") {
      const volume = Number(volumeRaw);
      if (!Number.isInteger(volume) || volume < 0 || volume > 1000) return showFormError(form, "Jumlah ASI diisi angka 0 sampai 1000 ml.");
    }
    showFormError(form, "");
    const body = {
      activityType,
      durationMinutes: activityType === "Terlewat" ? 0 : Number(fd.get("durationMinutes") || 15),
      volumeMl: activityType === "Pumping" ? volumeRaw : "",
      barrier,
      confidence,
    };
    const button = form.querySelector('button[type="submit"]');
    setBusy(button, true);
    try {
      await api("/activities", { method: "POST", body });
      state.user.confidence = confidence;
      await refreshActivities();
      toast("Catatan tersimpan.");
      go("beranda");
    } catch (error) {
      setBusy(button, false);
      if (!state.user) return;
      showFormError(form, error.message);
    }
  },
};

/* ---------- Event ---------- */

document.addEventListener("submit", (event) => {
  const form = event.target.closest("form[data-form]");
  if (!form || !FORMS[form.dataset.form]) return;
  event.preventDefault();
  FORMS[form.dataset.form](form);
});

document.addEventListener("input", (event) => {
  const target = event.target;
  if (target.matches('input[type="range"]')) updateRange(target);
  if (target.matches("[data-search]")) {
    state.search = target.value;
    const list = document.getElementById("article-list");
    if (list) list.innerHTML = articleListHtml();
  }
});

document.addEventListener("change", (event) => {
  if (event.target.matches('input[name="activityType"]')) syncLogForm(event.target.form);
});

document.addEventListener("click", async (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;

  if (action === "backdrop") {
    if (event.target === el) closeModal();
    return;
  }
  if (action === "close-modal") return closeModal();
  if (action === "retry") return window.location.reload();
  if (action === "logout") {
    clearSession();
    toast("Ibu sudah keluar dari akun.");
    go("masuk");
    return;
  }
  if (action === "reset-today") {
    const count = state.activities.length;
    openModal(`
      <h2 id="modal-title">Hapus catatan hari ini?</h2>
      <p class="muted">${count ? `${count} catatan hari ini akan dihapus dari akun Ibu dan tidak bisa dikembalikan.` : "Belum ada catatan hari ini yang bisa dihapus."}</p>
      <div class="actions">
        <button class="btn btn-outline" data-action="close-modal">Batal</button>
        ${count ? `<button class="btn btn-danger" data-action="confirm-reset">Hapus</button>` : ""}
      </div>`);
    return;
  }
  if (action === "confirm-reset") {
    setBusy(el, true, "Menghapus…");
    try {
      const { deleted } = await api("/activities/today", { method: "DELETE" });
      state.activities = [];
      state.activitiesAt = Date.now();
      closeModal();
      toast(`${deleted} catatan hari ini dihapus.`);
      rerenderMain();
    } catch (error) {
      setBusy(el, false);
      toast(error.message, "error");
    }
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeModal();
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.user && Date.now() - state.activitiesAt > 60_000) {
    refreshActivities().then(rerenderMain).catch(() => {});
  }
});

/* ---------- Mulai ---------- */

async function boot() {
  try {
    state.config = { ...state.config, ...(await api("/config", { auth: false })) };
  } catch { /* login Google disembunyikan bila konfigurasi tidak tersedia */ }

  if (state.token) {
    try {
      await loadSession();
    } catch (error) {
      if (error.status === 401 || error.status === 404) {
        clearSession();
      } else {
        state.bootError = error.message;
      }
    }
  }

  window.addEventListener("hashchange", render);
  render();
}

boot();
