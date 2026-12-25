// Tebeşir Kalesi — görünüm, ses, girdi. Mantık mantik.js içinde (TK).
'use strict';
(function () {
const T = window.TK;
const cv = document.getElementById('c');
let ctx = cv.getContext('2d');                // alçak kameralı ara sahne zemini ayrı tuvale çizer
const W = T.W, H = T.H, F = T.F, CY = T.CY;

// ------------------------------------------------------------------ palet (tek yer)
const PAL = {
  tahta: '#22332f', tahtaKoyu: '#16211e', tahtaAcik: '#2d433c', cerceve: '#5a4330', cerceveKoyu: '#3b2b1f',
  tebesir: '#eeeadf', soluk: '#a9b9b1',
  takim: ['#8fd3ff', '#ff9f8a'],             // mavi, kırmızı (tebeşir tonları)
  takimKoyu: ['#3d6c86', '#8a4a3e'],
  yol: '#f3dc6b',                            // vurgu: yol ve önemli şey
  gulle: '#d6cfbf', kaya: '#7f9389',
};
const FONT = '"Segoe Print", "Comic Sans MS", "Trebuchet MS", sans-serif';
const font = (s, w) => `${w || 'bold'} ${s}px ${FONT}`;

// ------------------------------------------------------------------ ölçek
const kis = (v, a, b) => Math.max(a, Math.min(b, v));
let genis = false;                             // ara sahnede tuval pencereyi doldurur, dik telefonda da
let tam = false, EW = W, EH = H, EK = 1, UB = 1, pay = { u: 0, s: 0, a: 0, l: 0 };   // parmakla oynanırken de doldurur: ölçüler CSS pikseli, UB tablette yazı büyütme, EK tampon oranı, pay çentik ve hareket çubuğu payı
const payOlc = document.createElement('div'); payOlc.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(payOlc);
function fit() {
  tam = Ortak.dok; UB = kis(Math.min(innerWidth, innerHeight) / 560, 1, 1.4); EW = innerWidth / UB; EH = innerHeight / UB; const c = getComputedStyle(payOlc), p = k => (parseFloat(c[k]) || 0) / UB; pay = { u: p('paddingTop'), s: p('paddingRight'), a: p('paddingBottom'), l: p('paddingLeft') };
  if (genis) { const k = W / Math.max(innerWidth, innerHeight); cv.width = Math.round(innerWidth * k); cv.height = Math.round(innerHeight * k); cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; return; }
  if (tam) { EK = Math.min((devicePixelRatio || 1) * UB, 2 * UB, Math.sqrt(1.5e6 / (EW * EH))); const w = Math.round(EW * EK), h = Math.round(EH * EK); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; return; }
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', () => { const dik = EH > EW; fit(); if (tam && dik !== EH > EW) duraklat(); }); fit();

const params = new URLSearchParams(location.search);

// ------------------------------------------------------------------ kayıt
const SAVE_KEY = 'tebesir_v1';
function loadSave() {
  const d = { zorluk: 0, ses: true, muzik: true, oynanan: 0, galibiyet: 0, ilk: true, arena: 3 };   // yeni oyuncu Kolay'da başlar; arena 3 = karışık
  try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); if (j && typeof j === 'object') Object.assign(d, j); } catch (e) { /* bozuk kayıt: varsayılan */ }
  d.zorluk = [0, 1, 2].includes(d.zorluk) ? d.zorluk : 1;
  d.arena = [0, 1, 2, 3].includes(d.arena) ? d.arena : 3;
  d.turnuva = T.Turnuva.ac(d.turnuva); d.kupa = Math.max(0, d.kupa | 0);
  return d;
}
const save = loadSave();
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* özel kip */ } }

// ------------------------------------------------------------------ ses (WebAudio: kayıtlar ve üretilen sesler)
const Audio = (() => {
  let ac = null, master = null, mus = null, noiseBuf = null, lastChalk = 0;
  const askida = () => { if (ac && !document.hidden) (save.ses ? ac.resume() : ac.suspend()).catch(() => { }); };   // ses kapalıyken başka uygulamanın müziği sürer
  function init() {
    if (ac) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = save.ses ? 0.5 : 0; master.connect(Ortak.ses(ac)); if (!save.ses) askida();
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // tebeşir, tuğla ve okul zili kayıtları, bkz. ses/KAYNAK.txt; açılamazsa üretilen sesler çalar
      for (const k of ['tebesir1', 'tebesir2', 'tebesir3', 'tebesir4', 'tebesir5', 'tebesir6', 'tugla1', 'tugla2', 'yikim', 'okulzili']) fetch('ses/' + k + '.ogg').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { kayit[k] = b; }).catch(() => { });
      // müzik: Abstraction (CC0), bkz. muzik/KAYNAK.txt; dosya açılamazsa oyun müziksiz sürer
      mus = ac.createGain(); mus.gain.value = save.muzik ? 0.26 : 0; mus.connect(master);
      fetch('muzik/tahta.ogg').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { const m = ac.createBufferSource(); m.buffer = b; m.loop = true; m.connect(mus); m.start(); window.__muzik = b.duration; }).catch(() => { });
    } catch (e) { ac = null; }
  }
  function apply() { if (master) master.gain.value = save.ses ? 0.5 : 0; if (mus) mus.gain.value = save.muzik ? 0.26 : 0; askida(); }
  const kayit = {};
  function cal(ad, v, hiz) {   // kayıt varsa çalar; yoksa çağıran üretilen sesi kullanır
    const b = ac && kayit[ad]; if (!b) return false; if (!save.ses) return true;   // ses askıdayken efektler birikmesin
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = hiz * (0.93 + Math.random() * 0.14); g.gain.value = v; s.connect(g); g.connect(master); s.start(); return true;
  }
  function noise(dur, f, q, vol, type) {
    if (!ac || !save.ses) return;
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const fl = ac.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
    const g = ac.createGain(); const t = ac.currentTime;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function tone(f0, f1, dur, vol, type) {
    if (!ac || !save.ses) return;
    const o = ac.createOscillator(); o.type = type || 'sine';
    const g = ac.createGain(); const t = ac.currentTime;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  const P = {
    chalk() { if (!ac || ac.currentTime - lastChalk < 0.07) return; lastChalk = ac.currentTime; if (!cal('tebesir' + (1 + (Math.random() * 6 | 0)), 0.32, 1)) noise(0.07, 3200 + Math.random() * 1800, 3, 0.10); },
    swing() { noise(0.12, 900, 0.8, 0.10, 'highpass'); },
    hit() { tone(180, 60, 0.12, 0.35, 'triangle'); noise(0.06, 1500, 1, 0.15); },
    bump() { tone(240, 120, 0.06, 0.12, 'triangle'); },
    kick() { tone(110, 45, 0.18, 0.45, 'sine'); noise(0.05, 600, 1, 0.2); },
    wall() { tone(90, 50, 0.1, 0.18, 'sine'); },
    castle(big) { const k = cal(big ? 'tugla2' : 'tugla1', big ? 0.6 : 0.42, big ? 0.85 : 1.1); noise(big ? 0.45 : 0.18, big ? 380 : 700, 0.7, (big ? 0.45 : 0.22) * (k ? 0.45 : 1), 'lowpass'); tone(big ? 70 : 110, 35, big ? 0.4 : 0.15, big ? 0.4 : 0.2); },
    segdown() { noise(0.9, 260, 0.6, cal('yikim', 0.62, 0.75) ? 0.25 : 0.5, 'lowpass'); tone(60, 28, 0.8, 0.4); },
    ko() { tone(520, 140, 0.35, 0.22, 'square'); },
    respawn() { tone(330, 660, 0.15, 0.1, 'triangle'); },
    spawn() { tone(200, 400, 0.25, 0.12, 'triangle'); },
    dry() { tone(300, 200, 0.08, 0.1, 'square'); },
    beep(hi) { tone(hi ? 880 : 520, hi ? 880 : 520, hi ? 0.35 : 0.12, 0.2, 'triangle'); },
    whistle() { tone(1800, 1500, 0.5, 0.15, 'sine'); },
    special() { [660, 880, 990].forEach((f, i) => setTimeout(() => tone(f, f, 0.12, 0.12, 'triangle'), i * 70)); },
    get() { tone(500, 1100, 0.16, 0.18, 'triangle'); noise(0.12, 3000, 2, 0.12); },
    erase() { noise(0.5, 1800, 0.5, 0.3); noise(0.3, 700, 0.6, 0.2); },
    ignite() { noise(0.5, 1200, 0.5, 0.3, 'highpass'); tone(160, 420, 0.3, 0.16, 'sawtooth'); },
    ui() { tone(700, 900, 0.05, 0.08, 'triangle'); },
    zil() { if (cal('okulzili', 0.5, 1)) return; for (let i = 0; i < 26; i++) setTimeout(() => tone(i % 2 ? 1480 : 1245, i % 2 ? 1470 : 1240, 0.09, 0.07 * (1 - i / 30), 'square'), i * 42); },
    yuru(k) { tone(70, 46, 0.16, 0.22 * (k || 1), 'sine'); },
    huzun() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, f * 0.97, 0.5, 0.16, 'triangle'), i * 260)); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.25, 0.18, 'triangle'), i * 120)); },
  };
  return Object.assign({ init, apply, durum: () => ac ? ac.state : '' }, P);
})();

// ------------------------------------------------------------------ tebeşir çizim yardımcıları
let wob = 0;                                   // titreme karesi (10 fps)
function jit(seed, i) { const x = Math.sin(seed * 12.9898 + i * 78.233 + wob * 37.719) * 43758.5453; return (x - Math.floor(x)) - 0.5; }
// titrek çoklu çizgi: iki geçiş (kalın soluk + ince parlak) tebeşir izi verir
function chalkLine(pts, col, w, seed, close, amp) {
  amp = amp === undefined ? 1.6 : amp;
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const j = (pass + 1) * 7 + i;
      const x = pts[i][0] + jit(seed + pass, j) * amp * 2, y = pts[i][1] + jit(seed + pass + 3, j) * amp * 2;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    if (close) ctx.closePath();
    ctx.strokeStyle = col; ctx.lineWidth = pass ? w * 0.55 : w; ctx.globalAlpha = pass ? 0.95 : 0.45;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function chalkCircle(x, y, r, col, w, seed, n) {
  n = n || Math.max(10, Math.round(r / 2.2));
  const pts = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 + 0.2; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
  chalkLine(pts, col, w, seed, false, 1.1);
}
function chalkRect(x, y, w, h, col, lw, seed) { chalkLine([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], col, lw, seed, true); }
// taralı dolgu (çapraz tebeşir)
function hatch(x, y, w, h, col, gap, seed, alpha) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.globalAlpha = alpha || 0.35;
  ctx.beginPath();
  for (let k = -h; k < w; k += gap) { const o = jit(seed, k) * 3; ctx.moveTo(x + k + o, y + h); ctx.lineTo(x + k + h + o, y); }
  ctx.stroke(); ctx.restore();
}
function text(s, x, y, size, col, align, weight) {
  ctx.font = font(size, weight); ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillText(s, x + 2, y + 2);
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}

// ------------------------------------------------------------------ zemin (bir kez çizilir)
const bg = document.createElement('canvas'); bg.width = W; bg.height = H;
function buildBg() {
  const b = bg.getContext('2d');
  b.fillStyle = PAL.cerceveKoyu; b.fillRect(0, 0, W, H);
  // ahşap çerçeve
  const gr = b.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6b5038'); gr.addColorStop(1, '#4a3626');
  b.fillStyle = gr; b.fillRect(0, 0, W, H);
  b.strokeStyle = 'rgba(0,0,0,0.18)'; b.lineWidth = 1;
  for (let i = 0; i < 60; i++) { b.beginPath(); const y = Math.random() * H; b.moveTo(0, y); b.bezierCurveTo(W * 0.3, y + 6, W * 0.6, y - 6, W, y + 3); b.stroke(); }
  // tahta
  const x0 = 12, y0 = 12, x1 = W - 12, y1 = H - 12;
  const rg = b.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 760);
  rg.addColorStop(0, PAL.tahtaAcik); rg.addColorStop(0.6, PAL.tahta); rg.addColorStop(1, PAL.tahtaKoyu);
  b.fillStyle = rg; b.fillRect(x0, y0, x1 - x0, y1 - y0);
  // silgi izleri
  for (let i = 0; i < 26; i++) {
    b.save(); b.translate(x0 + Math.random() * (x1 - x0), y0 + Math.random() * (y1 - y0)); b.rotate((Math.random() - 0.5) * 0.6);
    b.fillStyle = `rgba(220,230,220,${0.012 + Math.random() * 0.02})`;
    b.beginPath(); b.ellipse(0, 0, 80 + Math.random() * 160, 18 + Math.random() * 30, 0, 0, Math.PI * 2); b.fill(); b.restore();
  }
  // gren
  const id = b.getImageData(x0, y0, x1 - x0, y1 - y0), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 12; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  b.putImageData(id, x0, y0);
  // tahta iç gölge
  b.strokeStyle = 'rgba(0,0,0,0.35)'; b.lineWidth = 6; b.strokeRect(x0 + 3, y0 + 3, x1 - x0 - 6, y1 - y0 - 6);
  // tebeşir kutusu (alt kenar)
  b.fillStyle = '#3a2a1d'; b.fillRect(W / 2 - 120, H - 11, 240, 8);
  b.fillStyle = PAL.tebesir; b.fillRect(W / 2 - 90, H - 14, 26, 6); b.fillStyle = PAL.takim[0]; b.fillRect(W / 2 - 50, H - 14, 22, 6);
  b.fillStyle = PAL.yol; b.fillRect(W / 2 - 14, H - 14, 24, 6); b.fillStyle = PAL.takim[1]; b.fillRect(W / 2 + 24, H - 14, 22, 6);
}
buildBg();
cv.addEventListener('contextrestored', () => setTimeout(buildBg));   // ekran kartı bağlantısı kopunca (telefonda oyun arkada beklerken olabilir) çizilmiş zemin silinir

// ------------------------------------------------------------------ durum
const app = { screen: 'menu', t: 0, game: null, mode: 'tek', sel: 0, paused: false, count: 0, shake: 0, hitstop: 0,
  fx: [], banner: null, hints: [], fps: 60, endT: 0, lastEv: [] };
const MODES = [
  { id: 'tek', ad: 'Tek oyuncu', acik: 'sen + bot takım arkadaşı, 2 bota karşı' },
  { id: 'birlikte', ad: 'Birlikte', acik: 'iki kişi aynı takımda, 2 bota karşı' },
  { id: 'karsi', ad: 'Karşı karşıya', acik: 'iki kişi karşı takımlarda, yanında birer bot' },
  { id: 'turnuva', ad: 'Turnuva', acik: 'sekiz takım, üç tur: kaybeden elenir, her rakibin bir huyu var' },
  { id: 'ogretici', ad: 'Öğretici', acik: '1 dakikada yürü, vur, yol çiz, gülleyi kaleye gönder' },
  { id: 'izle', ad: 'İzle', acik: 'dört bot oynar' },
];
const ARENA_AD = () => save.arena === 3 ? 'Karışık' : T.ARENAS[save.arena].ad;
const MENU = MODES.map(m => ({ id: m.id, label: () => m.ad, desc: m.acik })).concat([
  { id: 'market', label: () => 'Market: ' + save.tebesir + ' tebeşir', desc: 'kalem kutusu, cep ateşi, teneffüs zili, tahta ve yol renkleri, şapkalar · kısayol B' },
  { id: 'zorluk', label: () => 'Zorluk: ' + ['Kolay', 'Normal', 'Zor'][save.zorluk], desc: 'rakip botların tepkisi ve nişanı' },
  { id: 'arena', label: () => 'Arena: ' + ARENA_AD(), desc: 'Kayalık: iki kaya · Geçit: ortada kaya duvarı · Dağınık: yan kayalar · Karışık: her maç başka' },
  { id: 'ses', label: () => 'Ses: ' + (save.ses ? 'Açık' : 'Kapalı'), desc: '' },
  { id: 'muzik', label: () => 'Müzik: ' + (save.muzik ? 'Açık' : 'Kapalı'), desc: '' },
  { id: 'yardim', label: () => 'Nasıl oynanır', desc: '' },
  { id: 'hikaye', label: () => 'Hikâye', desc: 'açılış sahnesini yeniden izle' },
]);

const menuNo = id => MENU.findIndex(m => m.id === id);
const anaKip = () => save.ilk ? 'ogretici' : 'tek', anaAlt = () => save.ilk ? 'önce 1 dakikalık öğretici' : MODES[0].acik;   // "Oyna" ilk açılışta öğreticiyle başlar
app.sel = menuNo(anaKip());
function newGame(mode, seed) {
  app.mode = mode;
  const tr = mode === 'turnuva' ? save.turnuva : null;
  const zor = tr ? tr.beceri(save.zorluk) : save.zorluk;
  const ctrl = { tek: ['oyuncu1', 'bot', 'bot', 'bot'], birlikte: ['oyuncu1', 'oyuncu2', 'bot', 'bot'], turnuva: ['oyuncu1', 'bot', 'bot', 'bot'], karsi: ['oyuncu1', 'bot', 'oyuncu2', 'bot'], izle: ['bot', 'bot', 'bot', 'bot'], ogretici: ['oyuncu1', 'bos', 'bos', 'bos'] }[mode];
  const skill = mode === 'izle' ? [1, 1, 1, 1] : mode === 'karsi' ? [1, 1, 1, 1] : [1, 1, zor, zor];
  const sd = seed || (Math.random() * 1e9) | 0;
  const arena = mode === 'ogretici' ? 0 : tr ? tr.tur : params.has('arena') ? Number(params.get('arena')) : save.arena === 3 ? sd % 3 : save.arena;
  app.game = new T.Game({ seed: sd, ctrl, skill, arena, special: mode !== 'ogretici', ek: donanim(mode) });
  const cepli = mode === 'tek' || mode === 'birlikte' || mode === 'turnuva'; app.cep = { ates: cepli && Market.hazir('ates') ? 1 : 0, zil: cepli && Market.hazir('zil') ? 1 : 0 }; app.odul = null;
  app.rakip = tr ? tr.rakip : null; app.tur = tr ? tr.tur : 0;
  if (tr) T.takimUygula(app.game, tr.rakip);
  app.tut = null;
  if (mode === 'ogretici') {             // kukla rakip ortada durur; saat işlemez
    const d = app.game.heroes[2]; d.x = 820; d.y = T.CY - 60;
    app.tut = { i: 0, t: 0, x: app.game.heroes[0].x, y: app.game.heroes[0].y, dist: 0, done: false };
  }
  app.view = { heroes: app.game.heroes.map(() => ({ trail: [], flash: 0, swingA: 0 })), ballTrail: [] };
  app.fx = []; app.shake = 0; app.hitstop = 0; app.hizliSay = false; app.count = mode === 'izle' ? 0.01 : mode === 'ogretici' ? 1.0 : 3.0; app.paused = false;
  app.screen = 'oyun'; app.endT = 0;
  app.hints = save.ilk && mode !== 'izle' && mode !== 'ogretici' ? [
    { t: 3.5, s: 'Gülleyi karşı kaleye vur: hızlı gülle kaleyi yıkar.' },
    { t: 10, s: 'Yol tuşunu basılı tut: arkanda tebeşir yol kalır.' },
    { t: 17, s: 'Yol herkesi kaydırır: dostu, düşmanı, gülleyi. Çizdiğin yönde daha hızlı.' },
    { t: 24, s: 'Ortada özel tebeşir belirir: sıradaki çizgin duvar ya da ateş olur.' },
  ] : mode === 'tek' && !save.oynanan ? [      // öğreticiden gelen ilk maç: öğreticide olmayanı söyler
    { t: 3.5, s: 'Gülleyi karşı kaleye vur: hızlı gülle kaleyi yıkar.' },
    { t: 14, s: 'Ortada özel tebeşir belirir: sıradaki çizgin duvar ya da ateş olur.' },
  ] : [];
  if (mode !== 'izle') { if (save.ilk) app.sel = menuNo('tek'); save.ilk = false; writeSave(); }
}

