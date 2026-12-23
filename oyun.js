// Tebeşir Kalesi — görünüm, ses, girdi. Mantık mantik.js içinde (TK).
'use strict';
(function () {
const T = window.TK;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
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
function fit() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', fit); fit();

const params = new URLSearchParams(location.search);

// ------------------------------------------------------------------ kayıt
const SAVE_KEY = 'tebesir_v1';
function loadSave() {
  const d = { zorluk: 1, ses: true, muzik: true, oynanan: 0, galibiyet: 0, ilk: true, arena: 3 };   // arena 3 = karışık
  try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); if (j && typeof j === 'object') Object.assign(d, j); } catch (e) { /* bozuk kayıt: varsayılan */ }
  d.zorluk = [0, 1, 2].includes(d.zorluk) ? d.zorluk : 1;
  d.turnuva = T.Turnuva.ac(d.turnuva); d.kupa = Math.max(0, d.kupa | 0);
  return d;
}
const save = loadSave();
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* özel kip */ } }

// ------------------------------------------------------------------ ses (WebAudio, kodla)
const Audio = (() => {
  let ac = null, master = null, mus = null, noiseBuf = null, lastChalk = 0;
  function init() {
    if (ac) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = save.ses ? 0.5 : 0; master.connect(Ortak.ses(ac));
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // müzik: Abstraction (CC0), bkz. muzik/KAYNAK.txt; dosya açılamazsa oyun müziksiz sürer
      mus = ac.createGain(); mus.gain.value = save.muzik ? 0.26 : 0; mus.connect(master);
      fetch('muzik/tahta.ogg').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { const m = ac.createBufferSource(); m.buffer = b; m.loop = true; m.connect(mus); m.start(); window.__muzik = b.duration; }).catch(() => { });
    } catch (e) { ac = null; }
  }
  function apply() { if (master) master.gain.value = save.ses ? 0.5 : 0; if (mus) mus.gain.value = save.muzik ? 0.26 : 0; }
  function noise(dur, f, q, vol, type) {
    if (!ac) return;
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const fl = ac.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
    const g = ac.createGain(); const t = ac.currentTime;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function tone(f0, f1, dur, vol, type) {
    if (!ac) return;
    const o = ac.createOscillator(); o.type = type || 'sine';
    const g = ac.createGain(); const t = ac.currentTime;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  const P = {
    chalk() { if (!ac || ac.currentTime - lastChalk < 0.07) return; lastChalk = ac.currentTime; noise(0.07, 3200 + Math.random() * 1800, 3, 0.10); },
    swing() { noise(0.12, 900, 0.8, 0.10, 'highpass'); },
    hit() { tone(180, 60, 0.12, 0.35, 'triangle'); noise(0.06, 1500, 1, 0.15); },
    bump() { tone(240, 120, 0.06, 0.12, 'triangle'); },
    kick() { tone(110, 45, 0.18, 0.45, 'sine'); noise(0.05, 600, 1, 0.2); },
    wall() { tone(90, 50, 0.1, 0.18, 'sine'); },
    castle(big) { noise(big ? 0.45 : 0.18, big ? 380 : 700, 0.7, big ? 0.45 : 0.22, 'lowpass'); tone(big ? 70 : 110, 35, big ? 0.4 : 0.15, big ? 0.4 : 0.2); },
    segdown() { noise(0.9, 260, 0.6, 0.5, 'lowpass'); tone(60, 28, 0.8, 0.4); },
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
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.25, 0.18, 'triangle'), i * 120)); },
  };
  return Object.assign({ init, apply }, P);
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
(function buildBg() {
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
})();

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
  { id: 'zorluk', label: () => 'Zorluk: ' + ['Kolay', 'Normal', 'Zor'][save.zorluk], desc: 'rakip botların tepkisi ve nişanı' },
  { id: 'arena', label: () => 'Arena: ' + ARENA_AD(), desc: 'Kayalık: iki kaya · Geçit: ortada kaya duvarı · Dağınık: yan kayalar · Karışık: her maç başka' },
  { id: 'ses', label: () => 'Ses: ' + (save.ses ? 'Açık' : 'Kapalı'), desc: '' },
  { id: 'muzik', label: () => 'Müzik: ' + (save.muzik ? 'Açık' : 'Kapalı'), desc: '' },
  { id: 'yardim', label: () => 'Nasıl oynanır', desc: '' },
]);

