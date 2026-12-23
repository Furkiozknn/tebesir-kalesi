// Tebeşir Kalesi mantık testleri: node tests/test.js
'use strict';
const T = require('../mantik.js');
let passed = 0, failed = 0;
function ok(c, m) { if (!c) throw new Error(m); }
function test(name, fn) {
  try { fn(); passed++; console.log('GECTI  ' + name); }
  catch (e) { failed++; console.log('KALDI  ' + name + ': ' + e.message); }
}
const IDLE = { mx: 0, my: 0, hit: false, draw: false };
function solo(opts) {               // botsuz oyun: herkes elle sürülür
  const g = new T.Game(Object.assign({ seed: 3, ctrl: ['oyuncu1', 'oyuncu2', 'oyuncu3', 'oyuncu4'] }, opts));
  g.ballT = 999;                    // gülle gelmesin
  return g;
}
function run(g, sec, inp) { for (let i = 0; i < sec * 60; i++) { g.step(1 / 60, inp ? inp(g) : null); g.drain(); } }
function park(g, ids) { for (const i of ids) { const h = g.heroes[i]; h.x = 300 + i * 40; h.y = 120; h.vx = h.vy = 0; } }
function straightPath(g, x0, x1, y, team) {
  const pts = []; for (let x = x0; x <= x1; x += 14) pts.push({ x, y });
  g.paths.push({ team: team || 0, owner: 0, pts, age: 0, live: false });
}

test('ayni_tohum_ayni_mac', () => {
  const a = new T.Game({ seed: 9, ctrl: ['bot', 'bot', 'bot', 'bot'] }), b = new T.Game({ seed: 9, ctrl: ['bot', 'bot', 'bot', 'bot'] });
  run(a, 40); run(b, 40);
  ok(a.castleHp(0) === b.castleHp(0) && a.castleHp(1) === b.castleHp(1) && a.heroes[0].x === b.heroes[0].x, 'farkli');
});