// ------------------------------------------------------------------ market: maçtan tebeşir, temiz ve zor galibiyetten yıldız. Donanım yalnız botlara karşı.
let yolRengi = '', sapka = '', tahtaAdi = '';
function donanim(mode) {
  if (mode !== 'tek' && mode !== 'birlikte' && mode !== 'turnuva') return null;
  return { murekkep: Market.sahip('uzun') * 0.12, hiz: Market.sahip('ayakkabi') * 0.04, harc: Market.sahip('harc'), nobetci: Market.hazir('nobetci') ? 1 : 0 };
}
function cepKullan(ad) {
  const g = app.game; if (!app.cep || !app.cep[ad] || app.paused || app.count > 0 || g.state !== 'play') return false;
  if (ad === 'ates' ? g.cepAtes(g.heroes[0]) : g.zilCal()) { app.cep[ad] = 0; handleEvents(); return true; } return false;
}
const emek = g => g.heroes.reduce((t, h, i) => t + (h.team === 0 && g.ctrl[i] !== 'bot' ? h.stats.castleDmg + h.stats.kills * 2 : 0), 0);
const suren = () => !DEV && app.screen === 'oyun' && app.game.state === 'play' && ['tek', 'birlikte', 'turnuva'].includes(app.mode) ? emek(app.game) : 0;
function yaridaYaz() { const y = suren(); if (y || save.yarim) { save.yarim = y; writeSave(); } }   // uygulama arka planda kapatılırsa kazanılan tebeşir sonraki açılışta eklenir
function odulVer(e) {
  if (DEV) return; const g = app.game, kazandi = e.winner === 0, zor = g.skill[2]; let t = emek(g), y = 0;
  if (kazandi) { t += [8, 14, 20][zor]; if (g.castleHp(0) >= g.castleMax(0) * 0.75) y++; if (zor === 2) y++; if (app.mode === 'turnuva') y += app.tur === 2 ? 3 : 1; }
  if (kazandi && save.galibiyet === 1) t = Math.max(t, 40 - save.tebesir);   // ilk galibiyet en ucuz ürüne yeter
  save.tebesir += t; save.toplam += t; save.yildiz += y; app.odul = { t, y };
}
if (!Number.isFinite(save.tebesir)) { save.tebesir = save.toplam = Math.min(400, save.galibiyet * 20 + Math.max(0, save.oynanan - save.galibiyet) * 8) || 0; save.yildiz = Math.min(8, save.kupa * 3 + Math.floor(save.galibiyet / 4)) || 0; }   // eski kayıt: oynanan maçlar sayılır
if (save.yarim > 0) { save.tebesir += save.yarim; save.toplam += save.yarim; } save.yarim = 0;
save.market = Market.kayit(save.market);
const TAHTA0 = { tahta: PAL.tahta, tahtaKoyu: PAL.tahtaKoyu, tahtaAcik: PAL.tahtaAcik };
function gorunumKur() {
  const t = Market.takili('tahta'), y = Market.takili('yol'), s = Market.takili('sapka'); yolRengi = y ? y.boya : ''; sapka = s ? s.id : '';
  if ((t ? t.id : '') !== tahtaAdi) { tahtaAdi = t ? t.id : ''; Object.assign(PAL, TAHTA0, t ? t.pal : null); buildBg(); }
}
const tahtaRenk = p => `radial-gradient(circle,${p.tahtaAcik},${p.tahta} 60%,${p.tahtaKoyu})`;
const TAHTA = { gece: { tahta: '#1f2b45', tahtaKoyu: '#141c30', tahtaAcik: '#2b3b5e' }, kara: { tahta: '#262626', tahtaKoyu: '#171717', tahtaAcik: '#363636' }, bordo: { tahta: '#40222b', tahtaKoyu: '#2a151b', tahtaAcik: '#583039' } };
Market.kur({
  adim: 40, seviyeAd: ['Sınıf', 'Grade'], paralar: [{ id: 'tebesir', ad: ['tebeşir', 'chalk'], renk: '#eeeadf', gorsel: 'market/p-tebesir.webp' }, { id: 'yildiz', ad: ['yıldız', 'stars'], renk: '#f3dc6b', gorsel: 'market/p-yildiz.webp' }],
  renk: { perde: 'rgba(10,16,14,.8)', zemin: '#1b2825', kart: 'rgba(238,234,223,.07)', cizgi: 'rgba(238,234,223,.3)', metin: '#eeeadf', vurgu: '#f3dc6b', vurguYazi: '#22332f', uyari: '#ffb09c' },
  gruplar: [{ id: 'kutu', ad: ['Kalem kutusu', 'Pencil case'], not: ['Kalıcıdır; yalnız botlara karşı çalışır. Karşı karşıya kipinde herkes eşittir.', 'Permanent; only works against bots. Versus mode stays equal.'] }, { id: 'cep', ad: ['Cebindekiler', 'In your pocket'], not: ['Maç başına her birinden en çok bir tane, yalnız botlara karşı.', 'At most one of each per match, only against bots.'] }, { id: 'yol', ad: ['Yol tebeşirleri', 'Road chalks'] }, { id: 'tahta', ad: ['Tahtalar', 'Boards'] }, { id: 'sapka', ad: ['Şapkalar', 'Hats'] }],
  nasil: ['Kaleye verdiğin her hasar 1, her nakavt 2 tebeşir verir; galibiyet 8, 14 ya da 20 ekler. Yıldız: kalenin dörtte üçü ayaktayken kazan (1), Zor rakibi yen (1), turnuvada tur atla (1), kupayı al (3). Tebeşir ve yıldız gerçek para değildir.', 'Each point of castle damage gives 1 chalk, each knockout 2; a win adds 8, 14 or 20. Stars: win with three quarters of your castle standing (1), beat a Hard rival (1), pass a tournament round (1), take the cup (3). Chalk and stars are not real money.'],
  urunler: [
    { id: 'uzun', grup: 'kutu', kd: 'n', tur: 'kademe', ikon: 'firca', ad: ['Uzun tebeşir', 'Long chalk'], acik: ['Her kademe %12 daha uzun yol çizdirir.', 'Draw 12% longer roads per tier.'], fiyat: [{ tebesir: 40 }, { tebesir: 110 }, { tebesir: 220 }], sv: [1, 4, 7] },
    { id: 'ayakkabi', grup: 'kutu', kd: 'n', tur: 'kademe', ikon: 'simsek', ad: ['Spor ayakkabı', 'Gym shoes'], acik: ['Her kademe %4 hızlı koşturur.', 'Run 4% faster per tier.'], fiyat: [{ tebesir: 50 }, { tebesir: 130 }, { tebesir: 250 }], sv: [2, 5, 8] },
    { id: 'harc', grup: 'kutu', kd: 'n', tur: 'kademe', ikon: 'kule', ad: ['Kale harcı', 'Castle mortar'], acik: ['Her kademe burçlarına birer can ekler.', 'Each tier adds one health to every tower.'], fiyat: [{ tebesir: 90 }, { tebesir: 200, yildiz: 2 }], sv: [3, 6] },
    { id: 'ates', grup: 'cep', tur: 'stok', max: 3, ikon: 'alev', ad: ['Cep ateşi', 'Pocket fire'], acik: ['E ya da Ateş düğmesi: sıradaki çizgin ateş olur, geçen gülle 3 fazla vurur.', 'E or the Fire button: your next road burns, a ball crossing it hits 3 harder.'], fiyat: [{ tebesir: 40 }], sv: [2] },
    { id: 'zil', grup: 'cep', kd: 'n', tur: 'stok', max: 2, ikon: 'nota', ad: ['Teneffüs zili', 'Recess bell'], acik: ['Q ya da Zil düğmesi: kırmızı botlar 4 saniye kalakalır.', 'Q or the Bell button: the red bots stand still for 4 seconds.'], fiyat: [{ yildiz: 2 }], sv: [4] },
    { id: 'nobetci', grup: 'cep', kd: 'n', tur: 'stok', max: 2, ikon: 'kalkan', ad: ['Nöbetçi öğrenci', 'Hall monitor'], acik: ['İlk yıkılan burcunu son anda tutar, 4 canla bırakır.', 'Catches your first falling tower and leaves it with 4 health.'], fiyat: [{ yildiz: 3 }], sv: [5] },
    { id: 'yolPembe', grup: 'yol', yer: 'yol', boya: '#ff9fc4', renk: '#ff9fc4', ad: ['Pembe tebeşir', 'Pink chalk'], acik: ['Çizdiğin yol pembe olur.', 'Your roads turn pink.'], fiyat: [{ tebesir: 40 }], sv: [1] },
    { id: 'yolSu', grup: 'yol', kd: 'n', yer: 'yol', boya: '#7fe8d6', renk: '#7fe8d6', ad: ['Su yeşili tebeşir', 'Mint chalk'], acik: ['Tahtada serin durur.', 'Looks cool on the board.'], fiyat: [{ tebesir: 90 }], sv: [3] },
    { id: 'yolGok', grup: 'yol', kd: 'e', yer: 'yol', boya: 'gok', renk: 'linear-gradient(90deg,#ff8f8f,#ffc46b,#f3ee7a,#8fe39a,#86c8ff,#c9a7ff)', ad: ['Gökkuşağı tebeşir', 'Rainbow chalk'], acik: ['Altı renk bir arada, kupayı kaldıranların tebeşiri.', 'Six colours at once, the chalk of cup winners.'], fiyat: [{}], sv: [1], kosul: () => save.kupa > 0 ? null : ['Önce turnuvada kupayı al', 'Win the tournament cup first'] },
    { id: 'gece', grup: 'tahta', yer: 'tahta', pal: TAHTA.gece, renk: tahtaRenk(TAHTA.gece), ad: ['Lacivert tahta', 'Navy board'], acik: ['Akşam dersine kalanlara.', 'For those who stay for evening class.'], fiyat: [{ tebesir: 80 }], sv: [2] },
    { id: 'kara', grup: 'tahta', kd: 'n', yer: 'tahta', pal: TAHTA.kara, renk: tahtaRenk(TAHTA.kara), ad: ['Kara tahta', 'Blackboard'], acik: ['Dedenin okulundaki tahta.', 'The board from your grandfather\'s school.'], fiyat: [{ tebesir: 140 }], sv: [4] },
    { id: 'bordo', grup: 'tahta', kd: 'a', yer: 'tahta', pal: TAHTA.bordo, renk: tahtaRenk(TAHTA.bordo), ad: ['Bordo tahta', 'Burgundy board'], acik: ['Tiyatro sahnesinden kalma.', 'Left over from the school stage.'], fiyat: [{ tebesir: 200, yildiz: 1 }], sv: [6] },
    { id: 'gemi', grup: 'sapka', yer: 'sapka', ikon: 'kitap', ad: ['Kâğıt gemi', 'Paper boat'], acik: ['Defterin son yaprağından.', 'Folded from the last page.'], fiyat: [{ tebesir: 70 }], sv: [2] },
    { id: 'gunes', grup: 'sapka', kd: 'a', yer: 'sapka', ikon: 'gunes', ad: ['Güneş şapkası', 'Sun hat'], acik: ['Sarı kartondan kesilmiş.', 'Cut out of yellow card.'], fiyat: [{ tebesir: 160 }], sv: [5] },
    { id: 'kep', grup: 'sapka', kd: 'a', yer: 'sapka', ikon: 'yildiz', ad: ['Mezuniyet kepi', 'Graduation cap'], acik: ['Sekizinci sınıfı bitirenlere.', 'For those who finish eighth grade.'], fiyat: [{ yildiz: 6 }], sv: [8] },
  ].map(u => ({ ...u, gorsel: 'market/' + u.id + '.webp' })),   // her ürünün oyunun kendi çizimiyle resmi
  kayit: () => save.market, kaydet: writeSave, xp: () => save.toplam, cuzdan: () => ({ tebesir: save.tebesir, yildiz: save.yildiz }), ode: f => { save.tebesir -= f.tebesir || 0; save.yildiz -= f.yildiz || 0; },
  ses: t => { Audio.init(); if (t === 'al') Audio.get(); else Audio.ui(); }, degisti: gorunumKur, acildi: () => { keys.clear(); pressed.clear(); }, kapandi: () => { pressed.clear(); cv.focus({ preventScroll: true }); },
});

// ------------------------------------------------------------------ girdi
const keys = new Set();
const pressed = new Set();
const BIND = {
  1: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], hit: ['KeyF', 'Space'], draw: ['KeyG', 'ShiftLeft'] },
  2: { up: ['ArrowUp', 'KeyI'], down: ['ArrowDown', 'KeyK'], left: ['ArrowLeft', 'KeyJ'], right: ['ArrowRight', 'KeyL'], hit: ['Enter', 'KeyO', 'Numpad0'], draw: ['ShiftRight', 'KeyU', 'NumpadDecimal'] },
};
// tek kişilik modda 1. oyuncu ok tuşlarını da kullanabilir
function anyKey(list) { return list.some(k => keys.has(k)); }
function anyPress(list) { return list.some(k => pressed.has(k)); }
function playerInput(n) {
  const b = BIND[n];
  const solo = app.mode === 'tek' || app.mode === 'turnuva' || app.mode === 'ogretici';
  let mx = (anyKey(b.right) ? 1 : 0) - (anyKey(b.left) ? 1 : 0);
  let my = (anyKey(b.down) ? 1 : 0) - (anyKey(b.up) ? 1 : 0);
  let hit = anyPress(b.hit), draw = anyKey(b.draw);
  if (solo && n === 1) {
    const b2 = BIND[2];
    mx += (anyKey(b2.right) ? 1 : 0) - (anyKey(b2.left) ? 1 : 0);
    my += (anyKey(b2.down) ? 1 : 0) - (anyKey(b2.up) ? 1 : 0);
    hit = hit || anyPress(b2.hit); draw = draw || anyKey(b2.draw);
  }
  const pad = padInput(n - 1);
  if (pad) { if (Math.abs(pad.mx) + Math.abs(pad.my) > 0.25) { mx = pad.mx; my = pad.my; } hit = hit || pad.hit; draw = draw || pad.draw; }
  if (tam && EH > EW) [mx, my] = [-my, mx];      // dik ekranda tahta yan döner: yukarı, kırmızı kaleye doğrudur
  return { mx, my, hit, draw };
}
const padPrev = [{}, {}];
function padInput(i) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const p = pads && pads[i];
  if (!p) return null;
  const a = !!(p.buttons[0] && p.buttons[0].pressed), x = !!(p.buttons[2] && p.buttons[2].pressed);
  const hitNow = a || x;
  const hit = hitNow && !padPrev[i].hit; padPrev[i].hit = hitNow;
  const draw = !!((p.buttons[5] && p.buttons[5].pressed) || (p.buttons[1] && p.buttons[1].pressed) || (p.buttons[7] && p.buttons[7].value > 0.4));
  let mx = p.axes[0] || 0, my = p.axes[1] || 0;
  if (Math.abs(mx) < 0.2) mx = 0; if (Math.abs(my) < 0.2) my = 0;
  return { mx, my, hit, draw };
}
window.addEventListener('keydown', e => {
  Audio.init();
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code); pressed.add(e.code);
  if (uiKey(e.code)) pressed.delete(e.code);   // arayüzün kullandığı tuş oyunda vuruş sayılmaz
});
window.addEventListener('keyup', e => { keys.delete(e.code); });
function duraklat() { keys.clear(); if (app.screen === 'oyun' && app.game && app.game.state === 'play' && app.mode !== 'izle' && !(app.tut && app.tut.done)) app.paused = true; }
function surdur() { app.paused = false; pressed.clear(); app.count = 3; app.hizliSay = true; }   // maça 3-2-1 sayılarak dönülür
function anaMenu() { const y = suren(); save.tebesir += y; save.toplam += y; save.yarim = 0; if (y) writeSave(); app.screen = 'menu'; app.paused = false; Audio.ui(); }
window.addEventListener('blur', duraklat); document.addEventListener('visibilitychange', () => { if (document.hidden) { duraklat(); yaridaYaz(); } }); window.addEventListener('pagehide', yaridaYaz);
cv.addEventListener('mousedown', e => {
  Audio.init(); if (tam) return dokun(e.clientX / UB, e.clientY / UB);
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  uiClick(x, y);
});
cv.addEventListener('mousemove', e => {
  if (tam) return;
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (app.screen === 'menu') { const i = menuHit(x, y); if (i >= 0) app.sel = i; }
});