if (save.ilk) app.sel = MENU.findIndex(m => m.id === 'ogretici');   // ilk açılışta öğretici seçili gelir
function newGame(mode, seed) {
  app.mode = mode;
  const tr = mode === 'turnuva' ? save.turnuva : null;
  const zor = tr ? tr.beceri(save.zorluk) : save.zorluk;
  const ctrl = { tek: ['oyuncu1', 'bot', 'bot', 'bot'], birlikte: ['oyuncu1', 'oyuncu2', 'bot', 'bot'], turnuva: ['oyuncu1', 'bot', 'bot', 'bot'], karsi: ['oyuncu1', 'bot', 'oyuncu2', 'bot'], izle: ['bot', 'bot', 'bot', 'bot'], ogretici: ['oyuncu1', 'bos', 'bos', 'bos'] }[mode];
  const skill = mode === 'izle' ? [1, 1, 1, 1] : mode === 'karsi' ? [1, 1, 1, 1] : [1, 1, zor, zor];
  const sd = seed || (Math.random() * 1e9) | 0;
  const arena = mode === 'ogretici' ? 0 : tr ? tr.tur : params.has('arena') ? Number(params.get('arena')) : save.arena === 3 ? sd % 3 : save.arena;
  app.game = new T.Game({ seed: sd, ctrl, skill, arena, special: mode !== 'ogretici' });
  app.rakip = tr ? tr.rakip : null; app.tur = tr ? tr.tur : 0;
  if (tr) T.takimUygula(app.game, tr.rakip);
  app.tut = null;
  if (mode === 'ogretici') {             // kukla rakip ortada durur; saat işlemez
    const d = app.game.heroes[2]; d.x = 820; d.y = T.CY - 170;
    app.tut = { i: 0, t: 0, x: app.game.heroes[0].x, y: app.game.heroes[0].y, dist: 0, done: false };
  }
  app.view = { heroes: app.game.heroes.map(() => ({ trail: [], flash: 0, swingA: 0 })), ballTrail: [] };
  app.fx = []; app.shake = 0; app.hitstop = 0; app.count = mode === 'izle' ? 0.01 : mode === 'ogretici' ? 1.0 : 3.0; app.paused = false;
  app.screen = 'oyun'; app.endT = 0;
  app.hints = save.ilk && mode !== 'izle' && mode !== 'ogretici' ? [
    { t: 3.5, s: 'Gülleyi karşı kaleye vur: hızlı gülle kaleyi yıkar.' },
    { t: 10, s: 'Yol tuşunu basılı tut: arkanda tebeşir yol kalır.' },
    { t: 17, s: 'Yol herkesi kaydırır: dostu, düşmanı, gülleyi. Çizdiğin yönde daha hızlı.' },
    { t: 24, s: 'Ortada özel tebeşir belirir: sıradaki çizgin duvar ya da ateş olur.' },
  ] : [];
  if (mode !== 'izle') { save.ilk = false; writeSave(); }
}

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
window.addEventListener('blur', () => { keys.clear(); if (app.screen === 'oyun' && app.game && app.game.state === 'play' && app.mode !== 'izle') app.paused = true; });
cv.addEventListener('mousedown', e => {
  Audio.init();
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  uiClick(x, y);
});
cv.addEventListener('mousemove', e => {
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (app.screen === 'menu') { const i = menuHit(x, y); if (i >= 0) app.sel = i; }
});

