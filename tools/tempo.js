// Tempo: maç içinde ilk olayların zamanı ve kale hasarı olmadan geçen en uzun süre (normal botlar)
'use strict';
const T = require('../mantik.js');
const N = Number(process.argv[2] || 20);
const keys = ['kick', 'drawstart', 'castlehit', 'segdown', 'ko'];
const first = Object.fromEntries(keys.map(k => [k, []]));
const gaps = [], perMin = [];
for (let s = 1; s <= N; s++) {
  const g = new T.Game({ seed: s * 7, ctrl: ['bot', 'bot', 'bot', 'bot'] });
  const seen = {}; let lastDmg = 0, gap = 0, hits = 0;
  while (g.state === 'play') {
    g.step(1 / 60);
    for (const e of g.drain()) {
      if (keys.includes(e.type) && seen[e.type] === undefined) seen[e.type] = g.time;
      if (e.type === 'castlehit') { gap = Math.max(gap, g.time - lastDmg); lastDmg = g.time; hits++; }
    }
  }
  gap = Math.max(gap, g.time - lastDmg);
  for (const k of keys) if (seen[k] !== undefined) first[k].push(seen[k]);
  gaps.push(gap); perMin.push(hits / (g.time / 60));
}
const med = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : NaN; };
for (const k of keys) console.log(`ilk ${k.padEnd(10)} medyan ${med(first[k]).toFixed(1)} sn  (${first[k].length}/${N} macta)`);
console.log(`kale hasarsiz en uzun sure: medyan ${med(gaps).toFixed(1)} sn, en kotu ${Math.max(...gaps).toFixed(1)} sn`);
console.log(`dakikada kale vurusu: medyan ${med(perMin).toFixed(1)}`);