// ------------------------------------------------------------------ menü düzeni: en üstte tek büyük "Oyna", altında dört sütun sakin düğme
const menuSira = () => { const a = menuNo(anaKip()); return [a, ...MENU.map((m, i) => i).filter(i => i !== a)]; };   // k. kutudaki MENU sırası
const menuKutu = k => k ? { x: 220 + (k - 1) % 4 * 212, y: 354 + ((k - 1) >> 2) * 64, w: 204, h: 56 } : { x: 420, y: 238, w: 440, h: 90 };
function menuHit(x, y) {
  const k = MENU.findIndex((m, j) => { const p = menuKutu(j); return x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h; });
  return k < 0 ? -1 : menuSira()[k];
}
function menuGit(dx, dy) {            // sağ sol: yandaki, yukarı aşağı: bir sıra
  const s = menuSira(), n = s.length, k = s.indexOf(app.sel); Audio.ui();
  app.sel = s[dx ? (k + dx + n) % n : dy > 0 ? (k ? (k + 4 < n ? k + 4 : 0) : 1) : k ? Math.max(0, k - 4) : n - 4];
}
function menuDo(i) {
  const m = MENU[i]; Audio.ui();
  if (m.id === 'turnuva') turnuvaAc();
  else if (m.id === 'market') Market.ac();
  else if (MODES.some(x => x.id === m.id)) basla(m.id);
  else if (m.id === 'zorluk') { save.zorluk = (save.zorluk + 1) % 3; writeSave(); }
  else if (m.id === 'arena') { save.arena = (save.arena + 1) % 4; writeSave(); }
  else if (m.id === 'ses') { save.ses = !save.ses; writeSave(); Audio.apply(); }
  else if (m.id === 'muzik') { save.muzik = !save.muzik; writeSave(); Audio.apply(); }
  else if (m.id === 'yardim') app.screen = 'yardim';
  else if (m.id === 'hikaye') girisSahnesi(() => { });
}
function turnuvaAc() {
  if (!save.turnuva) { save.turnuva = new T.Turnuva((Math.random() * 1e9) | 0); writeSave(); }
  app.screen = 'turnuva';
}
function turnuvaDevam() {              // sıradaki maç; turnuva bittiyse yenisi
  Audio.ui();
  if (save.turnuva.bitti) { save.turnuva = null; turnuvaAc(); }
  else basla('turnuva');
}
// maç bitti: turnuvada berabere kalan maç yeniden oynanır, öbürleri kura tablosuna döner
function sonra() { if (app.mode === 'turnuva' && app.game.winner >= 0) turnuvaAc(); else newGame(app.mode); }
function uiKey(code) {
  if (app.screen === 'menu') {
    if (code === 'ArrowDown' || code === 'KeyS') menuGit(0, 1);
    else if (code === 'ArrowUp' || code === 'KeyW') menuGit(0, -1);
    else if (code === 'ArrowRight' || code === 'KeyD') menuGit(1, 0);
    else if (code === 'ArrowLeft' || code === 'KeyA') menuGit(-1, 0);
    else if (code === 'Enter' || code === 'Space' || code === 'KeyF') menuDo(app.sel);
    else if (code === 'KeyB') Market.ac();
  } else if (app.screen === 'yardim') {
    if (['Escape', 'Enter', 'Space', 'Backspace'].includes(code)) app.screen = 'menu';
  } else if (app.screen === 'turnuva') {
    if (code === 'Escape' || code === 'Backspace') app.screen = 'menu';
    else if (['Enter', 'Space', 'KeyF'].includes(code)) turnuvaDevam();
  } else if (app.screen === 'oyun') {
    const g = app.game;
    if (code === 'Escape' || code === 'KeyP') {
      if (g.state === 'over') { app.screen = 'menu'; return; }
      if (app.mode === 'izle' || (app.tut && app.tut.done)) { app.screen = 'menu'; return; }
      if (app.paused) surdur(); else app.paused = true; Audio.ui(); return true;
    } else if (app.paused && code === 'KeyM') anaMenu();
    else if (app.paused && (code === 'Enter' || code === 'Space')) { surdur(); return true; }
    else if (app.tut && app.tut.done && code === 'Enter') { newGame('tek'); return true; }
    else if (g.state === 'over' && app.endT > 0.8 && (code === 'Enter' || code === 'KeyR')) sonra();
    else if (g.state === 'over' && app.endT > 0.8 && code === 'KeyB' && app.mode !== 'izle') Market.ac();
    else if (code === 'KeyE' || code === 'KeyQ') { if (cepKullan(code === 'KeyE' ? 'ates' : 'zil')) return true; else if (app.mode === 'izle' && !DEV) app.screen = 'menu'; }
    else if (app.mode === 'izle' && !['ShiftLeft', 'ShiftRight'].includes(code) && !DEV) app.screen = 'menu';
  }
}
function uiClick(x, y) {
  if (app.screen === 'menu') { const i = menuHit(x, y); if (i >= 0) { app.sel = i; menuDo(i); } }
  else if (app.screen === 'yardim') app.screen = 'menu';
  else if (app.screen === 'turnuva') {
    if (Math.abs(y - 632) < 26 && Math.abs(x - 520) < 120) turnuvaDevam();
    else if (Math.abs(y - 632) < 26 && Math.abs(x - 760) < 100) app.screen = 'menu';
  }
  else if (app.screen === 'oyun') {
    const g = app.game;
    if (g.state === 'over' && app.endT > 0.8) {
      const i = Math.abs(y - 596) < 24 ? Math.floor((x - 370) / 180) : -1;
      if (i === 0) sonra(); else if (i === 1 && app.mode !== 'izle') Market.ac(); else if (i === 2) app.screen = 'menu';
    } else if (app.paused) surdur();
    else if (app.tut && app.tut.done && app.tut.t > 0.8) newGame('tek');   // bekleme: Vur'a art arda basan maçı yanlışlıkla başlatmasın
    else if (app.mode === 'izle' && !DEV) app.screen = 'menu';
  }
}

// ------------------------------------------------------------------ olaylar -> efekt + ses
function puff(x, y, col, n, sp, life) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * sp;
    app.fx.push({ k: 'toz', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.6 + Math.random() * 0.6), t: 0, col, r: 2 + Math.random() * 3 });
  }
}
function chips(x, y, col, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
    app.fx.push({ k: 'tas', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.7 + Math.random() * 0.5, t: 0, col, r: 3 + Math.random() * 4, rot: Math.random() * 6 });
  }
}
function floatText(x, y, s, col) { app.fx.push({ k: 'yazi', x, y, y0: y, vx: 0, vy: -40, life: 1.1, t: 0, s, col }); }
function banner(s, col, dur) { app.banner = { s, col: col || PAL.tebesir, t: 0, dur: dur || 1.6 }; }
function teamName(t) { return t ? 'KIRMIZI' : 'MAVİ'; }
function handleEvents() {
  const g = app.game;
  for (const e of g.drain()) {
    switch (e.type) {
      case 'chalk': if (Math.random() < 0.5) puff(e.x, e.y, e.id === 0 && yolRengi && yolRengi !== 'gok' && benim() ? yolRengi : PAL.yol, 1, 20, 0.4); Audio.chalk(); break;
      case 'swing': app.view.heroes[e.id].swingA = 1; Audio.swing(); break;
      case 'hurt': app.view.heroes[e.id].flash = 1; puff(e.x, e.y, PAL.tebesir, 8, 90, 0.5); Audio.hit(); app.hitstop = 0.05; app.shake = Math.max(app.shake, 4); break;
      case 'bump': Audio.bump(); break;
      case 'ko': puff(e.x, e.y, PAL.takim[g.heroes[e.id].team], 22, 160, 0.8); Audio.ko(); app.shake = Math.max(app.shake, 7);
        floatText(e.x, e.y - 30, 'nakavt!', PAL.tebesir); break;
      case 'respawn': puff(e.x, e.y, PAL.takim[g.heroes[e.id].team], 10, 60, 0.6); Audio.respawn(); break;
      case 'kick': puff(e.x, e.y, PAL.gulle, 6, 80, 0.4); Audio.kick(); app.hitstop = Math.max(app.hitstop, 0.03); break;
      case 'wall': Audio.wall(); puff(e.x, e.y, PAL.gulle, 3, 40, 0.3); break;
      case 'castlehit': {
        const col = PAL.takim[e.team];
        chips(e.x, e.y, col, e.big ? 14 : 4); puff(e.x, e.y, PAL.tebesir, e.big ? 18 : 5, e.big ? 150 : 70, 0.7);
        Audio.castle(e.big); app.shake = Math.max(app.shake, e.big ? 12 : 3); if (e.big) app.hitstop = 0.08;
        floatText(e.x + (e.team ? -30 : 30), e.y - 20, '-' + e.dmg, e.big ? PAL.yol : PAL.tebesir); break;
      }
      case 'segdown': Audio.segdown(); app.shake = 16; siradaki = () => burcSahnesi(e.team); banner(`${teamName(e.team)} kalesinin burcu yıkıldı!`, PAL.takim[e.team], 1.6); break;
      case 'ballbreak': chips(e.x, e.y, PAL.gulle, 12); break;
      case 'ballspawn': puff(e.x, e.y, PAL.gulle, 14, 70, 0.7); Audio.spawn(); break;
      case 'dry': Audio.dry(); break;
      case 'special': Audio.special(); puff(e.x, e.y, OZEL[e.kind].col, 12, 60, 0.6); break;
      case 'specialget': Audio.get(); puff(e.x, e.y, OZEL[e.kind].col, 16, 110, 0.6); floatText(e.x, e.y - 34, OZEL[e.kind].ad, OZEL[e.kind].col); break;
      case 'erase': Audio.erase(); if (e.n) banner(teamName(g.heroes[e.id].team) + ' rakip yolları sildi', PAL.tebesir, 1.4); break;
      case 'ignite': Audio.ignite(); puff(e.x, e.y, OZEL.ates.col, 14, 120, 0.5); break;
      case 'chalkwall': Audio.wall(); puff(e.x, e.y, PAL.tebesir, 7, 90, 0.4); app.shake = Math.max(app.shake, 3); break;
      case 'nobetci': Market.kullan('nobetci', true); Audio.get(); puff(e.x, e.y, PAL.yol, 24, 140, 0.8); banner('Nöbetçi burcu tuttu!', PAL.yol, 1.6); break;
      case 'cep': Market.kullan('ates', true); Audio.ignite(); puff(e.x, e.y, OZEL.ates.col, 14, 110, 0.6); floatText(e.x, e.y - 34, OZEL.ates.ad, OZEL.ates.col); break;
      case 'zil': Market.kullan('zil', true); Audio.whistle(); banner('TENEFFÜS! Kırmızılar durdu', PAL.yol, 1.8); break;
      case 'overtime': banner('UZATMA: 1 dakika daha, kalesi sağlam olan kazanır', PAL.yol, 2.2); Audio.whistle(); break;
      case 'over': Audio.whistle(); onOver(e); siradaki = () => { if (!kapanis(e.winner, e.why)) setTimeout(() => Audio.win(), 400); }; break;
    }
  }
}
function onOver(e) {
  app.endT = 0;
  if (app.mode === 'izle') return;
  save.oynanan++;
  const mine = app.mode === 'karsi' ? -1 : 0;
  if (mine === 0 && e.winner === 0) save.galibiyet++;
  save.yarim = 0; if (mine === 0) odulVer(e);
  if (app.mode === 'turnuva' && e.winner >= 0) { save.turnuva.sonuc(e.winner === 0); if (save.turnuva.bitti > 0) save.kupa++; }
  writeSave();
}

// ------------------------------------------------------------------ öğretici
const TUT = [
  { s: 'WASD ya da oklarla yürü.', ok: (g, h, t) => t.dist > 220 },
  { s: 'Kırmızı kuklaya yaklaş, F ya da Boşluk ile vur.', ok: (g, h) => h.stats.hits >= 1 },
  { s: 'G ya da Sol Shift basılı tutup yürü: arkanda tebeşir yol kalır.', ok: (g, h) => h.stats.inkUsed >= 220 },
  { s: 'Yolun üstünde, çizdiğin yönde yürü: yol seni hızla taşır.', ok: (g, h) => h.stats.pathTime >= 0.8 },
  { s: 'Ortadaki gülleye vur.', ok: (g, h) => h.stats.ballHits >= 1 },
  { s: 'Gülleyi kırmızı kaleye vur! İpucu: kaleye doğru yol çiz, gülleyi üstünden yolla.', ok: (g, h) => h.stats.castleDmg >= 1 },
];
function stepTutorial(dt) {
  const t = app.tut, g = app.game, h = g.heroes[0];
  g.left = T.MATCH;
  t.dist += T.len(h.x - t.x, h.y - t.y); t.x = h.x; t.y = h.y; t.t += dt;
  if (t.done) return;
  if (TUT[t.i].ok(g, h, t) && t.t > (t.i === 0 || t.i === TUT.length - 1 ? 0.6 : 2)) {   // her adım okunacak kadar durur
    t.i++; t.t = 0; Audio.beep(true);
    if (t.i >= TUT.length) { t.done = true; banner('HAZIRSIN!', PAL.yol, 2.5); }
  }
}
function drawHedef() {                  // öğreticide sıradaki hedefin üstünde zıplayan ok
  const t = app.tut, g = app.game; if (!t || t.done || g.state !== 'play') return;
  const d = g.heroes[2], c = T.castleRect(1);
  const p = t.i === 1 ? (d.dead > 0 ? null : [d.x, d.y, d.r + 24]) : t.i === 4 ? (g.ball && [g.ball.x, g.ball.y, g.ball.r + 14]) : t.i === 5 ? [c.x - 34, c.y + c.h / 2, 0] : null;
  if (!p) return;
  ayakta(p[0], p[1], () => {
    const y = p[1] - p[2] - 6 - Math.abs(Math.sin(app.t * 4)) * 10, k = 13 * dY;
    ctx.fillStyle = PAL.yol; ctx.strokeStyle = PAL.tahtaKoyu; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p[0], y); ctx.lineTo(p[0] - k, y - k * 1.3); ctx.lineTo(p[0] + k, y - k * 1.3); ctx.closePath(); ctx.stroke(); ctx.fill();
  });
}
// tek kişilik kiplerde nakavt olan oyuncuya ne olduğunu ve ne zaman döneceğini söyler
const nakavtYazi = () => { const g = app.game, h = g.heroes[0]; return (app.mode === 'tek' || app.mode === 'turnuva') && g.state === 'play' && !app.paused && h.dead > 0 ? `Nakavt oldun! ${Math.ceil(h.dead)} sn sonra kalende doğarsın.` : ''; };
function drawTutorial() {
  const t = app.tut;
  ctx.fillStyle = 'rgba(15,25,22,0.8)'; ctx.fillRect(170, 78, 940, 64);
  chalkRect(170, 78, 940, 64, PAL.yol, 2, 520);
  if (t.done) {
    text('Öğretici bitti. Enter: tek oyunculu maç  ·  Esc: menü', 640, 110, 20, PAL.yol);
    return;
  }
  text(`Adım ${t.i + 1}/${TUT.length}`, 196, 110, 16, PAL.soluk, 'left');
  text(TUT[t.i].s, 680, 110, TUT[t.i].s.length > 60 ? 17 : 20, PAL.tebesir);
}

// ------------------------------------------------------------------ güncelle
const DEV = params.has('demo') || params.has('sahne') || params.has('ileri');
function stepFx(dt) {
  app.t += dt;
  wob = Math.floor(app.t * 10);
  for (const f of app.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.k === 'tas') { f.vy += 600 * dt; f.vx *= 0.98; f.rot += dt * 8; } else { f.vx *= 0.92; f.vy *= 0.92; } }
  app.fx = app.fx.filter(f => f.t < f.life);
  if (app.fx.length > 400) app.fx.splice(0, app.fx.length - 400);
  if (app.banner) { app.banner.t += dt; if (app.banner.t > app.banner.dur) app.banner = null; }
  app.shake = Math.max(0, app.shake - dt * 30);
}
function update(dt) {
  if (app.screen === 'sahne') return;
  stepFx(dt);
  if (app.screen !== 'oyun') { pressed.clear(); if (app.menuGame && app.menuGame.state === 'play') { app.menuGame.step(dt); app.menuGame.drain(); } return; }
  const g = app.game;
  if (g.state === 'over') { app.endT += dt; pressed.clear(); return; }
  if (app.paused) { pressed.clear(); return; }
  if (app.count > 0) {
    const before = Math.ceil(app.count); app.count -= dt * (app.hizliSay ? 2 : 1); const after = Math.ceil(app.count);
    if (after !== before) { if (after > 0) Audio.beep(false); else { Audio.beep(true); banner('BAŞLA!', PAL.yol, 0.8); } }
    pressed.clear(); return;
  }
  if (app.hitstop > 0) { app.hitstop -= dt; pressed.clear(); return; }
  const inputs = [null, null, null, null];
  g.ctrl.forEach((c, i) => { if (c === 'oyuncu1') inputs[i] = playerInput(1); else if (c === 'oyuncu2') inputs[i] = playerInput(2); });
  pressed.clear();
  g.step(dt, inputs);
  handleEvents();
  if (app.tut) stepTutorial(dt);
  stepIz(g, dt);
  for (const h of app.hints) h.t -= dt;
}
function stepIz(g, dt) {
  g.heroes.forEach((h, i) => {
    const v = app.view.heroes[i];
    v.flash = Math.max(0, v.flash - dt * 4); v.swingA = Math.max(0, v.swingA - dt * 6);
    if (h.onPath && T.len(h.vx, h.vy) > 260 && h.dead <= 0) { v.trail.push({ x: h.x, y: h.y, t: 0 }); if (Math.random() < 0.3) puff(h.x, h.y, PAL.takim[h.team], 1, 30, 0.4); }
    for (const p of v.trail) p.t += dt;
    v.trail = v.trail.filter(p => p.t < 0.35);
  });
  if (g.ball) { app.view.ballTrail.push({ x: g.ball.x, y: g.ball.y, t: 0 }); }
  for (const p of app.view.ballTrail) p.t += dt;
  app.view.ballTrail = app.view.ballTrail.filter(p => p.t < 0.3);
}

