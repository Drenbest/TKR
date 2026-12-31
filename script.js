const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const angka = $('angka'), a = angka.getContext('2d'), fx = $('fx'), f = fx.getContext('2d');
let W = 0, H = 0, gap = 1, dots = [], sparks = [], mx = -999, my = -999;

const TAMAT = new Date('2027-01-01T00:00:00+08:00').getTime();
// ?demo=1 untuk pratonton sambutan tanpa menunggu tengah malam (tidak menjejaskan pelawat biasa)
const DEMO = new URLSearchParams(location.search).has('demo');
let dah2027 = DEMO || Date.now() >= TAMAT;
let teksAngka = dah2027 ? '2027' : '2026'; // 2026 sebelum 2027, bertukar 2027 apabila 2027 tiba

/* ---------- Kanvas 2027 & bunga api ---------- */
function saiz(cv, ctx, w, h) {
  const d = devicePixelRatio || 1;
  cv.width = w * d; cv.height = h * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
}

function bina() {
  saiz(fx, f, innerWidth, innerHeight);
  const baru = angka.clientWidth, sama = baru === W;
  W = baru; H = W * .38; gap = W / 62; saiz(angka, a, W, H);
  if (sama) return;
  bentukAngka(false);
}

// Bentuk titik-titik mengikut teksAngka semasa (2026 atau 2027)
function bentukAngka(serak) {
  if (!W) return;
  const o = document.createElement('canvas'); o.width = W; o.height = H;
  const q = o.getContext('2d');
  q.font = `700 ${W * .36}px "Chakra Petch",sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle';
  q.fillText(teksAngka, W / 2, H / 2);
  const data = q.getImageData(0, 0, o.width, o.height).data;
  const baru = [];
  for (let y = gap / 2; y < o.height; y += gap) for (let x = gap / 2; x < o.width; x += gap)
    if (data[((y | 0) * o.width + (x | 0)) * 4 + 3] > 128)
      baru.push({ tx: x, ty: y, x: serak && !calm ? Math.random() * W : x, y: serak && !calm ? Math.random() * H : y, vx: 0, vy: 0 });
  dots = baru;
  angka.setAttribute('aria-label', teksAngka);
}

function tukarAngka(teks, serak = true) {
  if (teksAngka === teks) return;
  teksAngka = teks;
  bentukAngka(serak);
}

// Bunga api HANYA selepas 2027 bermula.
function boom(px = Math.random() * innerWidth, py = Math.random() * innerHeight * .6) {
  if (!dah2027) return;
  const warna = ['#ffb300', '#ff4fc3', '#00bcd4', '#2ecc71', '#9b7bff', '#ff6b6b'];
  const k = warna[Math.random() * warna.length | 0];
  const n = 56;
  for (let i = 0; i < n; i++) {
    const s = 1 + Math.random() * 4.2, t = i / n * 6.283;
    sparks.push({ x: px, y: py, vx: Math.cos(t) * s, vy: Math.sin(t) * s, l: 1, k });
  }
  bunyi.api();
}

function lukis() {
  a.clearRect(0, 0, W, H);
  const g = a.createLinearGradient(0, 0, W, 0); g.addColorStop(0, css('--a')); g.addColorStop(1, css('--b'));
  a.fillStyle = a.strokeStyle = g;
  for (const p of dots) {
    const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy);
    if (d > 0 && d < 50) { p.vx += dx / d * 2; p.vy += dy / d * 2; }
    p.vx = (p.vx + (p.tx - p.x) * .02) * .87; p.vy = (p.vy + (p.ty - p.y) * .02) * .87;
    p.x += p.vx; p.y += p.vy;
    a.beginPath(); a.arc(p.x, p.y, gap * .26, 0, 7); a.fill();
  }
  a.globalAlpha = .55; a.beginPath();
  const had = (gap * 1.5) ** 2;
  dots.forEach((p, i) => { for (let j = i + 1; j < dots.length; j++) { const r = dots[j]; if ((p.x - r.x) ** 2 + (p.y - r.y) ** 2 < had) { a.moveTo(p.x, p.y); a.lineTo(r.x, r.y); } } });
  a.stroke(); a.globalAlpha = 1;
  f.clearRect(0, 0, innerWidth, innerHeight);
  sparks = sparks.filter(s => s.l > 0);
  f.lineWidth = 2.5;
  for (const s of sparks) {
    s.x += s.vx; s.y += s.vy; s.vy += .04; s.vx *= .98; s.l -= .014;
    f.globalAlpha = Math.max(s.l, 0); f.strokeStyle = s.k; f.beginPath(); f.moveTo(s.x - s.vx * 3, s.y - s.vy * 3); f.lineTo(s.x, s.y); f.stroke();
  }
  requestAnimationFrame(lukis);
}

/* ---------- Bunyi: bunga api (bunga-api.mp3) + muzik latar (Web Audio) ---------- */
const bunyi = (() => {
  const btn = $('audioBtn');
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, chimeBus = null;
  let unlocked = false, aktif = true, ducked = false;
  let scheduler = null, nextNote = 0, langkah = 0, poolDibuka = false;
  const pool = [];
  let poolIdx = 0;

  for (let i = 0; i < 4; i++) {
    const au = new Audio('bunga-api.mp3');
    au.preload = 'auto';
    pool.push(au);
  }

  const midi = m => 440 * Math.pow(2, (m - 69) / 12);
  const BEAT = 60 / 74;
  const STEP = BEAT / 2;
  const CHORDS = [
    { pad: [48, 55, 60, 64, 71], arp: [72, 76, 79, 83] }, // Cmaj7
    { pad: [45, 52, 57, 60, 67], arp: [69, 72, 76, 79] }, // Am7
    { pad: [41, 48, 53, 57, 64], arp: [65, 69, 72, 76] }, // Fmaj7
    { pad: [43, 50, 55, 59, 62], arp: [67, 71, 74, 79] }  // G
  ];
  const ARP = [0, 1, 2, 3, 2, 1, 2, 3];

  function pad(t, chord) {
    const bar = STEP * 8;
    for (const m of chord.pad) {
      const g = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 950;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.03, t + 1.1);
      g.gain.setValueAtTime(0.03, t + bar * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, t + bar + 0.7);
      for (const [type, det, lvl] of [['triangle', -5, 0.7], ['sine', 5, 0.3]]) {
        const o = ctx.createOscillator();
        o.type = type; o.frequency.value = midi(m); o.detune.value = det;
        const og = ctx.createGain(); og.gain.value = lvl;
        o.connect(og); og.connect(lp);
        o.start(t); o.stop(t + bar + 0.8);
      }
      lp.connect(g); g.connect(master);
    }
  }

  function chime(t, m, vol) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = midi(m);
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = midi(m) * 2;
    const g2 = ctx.createGain(); g2.gain.value = 0.2;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(chimeBus);
    o.start(t); o2.start(t); o.stop(t + 1.6); o2.stop(t + 1.6);
  }

  function sedia() {
    if (ctx || !AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    const delay = ctx.createDelay(1.2); delay.delayTime.value = 0.38;
    const fb = ctx.createGain(); fb.gain.value = 0.3;
    const wet = ctx.createGain(); wet.gain.value = 0.3;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);

    chimeBus = ctx.createGain(); chimeBus.gain.value = 1;
    chimeBus.connect(master); chimeBus.connect(delay);
  }

  function jadual() {
    if (!ctx || !aktif || !unlocked) return;
    const now = ctx.currentTime;
    if (nextNote < now - 0.25) nextNote = now + 0.06;
    while (nextNote < now + 0.45) {
      const pos = langkah % 8;
      const chord = CHORDS[Math.floor(langkah / 8) % CHORDS.length];
      if (pos === 0) pad(nextNote, chord);
      if (pos !== 7 || Math.random() < 0.6) chime(nextNote, chord.arp[ARP[pos]], 0.026 + Math.random() * 0.012);
      nextNote += STEP;
      langkah++;
    }
  }

  function kemasGain() {
    if (!ctx) return;
    const v = (!aktif || !unlocked) ? 0 : (ducked ? 0.22 : 0.85);
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(v, t, 0.4);
  }

  function kemasButang() {
    btn.setAttribute('aria-pressed', String(aktif));
    if (!aktif) { btn.textContent = '🔇 Senyap'; btn.classList.remove('menunggu'); }
    else if (!unlocked) { btn.textContent = '🔈 Hidupkan bunyi'; btn.classList.toggle('menunggu', dah2027); }
    else { btn.textContent = '🔊 Bunyi'; btn.classList.remove('menunggu'); }
  }

  // Buka kunci elemen audio dalam gerakan pengguna pertama (perlu untuk iOS Safari)
  function primaPool() {
    if (poolDibuka) return;
    poolDibuka = true;
    for (const au of pool) {
      try {
        au.muted = true;
        const p = au.play();
        const selesai = () => {
          if (!au.muted) return; // sudah diambil alih oleh kesan bunyi sebenar
          try { au.pause(); au.currentTime = 0; } catch (e) {}
          au.muted = false;
        };
        if (p && p.then) p.then(selesai, () => { au.muted = false; }); else selesai();
      } catch (e) { au.muted = false; }
    }
  }

  function buka() {
    if (!aktif) return;
    unlocked = true;
    sedia();
    primaPool();
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (!scheduler) {
        nextNote = ctx.currentTime + 0.08;
        langkah = 0;
        scheduler = setInterval(jadual, 160);
      }
    }
    kemasGain();
    kemasButang();
  }

  function gestur() { if (aktif && !unlocked) buka(); }

  function api() {
    if (!aktif || !unlocked || !$('tirai').hidden) return;
    const au = pool[poolIdx++ % pool.length];
    try {
      au.pause();
      au.currentTime = 0;
      au.muted = false;
      au.volume = 0.28 + Math.random() * 0.22;
      au.playbackRate = 0.9 + Math.random() * 0.25;
      const p = au.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }

  function mula() {
    if (aktif && unlocked) buka(); else kemasButang();
  }

  function duck(v) { ducked = !!v; kemasGain(); }

  btn.addEventListener('click', () => {
    if (!aktif) { aktif = true; buka(); return; }
    if (!unlocked) { buka(); return; }
    aktif = false;
    kemasGain();
    kemasButang();
  });

  // Sebarang sentuhan/klik pertama membuka kunci audio pelayar
  addEventListener('pointerdown', e => {
    const t = e.target;
    if (t && t.closest && t.closest('#audioBtn')) return;
    gestur();
  }, { passive: true });
  addEventListener('keydown', e => {
    const t = e.target;
    if (t && t.closest && t.closest('#audioBtn')) return;
    gestur();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && ctx && unlocked && aktif && ctx.state === 'suspended') ctx.resume().catch(() => {});
  });

  kemasButang();
  return { api, mula, duck, gestur, buka };
})();

/* ---------- Topologi star ---------- */
const peranti = [
  ['🖥️', 'Kejayaan', 'Semoga pelajaran dan kerjaya terus naik taraf tanpa downtime.', 70, 60],
  ['💻', 'Kesihatan', 'Semoga badan sentiasa sihat, uptime 100% sepanjang tahun.', 330, 60],
  ['📱', 'Rezeki', 'Semoga rezeki masuk selaju fiber optik.', 70, 250],
  ['🖨️', 'Perpaduan', 'Semoga kita kekal erat dalam satu rangkaian.', 330, 250]
];
const node = (x, y, ikon, nama) => `<circle cx="${x}" cy="${y}" r="36"/><text x="${x}" y="${y + 10}" style="font-size:28px">${ikon}</text><text x="${x}" y="${y + 54}">${nama}</text>`;
$('topo').innerHTML = peranti.map(p => `<line x1="200" y1="160" x2="${p[3]}" y2="${p[4]}"/>`).join('')
  + node(200, 160, '🗄️', 'Server TKR')
  + peranti.map(p => `<g tabindex="0" role="button" aria-label="${p[1]}">${node(p[3], p[4], p[0], p[1])}</g>`).join('')
  + '<circle class="paket" r="9"/>';
const paket = document.querySelector('.paket');
document.querySelectorAll('#topo g').forEach((el, i) => {
  const [, nama, ayat, x, y] = peranti[i];
  const hantar = () => {
    $('ucap').textContent = 'Menghantar paket...';
    paket.animate([{ transform: 'translate(200px,160px)', opacity: 1 }, { transform: `translate(${x}px,${y}px)`, opacity: 1 }], 700).onfinish = () => {
      $('ucap').textContent = `${nama}: ${ayat}`;
      if (dah2027) { const r = el.getBoundingClientRect(); boom(r.x + r.width / 2, r.y + r.height / 3); }
    };
  };
  el.onclick = hantar;
  el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hantar(); } };
});

/* ---------- Tirai & video ---------- */
let sudah = false, masa = [];
const video = $('video');
function tutup() {
  masa.forEach(clearTimeout); masa = [];
  video.pause();
  $('tirai').hidden = true;
  $('tirai').classList.remove('pudar');
  bunyi.duck(false);
  dots.forEach(p => { p.x = Math.random() * W; p.y = Math.random() * H; });
  // Sambungkan bunyi bunga api sebaik tirai ditutup
  if (dah2027 && !calm) for (let i = 0; i < 3; i++) setTimeout(() => boom(), i * 220);
}

// ms = masa sebelum video dimainkan
function tayang(ms) {
  masa.forEach(clearTimeout); masa = [];
  video.pause();
  const lepas = (d, fn) => masa.push(setTimeout(fn, d));
  $('tirai').hidden = false;
  $('kapsyen').hidden = false;
  $('kira').hidden = false;
  video.hidden = true;
  video.controls = false;
  $('bunyi').hidden = true;
  $('kira').textContent = '';
  for (let n = Math.ceil(ms / 1000); n > 0; n--) lepas(ms - n * 1000, () => { $('kira').textContent = n; });
  lepas(ms, () => {
    $('kapsyen').hidden = true; $('kira').hidden = true; video.hidden = false;
    video.currentTime = 0; video.muted = false;
    bunyi.duck(true);
    // Pelayar mungkin sekat bunyi automatik: main senyap dan tunjuk butang
    video.play().catch(() => { video.muted = true; $('bunyi').hidden = false; video.play().catch(() => { video.controls = true; }); });
  });
}
video.onended = () => { masa.push(setTimeout(tutup, 2500)); };
$('bunyi').onclick = () => {
  bunyi.buka();
  video.muted = false;
  video.currentTime = 0;
  const p = video.play(); if (p && p.catch) p.catch(() => {});
  $('bunyi').hidden = true;
};
$('tutup').onclick = tutup;
$('ulang').onclick = () => tayang(3000);

/* ---------- Sambutan Tahun Baru 2027 ---------- */
let disambut = false, apiAmbient = null;

function salvoApi() {
  for (let i = 0; i < 10; i++) {
    setTimeout(() => {
      if (!dah2027) return;
      boom(innerWidth * (0.1 + Math.random() * 0.8), innerHeight * (0.12 + Math.random() * 0.45));
    }, i * 240 + Math.random() * 80);
  }
}

function mulaApiAmbient() {
  if (apiAmbient || calm) return;
  apiAmbient = setInterval(() => {
    if (!dah2027 || document.hidden) return;
    boom();
    if (Math.random() < 0.35) setTimeout(() => { if (dah2027 && !document.hidden) boom(); }, 180 + Math.random() * 220);
  }, 2600);
}

function meraikan() {
  if (disambut) return;
  disambut = true;
  tukarAngka('2027', true);
  $('pembuka').textContent = 'mengucapkan';
  $('salam').textContent = 'Selamat Tahun Baru 2027';
  $('salam').classList.add('raikan');
  document.title = 'Selamat Tahun Baru 2027 | TKR ADTEC Kampus Kota Kinabalu';
  $('btn').disabled = false;
  $('btn').textContent = '🎆 Lancarkan bunga api';
  $('notaApi').textContent = '🎉 Selamat Tahun Baru 2027!';
  bunyi.mula();
  if (!calm) { salvoApi(); mulaApiAmbient(); }
}

const tamat = TAMAT;
function tick() {
  const ms = tamat - Date.now();
  const s = Math.max(0, Math.ceil(ms / 1000));
  $('cd').innerHTML = [['Hari', s / 86400 | 0], ['Jam', s / 3600 % 24 | 0], ['Minit', s / 60 % 60 | 0], ['Saat', s % 60]]
    .map(([n, v]) => `<div><b>${String(v).padStart(2, '0')}</b>${n}</div>`).join('');
  if (!dah2027 && ms <= 0) { dah2027 = true; meraikan(); }
  if (!sudah && ms <= 10000) {
    sudah = true;
    if (ms > -60000) tayang(Math.max(ms, 0));
  }
}

/* ---------- Buku ucapan (tanpa daftar) ---------- */
const UCAP_KEY = 'tkr-ucapan-v1';
// Biarkan kosong untuk simpanan localStorage. Isi dengan URL API (GET senarai, POST {nama, ucapan})
// jika mahu ucapan dikongsi merentas semua pelawat.
const UCAP_API = '';
let senarai = [];

function bacaTempatan() {
  try {
    const data = JSON.parse(localStorage.getItem(UCAP_KEY) || '[]');
    return Array.isArray(data) ? data : [];
  } catch (e) { return []; }
}

function simpanTempatan() {
  try { localStorage.setItem(UCAP_KEY, JSON.stringify(senarai.slice(0, 200))); } catch (e) {}
}

function normalisasiUcapan(x) {
  if (!x || typeof x !== 'object') return null;
  const nama = String(x.nama || '').trim().slice(0, 40);
  const ucapan = String(x.ucapan || '').trim().slice(0, 240);
  if (!nama || !ucapan) return null;
  const masa = Number(x.masa) || Date.parse(x.masa) || Date.now();
  return { nama, ucapan, masa };
}

function formatMasa(ts) {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('ms-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
  } catch (e) { return d.toLocaleString(); }
}

function buatUcapan(item) {
  const li = document.createElement('li'); li.className = 'ucapan';
  const av = document.createElement('span'); av.className = 'avatar'; av.setAttribute('aria-hidden', 'true');
  av.textContent = (Array.from(item.nama)[0] || '?').toUpperCase();
  const meta = document.createElement('div'); meta.className = 'meta';
  const n = document.createElement('span'); n.className = 'nama'; n.textContent = item.nama;
  const m = document.createElement('time'); m.className = 'masa';
  const d = new Date(item.masa);
  if (!Number.isNaN(d.getTime())) m.dateTime = d.toISOString();
  m.textContent = formatMasa(item.masa);
  meta.append(n, m);
  const teks = document.createElement('p'); teks.className = 'teks'; teks.textContent = item.ucapan;
  li.append(av, meta, teks);
  return li;
}

function lukisUcapan() {
  const el = $('senaraiUcapan');
  el.textContent = '';
  const tersusun = [...senarai].sort((x, y) => (Number(y.masa) || 0) - (Number(x.masa) || 0));
  if (!tersusun.length) {
    const li = document.createElement('li'); li.className = 'kosong';
    li.textContent = 'Belum ada ucapan. Jadilah orang pertama!';
    el.append(li);
  } else {
    tersusun.forEach(u => el.append(buatUcapan(u)));
  }
  $('bilangan').textContent = tersusun.length ? `${tersusun.length} ucapan` : '';
}

async function muatUcapan() {
  senarai = bacaTempatan().map(normalisasiUcapan).filter(Boolean);
  if (UCAP_API) {
    try {
      const r = await fetch(UCAP_API, { headers: { Accept: 'application/json' } });
      if (r.ok) {
        const data = await r.json();
        const arr = Array.isArray(data) ? data : (Array.isArray(data.ucapan) ? data.ucapan : []);
        const jauh = arr.map(normalisasiUcapan).filter(Boolean);
        if (jauh.length) { senarai = jauh; simpanTempatan(); }
      }
    } catch (e) {}
  }
  lukisUcapan();
}

$('formUcap').addEventListener('submit', async e => {
  e.preventDefault();
  const namaEl = $('nama'), mesejEl = $('mesej'), ralat = $('ralat');
  const nama = namaEl.value.trim().replace(/\s+/g, ' ').slice(0, 40);
  const ucapan = mesejEl.value.trim().slice(0, 240);
  if (!nama) { ralat.textContent = 'Sila masukkan nama.'; ralat.hidden = false; namaEl.focus(); return; }
  if (!ucapan) { ralat.textContent = 'Sila tulis ucapan anda.'; ralat.hidden = false; mesejEl.focus(); return; }
  ralat.hidden = true;
  const btn = e.target.querySelector('button[type="submit"]');
  const asal = btn.textContent;
  btn.disabled = true; btn.textContent = 'Menghantar...';
  const item = { nama, ucapan, masa: Date.now() };
  try {
    if (UCAP_API) {
      const res = await fetch(UCAP_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ nama: item.nama, ucapan: item.ucapan })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      let baru = null;
      try { baru = await res.json(); } catch (e2) {}
      const simpan = normalisasiUcapan(baru ? { ...item, ...baru } : item) || item;
      senarai.unshift(simpan);
    } else {
      senarai.unshift(item);
      senarai = senarai.slice(0, 200);
      simpanTempatan();
    }
    lukisUcapan();
    namaEl.value = nama;
    mesejEl.value = '';
    mesejEl.focus();
  } catch (err) {
    ralat.textContent = 'Ucapan tidak berjaya dihantar. Sila cuba lagi.';
    ralat.hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = asal;
  }
});

['nama', 'mesej'].forEach(id => $(id).addEventListener('input', () => { $('ralat').hidden = true; }));

/* ---------- Permulaan ---------- */
$('leds').innerHTML = Array.from({ length: 16 }, () => `<i style="animation-delay:-${Math.random() * 2}s"></i>`).join('');
angka.onpointermove = e => { mx = e.offsetX; my = e.offsetY; };
angka.onpointerleave = angka.onpointercancel = () => { mx = my = -999; };
angka.onpointerdown = () => dots.forEach(p => { p.vx += (Math.random() - .5) * 30; p.vy += (Math.random() - .5) * 30; });
$('btn').onclick = () => { if (!dah2027) return; for (let i = 0; i < 7; i++) setTimeout(() => boom(), i * 200); };
addEventListener('resize', bina);

muatUcapan();
if (dah2027) meraikan();
tick(); setInterval(tick, 1000);

const mula = () => { bina(); lukis(); };
document.fonts.load('700 100px "Chakra Petch"').then(mula, mula);