test('yol_cizim_yonunde_hizlandirir', () => {
  const g = solo(); park(g, [1, 2, 3]);
  straightPath(g, 300, 1000, 400);
  const h = g.heroes[0]; h.x = 320; h.y = 400; h.vx = 120; h.vy = 0;
  run(g, 1.2, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(h.vx > 400, 'yolda hiz ' + h.vx.toFixed(0));
  const g2 = solo(); park(g2, [1, 2, 3]);
  const h2 = g2.heroes[0]; h2.x = 320; h2.y = 400; h2.vx = 120;
  run(g2, 1.2, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(Math.abs(h2.vx) < 30, 'yolsuz duruyor ' + h2.vx.toFixed(0));
});

test('yol_iki_yonde_acik_ters_yon_zayif', () => {
  const g = solo(); park(g, [0, 1, 3]);
  straightPath(g, 300, 1000, 400, 0);        // mavinin yolu, sağa çizildi
  const e = g.heroes[2]; e.x = 980; e.y = 400; e.vx = -120; e.vy = 0;   // kırmızı ters yönde
  run(g, 1.0, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(e.vx < -150, 'ters yonde de kayar ' + e.vx.toFixed(0));
  const g2 = solo(); park(g2, [0, 1, 3]);
  straightPath(g2, 300, 1000, 400, 0);
  const f = g2.heroes[2]; f.x = 320; f.y = 400; f.vx = 120;
  run(g2, 1.0, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(f.vx > -e.vx, 'cizim yonu daha hizli');
});

test('yolda_duran_kaymaz', () => {
  const g = solo(); park(g, [1, 2, 3]);
  straightPath(g, 300, 1000, 400);
  const h = g.heroes[0]; h.x = 600; h.y = 400; h.vx = h.vy = 0;
  run(g, 1, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(Math.abs(h.x - 600) < 1, 'kaydi');
});

test('dost_da_kayar', () => {
  const g = solo(); park(g, [0, 2, 3]);
  straightPath(g, 300, 1000, 400, 0);
  const d = g.heroes[1]; d.x = 320; d.y = 400; d.vx = 120;
  run(g, 1, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(d.vx > 300, 'dost kaymadi');
});

test('tebesir_harcanir_ve_dolar', () => {
  const g = solo(); park(g, [1, 2, 3]);
  const h = g.heroes[0]; h.x = 300; h.y = 400;
  run(g, 1.0, () => [{ mx: 1, my: 0, draw: true }, IDLE, IDLE, IDLE]);
  ok(h.ink < T.INK.max - 150 && g.paths.length === 1 && g.paths[0].pts.length > 10, 'cizim yok');
  const used = h.ink;
  run(g, 0.2, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(g.paths[0].live === false, 'cizim bitmedi');
  run(g, 2, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(h.ink > used + 80, 'dolmadi');
  run(g, T.PATH.life, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(g.paths.length === 0, 'yol silinmedi');
});

test('tebesir_bitince_cizim_durur', () => {
  const g = solo(); park(g, [1, 2, 3]);
  const h = g.heroes[0]; h.x = 100; h.y = 200; h.ink = 60;
  run(g, 2, () => [{ mx: 1, my: 0, draw: true }, IDLE, IDLE, IDLE]);
  const total = g.paths.reduce((a, p) => a + p.pts.length, 0);
  ok(total <= 7, 'fazla nokta ' + total);
});

test('dosta_vurus_yok_dusmana_var', () => {
  const g = solo();
  const a = g.heroes[0], f = g.heroes[1], e = g.heroes[2];
  a.x = 500; a.y = 300; a.face = 0; f.x = 545; f.y = 300; e.x = 500; e.y = 600;
  g.step(1 / 60, [{ hit: true }, IDLE, IDLE, IDLE]);
  ok(f.hp === T.HERO.hp, 'dost hasar aldi');
  e.x = 545; e.y = 300; f.x = 300; f.y = 600; a.cd = 0;
  g.step(1 / 60, [{ hit: true }, IDLE, IDLE, IDLE]);
  ok(e.hp === T.HERO.hp - 1, 'dusman hasar almadi');
});

test('nakavt_ve_dogma', () => {
  const g = solo(); const e = g.heroes[2];
  e.hp = 1; e.x = 545; e.y = 300; const a = g.heroes[0]; a.x = 500; a.y = 300; a.face = 0;
  g.step(1 / 60, [{ hit: true }, IDLE, IDLE, IDLE]);
  ok(e.dead > 0, 'olmedi');
  run(g, T.HERO.respawn + 0.1, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(e.dead <= 0 && e.hp === T.HERO.hp && e.x > 1000, 'dogmadi');
});

test('gulle_kaleyi_yikar', () => {
  const g = solo(); park(g, [0, 1, 2, 3]);
  const r = T.castleRect(1);
  g.ball = { x: r.x - 200, y: T.CY, vx: 600, vy: 0, r: T.BALL.r, last: 0, lastId: 0, spin: 0 };
  const before = g.castleHp(1);
  run(g, 1, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(g.castleHp(1) < before - 2 && g.ball === null, 'hasar yok');
  ok(g.heroes[0].stats.castleDmg >= 3, 'istatistik');
});

test('yavas_gulle_hasar_vermez', () => {
  const g = solo(); park(g, [0, 1, 2, 3]);
  const r = T.castleRect(1);
  g.ball = { x: r.x - 60, y: T.CY, vx: 120, vy: 0, r: T.BALL.r, last: 0, lastId: 0, spin: 0 };
  run(g, 1.5, () => [IDLE, IDLE, IDLE, IDLE]);
  ok(g.castleHp(1) === g.castleMax() && g.ball !== null, 'yavas gulle hasar verdi');
});

test('yikim_mac_biter', () => {
  const g = solo();
  g.castles[1].seg = [0, 0, 0, 1];
  g.damageCastle(1, T.CY, 3, null);
  g.step(1 / 60, null);
  ok(g.state === 'over' && g.winner === 0 && g.why === 'yikim', 'bitmedi');
});

test('sure_bitince_can_karsilastirilir_ve_uzatma', () => {
  const g = solo(); g.left = 0.01;
  g.step(1 / 60, null);
  ok(g.overtime && g.state === 'play', 'uzatma yok');
  g.castles[0].seg[0] -= 1; g.left = 0.01;
  g.step(1 / 60, null);
  ok(g.state === 'over' && g.winner === 1 && g.why === 'sure', 'kazanan yanlis');
});

test('bot_maclari_saglam', () => {
  for (let s = 1; s <= 12; s++) {
    const g = new T.Game({ seed: s, ctrl: ['bot', 'bot', 'bot', 'bot'], skill: [s % 3, 1, 2, s % 2] });
    let n = 0; while (g.state === 'play' && n < 60 * 260) { g.step(1 / 60); g.drain(); n++; }
    ok(g.state === 'over', 'bitmedi ' + s);
    for (const h of g.heroes) ok(isFinite(h.x) && isFinite(h.y) && h.x >= T.F.x0 && h.x <= T.F.x1, 'konum bozuk ' + s);
  }
});

test('yol_kullanan_bot_takimi_avantajli', () => {
  let w = 0, l = 0;
  for (let s = 1; s <= 40; s++) {
    const g = new T.Game({ seed: s, ctrl: ['bot', 'bot', 'bot', 'bot'] });
    g.bots[2].usePaths = 0; g.bots[3].usePaths = 0;
    let n = 0; while (g.state === 'play' && n < 60 * 260) { g.step(1 / 60); g.drain(); n++; }
    if (g.winner === 0) w++; else if (g.winner === 1) l++;
  }
  ok(w > l, 'yol kullanan ' + w + '-' + l);
});

test('arenalar_simetrik_ve_gulle_yeri_bos', () => {
  for (const a of T.ARENAS) {
    for (const k of a.rocks) {
      ok(a.rocks.some(m => Math.abs(m.x - (1280 - k.x)) < 0.01 && Math.abs(m.y - (2 * T.CY - k.y)) < 0.01 && m.r === k.r), a.ad + ' simetrik degil');
      ok(T.len(k.x - 640, Math.max(0, Math.abs(k.y - T.CY) - 60)) > k.r + T.BALL.r, a.ad + ' gulle dogma yerinde kaya');
    }
  }
});

test('arena_kayasi_carpisir', () => {
  const g = new T.Game({ seed: 3, ctrl: ['oyuncu1', 'bos', 'bos', 'bos'], arena: 2 });
  const k = g.rocks[0], h = g.heroes[0];
  h.x = k.x - k.r - 40; h.y = k.y;
  for (let i = 0; i < 90; i++) g.step(1 / 60, [{ mx: 1, my: 0 }]);
  ok(T.len(h.x - k.x, h.y - k.y) >= k.r + h.r - 0.5, 'kayanin icine girdi');
});

test('arenalarda_bot_maclari_biter', () => {
  for (const arena of [1, 2]) for (let s = 1; s <= 3; s++) {
    const g = new T.Game({ seed: s, ctrl: ['bot', 'bot', 'bot', 'bot'], arena });
    let n = 0; while (g.state === 'play' && n < 60 * 300) { g.step(1 / 60); g.drain(); n++; }
    ok(g.state === 'over', 'bitmedi');
  }
});

test('duvar_gulleyi_ve_rakibi_durdurur', () => {
  const g = new T.Game({ seed: 3, ctrl: ['oyuncu1', 'bos', 'oyuncu2', 'bos'] }); const [h, , e] = g.heroes;
  h.x = 420; h.y = T.CY - 90; h.kind = 'duvar';
  for (let i = 0; i < 50; i++) g.step(1 / 60, [{ mx: 0, my: 1, draw: true }]);
  g.step(1 / 60, []); const p = g.paths[0]; ok(p && p.kind === 'duvar' && h.kind === null, 'duvar cizilmedi');
  h.x = 300; h.y = 640; g.ball = { x: 520, y: T.CY, vx: -650, vy: 0, r: T.BALL.r, last: 1, lastId: 2, spin: 0 };
  e.x = 560; e.y = T.CY + 40;
  let mn = 999; for (let i = 0; i < 60; i++) { g.step(1 / 60, [null, null, { mx: -1, my: 0 }]); if (g.ball) mn = Math.min(mn, g.ball.x); mn = Math.min(mn, e.x); }
  ok(mn > 418, 'duvardan gecti ' + mn);
  for (let i = 0; i < 60 * 10; i++) g.step(1 / 60, []); ok(!g.paths.includes(p), 'duvar silinmedi');
});
test('ates_yolu_gulleyi_yakar_ve_silgi_siler', () => {
  const g = new T.Game({ seed: 3, ctrl: ['oyuncu1', 'bos', 'bos', 'bos'] });
  g.paths.push({ team: 0, owner: 0, kind: 'ates', live: false, age: 0, pts: [{ x: 700, y: T.CY }, { x: 900, y: T.CY }] });
  g.paths.push({ team: 1, owner: 2, kind: null, live: false, age: 0, pts: [{ x: 700, y: 120 }, { x: 900, y: 120 }] });
  g.ball = { x: 690, y: T.CY, vx: 400, vy: 0, r: T.BALL.r, last: 0, lastId: 0, spin: 0 };
  let ign = false; for (let i = 0; i < 20; i++) { g.step(1 / 60, []); for (const e of g.drain()) if (e.type === 'ignite') ign = true; }
  ok(ign && g.ball.hot > 0, 'gulle yanmadi');
  g.special = { x: 500, y: 500, kind: 'silgi', t: 0 }; g.heroes[0].x = 500; g.heroes[0].y = 500; g.step(1 / 60, []);
  ok(g.paths.every(p => p.team === 0) && g.paths.length === 1 && !g.special, 'silgi calismadi');
});
test('ozel_tebesir_bos_yerde_dogar', () => {
  for (const arena of [0, 1, 2]) for (let s = 1; s < 20; s++) {
    const g = new T.Game({ seed: s, ctrl: ['bos', 'bos', 'bos', 'bos'], arena }); for (let i = 0; i < 60 * 13; i++) g.step(1 / 60, []);
    ok(g.special && g.rocks.every(k => T.len(k.x - g.special.x, k.y - g.special.y) > k.r + T.SPECIAL.r), 'ozel tebesir kayada');
  }
});

test('turnuva_kurasi_ve_turlari', () => {
  for (let s = 1; s < 60; s++) {
    const t = new T.Turnuva(s); ok(new Set(t.turlar[0]).size === 8 && t.turlar[0][0] === 0, 'kura bozuk');
    const g = []; while (!t.bitti) { g.push(t.rakip.ad); t.sonuc(true); ok(T.Turnuva.ac(JSON.parse(JSON.stringify(t))), 'kayit acilmadi'); }
    ok(t.bitti === 1 && new Set(g).size === 3 && t.turlar[3][0] === 0, 'kupa');
    const e = new T.Turnuva(s); e.sonuc(true); e.sonuc(false); ok(e.bitti === -1 && e.tur === 1 && e.turlar[2][0] !== 0 && T.Turnuva.ac(JSON.parse(JSON.stringify(e))), 'elenme');
    const son = JSON.stringify(e); e.sonuc(true); ok(JSON.stringify(e) === son, 'biten turnuva degisti');
  }
  for (const b of [null, {}, { tur: 1, turlar: [[0, 1]] }, { tur: 5, turlar: [] }, { tur: 0, turlar: [[0, 1, 2, 3, 4, 5, 6, 99]] }]) ok(T.Turnuva.ac(b) === null, 'bozuk kayit kabul');
  const t = new T.Turnuva(3); ok(t.beceri(0) === 0 && t.beceri(1) === 0 && t.beceri(2) === 1, 'ceyrek becerisi'); t.tur = 2; ok(t.beceri(2) === 2 && t.beceri(1) === 2, 'final becerisi');
});
if (process.argv.includes('turnuva')) for (let k = 1; k < 8; k++) {   // denge: her takım normal bir takıma karşı
  const s = [0, 0, 0]; for (let i = 0; i < 30; i++) {
    const g = new T.Game({ seed: 900 + i, ctrl: ['bot', 'bot', 'bot', 'bot'], skill: [1, 1, 1, 1], arena: i % 3 }); T.takimUygula(g, T.TAKIMLAR[k]);
    while (g.state === 'play') { g.step(1 / 60); g.drain(); } s[g.winner < 0 ? 2 : g.winner]++;
  }
  console.log(T.TAKIMLAR[k].ad, 'kazandi', s[1], 'kaybetti', s[0], 'berabere', s[2]);
}

test('market_donanimi_yalniz_mavi_insana_ve_kaleye', () => {
  const g = new T.Game({ seed: 3, ctrl: ['oyuncu1', 'bot', 'bot', 'bot'], ek: { murekkep: 0.36, hiz: 0.12, harc: 2, nobetci: 1 } }), n = new T.Game({ seed: 3, ctrl: ['oyuncu1', 'bot', 'bot', 'bot'] });
  ok(g.castleMax(0) === 44 && g.castleMax(1) === 36 && g.castleHp(0) === 44 && n.castleMax(0) === 36, 'kale cani'); ok(g.heroes[0].inkMax > 700 && g.heroes[1].inkMax === T.INK.max && g.heroes[0].speedMul === 1.12 && g.heroes[1].speedMul === n.heroes[1].speedMul, 'donanim yanlis kahramana');
  g.damageCastle(0, T.CY - 100, 20, null); ok(g.castles[0].seg[0] === 4 && !g.drain().some(e => e.type === 'segdown'), 'nobetci tutmadi'); g.damageCastle(0, T.CY - 100, 20, null); ok(g.castles[0].seg[0] === 0 && g.drain().some(e => e.type === 'segdown'), 'nobetci iki kez tuttu');
  const e = new T.Game({ seed: 3, ctrl: ['bos', 'bos', 'bos', 'bos'], ek: { harc: 2 } }); e.left = 0.001; e.step(1 / 60); ok(e.overtime, 'harcli kale vurulmadan sureyi kazandi');
});
test('market_cep_atesi_ve_teneffus_zili', () => {
  const g = new T.Game({ seed: 5, ctrl: ['oyuncu1', 'bos', 'bot', 'bot'], special: false }); for (let i = 0; i < 120; i++) g.step(1 / 60);
  ok(g.cepAtes(g.heroes[0]) && !g.cepAtes(g.heroes[0]) && g.heroes[0].kind === 'ates', 'cep atesi'); ok(g.zilCal() && !g.zilCal(), 'zil');
  for (let i = 0; i < 60; i++) g.step(1 / 60); const [x, y] = [g.heroes[2].x, g.heroes[2].y]; for (let i = 0; i < 90; i++) g.step(1 / 60); ok(Math.hypot(g.heroes[2].x - x, g.heroes[2].y - y) < 12, 'bot zilde yurudu');
  for (let i = 0; i < 180; i++) g.step(1 / 60); ok(Math.hypot(g.heroes[2].x - x, g.heroes[2].y - y) > 20, 'bot zilden sonra yurumedi');
});

console.log(`SONUC: ${passed} gecti, ${failed} kaldi`);
process.exit(failed ? 1 : 0);