// ------------------------------------------------------------------ çizim: oyun
let don = false, dY = 1;                       // don: dik ekranda tahta çeyrek tur döner (mavi kale altta); dY: küçülen tahtada yazı büyütme
function ayakta(x, y, f) { if (!don) return f(); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 2); ctx.translate(-x, -y); f(); ctx.restore(); }
// tahtanın köşelerindeki solgun karalamalar: Kenney, Scribble Dungeons (CC0), bkz. doku/KAYNAK.txt
const karalama = new Image(); karalama.src = 'doku/cizimler.png';
const KARALAMA = [[0, 300, 130, 92, -0.15], [1, 985, 650, 58, 0], [2, 985, 125, 74, 0.1], [3, 300, 650, 66, 0.2], [2, 232, 385, 60, 0.4], [7, 1048, 385, 56, 0], [4, 560, 655, 50, -0.1], [5, 720, 112, 54, 0.15], [6, 865, 290, 46, 0.5], [7, 415, 480, 44, 0.3]];   // [çizim, x, y, boy, açı]
function drawKaralama() {
  if (!karalama.naturalWidth) return;
  ctx.globalAlpha = 0.17;
  for (const [i, x, y, b, a] of KARALAMA) { ctx.save(); ctx.translate(x, y); ctx.rotate(don ? a + Math.PI / 2 : a); ctx.drawImage(karalama, i % 6 * 128, (i / 6 | 0) * 128, 128, 128, -b / 2, -b / 2, b, b); ctx.restore(); }
  ctx.globalAlpha = 1;
}
function drawField() {
  drawKaralama();
  // alan sınırı ve orta çizgi
  chalkRect(F.x0, F.y0, F.x1 - F.x0, F.y1 - F.y0, 'rgba(238,234,223,0.55)', 3, 11);
  ctx.setLineDash([10, 12]);
  chalkLine([[640, F.y0 + 6], [640, F.y1 - 6]], 'rgba(238,234,223,0.25)', 2, 13, false, 0.6);
  ctx.setLineDash([]);
  chalkCircle(640, CY, 70, 'rgba(238,234,223,0.2)', 2, 17);
  const rocks = app.game ? app.game.rocks : T.ROCKS;
  for (let i = 0; i < rocks.length; i++) {
    const k = rocks[i];
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(k.x + 4, k.y + 6, k.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#34493f'; ctx.beginPath(); ctx.arc(k.x, k.y, k.r, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(k.x, k.y, k.r, 0, 7); ctx.clip(); hatch(k.x - k.r, k.y - k.r, k.r * 2, k.r * 2, PAL.kaya, 9, 30 + i, 0.6); ctx.restore();
    chalkCircle(k.x, k.y, k.r, PAL.tebesir, 3, 40 + i);
  }
}
function drawCastle(t) {
  const g = app.game, c = g.castles[t], r = T.castleRect(t);
  const segH = r.h / T.CASTLE.seg, col = PAL.takim[t];
  const sx = c.hit > 0 ? (Math.random() - 0.5) * 6 * c.hit / 0.3 : 0;
  // gölge
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(r.x + 6, r.y + 8, r.w, r.h);
  for (let i = 0; i < T.CASTLE.seg; i++) {
    const y = r.y + i * segH, hp = c.seg[i], k = hp / T.CASTLE.segHp, seed = t * 50 + i * 7;
    if (hp <= 0) {
      // moloz
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(r.x, y, r.w, segH);
      for (let j = 0; j < 7; j++) {
        const px = r.x + 10 + ((j * 37 + i * 13) % (r.w - 20)), py = y + 12 + ((j * 23 + i * 11) % (segH - 22));
        chalkLine([[px - 7, py + 4], [px, py - 5], [px + 8, py + 3]], 'rgba(238,234,223,0.45)', 2, seed + j);
      }
      continue;
    }
    ctx.fillStyle = PAL.takimKoyu[t]; ctx.globalAlpha = 0.55; ctx.fillRect(r.x + sx, y + 2, r.w, segH - 4); ctx.globalAlpha = 1;
    hatch(r.x + sx, y + 2, r.w, segH - 4, col, 11, seed, 0.28);
    chalkRect(r.x + sx + 1, y + 3, r.w - 2, segH - 6, col, 3, seed);
    // mazgallar (düşmana bakan yüzde)
    const fx = t ? r.x + sx - 10 : r.x + sx + r.w;
    for (let m = 0; m < 3; m++) chalkRect(fx, y + 8 + m * (segH - 16) / 3, 10, (segH - 16) / 3 - 6, col, 2, seed + m + 3);
    // çatlaklar (can azaldıkça)
    const cracks = Math.round((1 - k) * 4);
    for (let j = 0; j < cracks; j++) {
      const cx = r.x + sx + 14 + ((j * 29 + i * 17) % (r.w - 28)), cy = y + 10 + ((j * 19) % (segH - 20));
      chalkLine([[cx, cy], [cx + 6, cy + 8], [cx + 1, cy + 15], [cx + 9, cy + 24]], PAL.tebesir, 2, seed + 20 + j, false, 0.8);
    }
  }
  // bayrak
  const fxp = r.x + r.w / 2, fy = r.y - 6;
  const wave = Math.sin(app.t * 5 + t) * 4;
  ayakta(fxp, fy, () => {
    chalkLine([[fxp, fy], [fxp, fy - 34]], PAL.tebesir, 3, t * 9 + 1);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(fxp, fy - 34); ctx.lineTo(fxp + (t || don ? -28 : 28), fy - 27 + wave); ctx.lineTo(fxp, fy - 20); ctx.fill();
  });
}
const OZEL = { duvar: { ad: 'DUVAR TEBEŞİRİ', col: '#eeeadf' }, ates: { ad: 'ATEŞ TEBEŞİRİ', col: '#ff8a4a' }, silgi: { ad: 'SİLGİ', col: '#c9a7e8' } };
function drawSpecial() {
  const s = app.game.special; if (!s) return;
  const c = OZEL[s.kind].col, y = s.y + Math.sin(app.t * 3) * 3, r = T.SPECIAL.r;
  ctx.fillStyle = 'rgba(15,25,22,0.55)'; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 7); ctx.fill();
  chalkCircle(s.x, s.y, r + Math.sin(app.t * 5) * 2, c, 3, 61);
  ayakta(s.x, y, () => ozelSimge(s.kind, s.x, y, 1));
}
function ozelSimge(kind, x, y, k) {
  const c = OZEL[kind].col;
  if (kind === 'duvar') { chalkRect(x - 13 * k, y - 9 * k, 26 * k, 18 * k, c, 2.5, 62); chalkLine([[x - 13 * k, y], [x + 13 * k, y]], c, 2, 63); chalkLine([[x, y - 9 * k], [x, y]], c, 2, 64); chalkLine([[x + 6 * k, y], [x + 6 * k, y + 9 * k]], c, 2, 65); }
  else if (kind === 'ates') chalkLine([[x, y + 12 * k], [x - 10 * k, y + 5 * k], [x - 7 * k, y - 5 * k], [x - 2 * k, y - 1 * k], [x + 2 * k, y - 14 * k], [x + 10 * k, y + 2 * k], [x + 7 * k, y + 10 * k]], c, 3, 66, true, 1);
  else { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.4); chalkRect(-13 * k, -7 * k, 26 * k, 14 * k, c, 2.5, 67); hatch(-13 * k, -7 * k, 12 * k, 14 * k, c, 5, 68, 0.7); ctx.restore(); }
}
// tebeşir duvarı: kalın gövde, tuğla çentikleri, çizen takımın renginde kenar
function drawWall(p) {
  const left = T.SPECIAL.wallLife - p.age, a = p.live ? 1 : Math.max(0, Math.min(1, left / 1.5)) * (left < 2.5 ? 0.65 + 0.35 * Math.sin(app.t * 18) : 1), pts = p.pts.map(q => [q.x, q.y]);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [w, c, al] of [[T.SPECIAL.wallW * 2 + 6, PAL.takim[p.team], 0.9], [T.SPECIAL.wallW * 2, PAL.takimKoyu[p.team], 1]]) { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.globalAlpha = al * a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
  ctx.globalAlpha = 0.9 * a; ctx.strokeStyle = PAL.tebesir; ctx.lineWidth = 2;
  for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], l = Math.sqrt(dx * dx + dy * dy) || 1, k = T.SPECIAL.wallW; ctx.beginPath(); ctx.moveTo(pts[i][0] - dy / l * k, pts[i][1] + dx / l * k); ctx.lineTo(pts[i][0] + dy / l * k, pts[i][1] - dx / l * k); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function drawPaths() {
  const g = app.game;
  for (const p of g.paths) {
    const fade = p.live ? 1 : Math.min(1, (T.PATH.life - p.age) / 2.5);
    const blink = !p.live && p.age > T.PATH.life - 2.5 ? (0.6 + 0.4 * Math.sin(app.t * 18)) : 1;
    const a = Math.max(0, fade) * blink;
    if (p.pts.length < 2) continue;
    if (p.kind === 'duvar') { drawWall(p); continue; }
    const yc = p.kind === 'ates' ? OZEL.ates.col : p.owner === 0 && yolRengi && benim() ? yolBoya(p) : PAL.yol;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // geniş yarı saydam şerit (etki alanı)
    ctx.beginPath(); p.pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
    ctx.strokeStyle = yc; ctx.globalAlpha = 0.13 * a; ctx.lineWidth = T.PATH.w * 2; ctx.stroke();
    // kenarlar: çizen takımın renginde ince noktalı iki çizgi
    ctx.globalAlpha = 0.8 * a; ctx.lineWidth = 2.5; ctx.strokeStyle = PAL.takim[p.team]; ctx.lineCap = 'butt';
    ctx.setLineDash([3, 9]);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i < p.pts.length; i++) {
        const q0 = p.pts[Math.max(0, i - 1)], q1 = p.pts[Math.min(p.pts.length - 1, i + 1)];
        const dx = q1.x - q0.x, dy = q1.y - q0.y, l = Math.sqrt(dx * dx + dy * dy) || 1;
        const x = p.pts[i].x - dy / l * T.PATH.w * side, y = p.pts[i].y + dx / l * T.PATH.w * side;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]); ctx.lineCap = 'round';
    // orta tebeşir çizgisi
    ctx.globalAlpha = a;
    chalkLine(p.pts.map(q => [q.x, q.y]), yc, 3.5, p.owner * 31 + p.pts.length % 3, false, 0.9);
    // yön okları (çizildiği yön: güçlü itme)
    ctx.globalAlpha = 0.85 * a; ctx.strokeStyle = yc; ctx.lineWidth = 3;
    const step = 4, off = Math.floor(app.t * 6) % step;
    for (let i = 1 + off; i < p.pts.length - 1; i += step) {
      const q0 = p.pts[i - 1], q1 = p.pts[i];
      const an = Math.atan2(q1.y - q0.y, q1.x - q0.x), cx = q1.x, cy = q1.y;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(an - 0.6) * 9, cy - Math.sin(an - 0.6) * 9); ctx.lineTo(cx, cy);
      ctx.lineTo(cx - Math.cos(an + 0.6) * 9, cy - Math.sin(an + 0.6) * 9); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