// ------------------------------------------------------------------ menü düzeni
const MENU_X = 640, MENU_Y0 = 242, MENU_STEP = 36;
// dokunmatikte iki sütun: 36 birimlik satır parmak için küçük kalıyordu
const menuYer = i => Ortak.dok ? { x: i % 2 ? 865 : 415, y: 262 + (i >> 1) * 64, h: 32 } : { x: MENU_X, y: MENU_Y0 + i * MENU_STEP, h: 18 };
function menuHit(x, y) {
  for (let i = 0; i < MENU.length; i++) { const p = menuYer(i); if (Math.abs(y - p.y) < p.h && Math.abs(x - p.x) < 210) return i; }
  return -1;
}
function menuDo(i) {
  const m = MENU[i]; Audio.ui();
  if (m.id === 'turnuva') turnuvaAc();
  else if (MODES.some(x => x.id === m.id)) newGame(m.id);
  else if (m.id === 'zorluk') { save.zorluk = (save.zorluk + 1) % 3; writeSave(); }
  else if (m.id === 'arena') { save.arena = (save.arena + 1) % 4; writeSave(); }
  else if (m.id === 'ses') { save.ses = !save.ses; writeSave(); Audio.apply(); }
  else if (m.id === 'muzik') { save.muzik = !save.muzik; writeSave(); Audio.apply(); }
  else if (m.id === 'yardim') app.screen = 'yardim';
}
function turnuvaAc() {
  if (!save.turnuva) { save.turnuva = new T.Turnuva((Math.random() * 1e9) | 0); writeSave(); }
  app.screen = 'turnuva';
}
function turnuvaDevam() {              // sıradaki maç; turnuva bittiyse yenisi
  Audio.ui();
  if (save.turnuva.bitti) { save.turnuva = null; turnuvaAc(); }
  else newGame('turnuva');
}
// maç bitti: turnuvada berabere kalan maç yeniden oynanır, öbürleri kura tablosuna döner
function sonra() { if (app.mode === 'turnuva' && app.game.winner >= 0) turnuvaAc(); else newGame(app.mode); }
function uiKey(code) {
  if (app.screen === 'menu') {
    if (code === 'ArrowDown' || code === 'KeyS') { app.sel = (app.sel + 1) % MENU.length; Audio.ui(); }
    else if (code === 'ArrowUp' || code === 'KeyW') { app.sel = (app.sel + MENU.length - 1) % MENU.length; Audio.ui(); }
    else if (code === 'Enter' || code === 'Space' || code === 'KeyF') menuDo(app.sel);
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
      app.paused = !app.paused; Audio.ui(); return true;
    } else if (app.paused && code === 'KeyM') { app.screen = 'menu'; app.paused = false; }
    else if (app.paused && (code === 'Enter' || code === 'Space')) { app.paused = false; return true; }
    else if (app.tut && app.tut.done && code === 'Enter') { newGame('tek'); return true; }
    else if (g.state === 'over' && app.endT > 0.8 && (code === 'Enter' || code === 'KeyR')) sonra();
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
      if (Math.abs(y - 596) < 22 && Math.abs(x - 540) < 90) sonra();
      else if (Math.abs(y - 596) < 22 && Math.abs(x - 740) < 90) app.screen = 'menu';
    } else if (app.paused) { if (Ortak.dok && x > 640) app.screen = 'menu'; if (!Ortak.dok || Math.abs(x - 640) < 200) app.paused = false; }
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
function floatText(x, y, s, col) { app.fx.push({ k: 'yazi', x, y, vx: 0, vy: -40, life: 1.1, t: 0, s, col }); }
function banner(s, col, dur) { app.banner = { s, col: col || PAL.tebesir, t: 0, dur: dur || 1.6 }; }
function teamName(t) { return t ? 'KIRMIZI' : 'MAVİ'; }
function handleEvents() {
  const g = app.game;
  for (const e of g.drain()) {
    switch (e.type) {
      case 'chalk': if (Math.random() < 0.5) puff(e.x, e.y, PAL.yol, 1, 20, 0.4); Audio.chalk(); break;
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
      case 'segdown': Audio.segdown(); app.shake = 16; banner(`${teamName(e.team)} kalesinin burcu yıkıldı!`, PAL.takim[e.team], 1.6); break;
      case 'ballbreak': chips(e.x, e.y, PAL.gulle, 12); break;
      case 'ballspawn': puff(e.x, e.y, PAL.gulle, 14, 70, 0.7); Audio.spawn(); break;
      case 'dry': Audio.dry(); break;
      case 'special': Audio.special(); puff(e.x, e.y, OZEL[e.kind].col, 12, 60, 0.6); break;
      case 'specialget': Audio.get(); puff(e.x, e.y, OZEL[e.kind].col, 16, 110, 0.6); floatText(e.x, e.y - 34, OZEL[e.kind].ad, OZEL[e.kind].col); break;
      case 'erase': Audio.erase(); if (e.n) banner(teamName(g.heroes[e.id].team) + ' rakip yolları sildi', PAL.tebesir, 1.4); break;
      case 'ignite': Audio.ignite(); puff(e.x, e.y, OZEL.ates.col, 14, 120, 0.5); break;
      case 'chalkwall': Audio.wall(); puff(e.x, e.y, PAL.tebesir, 7, 90, 0.4); app.shake = Math.max(app.shake, 3); break;
      case 'overtime': banner('UZATMA: 1 dakika daha, kalesi sağlam olan kazanır', PAL.yol, 2.2); Audio.whistle(); break;
      case 'over': Audio.whistle(); setTimeout(() => Audio.win(), 400); onOver(e); break;
    }
  }
}
function onOver(e) {
  app.endT = 0;
  if (app.mode === 'izle') return;
  save.oynanan++;
  const mine = app.mode === 'karsi' ? -1 : 0;
  if (mine === 0 && e.winner === 0) save.galibiyet++;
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
  { s: 'Gülleyi sağdaki kırmızı kaleye vur! İpucu: kaleye doğru yol çiz, gülleyi üstünden yolla.', ok: (g, h) => h.stats.castleDmg >= 1 },
];
function stepTutorial(dt) {
  const t = app.tut, g = app.game, h = g.heroes[0];
  g.left = T.MATCH;
  t.dist += T.len(h.x - t.x, h.y - t.y); t.x = h.x; t.y = h.y; t.t += dt;
  if (t.done) return;
  if (TUT[t.i].ok(g, h, t) && t.t > 0.6) {
    t.i++; t.t = 0; Audio.beep(true);
    if (t.i >= TUT.length) { t.done = true; banner('HAZIRSIN!', PAL.yol, 2.5); }
  }
}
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
function update(dt) {
  app.t += dt;
  wob = Math.floor(app.t * 10);
  for (const f of app.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.k === 'tas') { f.vy += 600 * dt; f.vx *= 0.98; f.rot += dt * 8; } else { f.vx *= 0.92; f.vy *= 0.92; } }
  app.fx = app.fx.filter(f => f.t < f.life);
  if (app.fx.length > 400) app.fx.splice(0, app.fx.length - 400);
  if (app.banner) { app.banner.t += dt; if (app.banner.t > app.banner.dur) app.banner = null; }
  app.shake = Math.max(0, app.shake - dt * 30);
  if (app.screen !== 'oyun') { pressed.clear(); if (app.menuGame && app.menuGame.state === 'play') { app.menuGame.step(dt); app.menuGame.drain(); } return; }
  const g = app.game;
  if (g.state === 'over') { app.endT += dt; pressed.clear(); return; }
  if (app.paused) { pressed.clear(); return; }
  if (app.count > 0) {
    const before = Math.ceil(app.count); app.count -= dt; const after = Math.ceil(app.count);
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
  // izler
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
  for (const h of app.hints) h.t -= dt;
}

