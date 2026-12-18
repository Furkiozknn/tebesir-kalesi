// Oyuncu profilleri: 1. oyuncunun yerine davranışı ayarlı bot; takım arkadaşı normal bot.
// Kullanım: node tools/profiller.js [mac_sayisi]
'use strict';
const T = require('../mantik.js');
const N = Number(process.argv[2] || 20);

// profil: beceri, yol kullanma olasılığı, rol, ek bozucu (tepki çarpanı)
const PROFILES = {
  acemi:      { skill: 0, paths: 0.0, role: 'hucum', react: 1.6 },
  ortalama:   { skill: 1, paths: 0.5, role: 'hucum', react: 1.0 },
  usta:       { skill: 2, paths: 1.0, role: 'hucum', react: 0.8 },
  yolcu:      { skill: 1, paths: 1.0, role: 'hucum', react: 1.0 },   // her fırsatta yol çizer
  yolsuz:     { skill: 1, paths: 0.0, role: 'hucum', react: 1.0 },   // hiç yol çizmez
  savunmaci:  { skill: 1, paths: 0.3, role: 'savunma', react: 1.0 },
  dikkatsiz:  { skill: 0, paths: 0.6, role: 'hucum', react: 1.0 },
  sabirsiz:   { skill: 1, paths: 0.0, role: 'hucum', react: 0.6, noBall: true }, // gülleyle uğraşmaz, kaleye koşar
};

function play(profile, diff, seed) {
  const g = new T.Game({ seed, ctrl: ['bot', 'bot', 'bot', 'bot'], skill: [profile.skill, 1, diff, diff] });
  const b = g.bots[0];
  b.usePaths = profile.paths; b.react *= profile.react; g.heroes[0].role = profile.role;
  if (profile.role === 'savunma') g.heroes[1].role = 'hucum';
  if (profile.noBall) { const orig = b.goKick.bind(b); b.goKick = function (t) { if (this.g.ball && T.len(this.g.ball.x - this.h.x, this.g.ball.y - this.h.y) < 60) return orig(t); const r = T.castleRect(1); this.goal = { x: r.x - 26, y: this.h.y }; if (T.len(this.goal.x - this.h.x, 0) < 40) { this.aim = 0; this.wantHit = true; } }; }
  let n = 0;
  while (g.state === 'play' && n < 60 * 260) { g.step(1 / 60); g.drain(); n++; }
  const h = g.heroes[0];
  return { win: g.winner === 0 ? 1 : 0, lose: g.winner === 1 ? 1 : 0, time: g.time, dmg: h.stats.castleDmg, ink: h.stats.inkUsed, ko: h.stats.kills, yikim: g.why === 'yikim' ? 1 : 0 };
}

console.log(`profil       | zorluk | kazanma | kayip | sure sn | yikimla biten | oyuncu kale hasari | tebesir m`);
for (const [name, p] of Object.entries(PROFILES)) {
  for (const diff of [0, 1, 2]) {
    const s = { win: 0, lose: 0, time: 0, dmg: 0, ink: 0, yikim: 0 };
    for (let i = 1; i <= N; i++) { const r = play(p, diff, i * 101 + diff); for (const k in s) s[k] += r[k]; }
    console.log(`${name.padEnd(12)} | ${['kolay ', 'normal', 'zor   '][diff]} | ${String(s.win).padStart(3)}/${N}  | ${String(s.lose).padStart(3)}   | ${(s.time / N).toFixed(0).padStart(5)}   | ${String(s.yikim).padStart(5)}         | ${(s.dmg / N).toFixed(1).padStart(6)}             | ${(s.ink / N / 100).toFixed(1)}`);
  }
}