function drawBall() {
  const b = app.game.ball;
  for (const p of app.view.ballTrail) { ctx.globalAlpha = 0.25 * (1 - p.t / 0.3); ctx.fillStyle = PAL.gulle; ctx.beginPath(); ctx.arc(p.x, p.y, T.BALL.r * (1 - p.t), 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (!b) {
    const g = app.game;
    if (g.ballT < 1.2) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(app.t * 20); chalkCircle(640, CY, T.BALL.r + 6, PAL.gulle, 2, 77); ctx.globalAlpha = 1; }
    return;
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(b.x + 5, b.y + 8, b.r, b.r * 0.8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#4d5a54'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.spin);
  ctx.strokeStyle = PAL.gulle; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.8;
  ctx.beginPath(); ctx.moveTo(-b.r * 0.6, -4); ctx.lineTo(b.r * 0.6, -4); ctx.moveTo(-b.r * 0.4, 6); ctx.lineTo(b.r * 0.5, 6); ctx.stroke();
  ctx.restore(); ctx.globalAlpha = 1;
  if (b.hot > 0) { ctx.globalAlpha = Math.min(1, b.hot) * 0.5; ctx.fillStyle = OZEL.ates.col; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 9 + Math.sin(app.t * 30) * 3, 0, 7); ctx.fill(); ctx.globalAlpha = 1; chalkCircle(b.x, b.y, b.r + 5, OZEL.ates.col, 4, 90); }
  chalkCircle(b.x, b.y, b.r, b.last >= 0 ? PAL.takim[b.last] : PAL.gulle, 3.5, 88);
  const v = T.len(b.vx, b.vy);
  if (v > T.BALL.minDmgV) { ctx.globalAlpha = Math.min(1, (v - T.BALL.minDmgV) / 200); chalkCircle(b.x, b.y, b.r + 7, PAL.yol, 2, 89); ctx.globalAlpha = 1; }
}
const TAGS = { oyuncu1: '1P', oyuncu2: '2P', bot: '' };
function drawHero(h, i) {
  const v = app.view.heroes[i], col = PAL.takim[h.team];
  for (const p of v.trail) { ctx.globalAlpha = 0.35 * (1 - p.t / 0.35); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, h.r * 0.8, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (h.dead > 0) {
    const r = T.castleRect(h.team);
    const x = h.team ? r.x - 46 : r.x + r.w + 46, y = CY + (h.role === 'hucum' ? -60 : 60);
    ctx.globalAlpha = 0.5; chalkCircle(x, y, h.r, col, 2, 100 + i); ctx.globalAlpha = 1;
    ayakta(x, y, () => text(Math.ceil(h.dead) + '', x, y, 16 * dY, col));
    return;
  }
  const bak = h.face; if (don) h.face -= Math.PI / 2; ayakta(h.x, h.y, () => govde(h, i, v, col)); h.face = bak;
}
function govde(h, i, v, col) {
  const blink = h.inv > 0 && Math.floor(app.t * 16) % 2 === 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(h.x + 4, h.y + 7, h.r, h.r * 0.75, 0, 0, 7); ctx.fill();
  ctx.fillStyle = v.flash > 0 ? PAL.tebesir : PAL.takimKoyu[h.team];
  ctx.globalAlpha = blink ? 0.4 : 1;
  ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, 7); ctx.fill();
  chalkCircle(h.x, h.y, h.r, col, 3.5, 120 + i * 3);
  // yön: tebeşir çubuğu / tokmak
  const fx = Math.cos(h.face), fy = Math.sin(h.face);
  chalkLine([[h.x + fx * (h.r - 2), h.y + fy * (h.r - 2)], [h.x + fx * (h.r + 13), h.y + fy * (h.r + 13)]], PAL.tebesir, 5, 130 + i, false, 0.5);
  if (i === 0 && sapka && benim()) drawSapka(h);
  ctx.globalAlpha = 1;
  if (h.team === 1 && app.game.zil > 0) for (let q = 0; q < 3; q++) { const a = app.t * 4 + q * 2.1; chalkCircle(h.x + Math.cos(a) * 16, h.y - h.r - 20 + Math.sin(a) * 5, 2.5, PAL.yol, 2, 150 + q, 6); }
  // vuruş yayı
  if (v.swingA > 0) {
    ctx.globalAlpha = v.swingA; ctx.strokeStyle = PAL.tebesir; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(h.x, h.y, T.HERO.hitRange + 6, h.face - T.HERO.hitArc, h.face + T.HERO.hitArc); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // can noktaları
  for (let k = 0; k < T.HERO.hp; k++) {
    ctx.fillStyle = k < h.hp ? col : 'rgba(238,234,223,0.18)';
    ctx.beginPath(); ctx.arc(h.x + (k - 1) * 10 * dY, h.y - h.r - 7 - 3 * dY, 3.2 * dY, 0, 7); ctx.fill();
  }
  // tebeşir (yol) yayı
  const ink = h.ink / h.inkMax;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(h.x, h.y, h.r + 7, Math.PI * 0.6, Math.PI * 2.4); ctx.stroke();
  ctx.strokeStyle = h.dry ? '#c46' : PAL.yol; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(h.x, h.y, h.r + 7, Math.PI * 0.6, Math.PI * (0.6 + 1.8 * ink)); ctx.stroke();
  if (h.kind) ozelSimge(h.kind, h.x + h.r + 14, h.y - h.r - 14, 0.75);       // elindeki özel tebeşir
  const tag = tam && !i && app.game.ctrl[0] === 'oyuncu1' ? 'SEN' : TAGS[app.game.ctrl[i]];
  if (tag) text(tag, h.x, h.y + h.r + 12 + 8 * dY, 14 * dY, col);
}
// şapkalar tepeden görünür: başın üstüne, bakış yönüne göre çizilir
function drawSapka(h) {
  ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.face + Math.PI / 2);
  if (sapka === 'kep') { ctx.rotate(Math.PI / 4); ctx.fillStyle = '#1b2130'; ctx.fillRect(-11, -11, 22, 22); chalkRect(-11, -11, 22, 22, PAL.tebesir, 2, 160); ctx.rotate(-Math.PI / 4); chalkLine([[0, 0], [9, 5], [11, 15]], PAL.yol, 2.5, 161); }
  else if (sapka === 'gemi') { ctx.fillStyle = PAL.tebesir; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(9, 0); ctx.lineTo(0, 15); ctx.lineTo(-9, 0); ctx.fill(); chalkLine([[0, -15], [0, 15]], PAL.takimKoyu[0], 2, 162); }
  else { ctx.fillStyle = PAL.yol; ctx.beginPath(); for (let q = 0; q < 16; q++) { const a = q / 16 * 6.283, R = q % 2 ? 7 : 14; ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); } ctx.fill(); ctx.fillStyle = PAL.takimKoyu[0]; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill(); }
  ctx.restore();
}
const benim = () => app.screen === 'sahne' || (app.game && app.game.ctrl[0] === 'oyuncu1');   // görünüm yalnız 1. oyuncunun; menüdeki botlara takılmaz
function yolBoya(p) {
  if (yolRengi !== 'gok') return yolRengi;
  const a = p.pts[0], b = p.pts[p.pts.length - 1], g = ctx.createLinearGradient(a.x, a.y, b.x + 1, b.y + 1); ['#ff8f8f', '#ffc46b', '#f3ee7a', '#8fe39a', '#86c8ff', '#c9a7ff'].forEach((c, i) => g.addColorStop(i / 5, c)); return g;
}
function drawFx() {
  for (const f of app.fx) {
    const k = 1 - f.t / f.life;
    if (f.k === 'toz') { ctx.globalAlpha = 0.6 * k; ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.5 - k * 0.5), 0, 7); ctx.fill(); }
    else if (f.k === 'tas') { ctx.globalAlpha = k; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillStyle = f.col; ctx.fillRect(-f.r / 2, -f.r / 2, f.r, f.r * 0.7); ctx.restore(); }
    else if (f.k === 'yazi') { ctx.globalAlpha = Math.min(1, k * 2); ayakta(f.x, f.y0, () => text(f.s, f.x, f.y, 20 * dY, f.col)); }
  }
  ctx.globalAlpha = 1;
}
function hpBar(x, y, w, t, align) {
  const g = app.game, k = g.castleHp(t) / g.castleMax(t), col = PAL.takim[t];
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x, y, w, 16);
  const fw = w * k;
  ctx.fillStyle = col; ctx.globalAlpha = 0.85;
  if (align === 'right') ctx.fillRect(x + w - fw, y, fw, 16); else ctx.fillRect(x, y, fw, 16);
  ctx.globalAlpha = 1;
  // burç ayraçları
  for (let i = 1; i < T.CASTLE.seg; i++) { ctx.fillStyle = PAL.tahta; ctx.fillRect(x + w * i / T.CASTLE.seg - 1, y, 3, 16); }
  chalkRect(x, y, w, 16, col, 2, 200 + t);
}
// maç sürerken sıradaki rakip, bittikten sonra oynanan rakip
function rakipAdi() { return app.rakip ? app.rakip.ad : ''; }
function drawHud() {
  const g = app.game;
  text('MAVİ', 40, 38, 24, PAL.takim[0], 'left');
  hpBar(130, 30, 300, 0);
  text('KIRMIZI', W - 40, 38, 24, PAL.takim[1], 'right');
  hpBar(W - 470, 30, 300, 1, 'right');
  if (app.mode === 'turnuva') text(rakipAdi(), W - 40, 64, 16, PAL.takim[1], 'right');
  const s = Math.max(0, Math.ceil(g.left));
  const mm = Math.floor(s / 60), ss = String(s % 60).padStart(2, '0');
  if (app.tut) { text('ÖĞRETİCİ', 640, 34, 26, PAL.yol); return; }
  text(`${mm}:${ss}`, 640, 34, 34, g.left < 20 ? PAL.yol : PAL.tebesir);
  if (g.overtime) text('UZATMA', 640, 60, 14, PAL.yol);
  if (app.cep && g.state === 'play' && (app.cep.ates || app.cep.zil)) text([app.cep.ates ? 'E: cep ateşi' : '', app.cep.zil ? 'Q: teneffüs zili' : ''].filter(Boolean).join(' · '), 130, 60, 14, PAL.yol, 'left');
}
function drawControlsHint() {
  const m = app.mode;
  if (m === 'izle') { text('İzleme: dört bot oynuyor · herhangi bir tuş: menü', 640, H - 30, 15, PAL.soluk); return; }
  if (app.game.time > 12 && !app.paused) return;
  const p1 = '1P: WASD · vur F/Boşluk · yol G/Sol Shift (basılı)';
  const p2 = '2P: Oklar/IJKL · vur Enter/O · yol Sağ Shift/U';
  if (m === 'ogretici') return;
  if (m === 'tek' || m === 'turnuva') text('WASD/Oklar · vur F/Boşluk/Enter · yol G/Shift (basılı tut)', 640, H - 30, 15, PAL.soluk);
  else { text(p1, 330, H - 30, 14, PAL.takim[0]); text(p2, 950, H - 30, 14, m === 'karsi' ? PAL.takim[1] : PAL.takim[0]); }
}
function drawWorld() {
  drawField();
  drawPaths();
  drawSpecial();
  drawCastle(0); drawCastle(1);
  drawBall();
  app.game.heroes.forEach(drawHero);
  drawHedef();
  drawFx();
}
function drawGame() {
  const g = app.game;
  ctx.save();
  if (app.shake > 0) ctx.translate((Math.random() - 0.5) * app.shake, (Math.random() - 0.5) * app.shake);
  drawWorld();
  ctx.restore();
  drawHud();
  drawControlsHint();
  // ipuçları
  if (app.tut && g.state === 'play') drawTutorial();
  const nk = nakavtYazi(), h = nk ? { t: -1, s: nk } : app.hints.find(x => x.t <= 0 && x.t > -6);
  if (h && g.state === 'play') {
    const a = Math.min(1, -h.t * 3, (6 + h.t) * 2);
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(15,25,22,0.75)'; ctx.fillRect(240, 82, 800, 40); ctx.globalAlpha = 1;
    ctx.globalAlpha = a; text(h.s, 640, 102, 18, PAL.yol); ctx.globalAlpha = 1;
  }
  if (app.banner) {
    const b = app.banner, a = Math.min(1, b.t * 6, (b.dur - b.t) * 3);
    ctx.globalAlpha = a; text(b.s, 640, 180, 34, b.col); ctx.globalAlpha = 1;
  }
  if (app.count > 0) text(Math.ceil(app.count) + '', 640, CY, 120, PAL.tebesir);
  if (app.paused) drawPause();
  if (g.state === 'over') drawEnd();
}
function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(14,22,20,0.86)'; ctx.fillRect(x, y, w, h);
  chalkRect(x, y, w, h, PAL.tebesir, 3, 300);
}
function drawPause() {
  panel(440, 250, 400, 220);
  text('DURAKLATILDI', 640, 300, 36, PAL.tebesir);
  text('Enter / Boşluk: devam', 640, 360, 20, PAL.soluk);
  text('M: ana menü', 640, 395, 20, PAL.soluk);
}
function drawEnd() {
  const g = app.game, k = Math.min(1, app.endT * 3);
  ctx.globalAlpha = k;
  panel(300, 150, 680, 480);
  const w = g.winner;
  let title = w < 0 ? 'BERABERE' : `${teamName(w)} KAZANDI`;
  if (app.mode === 'tek' || app.mode === 'birlikte') title = w < 0 ? 'BERABERE' : w === 0 ? 'KALE SENİN!' : g.why === 'sure' ? 'KAYBETTİN' : 'KALEN YIKILDI';
  if (app.mode === 'turnuva') title = w < 0 ? 'BERABERE' : w ? 'ELENDİN' : app.tur === 2 ? 'KUPA SENİN!' : 'TUR ATLADIN';
  text(title, 640, 200, 46, w < 0 ? PAL.tebesir : PAL.takim[w]);
  const why = { yikim: 'kale yerle bir oldu', sure: 'süre bitti: kalesi daha sağlam olan kazandı', berabere: 'iki kale de aynı durumda' }[g.why];
  text(why, 640, 245, 18, PAL.soluk);
  // istatistik tablosu
  const cols = [380, 520, 620, 720, 840];
  ['', 'kale hasarı', 'gülle', 'nakavt', 'yol (m)'].forEach((s, i) => text(s, cols[i] + (i ? 0 : 40), 292, 15, PAL.soluk));
  g.heroes.forEach((h, i) => {
    const y = 330 + i * 40, c = g.ctrl[i];
    const ad = c === 'oyuncu1' ? '1. oyuncu' : c === 'oyuncu2' ? '2. oyuncu' : 'bot';
    text(ad, cols[0] + 40, y, 18, PAL.takim[h.team]);
    text(String(h.stats.castleDmg), cols[1], y, 20, PAL.tebesir);
    text(String(h.stats.ballHits), cols[2], y, 20, PAL.tebesir);
    text(String(h.stats.kills), cols[3], y, 20, PAL.tebesir);
    text((h.stats.inkUsed / 100).toFixed(1), cols[4], y, 20, PAL.tebesir);
  });
  text(`Kaleler: MAVİ ${g.castleHp(0)} · KIRMIZI ${g.castleHp(1)}   ·   süre ${Math.floor(g.time / 60)}:${String(Math.floor(g.time % 60)).padStart(2, '0')}`, 640, 512, 16, PAL.soluk);
  if (app.mode !== 'izle' && app.mode !== 'karsi') text(`Toplam: ${save.galibiyet} galibiyet / ${save.oynanan} maç`, 640, 545, 15, PAL.soluk);
  if (app.odul) text(`+${app.odul.t} tebeşir` + (app.odul.y ? ` · +${app.odul.y} yıldız` : ''), 640, 482, 19, PAL.yol);
  [[app.mode === 'turnuva' && w >= 0 ? 'Tablo (Enter)' : 'Rövanş (Enter)', PAL.yol], [app.mode === 'izle' ? '' : 'Market (B)', PAL.tebesir], ['Menü (Esc)', PAL.tebesir]].forEach(([yazi, renk], i) => { if (!yazi) return; chalkRect(374 + i * 180, 576, 172, 40, renk, 2.5, 310 + i); text(yazi, 460 + i * 180, 596, 17, renk); });
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ çizim: menü ve yardım
function drawTitle(y, size) {
  const s = 'TEBEŞİR KALESİ';
  ctx.font = font(size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillText(s, 644, y + 5);
  ctx.fillStyle = PAL.tebesir; ctx.globalAlpha = 0.5; ctx.fillText(s, 640 + jit(1, 1) * 2, y + jit(2, 2) * 2);
  ctx.globalAlpha = 1; ctx.fillText(s, 640, y);
  // altı yol çizgisi
  const pts = []; for (let i = 0; i <= 24; i++) pts.push([360 + i * 23.3, y + size * 0.62 + Math.sin(i * 0.5) * 6]);
  chalkLine(pts, PAL.yol, 4, 5);
}
function menuMaci(ciz) {
  // arkada sessiz bir demo maç
  if (!app.menuGame || app.menuGame.state !== 'play') {
    app.menuGame = new T.Game({ seed: (Math.random() * 1e6) | 0, ctrl: ['bot', 'bot', 'bot', 'bot'], skill: [1, 1, 1, 1], arena: (Math.random() * 3) | 0 });
    app.menuView = null;
  }
  const real = app.game, realView = app.view;
  app.game = app.menuGame;
  if (!app.menuView) app.menuView = { heroes: app.menuGame.heroes.map(() => ({ trail: [], flash: 0, swingA: 0 })), ballTrail: [] };
  app.view = app.menuView; ciz();
  app.game = real; app.view = realView;
}
function drawMenuScene() {
  menuMaci(() => { drawField(); drawPaths(); drawCastle(0); drawCastle(1); drawBall(); app.menuGame.heroes.forEach(drawHero); });
  ctx.fillStyle = 'rgba(16,26,23,0.72)'; ctx.fillRect(0, 0, W, H);
}
function drawMenu() {
  drawMenuScene(); kutular = [];
  drawTitle(118, 74);
  text('Yolu sen çiz, kaleyi sen yık. Ama yol herkesi kaydırır.', 640, 200, 20, PAL.soluk);
  menuSira().forEach((i, k) => { const p = menuKutu(k); if (k) dugme(MENU[i].label(), p.x, p.y, p.w, p.h, null, false, i === app.sel, 1.2); else oynaDugme(p.x, p.y, p.w, p.h, anaAlt(), null, i === app.sel); });
  const d = MENU[app.sel].desc;
  if (d && app.sel !== menuNo(anaKip())) text(d, 640, 568, 17, PAL.soluk);
  text('Ok tuşları + Enter ya da fare · tek klavyede iki kişi', 640, H - 32, 15, PAL.soluk);
}
// kura tablosu: soldan sağa çeyrek, yarı, final ve kupa
function drawTurnuva() {
  const t = save.turnuva, X = [90, 390, 690, 960], GW = [230, 230, 220, 230];
  drawMenuScene();
  ctx.fillStyle = 'rgba(16,26,23,0.6)'; ctx.fillRect(0, 0, W, H);
  text('TURNUVA', 640, 58, 44, PAL.tebesir);
  text(t.bitti > 0 ? 'Kupa senin!' : t.bitti < 0 ? 'Elendin. Yeni turnuvada kura yeniden çekilir.' : 'Her tur rakip biraz daha iyi oynar', 640, 100, 18, PAL.soluk);
  const yer = (tur, i) => 150 + (i + 0.5) * (400 / (8 >> tur));
  for (let tur = 0; tur < 4; tur++) {
    text(tur < 3 ? T.TURLAR[tur] : 'Kupa', X[tur] + GW[tur] / 2, 134, 17, PAL.yol);
    const liste = t.turlar[tur];
    for (let i = 0; i < 8 >> tur; i++) {
      const y = yer(tur, i), n = liste ? liste[i] : -1, sonraki = t.turlar[tur + 1];
      const elendi = liste && sonraki && !sonraki.includes(n), sirada = !t.bitti && tur === t.tur && i < 2;
      const col = n < 0 ? PAL.takimKoyu[0] : elendi ? PAL.kaya : n === 0 ? PAL.takim[0] : sirada ? PAL.takim[1] : PAL.tebesir;
      ctx.globalAlpha = n < 0 ? 0.45 : elendi ? 0.6 : 1;
      chalkRect(X[tur], y - 17, GW[tur], 34, col, sirada ? 3 : 1.8, 500 + tur * 10 + i);
      if (n >= 0) text(T.TAKIMLAR[n].ad, X[tur] + GW[tur] / 2, y, 18, col);
      if (elendi) chalkLine([[X[tur] + 30, y + 1], [X[tur] + GW[tur] - 30, y - 1]], PAL.kaya, 2, 560 + tur * 10 + i);
      if (tur < 3) { const x0 = X[tur] + GW[tur], y2 = yer(tur + 1, i >> 1); chalkLine([[x0 + 4, y], [x0 + 32, y], [x0 + 32, y2], [X[tur + 1] - 4, y2]], PAL.kaya, 1.6, 600 + tur * 10 + i); }
      ctx.globalAlpha = 1;
    }
  }
  if (!t.bitti) {
    text(T.TURLAR[t.tur], 330, 580, 18, PAL.yol);
    text(t.rakip.ad, 560, 580, 21, PAL.takim[1]);
    text(t.rakip.huy, 860, 580, 18, PAL.tebesir);
  } else if (save.kupa) text(`Kazandığın kupa: ${save.kupa}`, 640, 580, 19, PAL.yol);
  chalkRect(400, 608, 240, 48, PAL.yol, 2.5, 312); text(t.bitti ? 'Yeni turnuva' : 'Maça çık', 520, 632, 20, PAL.yol);
  chalkRect(660, 608, 200, 48, PAL.tebesir, 2.5, 313); text('Ana menü', 760, 632, 20, PAL.tebesir);
}
const YARDIM = [
  ['Amaç', 'Karşı kalenin dört burcunu yık. 3 dakika sonunda kalesi sağlam olan kazanır.'],
  ['Gülle', 'Ortada doğar. Vurunca yuvarlanır; hızlı çarparsa kaleye büyük hasar verir.'],
  ['Yol', 'Yol tuşunu basılı tutup yürü: arkanda tebeşir yol kalır (14 sn).'],
  ['Kayma', 'Yol üstündeki herkes kayar: sen, dostun, düşman ve gülle.'],
  ['Yön', 'Çizdiğin yönde itme güçlü, ters yönde zayıf ama yol kaygan.'],
  ['Risk', 'Kaleye açtığın otoyolu rakip de kullanır: geri vurulan gülle sana döner.'],
  ['Vuruş', 'Düşmanı iter, can götürür (3 can, 3 sn sonra kalede doğarsın). Dosta vuruş yok.'],
  ['Tebeşir', 'Sarı yay tebeşirini gösterir; bitince yeni yol için tuşu bırak.'],
  ['Özel', 'Ortada belirir. Duvar durdurur, ateş gülleyi yakar, silgi rakip yolları siler.'],
];
function drawHelp() {
  drawMenuScene();
  panel(150, 50, 980, 620);
  text('NASIL OYNANIR', 640, 95, 38, PAL.tebesir);
  YARDIM.forEach((r, i) => { text(r[0], 230, 150 + i * 43, 20, PAL.yol, 'left'); text(r[1], 360, 150 + i * 43, 17, PAL.tebesir, 'left'); });
  text('1P: WASD · vur F/Boşluk · yol G/Sol Shift      2P: Oklar/IJKL · vur Enter/O · yol Sağ Shift/U', 640, 555, 16, PAL.soluk);
  text('Oyun kolu: sol çubuk · A/X vur · RB/B yol', 640, 585, 16, PAL.soluk);
  text('Esc / Enter: geri', 640, 630, 16, PAL.soluk);
}

// ------------------------------------------------------------------ dokunmatik düzen: tuval bütün ekranı kaplar. Dik ekranda tahta çeyrek tur döner: mavi kale altta, kırmızı üstte. Ölçüler CSS pikseli.
let kutular = [];                                     // o karede çizilen düğmeler: { x, y, w, h, f }
function dokun(x, y) {
  const k = kutular.find(k => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h); if (k) return k.f();
  if (app.screen === 'oyun' && app.mode === 'izle' && !DEV) anaMenu();
}
function yaz(s, x, y, boy, renk, en, hiza) {          // en: sığmazsa yazı küçülür
  s = Ortak.T(s); ctx.font = font(boy); if (en) { const g = ctx.measureText(s).width; if (g > en) ctx.font = font(boy *= en / g); }
  ctx.textAlign = hiza || 'center'; ctx.textBaseline = 'middle'; const g = Math.max(1, boy / 14); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillText(s, x + g, y + g); ctx.fillStyle = renk; ctx.fillText(s, x, y);
}
const satirBellek = new Map();
function satirlar(s, boy, en) {
  const k0 = [Ortak.en, boy, en | 0, s].join('|'), v = satirBellek.get(k0); if (v) return v; if (satirBellek.size > 99) satirBellek.clear();
  ctx.font = font(boy); let l = [], a = '';
  for (const k of Ortak.T(s).split(' ')) { const b = a ? a + ' ' + k : k; if (a && ctx.measureText(b).width > en) { l.push(a); a = k; } else a = b; }
  if (a) l.push(a); satirBellek.set(k0, l); return l;
}
function paragraf(s, x, y, boy, renk, en) { const l = satirlar(s, boy, en); l.forEach((r, i) => yaz(r, x, y + i * boy * 1.35, boy, renk, en)); return l.length * boy * 1.35; }
function kutu(x, y, w, h, renk) { ctx.fillStyle = 'rgba(14,22,20,.92)'; ctx.fillRect(x, y, w, h); chalkRect(x, y, w, h, renk || PAL.tebesir, 2.5, 300, 1); }
function oynaDugme(x, y, w, h, alt, f, secili) {     // menünün tek büyük düğmesi: vurgu renginde, altında ne başlattığı yazar
  kutular.push({ x, y, w, h, f, s: 'OYNA' }); ctx.fillStyle = PAL.yol; ctx.fillRect(x, y, w, h); hatch(x, y, w, h, '#ffffff', 9, 77, .28); chalkRect(x, y, w, h, PAL.yol, 4, 401);
  if (secili && !tam) chalkRect(x - 7, y - 7, w + 14, h + 14, PAL.tebesir, 2.6, 402);
  const m = Ortak.T(alt), cx = x + w / 2; let b = Math.min(17, h * .22); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PAL.tahtaKoyu;
  ctx.font = font(Math.min(38, h * .44)); ctx.fillText('OYNA', cx, y + h * .37); ctx.font = font(b); const g = ctx.measureText(m).width; if (g > w - 16) ctx.font = font(b *= (w - 16) / g); ctx.fillText(m, cx, y + h * .74);
}
function dugme(s, x, y, w, h, f, ana, secili, k = 1) {   // "Ad: değer" iki satır yazılır
  kutular.push({ x, y, w, h, f, s }); ctx.fillStyle = ana ? 'rgba(243,220,107,.16)' : 'rgba(14,22,20,.6)'; ctx.fillRect(x, y, w, h); chalkRect(x + 1, y + 1, w - 2, h - 2, ana || secili ? PAL.yol : 'rgba(169,185,177,.6)', ana ? 2.6 : 1.8, 400 + kutular.length);
  const m = Ortak.T(s), i = m.indexOf(': '), cx = x + w / 2, cy = y + h / 2;
  if (i > 0) { yaz(m.slice(0, i), cx, cy - 10 * k, 12 * k, PAL.soluk, w - 14); yaz(m.slice(i + 2), cx, cy + 9 * k, 16 * k, PAL.tebesir, w - 14); }
  else yaz(m, cx, cy + 1, (ana ? 19 : 16) * k, ana ? PAL.yol : PAL.tebesir, w - 14);
}
const kam = { u: .5, v: .5, t: 0 };
function dunyaTam(g, oyunda) {                        // tahta parmakların örtmediği yere sığar; sığmayan kısmı kahramana ve gülleye göre kayar
  const dik = EH > EW, fw = F.x1 - F.x0, fh = F.y1 - F.y0, c = oyunda && app.mode !== 'izle' ? 1 / UB : 0;
  const a = dik ? { x0: pay.l, x1: EW - pay.s, y0: pay.u + 66, y1: EH - pay.a - Math.max(22, 168 * c) } : { x0: pay.l + Math.max(8, 142 * c), x1: EW - pay.s - Math.max(8, 138 * c), y0: pay.u + 58, y1: EH - pay.a - 8 };
  const s = dik ? Math.min((a.x1 - a.x0) / (fh + 16), (a.y1 - a.y0) * (c ? 1.7 : 1) / fw) : Math.min((EW - pay.l - pay.s) / (fw + 16), (a.y1 - a.y0) * (c ? 1.2 : 1) / fh);
  const h = g.heroes[0], b = g.ball, ben = c && h.dead <= 0, n = ben ? .65 : 0, bx = b ? b.x : ben ? h.x : 640, by = b ? b.y : ben ? h.y : CY, x = ben ? h.x * n + bx * (1 - n) : c && h.dead > 0 ? 160 : bx, y = ben ? h.y * n + by * (1 - n) : by;
  const u = kis((x - F.x0 - 270) / (fw - 540), 0, 1), v = kis((y - F.y0 - 90) / (fh - 180), 0, 1), k = Math.abs(app.t - kam.t) > .3 ? 1 : 1 - Math.exp(-(app.t - kam.t) * 3.5); kam.t = app.t; kam.u += (u - kam.u) * k; kam.v += (v - kam.v) * k;
  const yer = (p0, p1, boy, q) => boy <= p1 - p0 ? (p0 + p1 - boy) / 2 : p0 + (p1 - p0 - boy) * q;
  don = dik; dY = kis(.95 / s, 1, 1.7);
  if (dik) { const sol = yer(a.x0, a.x1, fh * s, kam.v), ust = yer(a.y0, a.y1, fw * s, 1 - kam.u); ctx.setTransform(0, -EK * s, EK * s, 0, EK * (sol - F.y0 * s), EK * (ust + F.x1 * s)); }
  else { const sol = yer(a.x0, a.x1, fw * s, kam.u), ust = yer(a.y0, a.y1, fh * s, kam.v); ctx.setTransform(EK * s, 0, 0, EK * s, EK * (sol - F.x0 * s), EK * (ust - F.y0 * s)); }
  if (oyunda && app.shake > 0) ctx.translate((Math.random() - 0.5) * app.shake, (Math.random() - 0.5) * app.shake);
  ctx.drawImage(bg, 16, 16, W - 32, H - 32, -460, -200, 2200, 1170); drawWorld(); don = false; dY = 1;
}
function hudTam(g) {
  const dik = EH > EW, l = pay.l + 12, r = EW - pay.s - 8 - 62 / UB, u = pay.u, o = dik ? (l + r) / 2 : EW / 2, bw = Math.min(300, dik ? (r - l - 74) / 2 : r - EW / 2 - 50), m = u + 72, en = dik ? EW - 28 : Math.min(620, EW - 60);
  ctx.fillStyle = 'rgba(12,20,18,.6)'; ctx.fillRect(0, 0, EW, u + 56);
  yaz('MAVİ', l, u + 17, 15, PAL.takim[0], bw, 'left'); hpBar(l, u + 30, bw, 0);
  yaz(app.mode === 'turnuva' ? rakipAdi() : 'KIRMIZI', r, u + 17, 15, PAL.takim[1], bw, 'right'); hpBar(r - bw, u + 30, bw, 1, 'right');
  const s = Math.max(0, Math.ceil(g.left));
  if (app.tut) yaz('ÖĞRETİCİ', o, u + 28, 15, PAL.yol, 70);
  else { yaz(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, o, u + (g.overtime ? 22 : 28), 25, g.left < 20 ? PAL.yol : PAL.tebesir); if (g.overtime) yaz('UZATMA', o, u + 44, 11, PAL.yol, 72); }
  let y = m; const not = (ust, s, a) => { const w = Math.min(en, 520), n = satirlar(s, 16, w - 28).length, h = n * 21.6 + (ust ? 40 : 20), x = (EW - w) / 2; ctx.globalAlpha = a; ctx.fillStyle = 'rgba(15,25,22,.85)'; ctx.fillRect(x, y, w, h); if (ust) yaz(ust, EW / 2, y + 16, 12, PAL.soluk); paragraf(s, EW / 2, y + (ust ? 40 : 21), 16, PAL.yol, w - 28); ctx.globalAlpha = 1; y += h + 14; };
  if (app.mode === 'izle') { if (g.state !== 'over') yaz('İzleme: dört bot oynuyor · herhangi bir tuş: menü', EW / 2, EH - pay.a - (dik ? 11 : 14), 13, PAL.soluk, EW - 30); }
  else if (app.tut && g.state === 'play' && !app.paused) {
    const t = app.tut; if (!t.done) not(Ortak.T(`Adım ${t.i + 1}/${TUT.length}`), TUT[t.i].s, 1);
    else { const w = Math.min(340, EW - 32), x = (EW - w) / 2, yy = EH / 2 - 75, e = (w - 44) / 2; kutu(x, yy, w, 150, PAL.yol); yaz('Öğretici bitti!', EW / 2, yy + 38, 24, PAL.yol, w - 40); dugme('Maça başla', x + 18, yy + 76, e, 56, () => { if (t.t > .5) newGame('tek'); }, true); dugme('Menü', x + 26 + e, yy + 76, e, 56, () => { if (t.t > .5) anaMenu(); }); }
  } else if (g.state === 'play' && !app.paused) { const nk = nakavtYazi(), h = nk ? { t: -1, s: nk } : app.hints.find(x => x.t <= 0 && x.t > -6); if (h) not('', h.s, Math.max(0, Math.min(1, -h.t * 3, (6 + h.t) * 2))); }
  if (app.count > 0 && !app.paused) yaz(String(Math.ceil(app.count)), EW / 2, u + (EH - u) * .42, 96, PAL.tebesir);
  else if (app.banner && g.state !== 'over' && !(app.tut && app.tut.done)) { const b = app.banner; ctx.globalAlpha = Math.max(0, Math.min(1, b.t * 6, (b.dur - b.t) * 3)); paragraf(b.s, EW / 2, y + 22, dik ? 24 : 26, b.col, en); ctx.globalAlpha = 1; }
}
function menuTam() {
  menuMaci(() => dunyaTam(app.game, false)); ctx.setTransform(EK, 0, 0, EK, 0, 0); ctx.fillStyle = 'rgba(16,26,23,.74)'; ctx.fillRect(0, 0, EW, EH);
  const dik = EH > EW, w = Math.min(EW - pay.l - pay.s - 28, dik ? 560 : 940), x0 = (pay.l + EW - pay.s - w) / 2, o = x0 + w / 2, ara = 8, sat = dik ? 6 : 3, alt = EH - pay.a - 40, kisa = EH < 700;
  const by = dik ? Math.min(48, w / 9.4) : kisa ? Math.min(38, EH * .11) : 60, u = pay.u + (dik ? (kisa ? 58 : 76) : kisa ? 10 : 50);
  yaz('TEBEŞİR KALESİ', o, u + by * .6, by, PAL.tebesir, w); const p = []; for (let i = 0; i <= 24; i++) p.push([o - by * 3.4 + i * by * .283, u + by * 1.25 + Math.sin(i * .5) * by * .08]); chalkLine(p, PAL.yol, 3, 5, false, .8);
  const yu = u + by * 1.25 + 24, pr = paragraf('Yolu sen çiz, kaleyi sen yık. Ama yol herkesi kaydırır.', o, yu, 14, PAL.soluk, w - 10), ust = yu + pr + 2;
  const h = Math.min(dik ? 60 : 70, (alt - ust - ara * (sat - 1)) / (sat + .45)), ho = h * 1.45, top = h * (sat - 1) + ho + ara * (sat - 1); let y = ust + Math.max(0, (alt - ust - top) * (dik ? .6 : .4));
  const ilk = menuNo(anaKip()), obur = save.ilk ? 'tek' : 'ogretici', bas = (id, x, y, w) => { const i = menuNo(id); dugme(MENU[i].label(), x, y, w, h, () => { app.sel = i; menuDo(i); }, false, app.sel === i); };
  oynaDugme(x0, y, w, ho, anaAlt(), () => { app.sel = ilk; menuDo(ilk); }); y += ho + ara;
  const duzen = dik ? [[obur, 'turnuva'], ['market', 'izle'], ['zorluk', 'arena'], ['ses', 'muzik'], ['yardim', 'hikaye']] : [[obur, 'turnuva', 'izle', 'market', 'yardim'], ['zorluk', 'arena', 'ses', 'muzik', 'hikaye']];   // iki kişilik kipler klavye ister, burada yok
  for (const s of duzen) { const g = (w - ara * (s.length - 1)) / s.length; s.forEach((id, i) => bas(id, x0 + i * (g + ara), y, g)); y += h + ara; }
  const a = MENU[app.sel].desc; if (a && app.sel !== ilk) { const n = satirlar(a, 13, w).length; paragraf(a, o, alt + 22 - (n - 1) * 9, 13, PAL.soluk, w); }
}
// kura: eşleşmeler kart olur; dik ekranda turlar alt alta, yan ekranda yan yana
function turnuvaTam() {
  menuMaci(() => dunyaTam(app.game, false)); ctx.setTransform(EK, 0, 0, EK, 0, 0); ctx.fillStyle = 'rgba(16,26,23,.88)'; ctx.fillRect(0, 0, EW, EH);
  const t = save.turnuva, dik = EH > EW, w = Math.min(EW - pay.l - pay.s - 24, dik ? 480 : 900), x0 = (pay.l + EW - pay.s - w) / 2, o = x0 + w / 2, u = pay.u + (dik && EH > 700 ? 34 : 0);
  yaz('TURNUVA', o, u + 28, 28, PAL.tebesir, w - 130); const ay = u + (dik ? 66 : 54), ah = paragraf(t.bitti > 0 ? 'Kupa senin!' : t.bitti < 0 ? 'Elendin. Yeni turnuvada kura yeniden çekilir.' : 'Her tur rakip biraz daha iyi oynar', o, ay, 13, PAL.soluk, dik ? w : w - 130);
  const by = EH - pay.a - 60, ry = by - (dik ? 44 : 18), ust = ay + ah + 6, alt = ry - (dik ? 20 : 16), e = Math.min(200, (w - 10) / 2);
  const takim = (tur, i, x, y, g) => { const l = t.turlar[tur], n = l ? l[i] : -1, s = t.turlar[tur + 1], elendi = l && s && !s.includes(n); yaz(n < 0 ? '?' : T.TAKIMLAR[n].ad, x + g / 2, y, 14, n < 0 || elendi ? PAL.kaya : n ? PAL.tebesir : PAL.takim[0], g - 14); if (elendi) chalkLine([[x + g * .16, y + 1], [x + g * .84, y - 1]], PAL.kaya, 1.6, 560 + tur * 10 + i, false, .8); };
  const kart = (tur, i, x, y, g, h) => { const benim = !t.bitti && tur === t.tur && !i; ctx.fillStyle = 'rgba(14,22,20,.6)'; ctx.fillRect(x, y, g, h); chalkRect(x, y, g, h, benim ? PAL.yol : 'rgba(127,147,137,.7)', benim ? 2.6 : 1.5, 500 + tur * 10 + i); if (tur === 3) return takim(3, 0, x, y + h / 2, g); takim(tur, i * 2, x, y + h * .28, g); takim(tur, i * 2 + 1, x, y + h * .74, g); };
  const ad = i => i < 3 ? T.TURLAR[i] : 'Kupa';
  if (dik) { const h = Math.min(62, (alt - ust - 4 * 22 - 5 * 8 - 32) / 4), g = (w - 8) / 2; let y = ust + Math.max(0, (alt - ust - (h * 4 + 160)) / 2);
    const bas = i => { yaz(ad(i), o, y + 11, 13, PAL.yol); y += 22; }; bas(0); for (let i = 0; i < 4; i++) kart(0, i, x0 + i % 2 * (g + 8), y + (i >> 1) * (h + 8), g, h); y += 2 * h + 16; bas(1); for (let i = 0; i < 2; i++) kart(1, i, x0 + i * (g + 8), y, g, h); y += h + 8; bas(2); kart(2, 0, o - g / 2, y, g, h); y += h + 8; bas(3); kart(3, 0, o - g / 2, y, g, 32);
  } else { const g = (w - 48) / 4, y0 = ust + 18, h = Math.min(64, (alt - y0 - 18) / 4), top = 4 * h + 18; for (let tur = 0; tur < 4; tur++) { const x = x0 + tur * (g + 16), n = [4, 2, 1, 1][tur]; yaz(ad(tur), x + g / 2, ust + 6, 13, PAL.yol, g); for (let i = 0; i < n; i++) { const hh = tur === 3 ? 34 : h; kart(tur, i, x, y0 + (i + .5) * top / n - hh / 2, g, hh); } } }
  if (t.bitti) { if (save.kupa) yaz(`Kazandığın kupa: ${save.kupa}`, o, ry, 15, PAL.yol, w); }
  else if (dik) { yaz(Ortak.T('Rakip') + ': ' + Ortak.T(t.rakip.ad), o, ry - 4, 17, PAL.takim[1], w); yaz(t.rakip.huy, o, ry + 20, 14, PAL.tebesir, w); }
  else yaz(Ortak.T('Rakip') + ': ' + Ortak.T(t.rakip.ad) + ' · ' + Ortak.T(t.rakip.huy), o, ry + 2, 15, PAL.takim[1], w);
  dugme(t.bitti ? 'Yeni turnuva' : 'Maça çık', o - e - 5, by, e, 50, turnuvaDevam, true); dugme('Ana menü', o + 5, by, e, 50, anaMenu);
}
function duraklaTam() {
  ctx.fillStyle = 'rgba(12,20,18,.5)'; ctx.fillRect(0, 0, EW, EH); const w = Math.min(340, EW - 32), h = 158, x = (EW - w) / 2, y = (EH - h) / 2, g = (w - 44) / 2;
  kutu(x, y, w, h); yaz('DURAKLATILDI', EW / 2, y + 42, 25, PAL.tebesir, w - 40); dugme('Devam', x + 18, y + 82, g, 56, () => { Audio.ui(); surdur(); }, true); dugme('Ana menü', x + 26 + g, y + 82, g, 56, anaMenu);
}
function sonTam(g) {
  const dik = EH > EW, w = Math.min(480, EW - 20 - pay.l - pay.s), h = Math.min(dik ? 396 : 352, EH - pay.u - pay.a - 12), x = dik ? (EW - w) / 2 : Math.max(pay.l + 8, Math.min((EW - w) / 2, EW - pay.s - 132 - w)), y = pay.u + (EH - pay.u - pay.a - h) / 2, o = x + w / 2, z = g.winner;   // sağ altta paylaş düğmesi durur
  let ad = z < 0 ? 'BERABERE' : `${teamName(z)} KAZANDI`; if (app.mode === 'tek') ad = z < 0 ? 'BERABERE' : !z ? 'KALE SENİN!' : g.why === 'sure' ? 'KAYBETTİN' : 'KALEN YIKILDI'; if (app.mode === 'turnuva') ad = z < 0 ? 'BERABERE' : z ? 'ELENDİN' : app.tur === 2 ? 'KUPA SENİN!' : 'TUR ATLADIN';
  ctx.globalAlpha = 1; kutu(x, y, w, h); yaz(ad, o, y + 30, 27, z < 0 ? PAL.tebesir : PAL.takim[z], w - 110);
  yaz({ yikim: 'kale yerle bir oldu', sure: 'süre bitti: kalesi daha sağlam olan kazandı', berabere: 'iki kale de aynı durumda' }[g.why], o, y + 56, 13, PAL.soluk, w - 24);
  const X = [.46, .61, .75, .9].map(q => x + w * q), dr = (h - 230) / 4.2 | 0; ['kale hasarı', 'gülle', 'nakavt', 'yol (m)'].forEach((s, i) => { const n = satirlar(s, 11, w * .14); paragraf(s, X[i], y + 86 - (n.length - 1) * 7, 11, PAL.soluk, w * .145); });
  g.heroes.forEach((q, i) => { const yy = y + 100 + (i + .5) * dr; yaz(g.ctrl[i] === 'oyuncu1' ? 'SEN' : 'bot', x + 18, yy, 15, PAL.takim[q.team], w * .3, 'left'); [q.stats.castleDmg, q.stats.ballHits, q.stats.kills, (q.stats.inkUsed / 100).toFixed(1)].forEach((v, k) => yaz(String(v), X[k], yy, 15, PAL.tebesir)); });
  const yb = y + h - 62; let yy = y + 100 + 4 * dr + 12;
  yaz(`${Ortak.T('Kaleler: MAVİ ' + g.castleHp(0))} · ${Ortak.T('KIRMIZI ' + g.castleHp(1))} · ${Ortak.T(`süre ${Math.floor(g.time / 60)}:${String(Math.floor(g.time % 60)).padStart(2, '0')}`)}`, o, yy, 13, PAL.soluk, w - 24); yy += 20;
  if (app.mode !== 'izle') { yaz(`Toplam: ${save.galibiyet} galibiyet / ${save.oynanan} maç`, o, yy, 13, PAL.soluk, w - 24); yy += 22; }
  if (app.odul) yaz(`+${app.odul.t} tebeşir` + (app.odul.y ? ` · +${app.odul.y} yıldız` : ''), o, yy, 16, PAL.yol, w - 24);
  if (app.endT > .8) { const l = [[app.mode === 'turnuva' && z >= 0 ? 'Tablo (Enter)' : 'Rövanş (Enter)', () => { Audio.ui(); sonra(); }], ...(app.mode === 'izle' ? [] : [['Market', () => Market.ac()]]), ['Menü (Esc)', anaMenu]], e = (w - 28 - (l.length - 1) * 8) / l.length; l.forEach(([s, f], i) => dugme(s, x + 14 + i * (e + 8), yb, e, 50, f, !i)); }
}
let yardimEl = null;
function yardimTam() {                                // kaydırılabilen sayfa: telefonda yazı küçülmez
  const d = yardimEl = document.createElement('div'), ek = (ad, s) => { const e = document.createElement(ad); e.textContent = s; return e; }; d.id = 'yardim';
  const ic = ek('div', ''), dl = ek('dl', ''); ic.append(ek('h2', 'NASIL OYNANIR'), dl); for (const [a, b] of [['Kontroller', 'Soldaki çubukla yürü. Sağda Vur ve Yol çiz düğmeleri var; marketten aldığın Ateş ve Zil de orada çıkar.'], ...YARDIM]) dl.append(ek('dt', a), ek('dd', b));
  const b = ek('button', 'Menü'); b.addEventListener('click', anaMenu); d.append(ic, b); document.body.appendChild(d);
}
function renderTam() {
  kutular = []; ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (app.screen === 'oyun') { const g = app.game; dunyaTam(g, true); ctx.setTransform(EK, 0, 0, EK, 0, 0); if (!params.has('temiz')) hudTam(g); if (app.paused) duraklaTam(); if (g.state === 'over') sonTam(g); }
  else if (app.screen === 'turnuva') turnuvaTam(); else menuTam();
  if (params.has('fps')) yaz(app.fps.toFixed(0) + ' fps', EW - 50, EH - 14, 12, PAL.soluk);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ------------------------------------------------------------------ ara sahneler
// Ayrı bir maç nesnesinde, oyunun kendi çizimi ve kurallarıyla oynar; bitince app eski hâline döner: süre, can, kayıt ve rastgelelik değişmez.
let siradaki = null, basili = false, yut = false, birikim = 0, carpma = [0, 0];
window.addEventListener('pointerdown', () => { basili = true; yut = false; }, true);
for (const o of ['pointerup', 'pointercancel']) window.addEventListener(o, () => { basili = false; }, true);
window.addEventListener('touchend', e => { if (yut && e.cancelable) e.preventDefault(); yut = false; }, { capture: true, passive: false });   // sahneyi geçen uzun dokunuş, kalkınca alttaki düğmeye basmaz
const yumus = k => k * k * (3 - 2 * k), ara = (a, b, k) => a + (b - a) * k, dilim = (t, a, b) => yumus(T.clamp((t - a) / (b - a), 0, 1));
function sahneAc(l, bitti, koru) {
  if (Sahne.acik) return;
  const asil = { screen: app.screen, game: app.game, view: app.view, fx: app.fx, shake: app.shake, hitstop: app.hitstop, banner: app.banner };
  app.screen = 'sahne'; app.fx = []; app.shake = app.hitstop = 0; pressed.clear(); document.body.classList.add('sahnede'); genis = true; fit();
  Sahne.oyna(l, { koru, bitti() { Object.assign(app, asil); siradaki = null; pressed.clear(); yut = basili; genis = false; fit(); ctx.setTransform(1, 0, 0, 1, 0, 0); document.body.classList.remove('sahnede'); bitti(); } });
}
// sahnenin maçı: kahramanlar [x, y, bakış] ile yerleşir, verilmeyen görünmez; kaynak verilirse onun kaleleri, kayaları ve yolları
function sahneMaci(yer, kaynak) {
  const g = app.game = new T.Game({ seed: 5, ctrl: ['bos', 'bos', 'bos', 'bos'], arena: kaynak ? kaynak.arena : 0, special: false });
  g.checkEnd = () => { }; g.ballT = 1e9; birikim = 0;   // sahnedeki maç hiç bitmez, kayda yazılmaz
  app.fx = []; app.shake = app.hitstop = 0;
  g.heroes.forEach((h, i) => { const y = yer[i]; h.sakli = !y; [h.x, h.y, h.face] = y || [60 + i * 40, 690, 0]; });
  if (kaynak) { g.castles.forEach((c, t) => { c.seg = kaynak.castles[t].seg.slice(); }); g.paths = kaynak.paths.filter(p => p.pts.length > 1).map(p => ({ ...p, live: false, age: Math.min(p.age, 6) })); }
  app.view = { heroes: g.heroes.map(() => ({ trail: [], flash: 0, swingA: 0 })), ballTrail: [] };
  return g;
}
function sahneAdim(dt, girdi, hiz) {
  stepFx(dt); birikim = Math.min(birikim + dt * (hiz || 1), 0.1);
  while (birikim >= 1 / 60) { birikim -= 1 / 60; if (app.hitstop > 0) { app.hitstop -= 1 / 60; continue; } app.game.step(1 / 60, girdi); handleEvents(); siradaki = null; stepIz(app.game, 1 / 60); }
}
function gulleKoy(x, y) { app.game.ball = { x, y, vx: 0, vy: 0, r: T.BALL.r, last: -1, lastId: -1, spin: 0 }; }
function yolKoy(team, f, x0, x1) { const pts = []; for (let i = 0, n = Math.round(Math.abs(x1 - x0) / 14); i <= n; i++) { const x = ara(x0, x1, i / n); pts.push({ x, y: f(x) }); } app.game.paths.push({ team, owner: team * 2, pts, age: 0, live: true, kind: null }); }

// tahtanın asılı olduğu sınıf: duvar, saat, sıralar ve pencereden düşen ışık (isik 1 gündüz, 0 gece; yakın planda verilmez)
function sinif(isik) {
  const dik = cv.height > cv.width, sx = dik ? 640 : 1530, sy = dik ? -330 : 90, gr = ctx.createLinearGradient(0, -400, 0, 1100);
  gr.addColorStop(0, '#2f3431'); gr.addColorStop(0.75, '#4a4a40'); gr.addColorStop(0.751, '#2c2822'); gr.addColorStop(1, '#1c1916');
  ctx.fillStyle = gr; ctx.fillRect(-2600, -2600, 6500, 6500);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(14, 18, W, H); ctx.drawImage(bg, 0, 0);
  ctx.fillStyle = '#d9d2bf'; ctx.beginPath(); ctx.arc(sx, sy, 74, 0, 7); ctx.fill(); ctx.strokeStyle = PAL.cerceveKoyu; ctx.lineWidth = 12; ctx.stroke();
  ctx.lineCap = 'round'; ctx.lineWidth = 7; for (const [a, l] of [[2.2, 36], [-Math.PI / 2 + app.t * 0.12, 54]]) { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); ctx.stroke(); }
  for (let i = -4; i < 9; i++) for (const [y, b, r] of [[900, 1, '#231d18'], [1120, 1.5, '#17130f']]) { const x = 640 + (i - 2) * 330 * b; ctx.fillStyle = r; ctx.fillRect(x - 125 * b, y, 250 * b, 26 * b); ctx.fillRect(x - 108 * b, y, 14 * b, 260); ctx.fillRect(x + 94 * b, y, 14 * b, 260); ctx.fillRect(x - 70 * b, y - 62 * b, 140 * b, 48 * b); }
  if (isik > 0) for (const x of [-60, 330, 720]) { const k = (1 - isik) * 520; ctx.fillStyle = `rgba(255,196,120,${0.2 * isik})`; ctx.beginPath(); ctx.moveTo(x + k, -260); ctx.lineTo(x + 250 + k, -260); ctx.lineTo(x + 560 + k, 760); ctx.lineTo(x + 310 + k, 760); ctx.fill(); }
  ctx.fillStyle = `rgba(6,10,22,${isik === undefined ? 0.22 : 0.45 * (1 - isik)})`; ctx.fillRect(-2600, -2600, 6500, 6500);
}
// üstten kamera: gen x yuk birimlik kutu her ekranda bantlarla yazının arasına sığar
function ustten(x, y, gen, yuk, aci, isik) {
  const s = Math.min(cv.width / gen, cv.height * 0.62 / yuk), q = () => (Math.random() - 0.5) * app.shake;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(cv.width / 2 + q(), cv.height * 0.43 + q()); ctx.rotate(aci); ctx.scale(s, s); ctx.translate(-x, -y); sinif(isik);
}
const kahramanlar = () => app.game.heroes.forEach((h, i) => { if (!h.sakli) drawHero(h, i); });
// kale tebeşirle aşağıdan yukarı çizilir
function kaleCiz(t, p) {
  if (p <= 0) return; if (p >= 1) return drawCastle(t);
  const r = T.castleRect(t), y = r.y + r.h - (r.h + 46) * p; ctx.save(); ctx.beginPath(); ctx.rect(r.x - 40, y, r.w + 80, r.y + r.h + 20 - y); ctx.clip(); drawCastle(t); ctx.restore();
  if (y > r.y) { puff(r.x + Math.random() * r.w, y, PAL.tebesir, 1, 50, 0.5); Audio.chalk(); }
}
// alçak kamera: tahta zemin olur, kahramanlar, gülle ve burçlar ayağa kalkar. (kx, ky) kameranın yeri, yon baktığı yön, yuk yüksekliği
const zemin = document.createElement('canvas'), ZK = 1.2;
function alcaktan(kx, ky, yon, yuk) {
  const g = app.game, eski = ctx, A = cv.width, B = cv.height, f = A * (B > A ? 1.05 : 0.8), hz = B * 0.33 + (Math.random() - 0.5) * app.shake, c = Math.cos(yon), s = Math.sin(yon);
  if (!zemin.width || zemin.width !== 1100) { zemin.width = 1100; zemin.height = 1100; }
  ctx = zemin.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#141b19'; ctx.fillRect(0, 0, 1100, 1100);
  ctx.translate(550, 1100); ctx.scale(ZK, ZK); ctx.rotate(-yon - Math.PI / 2); ctx.translate(-kx, -ky); ctx.drawImage(bg, 0, 0); drawField(); drawPaths(); ctx = eski;
  ctx.setTransform(1, 0, 0, 1, 0, 0); const gr = ctx.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#0b100f'); gr.addColorStop(1, '#22302c'); ctx.fillStyle = '#141b19'; ctx.fillRect(0, 0, A, B); ctx.fillStyle = gr; ctx.fillRect(0, 0, A, hz + 2);
  if (karalama.naturalWidth) { ctx.globalAlpha = 0.1; for (let i = 0; i < 7; i++) { const b = B * (0.12 + i % 3 * 0.04), x = ((i * 0.29 - yon * 0.4 - (kx * s - ky * c) * 0.0004) % 1.4 + 1.4) % 1.4 * A - A * 0.2; ctx.drawImage(karalama, i % 6 * 128, (i / 6 | 0) * 128, 128, 128, x - b / 2, hz * (0.42 + i % 2 * 0.22) - b / 2, b, b); } ctx.globalAlpha = 1; }
  const adim = B > 900 ? 3 : 2;
  for (let y = Math.ceil(hz) + 2; y < B; y += adim) { const z = yuk * f / (y - hz), z2 = yuk * f / (y + adim - hz); if (z * ZK > 1100) continue; const w = A * z / f * ZK; ctx.drawImage(zemin, 550 - w / 2, 1100 - z * ZK, w, Math.max(0.6, (z - z2) * ZK), 0, y, A, adim + 0.6); }
  const sis = ctx.createLinearGradient(0, hz - 2, 0, hz + B * 0.12); sis.addColorStop(0, 'rgba(30,43,39,1)'); sis.addColorStop(1, 'rgba(30,43,39,0)'); ctx.fillStyle = sis; ctx.fillRect(0, hz - 2, A, B * 0.12 + 2);
  const dur = [], koy = (x, y, ciz, yakin) => { const z = (x - kx) * c + (y - ky) * s; if (z > (yakin || 40)) dur.push([z, (y - ky) * c - (x - kx) * s, ciz]); };
  for (const t of [0, 1]) { const r = T.castleRect(t), h = r.h / T.CASTLE.seg; for (let i = 0; i < T.CASTLE.seg; i++) koy(t ? r.x : r.x + r.w, r.y + (i + 0.5) * h, () => dikBurc(t, i, h - 3), 260); }
  for (const k of g.rocks) koy(k.x, k.y, () => { ctx.fillStyle = '#34493f'; ctx.beginPath(); ctx.arc(0, -k.r * 0.7, k.r, 0, 7); ctx.fill(); ctx.save(); ctx.clip(); hatch(-k.r, -k.r * 1.7, k.r * 2, k.r * 2, PAL.kaya, 9, 30, 0.6); ctx.restore(); chalkCircle(0, -k.r * 0.7, k.r, PAL.tebesir, 3, 40); });
  g.heroes.forEach((h, i) => { if (!h.sakli) koy(h.x, h.y, () => { const e = h.face; ctx.translate(-h.x, -h.y - h.r); h.face = e - yon - Math.PI / 2; drawHero(h, i); h.face = e; }); });
  if (g.ball) koy(g.ball.x, g.ball.y, () => { const v = app.view.ballTrail; ctx.translate(-g.ball.x, -g.ball.y - g.ball.r); app.view.ballTrail = []; drawBall(); app.view.ballTrail = v; });
  const fx = app.fx; for (const o of fx) if (o.k !== 'tas') koy(o.x, o.y, () => { ctx.translate(-o.x, -o.y - 14); app.fx = [o]; drawFx(); });
  koy(carpma[0], carpma[1], () => { ctx.translate(-carpma[0], -carpma[1] - 30); app.fx = fx.filter(o => o.k === 'tas'); drawFx(); });
  dur.sort((a, b) => b[0] - a[0]); for (const [z, l, ciz] of dur) { ctx.save(); ctx.translate(A / 2 + l * f / z, hz + yuk * f / z); ctx.scale(f / z, f / z); ciz(); ctx.restore(); } app.fx = fx;
}
function dikBurc(t, i, w) {
  const k = app.game.castles[t].seg[i] / T.CASTLE.segHp, col = PAL.takim[t], q = t * 50 + i * 7, b = 104;
  if (k <= 0) { for (let j = 0; j < 8; j++) { const x = -w / 2 + 6 + (j * 37 + i * 13) % (w - 12), y = -(j * 23 + i * 11) % 20; chalkLine([[x - 8, y], [x - 1, y - 11], [x + 9, y - 2]], j % 2 ? col : 'rgba(238,234,223,0.6)', 2.5, q + j); } return; }
  ctx.fillStyle = '#1b2824'; ctx.fillRect(-w / 2, -b, w, b); ctx.globalAlpha = 0.6; ctx.fillStyle = PAL.takimKoyu[t]; ctx.fillRect(-w / 2, -b, w, b); ctx.globalAlpha = 1;
  hatch(-w / 2, -b, w, b, col, 11, q, 0.3); chalkRect(-w / 2 + 1, -b, w - 2, b, col, 3, q); chalkLine([[0, -b * 0.62], [0, -b * 0.4]], PAL.tebesir, 4, q + 1);
  for (let m = 0; m < 3; m++) chalkRect(-w / 2 + 2 + m * w / 3, -b - 13, w / 3 - 6, 13, col, 2, q + m + 3);
  for (let j = 0; j < Math.round((1 - k) * 4); j++) { const x = -w / 2 + 8 + (j * 29 + i * 17) % (w - 20), y = -b + 14 + j * 19 % (b - 40); chalkLine([[x, y], [x + 6, y + 8], [x + 1, y + 15], [x + 9, y + 24]], PAL.tebesir, 2, q + 20 + j, false, 0.8); }
  if (i === 1) { chalkLine([[w / 2, -b - 8], [w / 2, -b - 60]], PAL.tebesir, 3, t * 9 + 1); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(w / 2, -b - 60); ctx.lineTo(w / 2 + 34, -b - 50 + Math.sin(app.t * 5 + t) * 4); ctx.lineTo(w / 2, -b - 40); ctx.fill(); }
}
const duman = (x, y, n, col) => { for (let i = 0; i < n; i++) app.fx.push({ k: 'toz', x, y: y + (Math.random() - 0.5) * 70, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 90, life: 1 + Math.random() * 1.4, t: 0, col, r: 5 + Math.random() * 10 }); };
function burcDusur(t, i) {
  const r = T.castleRect(t); carpma = [t ? r.x : r.x + r.w, r.y + (i + 0.5) * r.h / T.CASTLE.seg]; app.game.castles[t].seg[i] = 0;
  chips(carpma[0], carpma[1], PAL.takim[t], 26); duman(carpma[0], carpma[1], 20, '#8d9a92'); Audio.segdown(); app.shake = 18;
}

function girisSahnesi(bitti) {
  let g; const yol = x => T.CY + Math.sin((x - 250) / 95) * 70, yol2 = x => T.CY + 40 - Math.sin((x - 560) / 190) * 46;
  sahneAc([
    { sure: 3.8, yazi: 'Zil çaldı, sınıf boşaldı. Tahtada iki kale kaldı.', gir() { g = sahneMaci([]); Audio.zil(); }, kare(k, t, dt) {   // geniş: ışık çekilir, kaleler çizilir
      stepFx(dt); const y = yumus(k); ustten(640, ara(372, 384, y), ara(1620, 1340, y), ara(860, 700, y), 0, 1 - dilim(t, 0.4, 3));
      drawField(); kaleCiz(0, dilim(t, 0.8, 2.3)); kaleCiz(1, dilim(t, 1.3, 2.9)); drawFx(); } },
    { sure: 3.9, yazi: 'Mavi kale senin. Kırmızılar onu yıkmaya geliyor.', gir() { g = sahneMaci([[205, T.CY - 60, 0], [205, T.CY + 60, 0], [830, T.CY - 46, Math.PI], [890, T.CY + 50, Math.PI]]); g.heroes[0].sakli = g.heroes[1].sakli = true; }, kare(k, t, dt) {   // yakın: önce senin kalen, sonra karşıdan gelenler
      for (const [i, a] of [[0, 0.35], [1, 0.75]]) if (t > a && g.heroes[i].sakli) { g.heroes[i].sakli = false; puff(g.heroes[i].x, g.heroes[i].y, PAL.takim[0], 14, 90, 0.6); Audio.respawn(); }
      sahneAdim(dt, t > 1.5 ? [null, null, { mx: -1, my: 0 }, { mx: -1, my: 0 }] : null, 0.7); const p = dilim(t, 1.5, 2.4); if (t > 2 && Math.floor(t * 4) !== Math.floor((t - dt) * 4)) Audio.yuru(0.7);
      ustten(ara(190 + t * 8, g.heroes[2].x + 20, p), T.CY - 4, ara(430, 340, p), ara(290, 230, p), ara(-0.07, 0.1, p)); drawField(); drawCastle(0); drawCastle(1); kahramanlar(); drawFx(); } },
    { sure: 4, yazi: 'Elinde tebeşir var. Çizdiğin yol herkesi kaydırır.', gir() { g = sahneMaci([[210, yol(210), 0], null, [150, T.CY + 60, 0]]); yolKoy(0, yol, 200, 214); g.heroes[2].onPath = true; g.heroes[2].vx = 300; }, kare(k, t, dt) {   // yandan izleyen kamera: sen çizersin, kırmızı da aynı yolda kayar
      const h = g.heroes[0], o = g.heroes[2], p = g.paths[0].pts, xo = o.x, git = (q, x) => { q.x = x; q.y = yol(x); q.face = Math.atan2(yol(x + 8) - yol(x - 8), 16); };
      git(h, ara(210, 960, k)); while (p[p.length - 1].x < h.x - 14) { const x = p[p.length - 1].x + 13; p.push({ x, y: yol(x) }); puff(x, yol(x), PAL.yol, 1, 30, 0.5); Audio.chalk(); } git(o, ara(150, h.x - 74, dilim(t, 0.6, 3))); o.vx = (o.x - xo) / dt; h.ink = T.INK.max * (1 - k * 0.7);
      stepFx(dt); stepIz(g, dt); ustten(ara(h.x + 10, (h.x + o.x) / 2, dilim(t, 0.8, 2.4)), T.CY - 4, ara(360, 500, yumus(k)), ara(240, 330, yumus(k)), 0.12); drawField(); drawPaths(); drawCastle(1); kahramanlar(); drawFx(); } },
    { sure: 4.2, yazi: 'Gülleyi o yola ver, kırmızı burçları yık!', gir() { g = sahneMaci([[548, yol2(600), 0]]); yolKoy(0, yol2, 610, 1130); gulleKoy(604, yol2(604)); g.castles[1].seg = [9, 9, 5, 9]; carpma = [1154, yol2(1140)]; }, kare(k, t, dt) {   // alçak: gülle yolda kayıp burca çarpar
      const h = g.heroes[0], b = g.ball; h.face = Math.atan2(yol2(640) - h.y, 640 - h.x); sahneAdim(dt, [{ mx: 0, my: 0, hit: t > 0.7 && h.cd <= 0 && b && b.last < 0 }], t < 0.75 ? 1 : 0.62); if (b) carpma = [b.x, b.y];
      const x = Math.min(carpma[0], 900), p = dilim(t, 0.7, 2.6); alcaktan(ara(236, Math.max(236, x - 170), p), ara(T.CY + 84, T.CY + 10, p), ara(-0.14, 0.02, p), ara(86, 100, p)); } },
  ], bitti);
}
function basla(mode) {
  const gir = () => { if (mode === 'turnuva' && save.turnuva.tur === 2 && !DEV && Sahne.ilk('tebesir', 'final')) finalSahnesi(save.turnuva.rakip, () => newGame(mode)); else newGame(mode); };
  if (mode !== 'izle' && Sahne.ilk('tebesir', 'giris')) girisSahnesi(gir); else gir();
}

// maçın ilk yıkılan burcu: tek kişilikte ve yalnız bir kez; sonra maç kısa sayımla kaldığı yerden sürer
function burcSahnesi(t, zorla) {
  const g0 = app.game; if (!zorla && (DEV || !['tek', 'turnuva'].includes(app.mode) || g0.state !== 'play' || !Sahne.ilk('tebesir', 'burc'))) return;
  const i = Math.max(0, g0.castles[t].seg.indexOf(0)), yon = t ? 0 : Math.PI, ex = t ? 1154 : 126, iy = T.castleRect(t).y + (i + 0.5) * 59; let g, dustu;
  sahneAc([
    { sure: 3.6, yazi: t ? 'Kırmızının bir burcu düştü. Üç burç kaldı.' : 'Bir burcun düştü. Kalende üç burç kaldı.', gir() { g = sahneMaci([], g0); g.castles[t].seg[i] = 2; dustu = false; }, kare(k, t2, dt) {
      if (t2 > 0.55 && !dustu) { dustu = true; burcDusur(t, i); } stepFx(dt); if (dustu && t2 < 2 && Math.random() < 0.2) duman(ex, iy, 1, '#8d9a92');
      const p = yumus(k), y = ara(iy, T.CY, 0.6); alcaktan(ex - (t ? 1 : -1) * ara(410, 340, p), y + ara(46, -34, p) * (t ? 1 : -1), yon + ara(-0.12, 0.1, p), ara(66, 88, p)); } },
    { sure: 3.6, yazi: t ? 'Açtığın yol dururken onlar da oradan gelir.' : 'Gülleyi geri vur: geldiği yoldan onlara döner.', gir() {   // ters taraf: yıkık kalenin önünden karşıya
      g = sahneMaci(t ? [null, null, [985, T.CY - 60, Math.PI], [1020, T.CY + 40, Math.PI]] : [[236, T.CY + 34, 0], null, [930, T.CY - 20, Math.PI], [1010, T.CY + 40, Math.PI]], g0);
      g.paths = []; yolKoy(0, x => T.CY - 10 + Math.sin(x / 130) * 34, t ? 330 : 1000, t ? 1040 : 300); if (!t) gulleKoy(290, T.CY + 18); }, kare(k, t2, dt) {
      const o = i => { const q = g.heroes[i], n = q.x - 40, a = Math.atan2(T.CY - 10 + Math.sin(n / 130) * 34 + (i - 2.5) * 50 - q.y, -40); return { mx: Math.cos(a), my: Math.sin(a) }; };
      if (!t && g.ball) { g.heroes[0].face = Math.atan2(g.ball.y - g.heroes[0].y - 6, g.ball.x - g.heroes[0].x); } sahneAdim(dt, [{ mx: 0, my: 0, hit: !t && t2 > 0.8 && t2 < 1 }, null, o(2), o(3)], 0.6);
      const p = yumus(k); if (t) alcaktan(ara(1255, 1210, p), T.CY + ara(40, -10, p), Math.PI + 0.03, ara(70, 96, p)); else alcaktan(ara(-115, -70, p), T.CY + ara(84, 40, p), ara(-0.12, -0.02, p), ara(72, 86, p)); } },
  ], () => { if (!zorla) app.count = 1; }, 0.8);
}
// turnuvada finale ilk çıkış: rakip ve huyu
function finalSahnesi(rakip, bitti) {
  let g, vurdu; sahneAc([
    { sure: 3.6, yazi: `Final. Karşında ${rakip.ad} var.`, gir() { g = sahneMaci([null, null, [1010, T.CY - 42, Math.PI], [1010, T.CY + 42, Math.PI]]); Audio.whistle(); }, kare(k, t, dt) {   // alçak: ikisi kalelerinin önünde bekler
      sahneAdim(dt); if (t > 0.5 && Math.floor(t * 1.6) !== Math.floor((t - dt) * 1.6)) { app.view.heroes[2 + (Math.floor(t * 1.6) & 1)].swingA = 1; Audio.yuru(1.4); app.shake = 5; } const p = yumus(k); alcaktan(ara(640, 725, p), T.CY + ara(70, -20, p), ara(-0.16, 0.06, p), ara(44, 62, p)); } },
    { sure: 3.6, yazi: `Huyları: ${rakip.huy}.`, gir() { g = sahneMaci([[230, T.CY + 10, 0], null, [868, T.CY - 20, Math.PI]]); gulleKoy(812, T.CY - 18); vurdu = false; }, kare(k, t, dt) {   // yakın: vuruş, sonra gülleyle senin kalene
      const b = g.ball; vurdu = vurdu || t > 0.9; sahneAdim(dt, [null, null, { mx: 0, my: 0, hit: vurdu && b.last < 0 }], 0.8); if (b && b.last >= 0) { b.vx = Math.min(b.vx, -330); }
      const p = dilim(t, 0.9, 1.4), bx = g.ball ? g.ball.x : 200; ustten(ara(846, Math.max(bx, 330) - 40, p), T.CY - 14, ara(250, 520, dilim(t, 0.9, 2.6)), ara(150, 300, dilim(t, 0.9, 2.6)), ara(0.14, -0.08, p)); drawField(); drawCastle(0); drawBall(); kahramanlar(); drawFx(); } },
  ], bitti, 0.6);
}
// kapanış: kupa her seferinde; sıradan galibiyet ve yenilgi yalnız ilk kez. true: sahne oynuyor, sonuç paneli sonra açılır
function kapanis(kazanan, neden, zorla) {
  const kupa = zorla === 'kupa' || (app.mode === 'turnuva' && app.tur === 2 && kazanan === 0), g0 = app.game;
  if (!zorla && (DEV || !['tek', 'turnuva'].includes(app.mode) || kazanan < 0 || !(kupa || Sahne.ilk('tebesir', kazanan ? 'yenilgi' : 'galibiyet')))) return false;
  const t = 1 - kazanan, yon = t ? 0 : Math.PI, ex = t ? 1154 : 126, isaret = t ? 1 : -1, r = T.castleRect(0); let g, i, dustu; if (!kazanan) setTimeout(() => Audio.win(), 400);
  const yikim = { sure: 3.6, yazi: t ? 'Son burç da düştü. Kırmızı kale artık toz.' : 'Kalenin son burcu da düştü.', gir() { const b = t ? 0 : Math.PI, iki = [[ex - isaret * 96, T.CY - 112, b], [ex - isaret * 90, T.CY + 108, b]]; g = sahneMaci(t ? iki : [null, null, ...iki], g0); g.paths = []; i = 1 + (g0.heroes[0].y > T.CY ? 1 : 0); g.castles[t].seg.fill(0); g.castles[t].seg[i] = 5; dustu = false; }, kare(k, s, dt) {   // alçak: son burç çöker
    const v = app.view.heroes[t ? 0 : 2]; for (const [n, a] of [[4, 0.35], [2, 0.8]]) if (g.castles[t].seg[i] > n && s > a) { g.castles[t].seg[i] = n; v.swingA = 1; app.shake = 6; Audio.castle(false); carpma = [ex, T.castleRect(t).y + (i + 0.5) * 59]; chips(carpma[0], carpma[1], PAL.takim[t], 6); }
    if (s > 1.25 && !dustu) { dustu = true; v.swingA = 1; burcDusur(t, i); if (kazanan) Audio.huzun(); } stepFx(dt); stepIz(g, dt); if (dustu && Math.random() < 0.3 * (1 - k)) duman(ex, T.CY + (Math.random() - 0.5) * 220, 1, Math.random() < 0.5 ? '#8d9a92' : PAL.takimKoyu[t]);
    const p = yumus(k); alcaktan(ex - isaret * ara(350, 440, p), T.CY + ara(40, -20, p) * isaret, yon + ara(-0.1, 0.05, p), ara(56, 88, p)); } };
  const sure = { sure: 3.6, yazi: t ? 'Süre bitti. Senin kalen daha sağlam çıktı.' : 'Süre bitti. Onların kalesi daha sağlam kaldı.', gir() { g = sahneMaci([], g0); if (kazanan) Audio.huzun(); }, kare(k, s, dt) {   // yakın: kaybeden kaleden kazanana kayar
    stepFx(dt); const p = dilim(s, 1, 2.3); ustten(ara(t ? 1170 : 110, t ? 110 : 1170, p), T.CY - 14, 400 + Math.sin(p * Math.PI) * 420, 300, ara(0.06, -0.06, p) * isaret); drawField(); drawPaths(); drawCastle(0); drawCastle(1); drawFx(); } };
  const kutlama = { sure: 3.8, yazi: kupa ? 'Üç rakip, üç galibiyet. Kupa senin!' : 'Sabah zili çalana kadar tahta mavilerin.', gir() {   // geniş: iki mavi tahtaya halka çizer, kamera sınıfa çekilir, gün ağarır
    g = sahneMaci([[870, T.CY, 0], [410, T.CY, 0]], neden === 'sure' ? g0 : null); g.rocks = T.ROCKS; g.paths = []; if (neden !== 'sure') g.castles[1].seg.fill(0); for (const o of [0, 1]) g.paths.push({ team: 0, owner: o, pts: [], age: 0, live: true, kind: null }); }, kare(k, s, dt) {
    const p = yumus(k); g.heroes.slice(0, 2).forEach((h, o) => { const a = p * 3.3 + o * Math.PI, y = g.paths[o].pts, e = y[y.length - 1]; h.x = 640 + Math.cos(a) * 230; h.y = T.CY + Math.sin(a) * 118; h.face = Math.atan2(Math.cos(a) * 118, -Math.sin(a) * 230); if (!e || T.len(h.x - e.x, h.y - e.y) > 14) { y.push({ x: h.x, y: h.y }); puff(h.x, h.y, PAL.yol, 1, 30, 0.5); Audio.chalk(); } });
    stepFx(dt); ustten(640, ara(T.CY, 376, p), ara(540, 1420, p), ara(330, 740, p), ara(-0.08, 0, p), dilim(s, 1.4, 3.8) * 0.8); drawField(); drawPaths(); drawCastle(0); drawCastle(1); if (kupa) kupaCiz(640, T.CY, dilim(s, 0.2, 1.8)); kahramanlar(); drawFx(); } };
  const bastan = { sure: 3.6, yazi: 'Ama elinde hâlâ tebeşir var. Baştan çiz!', gir() { g = sahneMaci([[r.x + r.w + 40, r.y + r.h, Math.PI]], null); }, kare(k, s, dt) {   // yakın: kahraman kalesini yeniden çizer
    const p = dilim(s, 0.5, 3), h = g.heroes[0]; h.y = r.y + r.h - r.h * p; h.face = Math.PI + 0.2 + Math.sin(s * 16) * 0.25; stepFx(dt); ustten(r.x + 78, T.CY - 16, ara(300, 380, yumus(k)), ara(270, 340, yumus(k)), ara(0.09, 0, yumus(k)));
    g.castles[0].seg.fill(0); drawField(); drawCastle(0); g.castles[0].seg.fill(T.CASTLE.segHp); kaleCiz(0, p); kahramanlar(); drawFx(); } };
  sahneAc([neden === 'sure' ? sure : yikim, kazanan ? bastan : kutlama], () => { }, 0.6); return true;
}
function kupaCiz(x, y, p) {   // tebeşirle tek çizgide çizilen kupa
  const N = [[-34, 74], [34, 74], [34, 60], [10, 52], [8, 26], [34, 10], [46, -22], [50, -66], [-50, -66], [-46, -22], [-34, 10], [-8, 26], [-10, 52], [-34, 60], [-34, 74]], K = [[[-50, -52], [-82, -50], [-80, -14], [-42, -6]], [[50, -52], [82, -50], [80, -14], [42, -6]]];
  const n = p * (N.length - 1), m = N.slice(0, Math.floor(n) + 1), a = N[Math.floor(n)], b = N[Math.min(N.length - 1, Math.floor(n) + 1)]; m.push([ara(a[0], b[0], n % 1), ara(a[1], b[1], n % 1)]); if (p < 1) { puff(x + m[m.length - 1][0], y + m[m.length - 1][1], PAL.yol, 1, 40, 0.5); Audio.chalk(); }
  ctx.save(); ctx.translate(x, y); if (p >= 1) { ctx.globalAlpha = 0.25; ctx.fillStyle = PAL.yol; ctx.beginPath(); N.forEach(q => ctx.lineTo(q[0], q[1])); ctx.fill(); ctx.globalAlpha = 1; for (const q of K) chalkLine(q, PAL.yol, 5, 91); text('1', 0, -28, 46, PAL.yol); } chalkLine(m, PAL.yol, 5, 90, false, 1); ctx.restore();
}
window.__sahne = { giris: () => girisSahnesi(() => { }), burc: t => burcSahnesi(t, true), final: i => finalSahnesi(T.TAKIMLAR[i || 7], () => { }), son: (kazanan, neden, kupa) => kapanis(kazanan, neden, kupa ? 'kupa' : true) };

// ------------------------------------------------------------------ döngü
function render() {
  if (tam) return renderTam();
  ctx.drawImage(bg, 0, 0);
  if (app.screen === 'menu') drawMenu();
  else if (app.screen === 'yardim') drawHelp();
  else if (app.screen === 'turnuva') drawTurnuva();
  else drawGame();
  if (params.has('fps')) text(app.fps.toFixed(0) + ' fps', W - 60, H - 30, 14, PAL.soluk);
}
let last = performance.now(), acc = 0, fpsT = 0, fpsN = 0;
function frame(now) {
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.1) dt = 0.1;
  if (!genis && tam !== Ortak.dok) fit();
  if (app.screen === 'yardim' && tam) { if (!yardimEl) yardimTam(); } else if (yardimEl) { yardimEl.remove(); yardimEl = null; }
  fpsT += dt; fpsN++; if (fpsT >= 0.5) { app.fps = fpsN / fpsT; fpsT = 0; fpsN = 0; }
  if (app.screen === 'sahne' && Sahne.kare(dt)) { acc = 0; requestAnimationFrame(frame); return; }
  acc = window.Dokunmatik.dik ? 0 : acc + dt;
  const STEP = 1 / 60;
  let n = 0;
  const t0 = performance.now();
  while (acc >= STEP && n < 6) { update(STEP); acc -= STEP; n++; }
  if (siradaki) { const f = siradaki; siradaki = null; f(); }
  if (app.screen !== 'sahne') render();
  if (OLC) olcKare(performance.now() - t0, dt);
  requestAnimationFrame(frame);
}

// ?olc=1: 2. saniyeden 12. saniyeye kare başına iş süresi (güncelle + çiz) ve FPS; sonuç sayfa başlığına yazılır
const OLC = params.has('olc');
const olc = { ms: [], dt: [], t: 0 };
function olcKare(ms, dt) {
  olc.t += dt;
  if (olc.t < 2) return;
  if (olc.t < 12) { olc.ms.push(ms); olc.dt.push(dt); return; }
  if (olc.done) return; olc.done = true;
  const a = olc.ms.slice().sort((x, y) => x - y), ort = a.reduce((x, y) => x + y, 0) / a.length;
  const fps = olc.dt.length / olc.dt.reduce((x, y) => x + y, 0);
  const sonuc = `OLC kare=${a.length} is_ort_ms=${ort.toFixed(2)} is_p99_ms=${a[Math.floor(a.length * 0.99)].toFixed(2)} fps=${fps.toFixed(1)} parcacik=${app.fx.length} yol=${app.game ? app.game.paths.length : 0}`;
  document.title = sonuc;
  const pre = document.createElement('pre'); pre.id = 'olc'; pre.textContent = sonuc; document.body.appendChild(pre);
}

// ------------------------------------------------------------------ geliştirici parametreleri
// ?demo=1 izle modu, ?mod=tek|birlikte|karsi|izle, ?tohum=N, ?ileri=sn (açılışta ileri sar), ?sahne=yardim|son, ?fps=1
window.__tk = { app, T, newGame, MENU, save, get fps() { return app.fps; } }; window.__durum = () => app.screen !== 'oyun' ? app.screen : app.game.state === 'over' ? 'result' : app.paused ? 'pause' : 'play'; window.__ses = () => Audio.durum(); window.__kutular = () => kutular.map(k => ({ s: Ortak.T(k.s), x: (k.x + k.w / 2) * UB, y: (k.y + k.h / 2) * UB, w: k.w * UB, h: k.h * UB }));   // deneme: düğmelerin ekrandaki yeri
if (params.has('mod') || params.has('demo')) {
  newGame(params.get('mod') || 'izle', Number(params.get('tohum') || 7));
  if (params.has('demo')) { app.game.bots = app.game.heroes.map(h => new T.Bot(app.game, h, 1)); app.count = 0; }
}
if (params.get('sahne') === 'yardim') app.screen = 'yardim';
if (params.has('ileri')) { const n = Math.round(Number(params.get('ileri')) * 60); for (let i = 0; i < n; i++) update(1 / 60); }
if (params.get('sahne') === 'son' && app.game) { app.count = 0; while (app.game.state === 'play') { app.game.step(1 / 60); app.game.drain(); } app.game.drain(); app.endT = 2; onOver({ winner: app.game.winner }); }
// Telefon tuşları: yalnız oyun sırasında.
window.Dokunmatik({
  cubuk: ['KeyA', 'KeyD', 'KeyW', 'KeyS'],
  dik: true,    // dik ekranda da oynanır
  yer: [[68, 68, 46], [60, 166, 38], [152, 132, 32], [146, 58, 30]],
  duzen: () => {
    const g = app.game;
    if (app.screen !== 'oyun' || !g || app.mode === 'izle' || g.state === 'over' || (app.tut && app.tut.done) || app.paused) return null;   // duraklatınca düğmeler panelin içinde
    return [{ ad: 'Vur', tus: 'KeyF' }, { ad: 'Yol çiz', tus: 'KeyG' }].concat(app.cep && app.cep.ates ? [{ ad: 'Ateş', tus: 'KeyE' }] : [], app.cep && app.cep.zil ? [{ ad: 'Zil', tus: 'KeyQ' }] : []);
  },
});
// dil, ses seviyesi, paylaşma
Ortak.kur({ adres: 'https://furkiozknn.github.io/tebesir-kalesi/', kaynak: ['Abstraction · FREE Music Loop Bundle · tallbeard.itch.io · CC0', 'Kenney · Scribble Dungeons · kenney-assets.itch.io · CC0', 'Tomproberts · Chalkboard writing · commons.wikimedia.org · CC0', 'ci · 400 Sounds Pack · ci.itch.io · CC0', 'Qvantor · Alarm & Siren SFX · qvantor.itch.io · CC0'], menude: () => !Market.acik && (app.screen === 'menu' || app.screen === 'turnuva' || (app.screen === 'oyun' && app.paused)), ust: () => app.screen === 'oyun' && !tam ? cv.getBoundingClientRect().height * 0.18 : 0,
  gizlilik: window.GIZLILIK, ana: () => app.screen === 'menu', oyunda: () => __durum() === 'play' && app.mode !== 'izle' && !(app.tut && app.tut.done),
  geri: () => { if (app.screen === 'turnuva' || app.screen === 'yardim') { app.screen = 'menu'; Audio.ui(); return true; } if (app.screen !== 'oyun' || !app.paused) return false; anaMenu(); return true; },
  paylas: () => Market.acik || app.screen !== 'oyun' || !app.game || app.game.state !== 'over' || app.mode === 'izle' || app.tut ? '' : `Tebeşir Kalesi'nde maç bitti: MAVİ ${app.game.castleHp(0)} – KIRMIZI ${app.game.castleHp(1)}. Kaleni yıkabilir miyim?` });
gorunumKur();
requestAnimationFrame(frame);
})();