// ------------------------------------------------------------------ çizim: oyun
// tahtanın köşelerindeki solgun karalamalar: Kenney, Scribble Dungeons (CC0), bkz. doku/KAYNAK.txt
const karalama = new Image(); karalama.src = 'doku/cizimler.png';
const KARALAMA = [[0, 300, 130, 92, -0.15], [1, 985, 650, 58, 0], [2, 985, 125, 74, 0.1], [3, 300, 650, 66, 0.2], [2, 232, 385, 60, 0.4], [7, 1048, 385, 56, 0], [4, 560, 655, 50, -0.1], [5, 720, 112, 54, 0.15], [6, 865, 290, 46, 0.5], [7, 415, 480, 44, 0.3]];   // [çizim, x, y, boy, açı]
function drawKaralama() {
  if (!karalama.naturalWidth) return;
  ctx.globalAlpha = 0.17;
  for (const [i, x, y, b, a] of KARALAMA) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(karalama, i % 6 * 128, (i / 6 | 0) * 128, 128, 128, -b / 2, -b / 2, b, b); ctx.restore(); }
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
  chalkLine([[fxp, fy], [fxp, fy - 34]], PAL.tebesir, 3, t * 9 + 1);
  const wave = Math.sin(app.t * 5 + t) * 4;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(fxp, fy - 34); ctx.lineTo(fxp + (t ? -28 : 28), fy - 27 + wave); ctx.lineTo(fxp, fy - 20); ctx.fill();
}
const OZEL = { duvar: { ad: 'DUVAR TEBEŞİRİ', col: '#eeeadf' }, ates: { ad: 'ATEŞ TEBEŞİRİ', col: '#ff8a4a' }, silgi: { ad: 'SİLGİ', col: '#c9a7e8' } };
function drawSpecial() {
  const s = app.game.special; if (!s) return;
  const c = OZEL[s.kind].col, y = s.y + Math.sin(app.t * 3) * 3, r = T.SPECIAL.r;
  ctx.fillStyle = 'rgba(15,25,22,0.55)'; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 7); ctx.fill();
  chalkCircle(s.x, s.y, r + Math.sin(app.t * 5) * 2, c, 3, 61);
  ozelSimge(s.kind, s.x, y, 1);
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
    const yc = p.kind === 'ates' ? OZEL.ates.col : PAL.yol;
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
    text(Math.ceil(h.dead) + '', x, y, 16, col);
    return;
  }
  const blink = h.inv > 0 && Math.floor(app.t * 16) % 2 === 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(h.x + 4, h.y + 7, h.r, h.r * 0.75, 0, 0, 7); ctx.fill();
  ctx.fillStyle = v.flash > 0 ? PAL.tebesir : PAL.takimKoyu[h.team];
  ctx.globalAlpha = blink ? 0.4 : 1;
  ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, 7); ctx.fill();
  chalkCircle(h.x, h.y, h.r, col, 3.5, 120 + i * 3);
  // yön: tebeşir çubuğu / tokmak
  const fx = Math.cos(h.face), fy = Math.sin(h.face);
  chalkLine([[h.x + fx * (h.r - 2), h.y + fy * (h.r - 2)], [h.x + fx * (h.r + 13), h.y + fy * (h.r + 13)]], PAL.tebesir, 5, 130 + i, false, 0.5);
  ctx.globalAlpha = 1;
  // vuruş yayı
  if (v.swingA > 0) {
    ctx.globalAlpha = v.swingA; ctx.strokeStyle = PAL.tebesir; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(h.x, h.y, T.HERO.hitRange + 6, h.face - T.HERO.hitArc, h.face + T.HERO.hitArc); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // can noktaları
  for (let k = 0; k < T.HERO.hp; k++) {
    ctx.fillStyle = k < h.hp ? col : 'rgba(238,234,223,0.18)';
    ctx.beginPath(); ctx.arc(h.x - 10 + k * 10, h.y - h.r - 10, 3.2, 0, 7); ctx.fill();
  }
  // tebeşir (yol) yayı
  const ink = h.ink / T.INK.max;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(h.x, h.y, h.r + 7, Math.PI * 0.6, Math.PI * 2.4); ctx.stroke();
  ctx.strokeStyle = h.dry ? '#c46' : PAL.yol; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(h.x, h.y, h.r + 7, Math.PI * 0.6, Math.PI * (0.6 + 1.8 * ink)); ctx.stroke();
  if (h.kind) ozelSimge(h.kind, h.x + h.r + 14, h.y - h.r - 14, 0.75);       // elindeki özel tebeşir
  const tag = TAGS[app.game.ctrl[i]];
  if (tag) text(tag, h.x, h.y + h.r + 20, 14, col);
}
function drawFx() {
  for (const f of app.fx) {
    const k = 1 - f.t / f.life;
    if (f.k === 'toz') { ctx.globalAlpha = 0.6 * k; ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.5 - k * 0.5), 0, 7); ctx.fill(); }
    else if (f.k === 'tas') { ctx.globalAlpha = k; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillStyle = f.col; ctx.fillRect(-f.r / 2, -f.r / 2, f.r, f.r * 0.7); ctx.restore(); }
    else if (f.k === 'yazi') { ctx.globalAlpha = Math.min(1, k * 2); text(f.s, f.x, f.y, 20, f.col); }
  }
  ctx.globalAlpha = 1;
}
function hpBar(x, y, w, t, align) {
  const g = app.game, k = g.castleHp(t) / g.castleMax(), col = PAL.takim[t];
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
function drawGame() {
  const g = app.game;
  ctx.save();
  if (app.shake > 0) ctx.translate((Math.random() - 0.5) * app.shake, (Math.random() - 0.5) * app.shake);
  drawField();
  drawPaths();
  drawSpecial();
  drawCastle(0); drawCastle(1);
  drawBall();
  g.heroes.forEach(drawHero);
  drawFx();
  ctx.restore();
  drawHud();
  drawControlsHint();
  // ipuçları
  if (app.tut && g.state === 'play') drawTutorial();
  const h = app.hints.find(x => x.t <= 0 && x.t > -6);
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
  if (Ortak.dok) { chalkRect(460, 350, 170, 76, PAL.tebesir, 3, 301); text('Devam', 545, 388, 26, PAL.tebesir); chalkRect(650, 350, 170, 76, PAL.soluk, 3, 302); text('Ana menü', 735, 388, 26, PAL.soluk); return; }
  text('Enter / Boşluk: devam', 640, 360, 20, PAL.soluk);
  text('M: ana menü', 640, 395, 20, PAL.soluk);
}
function drawEnd() {
  const g = app.game, k = Math.min(1, app.endT * 3);
  ctx.globalAlpha = k;
  panel(300, 150, 680, 480);
  const w = g.winner;
  let title = w < 0 ? 'BERABERE' : `${teamName(w)} KAZANDI`;
  if (app.mode === 'tek' || app.mode === 'birlikte') title = w < 0 ? 'BERABERE' : w === 0 ? 'KALE SENİN!' : 'KALEN YIKILDI';
  if (app.mode === 'turnuva') title = w < 0 ? 'BERABERE' : w ? 'ELENDİN' : app.tur === 2 ? 'KUPA SENİN!' : 'TUR ATLADIN';
  text(title, 640, 200, 46, w < 0 ? PAL.tebesir : PAL.takim[w]);
  const why = { yikim: 'kale yerle bir oldu', sure: 'süre bitti: kalesi daha sağlam olan kazandı', berabere: 'iki kale de aynı durumda' }[g.why];
  text(why, 640, 245, 18, PAL.soluk);
  // istatistik tablosu
  const cols = [380, 520, 620, 720, 840];
  ['', 'kale hasarı', 'gülle', 'nakavt', 'tebeşir (m)'].forEach((s, i) => text(s, cols[i] + (i ? 0 : 40), 292, 15, PAL.soluk));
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
  chalkRect(450, 576, 180, 40, PAL.yol, 2.5, 310); text(app.mode === 'turnuva' && w >= 0 ? 'Tablo (Enter)' : 'Rövanş (Enter)', 540, 596, 18, PAL.yol);
  chalkRect(650, 576, 180, 40, PAL.tebesir, 2.5, 311); text('Menü (Esc)', 740, 596, 18, PAL.tebesir);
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
function drawMenuScene() {
  // arkada sessiz bir demo maç
  if (!app.menuGame || app.menuGame.state !== 'play') {
    app.menuGame = new T.Game({ seed: (Math.random() * 1e6) | 0, ctrl: ['bot', 'bot', 'bot', 'bot'], skill: [1, 1, 1, 1], arena: (Math.random() * 3) | 0 });
    app.menuView = null;
  }
  const real = app.game, realView = app.view;
  app.game = app.menuGame;
  if (!app.menuView) app.menuView = { heroes: app.menuGame.heroes.map(() => ({ trail: [], flash: 0, swingA: 0 })), ballTrail: [] };
  app.view = app.menuView;
  drawField(); drawPaths(); drawCastle(0); drawCastle(1); drawBall(); app.menuGame.heroes.forEach(drawHero);
  app.game = real; app.view = realView;
  ctx.fillStyle = 'rgba(16,26,23,0.72)'; ctx.fillRect(0, 0, W, H);
}
function drawMenu() {
  drawMenuScene();
  drawTitle(130, 74);
  text('Yolu sen çiz, kaleyi sen yık. Ama yol herkesi kaydırır.', 640, 205, 20, PAL.soluk);
  MENU.forEach((m, i) => {
    const { x, y } = menuYer(i), sel = i === app.sel;
    if (Ortak.dok) chalkRect(x - 210, y - 27, 420, 54, sel ? PAL.yol : PAL.soluk, sel ? 3 : 2, 400 + i);
    else if (sel) { chalkLine([[452, y + 18], [828, y + 18]], PAL.yol, 3, 400 + i); text('›', 450, y, 30, PAL.yol); }
    text(m.label(), x, y, sel ? 28 : 24, sel ? PAL.yol : PAL.tebesir);
  });
  const d = MENU[app.sel].desc;
  if (d) text(d, 640, Ortak.dok ? 650 : MENU_Y0 + MENU.length * MENU_STEP + 4, 17, PAL.soluk);
  text('Yukarı/aşağı + Enter ya da fare · tek klavyede iki kişi', 640, H - 32, 15, PAL.soluk);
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
function drawHelp() {
  drawMenuScene();
  panel(150, 50, 980, 620);
  text('NASIL OYNANIR', 640, 95, 38, PAL.tebesir);
  const L = [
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
  L.forEach((r, i) => { text(r[0], 230, 150 + i * 43, 20, PAL.yol, 'left'); text(r[1], 360, 150 + i * 43, 17, PAL.tebesir, 'left'); });
  text('1P: WASD · vur F/Boşluk · yol G/Sol Shift      2P: Oklar/IJKL · vur Enter/O · yol Sağ Shift/U', 640, 555, 16, PAL.soluk);
  text('Oyun kolu: sol çubuk · A/X vur · RB/B yol', 640, 585, 16, PAL.soluk);
  text('Esc / Enter: geri', 640, 630, 16, PAL.soluk);
}

// ------------------------------------------------------------------ döngü
function render() {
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
  fpsT += dt; fpsN++; if (fpsT >= 0.5) { app.fps = fpsN / fpsT; fpsT = 0; fpsN = 0; }
  acc = window.Dokunmatik.dik ? 0 : acc + dt;
  const STEP = 1 / 60;
  let n = 0;
  const t0 = performance.now();
  while (acc >= STEP && n < 6) { update(STEP); acc -= STEP; n++; }
  render();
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
window.__tk = { app, T, newGame, MENU, get fps() { return app.fps; } };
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
  duzen: () => {
    const g = app.game;
    if (app.screen !== 'oyun' || !g || app.mode === 'izle' || g.state === 'over' || (app.tut && app.tut.done) || app.paused) return null;   // duraklatınca düğmeler panelin içinde
    return [{ ad: 'Vur', tus: 'KeyF' }, { ad: 'Yol çiz', tus: 'KeyG' }];
  },
});
// dil, ses seviyesi, paylaşma
Ortak.kur({ adres: 'https://furkiozknn.github.io/tebesir-kalesi/', kaynak: ['Abstraction · FREE Music Loop Bundle · tallbeard.itch.io · CC0', 'Kenney · Scribble Dungeons · kenney-assets.itch.io · CC0'], menude: () => app.screen === 'menu' || app.screen === 'turnuva' || (app.screen === 'oyun' && app.paused), ust: () => app.screen === 'oyun' ? cv.getBoundingClientRect().height * 0.18 : 0,
  paylas: () => app.screen !== 'oyun' || !app.game || app.game.state !== 'over' || app.mode === 'izle' || app.tut ? '' : `Tebeşir Kalesi'nde maç bitti: MAVİ ${app.game.castleHp(0)} – KIRMIZI ${app.game.castleHp(1)}. Kaleni yıkabilir miyim?` });
requestAnimationFrame(frame);
})();
