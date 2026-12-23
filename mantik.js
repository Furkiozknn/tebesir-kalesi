// Tebeşir Kalesi — saf oyun mantığı (görünüm, ses, girdi yok). Node ve tarayıcıda çalışır.
// Kural: oyuncu yere tebeşir yol çizer; yol üstündeki herkes (dost, düşman, gülle) gidiş yönünde kayar.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TK = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ------------------------------------------------------------------ sabitler
  const W = 1280, H = 720;
  const F = { x0: 24, y0: 70, x1: 1256, y1: 700 };          // oyun alanı
  const CY = (F.y0 + F.y1) / 2;
  const CASTLE = { w: 84, h: 236, seg: 4, segHp: 9 };        // kale: 4 burç, burç başı 9 can
  const CASTLE_X = [F.x0 + 18, F.x1 - 18 - CASTLE.w];        // sol kenar x
  // arenalar: kayalar noktaya göre simetrik (iki takıma adil); gülle ortada (640, CY±60) doğar, orası boş kalır
  const ARENAS = [
    { id: 'kayalik', ad: 'Kayalık', rocks: [{ x: 640, y: CY - 178, r: 34 }, { x: 640, y: CY + 178, r: 34 }] },
    { id: 'gecit', ad: 'Geçit', rocks: [{ x: 640, y: CY - 124, r: 24 }, { x: 640, y: CY + 124, r: 24 }, { x: 640, y: CY - 252, r: 30 }, { x: 640, y: CY + 252, r: 30 }] },
    { id: 'daginik', ad: 'Dağınık', rocks: [{ x: 480, y: CY - 150, r: 32 }, { x: 800, y: CY + 150, r: 32 }, { x: 430, y: CY + 175, r: 26 }, { x: 850, y: CY - 175, r: 26 }] },
  ];
  const ROCKS = ARENAS[0].rocks;
  const HERO = { r: 17, speed: 215, accel: 11, hp: 3, respawn: 3.0, hitCd: 0.38, hitRange: 50, hitArc: 1.0, knock: 380, iframes: 0.6, castleCd: 1.0 };   // castleCd: kaleye yakın vuruş arası
  const INK = { max: 520, regen: 46, step: 14 };              // tebeşir: piksel cinsinden yol uzunluğu
  const PATH = { w: 24, life: 14, push: 950, maxV: 540, ctrl: 0.22, friction: 0.35, rev: 0.35 };   // rev: çizim yönünün tersine itme oranı
  const BALL = { r: 22, kick: 600, friction: 1.25, spawnDelay: 3.5, minDmgV: 170, hurtV: 250 };
  const MATCH = 180, OVERTIME = 60;
  // özel tebeşirler: orta çizgide belirir; alanın sıradaki çizgisi özel olur (silgi hemen çalışır)
  const SPECIAL = { first: 12, gap: 14, r: 26, wallW: 7, wallLife: 9, fire: 3.2, fireDmg: 3 };
  const KINDS = ['duvar', 'ates', 'silgi'];

  // ------------------------------------------------------------------ yardımcılar
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const len = (x, y) => Math.sqrt(x * x + y * y);
  function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
  function castleRect(team) { return { x: CASTLE_X[team], y: CY - CASTLE.h / 2, w: CASTLE.w, h: CASTLE.h }; }
  function rectPoint(r, x, y) { return { x: clamp(x, r.x, r.x + r.w), y: clamp(y, r.y, r.y + r.h) }; }
  // nokta-parça en yakın nokta
  function segNear(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
    return { x: ax + dx * t, y: ay + dy * t, tx: dx, ty: dy };
  }

  // ------------------------------------------------------------------ oyun
  class Game {
    // opts: { seed, ctrl: ['oyuncu1'|'oyuncu2'|'bot', x4], skill: [0..2 x4], paths: true }
    constructor(opts = {}) {
      this.seed = opts.seed || 1;
      this.r = mulberry32(this.seed);
      this.ctrl = opts.ctrl || ['oyuncu1', 'bot', 'bot', 'bot'];
      this.skill = opts.skill || [1, 1, 1, 1];
      this.pathsOn = opts.paths !== false;
      this.arena = ARENAS[opts.arena] ? opts.arena : 0; this.rocks = ARENAS[this.arena].rocks;
      this.time = 0; this.left = MATCH; this.overtime = false;
      this.state = 'play';               // play | over
      this.winner = -1;
      this.events = [];
      this.paths = [];
      this.castles = [0, 1].map(t => ({ team: t, seg: Array(CASTLE.seg).fill(CASTLE.segHp), hit: 0 }));
      this.heroes = [];
      for (let i = 0; i < 4; i++) {
        const team = i < 2 ? 0 : 1;
        this.heroes.push({ id: i, team, role: i % 2 === 0 ? 'hucum' : 'savunma', r: HERO.r, x: 0, y: 0, vx: 0, vy: 0, face: team ? Math.PI : 0,
          hp: HERO.hp, dead: 0, cd: 0, ccd: 0, inv: 0, speedMul: 1, ink: INK.max, inkMax: INK.max, drawing: null, kind: null, onPath: false, swing: 0,
          stats: { hits: 0, kills: 0, ballHits: 0, castleDmg: 0, inkUsed: 0, specials: 0, pathTime: 0, enemyPathTime: 0 } });
      }
      this.heroes.forEach(h => this.placeHome(h));
      this.ball = null; this.ballT = 1.0;
      this.special = null; this.specialT = opts.special === false ? Infinity : SPECIAL.first; this.sr = mulberry32(this.seed ^ 0x2f1b);   // ayrı akış: maçın öbür rastgeleliğini bozmaz
      // market donanımı (yalnız botlara karşı): mavi takımdaki insan oyuncular ve kale; verilmezse kurallar aynıdır
      const ek = opts.ek || null; this.harc = [ek ? ek.harc | 0 : 0, 0]; this.nobetci = ek ? ek.nobetci | 0 : 0; this.zil = 0;
      if (ek) { this.castles[0].seg.fill(CASTLE.segHp + this.harc[0]); for (const h of this.heroes) if (h.team === 0 && this.ctrl[h.id] !== 'bot') { h.ink = h.inkMax = INK.max * (1 + (ek.murekkep || 0)); h.speedMul = 1 + (ek.hiz || 0); } }
      this.bots = this.heroes.map(h => this.ctrl[h.id] === 'bot' ? new Bot(this, h, this.skill[h.id]) : null);
    }
    emit(type, data) { this.events.push(Object.assign({ type }, data || {})); }
    drain() { const e = this.events; this.events = []; return e; }

    placeHome(h) {
      const r = castleRect(h.team);
      h.x = h.team ? r.x - 46 : r.x + r.w + 46;
      h.y = CY + (h.role === 'hucum' ? -60 : 60);
      h.vx = h.vy = 0; h.face = h.team ? Math.PI : 0; h.drawing = null;
    }
    castleHp(t) { return this.castles[t].seg.reduce((a, b) => a + b, 0); }
    castleMax(t) { return CASTLE.seg * (CASTLE.segHp + (this.harc[t] || 0)); }

    // ---------------------------------------------------------------- yol
    // Yolun en yakın parçası (PATH.w içinde): teğet birim vektörü döner
    pathAt(x, y, extra) {
      let best = null, bd = (PATH.w + (extra || 0)) ** 2;
      for (const p of this.paths) {
        if (p.kind === 'duvar') continue;                      // duvar kaydırmaz, durdurur
        const pts = p.pts;
        for (let i = 1; i < pts.length; i++) {
          const n = segNear(x, y, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
          const d = (n.x - x) ** 2 + (n.y - y) ** 2;
          if (d < bd) { bd = d; const l = len(n.tx, n.ty) || 1; best = { tx: n.tx / l, ty: n.ty / l, path: p }; }
        }
      }
      return best;
    }
    // Yolda kayma: hız yolun teğetine hizalanır ve o yönde itilir (iki yön de açık)
    slide(o, dt, maxV, push) {
      const p = this.pathAt(o.x, o.y, o.r ? o.r * 0.4 : 0);
      if (!p) return null;
      let s = o.vx * p.tx + o.vy * p.ty;
      const sign = s >= 0 ? 1 : -1;
      if (Math.abs(s) < 25) return p;                         // duran şey kaymaz: yolda durabilirsin
      const f = sign > 0 ? 1 : PATH.rev;                      // çizim yönünde tam itme, tersine zayıf (ama kaygan)
      s = Math.min(Math.abs(s) + push * f * dt, maxV * (sign > 0 ? 1 : 0.8)) * sign;
      p.with = sign > 0;
      const lx = o.vx - (o.vx * p.tx + o.vy * p.ty) * p.tx, ly = o.vy - (o.vx * p.tx + o.vy * p.ty) * p.ty;
      const keep = Math.exp(-6 * dt);                         // yanal hız sönümlenir: yol seni taşır
      o.vx = p.tx * s + lx * keep; o.vy = p.ty * s + ly * keep;
      return p;
    }

    // ---------------------------------------------------------------- adım
    // inputs[i] = { mx, my, hit, draw } (bot olmayanlar için)
    step(dt, inputs) {
      if (this.state !== 'play') return;
      this.time += dt;
      this.left -= dt; this.zil = Math.max(0, this.zil - dt);
      for (const h of this.heroes) {
        let inp = (inputs && inputs[h.id]) || { mx: 0, my: 0, hit: false, draw: false };
        if (this.bots[h.id] && !(this.zil > 0 && h.team === 1)) inp = this.bots[h.id].think(dt);   // zil çalınca kırmızılar kalakalır
        this.stepHero(h, inp, dt);
      }
      this.separate();
      this.stepSpecial(dt);
      this.stepBall(dt);
      for (const p of this.paths) p.age += dt;
      const before = this.paths.length;
      this.paths = this.paths.filter(p => p.age < (p.kind === 'duvar' ? SPECIAL.wallLife : PATH.life) || p.live);
      if (this.paths.length < before) this.emit('pathfade');
      for (const c of this.castles) c.hit = Math.max(0, c.hit - dt);
      this.checkEnd();
    }

    stepSpecial(dt) {
      if (!this.special) {
        this.specialT -= dt;
        if (this.specialT > 0) return;
        const ys = []; for (let y = F.y0 + 50; y <= F.y1 - 50; y += 5) if (Math.abs(y - CY) > 80 && this.rocks.every(k => len(k.x - 640, k.y - y) > k.r + SPECIAL.r + 4)) ys.push(y);
        this.special = { x: 640, y: ys[Math.floor(this.sr() * ys.length)], kind: KINDS[Math.floor(this.sr() * 3)], t: 0 };
        this.emit('special', { x: this.special.x, y: this.special.y, kind: this.special.kind });
        return;
      }
      const s = this.special; s.t += dt;
      for (const h of this.heroes) {
        if (h.dead > 0 || len(h.x - s.x, h.y - s.y) > h.r + SPECIAL.r) continue;
        h.ink = h.inkMax; h.stats.specials++;
        if (s.kind === 'silgi') { const n = this.paths.length; this.paths = this.paths.filter(p => p.team === h.team); for (const o of this.heroes) if (o.team !== h.team && o.drawing) { o.drawing = null; o.dry = true; } this.emit('erase', { id: h.id, n: n - this.paths.length }); }
        else h.kind = s.kind;
        this.emit('specialget', { id: h.id, kind: s.kind, x: s.x, y: s.y });
        this.special = null; this.specialT = SPECIAL.gap;
        return;
      }
    }
    // tebeşir duvarı: gülleyi ve rakibi durdurur, çizen takım içinden geçer
    collideWalls(o, r, bounce, isBall) {
      for (const p of this.paths) {
        if (p.kind !== 'duvar' || (!isBall && p.team === o.team)) continue;
        for (let i = 1; i < p.pts.length; i++) {
          const n = segNear(o.x, o.y, p.pts[i - 1].x, p.pts[i - 1].y, p.pts[i].x, p.pts[i].y);
          const dx = o.x - n.x, dy = o.y - n.y, d = len(dx, dy), m = r + SPECIAL.wallW;
          if (d >= m || d === 0) continue;
          const nx = dx / d, ny = dy / d; o.x = n.x + nx * m; o.y = n.y + ny * m;
          const dn = o.vx * nx + o.vy * ny;
          if (dn < 0) { o.vx -= (1 + bounce) * dn * nx; o.vy -= (1 + bounce) * dn * ny; if (isBall && dn < -60) this.emit('chalkwall', { x: n.x, y: n.y }); }
        }
      }
    }

    stepHero(h, inp, dt) {
      h.cd = Math.max(0, h.cd - dt); h.ccd = Math.max(0, h.ccd - dt); h.inv = Math.max(0, h.inv - dt); h.swing = Math.max(0, h.swing - dt);
      if (h.dead > 0) {
        h.dead -= dt;
        if (h.dead <= 0) { h.hp = HERO.hp; this.placeHome(h); h.inv = 1.2; this.emit('respawn', { id: h.id, x: h.x, y: h.y }); }
        return;
      }
      h.ink = Math.min(h.inkMax, h.ink + INK.regen * dt * (h.drawing ? 0 : 1));
      let mx = inp.mx || 0, my = inp.my || 0;
      const ml = len(mx, my);
      if (ml > 1) { mx /= ml; my /= ml; }
      if (ml > 0.2) h.face = Math.atan2(my, mx);
      // yol üstünde kontrol azalır, hız taşınır
      const onP = this.pathsOn ? this.pathAt(h.x, h.y, 4) : null;
      h.onPath = !!onP;
      const acc = onP ? HERO.accel * PATH.ctrl : HERO.accel;
      const tx = mx * HERO.speed * h.speedMul, ty = my * HERO.speed * h.speedMul;
      if (onP) {
        // yolda: girdi ivme ekler, sürtünme düşük
        h.vx += (tx - h.vx * 0.15) * acc * dt; h.vy += (ty - h.vy * 0.15) * acc * dt;
        const k = Math.exp(-PATH.friction * dt); h.vx *= k; h.vy *= k;
        this.slide(h, dt, PATH.maxV, PATH.push);
        h.stats.pathTime += dt;
        if (onP.path.team !== h.team) h.stats.enemyPathTime += dt;
      } else {
        const k = 1 - Math.exp(-acc * dt);
        h.vx += (tx - h.vx) * k; h.vy += (ty - h.vy) * k;
      }
      h.x += h.vx * dt; h.y += h.vy * dt;
      this.collideWalls(h, HERO.r, 0.1, false);
      this.collideWorld(h, HERO.r, 0.2);
      // çizim
      if (!inp.draw) h.dry = false;                          // tebeşir bitince yeni yol için tuşu bırakmak gerekir
      if (this.pathsOn && inp.draw && !h.dry && h.ink > INK.step) {
        if (!h.drawing) {
          h.drawing = { team: h.team, owner: h.id, pts: [{ x: h.x, y: h.y }], age: 0, live: true, kind: h.kind };
          h.kind = null;
          this.paths.push(h.drawing);
          this.emit('drawstart', { id: h.id });
        } else {
          const last = h.drawing.pts[h.drawing.pts.length - 1];
          const d = len(h.x - last.x, h.y - last.y);
          if (d >= INK.step) {
            h.drawing.pts.push({ x: h.x, y: h.y });
            h.ink -= d; h.stats.inkUsed += d;
            this.emit('chalk', { id: h.id, x: h.x, y: h.y });
          }
        }
      } else if (h.drawing) { if (inp.draw) { h.dry = true; this.emit('dry', { id: h.id }); } this.endDraw(h); }
      // vuruş
      if (inp.hit && h.cd <= 0) this.swing(h);
    }
    endDraw(h) {
      const p = h.drawing; h.drawing = null;
      if (!p) return;
      p.live = false; p.age = 0;
      if (p.pts.length < 2) this.paths.splice(this.paths.indexOf(p), 1);
      else this.emit('drawend', { id: h.id, n: p.pts.length });
    }

    // cepten: ateş tebeşiri sıradaki çizgiyi ateş yapar; zil kırmızı botları 4 sn durdurur
    cepAtes(h) { if (this.state !== 'play' || h.dead > 0 || h.kind || h.drawing) return false; h.kind = 'ates'; this.emit('cep', { id: h.id, x: h.x, y: h.y }); return true; }
    zilCal() { if (this.state !== 'play' || this.zil > 0) return false; this.zil = 4; for (const h of this.heroes) if (h.team === 1 && this.bots[h.id]) h.drawing && this.endDraw(h); this.emit('zil'); return true; }
    swing(h) {
      h.cd = HERO.hitCd; h.swing = 0.16;
      const fx = Math.cos(h.face), fy = Math.sin(h.face);
      const reach = HERO.hitRange + HERO.r;
      let any = false;
      this.emit('swing', { id: h.id });
      // düşman kahraman (dosta vuruş yok)
      for (const o of this.heroes) {
        if (o.team === h.team || o.dead > 0) continue;
        const dx = o.x - h.x, dy = o.y - h.y, d = len(dx, dy);
        if (d > reach + o.r * 0.5 || Math.abs(angDiff(Math.atan2(dy, dx), h.face)) > HERO.hitArc) continue;
        any = true; h.stats.hits++;
        o.vx += fx * HERO.knock; o.vy += fy * HERO.knock;
        if (o.inv <= 0) {
          o.hp--; o.inv = HERO.iframes;
          this.emit('hurt', { id: o.id, by: h.id, x: o.x, y: o.y });
          if (o.hp <= 0) { o.dead = HERO.respawn; if (o.drawing) this.endDraw(o); h.stats.kills++; this.emit('ko', { id: o.id, by: h.id, x: o.x, y: o.y }); }
        } else this.emit('bump', { id: o.id, x: o.x, y: o.y });
      }
      // gülle
      const b = this.ball;
      if (b) {
        const dx = b.x - h.x, dy = b.y - h.y, d = len(dx, dy);
        if (d < reach + BALL.r * 0.6 && Math.abs(angDiff(Math.atan2(dy, dx), h.face)) < HERO.hitArc + 0.25) {
          b.vx = fx * BALL.kick + h.vx * 0.4; b.vy = fy * BALL.kick + h.vy * 0.4;
          b.last = h.team; b.lastId = h.id; h.stats.ballHits++; any = true;
          this.emit('kick', { id: h.id, x: b.x, y: b.y });
        }
      }
      // düşman kale (yakın vuruş, 1 hasar)
      const et = 1 - h.team, r = castleRect(et);
      const cp = rectPoint(r, h.x + fx * 20, h.y + fy * 20);
      if (len(cp.x - h.x, cp.y - h.y) < reach) {
        any = true;
        if (h.ccd <= 0) { h.ccd = HERO.castleCd; this.damageCastle(et, cp.y, 1, h); }
        else this.emit('bump', { id: -1, x: cp.x, y: cp.y });
      }
      if (!any) this.emit('miss', { id: h.id });
    }

    damageCastle(team, y, dmg, by) {
      const c = this.castles[team];
      const r = castleRect(team);
      let i = clamp(Math.floor((y - r.y) / (r.h / CASTLE.seg)), 0, CASTLE.seg - 1);
      if (c.seg[i] <= 0) {                     // yıkık burca vurunca en yakın ayakta burç
        let best = -1, bd = 99;
        for (let j = 0; j < CASTLE.seg; j++) if (c.seg[j] > 0 && Math.abs(j - i) < bd) { bd = Math.abs(j - i); best = j; }
        if (best < 0) return;
        i = best;
      }
      const before = c.seg[i];
      c.seg[i] = Math.max(0, c.seg[i] - dmg);
      c.hit = 0.3;
      if (by) by.stats.castleDmg += before - c.seg[i];
      this.emit('castlehit', { team, seg: i, dmg, x: team ? r.x : r.x + r.w, y: r.y + (i + 0.5) * r.h / CASTLE.seg, big: dmg >= 3 });
      if (before > 0 && c.seg[i] === 0) {
        if (team === 0 && this.nobetci > 0) { this.nobetci--; c.seg[i] = 4; this.emit('nobetci', { seg: i, x: r.x + r.w, y: r.y + (i + 0.5) * r.h / CASTLE.seg }); }
        else this.emit('segdown', { team, seg: i });
      }
    }

    stepBall(dt) {
      if (!this.ball) {
        this.ballT -= dt;
        if (this.ballT <= 0) {
          this.ball = { x: 640, y: CY + (this.r() - 0.5) * 120, vx: 0, vy: 0, r: BALL.r, last: -1, lastId: -1, spin: 0 };
          this.emit('ballspawn', { x: this.ball.x, y: this.ball.y });
        }
        return;
      }
      const b = this.ball;
      const onP = this.pathsOn ? this.slide(b, dt, PATH.maxV + 120, PATH.push * 1.3) : null;
      b.onPath = !!onP; b.hot = Math.max(0, (b.hot || 0) - dt);
      if (onP && onP.path.kind === 'ates') { if (!b.hot) this.emit('ignite', { x: b.x, y: b.y }); b.hot = SPECIAL.fire; }
      const k = Math.exp(-(onP ? (onP.with ? 0.25 : 0.8) : BALL.friction) * dt);
      b.vx *= k; b.vy *= k;
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.spin += len(b.vx, b.vy) * dt / b.r;
      const v = len(b.vx, b.vy);
      // kaleye çarpma
      for (let t = 0; t < 2; t++) {
        const r = castleRect(t), cp = rectPoint(r, b.x, b.y);
        if (len(cp.x - b.x, cp.y - b.y) < b.r) {
          if (v >= BALL.minDmgV) {
            const dmg = clamp(Math.round(v / 85), 2, 7) + (b.hot > 0 ? SPECIAL.fireDmg : 0);
            const by = b.lastId >= 0 ? this.heroes[b.lastId] : null;
            this.damageCastle(t, cp.y, dmg, by && by.team !== t ? by : null);
            this.emit('ballbreak', { x: b.x, y: b.y, hot: b.hot > 0 });
            this.ball = null; this.ballT = BALL.spawnDelay;
            return;
          }
          // yavaşsa sekip durur
          const nx = b.x - cp.x, ny = b.y - cp.y, nl = len(nx, ny) || 1;
          b.x = cp.x + nx / nl * b.r; b.y = cp.y + ny / nl * b.r;
          const dn = b.vx * nx / nl + b.vy * ny / nl;
          if (dn < 0) { b.vx -= 1.6 * dn * nx / nl; b.vy -= 1.6 * dn * ny / nl; }
        }
      }
      // kahramanlara çarpma
      for (const h of this.heroes) {
        if (h.dead > 0) continue;
        const dx = h.x - b.x, dy = h.y - b.y, d = len(dx, dy);
        if (d < h.r + b.r && d > 0) {
          const nx = dx / d, ny = dy / d;
          const rel = (b.vx - h.vx) * nx + (b.vy - h.vy) * ny;
          if (rel > 0) {
            if (v > BALL.hurtV && b.last !== h.team && h.inv <= 0) {
              h.hp--; h.inv = HERO.iframes;
              this.emit('hurt', { id: h.id, by: b.lastId, x: h.x, y: h.y, ball: true });
              if (h.hp <= 0) { h.dead = HERO.respawn; if (h.drawing) this.endDraw(h); this.emit('ko', { id: h.id, by: b.lastId, x: h.x, y: h.y }); }
            }
            h.vx += nx * rel * 0.9; h.vy += ny * rel * 0.9;
            b.vx -= nx * rel * 0.55; b.vy -= ny * rel * 0.55;
          }
          const o = h.r + b.r - d;
          h.x += nx * o * 0.6; h.y += ny * o * 0.6; b.x -= nx * o * 0.4; b.y -= ny * o * 0.4;
        }
      }
      this.collideWalls(b, b.r, 0.75, true);
      this.collideWorld(b, b.r, 0.7, true);
    }

    // alan sınırı, kayalar, kaleler
    collideWorld(o, r, bounce, isBall) {
      if (o.x < F.x0 + r) { o.x = F.x0 + r; if (o.vx < 0) { o.vx = -o.vx * bounce; if (isBall) this.emit('wall', { x: o.x, y: o.y }); } }
      if (o.x > F.x1 - r) { o.x = F.x1 - r; if (o.vx > 0) { o.vx = -o.vx * bounce; if (isBall) this.emit('wall', { x: o.x, y: o.y }); } }
      if (o.y < F.y0 + r) { o.y = F.y0 + r; if (o.vy < 0) { o.vy = -o.vy * bounce; if (isBall) this.emit('wall', { x: o.x, y: o.y }); } }
      if (o.y > F.y1 - r) { o.y = F.y1 - r; if (o.vy > 0) { o.vy = -o.vy * bounce; if (isBall) this.emit('wall', { x: o.x, y: o.y }); } }
      for (const k of this.rocks) {
        const dx = o.x - k.x, dy = o.y - k.y, d = len(dx, dy), m = r + k.r;
        if (d < m && d > 0) {
          const nx = dx / d, ny = dy / d;
          o.x = k.x + nx * m; o.y = k.y + ny * m;
          const dn = o.vx * nx + o.vy * ny;
          if (dn < 0) { o.vx -= (1 + bounce) * dn * nx; o.vy -= (1 + bounce) * dn * ny; if (isBall) this.emit('wall', { x: o.x, y: o.y }); }
        }
      }
      if (!isBall) {
        for (let t = 0; t < 2; t++) {
          const rc = castleRect(t), cp = rectPoint(rc, o.x, o.y);
          const dx = o.x - cp.x, dy = o.y - cp.y, d = len(dx, dy);
          if (d < r) {
            const nx = d > 0 ? dx / d : (t ? -1 : 1), ny = d > 0 ? dy / d : 0;
            o.x = cp.x + nx * r; o.y = cp.y + ny * r;
            const dn = o.vx * nx + o.vy * ny;
            if (dn < 0) { o.vx -= dn * nx; o.vy -= dn * ny; }
          }
        }
      }
    }

    separate() {
      const hs = this.heroes;
      for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) {
        const a = hs[i], b = hs[j];
        if (a.dead > 0 || b.dead > 0) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = len(dx, dy), m = a.r + b.r;
        if (d < m && d > 0) {
          const nx = dx / d, ny = dy / d, o = (m - d) / 2;
          a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
        }
      }
    }

    checkEnd() {
      for (let t = 0; t < 2; t++) {
        if (this.castleHp(t) <= 0) { this.finish(1 - t, 'yikim'); return; }
      }
      if (this.left <= 0) {
        const a = this.castleHp(0) / this.castleMax(0), b = this.castleHp(1) / this.castleMax(1);   // oran: harçlı kale süreyi bedavaya kazanmasın
        if (a !== b) { this.finish(a > b ? 0 : 1, 'sure'); return; }
        if (!this.overtime) { this.overtime = true; this.left = OVERTIME; this.emit('overtime'); return; }
        this.finish(-1, 'berabere');
      }
    }
    finish(w, why) {
      this.state = 'over'; this.winner = w; this.why = why;
      for (const h of this.heroes) if (h.drawing) this.endDraw(h);
      this.emit('over', { winner: w, why });
    }
  }

  // ------------------------------------------------------------------ bot
  // Roller: hücum (yol çiz, gülleyi karşı kaleye vur, kaleye saldır), savunma (kaleyi koru, gülleyi geri vur).
  // skill 0 kolay, 1 normal, 2 zor: tepki süresi, nişan hatası, yol kullanımı.
  class Bot {
    constructor(game, hero, skill) {
      this.g = game; this.h = hero; this.skill = skill;
      this.t = 0; this.goal = { x: hero.x, y: hero.y }; this.wantHit = false; this.wantDraw = false;
      this.mode = 'bekle'; this.drawLeft = 0;
      this.react = [0.55, 0.24, 0.12][skill];
      this.err = [0.7, 0.25, 0.1][skill];
      this.usePaths = [0.2, 0.8, 1.0][skill];
      hero.speedMul = [0.85, 1, 1][skill];
    }
    think(dt) {
      const g = this.g, h = this.h;
      if (h.dead > 0) return { mx: 0, my: 0, hit: false, draw: false };
      this.t -= dt;
      if (this.t <= 0) { this.t = this.react * (0.7 + g.r() * 0.6); this.decide(); }
      const dx = this.goal.x - h.x, dy = this.goal.y - h.y, d = len(dx, dy);
      let mx = 0, my = 0;
      if (d > 6) { mx = dx / d; my = dy / d; }
      // yolda kayarken hedefe yakınsa fren (ters yönde bas)
      if (h.onPath && d < 90) { mx = -h.vx / (len(h.vx, h.vy) || 1) * 0.6 + mx * 0.4; my = -h.vy / (len(h.vx, h.vy) || 1) * 0.6 + my * 0.4; }
      let hit = false;
      if (this.wantHit && h.cd <= 0) {
        hit = true; this.wantHit = false;
        if (this.aim !== undefined) { mx = Math.cos(this.aim) * 0.3; my = Math.sin(this.aim) * 0.3; h.face = this.aim; }
      }
      if (this.mode === 'yol') this.drawLeft -= dt;
      return { mx, my, hit, draw: this.mode === 'yol' && this.drawLeft > 0 };
    }
    noisy(a) { return a + (this.g.r() - 0.5) * 2 * this.err; }
    enemyCastleCenter() { const r = castleRect(1 - this.h.team); return { x: r.x + r.w / 2, y: CY }; }
    ownCastleCenter() { const r = castleRect(this.h.team); return { x: r.x + r.w / 2, y: CY }; }
    decide() {
      const g = this.g, h = this.h, b = g.ball, et = 1 - h.team;
      const ec = this.enemyCastleCenter(), oc = this.ownCastleCenter();
      const front = h.team ? -1 : 1;                 // düşmana doğru x yönü
      this.aim = undefined;
      // yakında düşman varsa vur
      const reach = HERO.hitRange + HERO.r;
      for (const o of g.heroes) {
        if (o.team === h.team || o.dead > 0) continue;
        const d = len(o.x - h.x, o.y - h.y);
        if (d < reach * 0.95) { this.aim = this.noisy(Math.atan2(o.y - h.y, o.x - h.x)); this.wantHit = true; break; }
      }
      // yol çizerken devam: çizgi yönünde yürü
      if (this.mode === 'yol' && this.drawLeft > 0 && h.ink > 40) {
        this.goal = { x: h.x + this.dir.x * 140, y: h.y + this.dir.y * 140 };
        return;
      }
      // yol başına git (güllenin kale tarafı), varınca çizmeye başla
      if (this.mode === 'yolbas' && b) {
        const ux = ec.x - b.x, uy = ec.y - b.y, ul = len(ux, uy) || 1;
        const sx = b.x + ux / ul * (BALL.r + HERO.r + 6), sy = b.y + uy / ul * (BALL.r + HERO.r + 6);
        if (len(sx - h.x, sy - h.y) < 16) {
          this.mode = 'yol'; this.dir = { x: ux / ul, y: uy / ul };
          this.drawLeft = 1.5 + this.skill * 0.35;
          this.goal = { x: h.x + this.dir.x * 140, y: h.y + this.dir.y * 140 };
          return;
        }
        if (this.t0 === undefined) this.t0 = g.time;
        if (g.time - this.t0 < 3) { this.goal = { x: sx, y: sy }; return; }
      }
      this.mode = 'bekle'; this.t0 = undefined;
      if (this.skill >= 1 && h.kind === 'duvar' && g.pathsOn) {       // duvarı kendi kalesinin önüne çek
        const sx = oc.x + front * 150, sy = CY - 80;
        if (len(sx - h.x, sy - h.y) < 30) { this.mode = 'yol'; this.dir = { x: 0, y: 1 }; this.drawLeft = 0.85; this.goal = { x: h.x, y: h.y + 140 }; return; }
        if (h.role === 'savunma' || len(sx - h.x, sy - h.y) < 420) { this.goal = { x: sx, y: sy }; return; }
      }
      if (g.special && this.skill >= 1 && h.role === 'hucum') {        // özel tebeşir yakınsa al
        const s = g.special, d = len(s.x - h.x, s.y - h.y);
        if (d < 260 + this.skill * 60 && (!b || len(b.x - h.x, b.y - h.y) > 90)) { this.goal = { x: s.x, y: s.y }; return; }
      }
      // kaleme dayanan düşman her şeyden önce gelir (savunma)
      if (h.role === 'savunma') {
        let near = null, nd = 260;
        for (const o of g.heroes) {
          if (o.team === h.team || o.dead > 0) continue;
          const d = len(o.x - oc.x, o.y - oc.y) - CASTLE.w / 2;
          if (d < nd) { nd = d; near = o; }
        }
        if (near) { this.goal = { x: near.x, y: near.y }; return; }
      }
      const ballThreat = b && ((h.team === 0 && b.x < 640 && b.vx < -40) || (h.team === 1 && b.x > 640 && b.vx > 40));
      const ballOurHalf = b && (h.team === 0 ? b.x < 640 : b.x > 640);
      if (h.role === 'savunma' || (ballThreat && len(b.x - h.x, b.y - h.y) < 260)) {
        if (b && (ballOurHalf || ballThreat)) return this.goKick(ec);
        // kale önünde bekle, en yakın düşmanı karşıla
        let tgt = null, td = 1e9;
        for (const o of g.heroes) {
          if (o.team === h.team || o.dead > 0) continue;
          const d = len(o.x - oc.x, o.y - oc.y);
          if (d < 380 && d < td) { td = d; tgt = o; }
        }
        if (tgt) { this.goal = { x: tgt.x, y: tgt.y }; return; }
        this.goal = { x: oc.x + front * 150, y: CY + (b ? (b.y - CY) * 0.5 : 0) };
        return;
      }
      // hücum: önce yol (gülle yolunun önüne, karşı kaleye doğru)
      if (g.pathsOn && b && h.ink >= INK.max * 0.85 && g.r() < this.usePaths) {
        const ahead = (et === 1 ? ec.x - b.x : b.x - ec.x);
        const slow = len(b.vx, b.vy) < 60;
        if (ahead > 320 && slow && len(h.x - b.x, h.y - b.y) < 220) {
          this.mode = 'yolbas'; this.t0 = g.time;
          this.goal = { x: b.x, y: b.y };
          return;
        }
      }
      if (b) return this.goKick(ec);
      // gülle yoksa kaleye yürü ve vur
      const r = castleRect(et);
      const gx = et ? r.x - 26 : r.x + r.w + 26;
      this.goal = { x: gx, y: clamp(h.y, r.y + 20, r.y + r.h - 20) };
      if (len(gx - h.x, this.goal.y - h.y) < 40) { this.aim = this.noisy(et ? 0 : Math.PI); this.wantHit = true; }
    }
    // gülleyi hedefe vurmak için arkasına geç, hizalanınca vur
    goKick(target) {
      const h = this.h, b = this.g.ball;
      const ax = target.x - b.x, ay = target.y - b.y, al = len(ax, ay) || 1;
      const ux = ax / al, uy = ay / al;
      const bx = b.x - ux * (BALL.r + HERO.r + 10), by = b.y - uy * (BALL.r + HERO.r + 10);
      const d = len(bx - h.x, by - h.y);
      const toBall = Math.atan2(b.y - h.y, b.x - h.x);
      const aimA = Math.atan2(uy, ux);
      if (d < 26 && Math.abs(angDiff(toBall, aimA)) < 0.6) {
        this.goal = { x: b.x, y: b.y };
        this.aim = this.noisy(aimA); this.wantHit = true;
      } else if (d < 70 && Math.abs(angDiff(toBall, aimA)) > 1.2) {
        // gülle ile hedef arasında: etrafından dolaş
        const side = (h.x - b.x) * uy - (h.y - b.y) * ux > 0 ? 1 : -1;
        this.goal = { x: b.x - uy * side * 50 - ux * 30, y: b.y + ux * side * 50 - uy * 30 };
      } else this.goal = { x: bx, y: by };
    }
  }

  // ---------------- turnuva: sekiz takım, üç tur; kaybeden elenir ----------------
  // Her takımın bir huyu var: hız, tepki, nişan hatası ve yol kullanma çarpanları. guc: öbür maçların sonucunu belirler.
  const TAKIMLAR = [
    { ad: 'SEN', huy: '', guc: 2 },
    { ad: 'Arka Sıra', huy: 'ağır ama iyi nişancı', hiz: 0.88, tepki: 1, hata: 0.5, yol: 1, guc: 2 },
    { ad: 'Koridor', huy: 'çok hızlı, nişanı dağınık', hiz: 1.14, tepki: 0.9, hata: 2, yol: 1, guc: 2 },
    { ad: 'Resim Kulübü', huy: 'her yere yol çizer', hiz: 1, tepki: 1, hata: 1, yol: 3, guc: 2 },
    { ad: 'Satranç Kulübü', huy: 'az çizer, hemen karşılık verir', hiz: 0.96, tepki: 0.75, hata: 0.85, yol: 0.3, guc: 3 },
    { ad: 'Kantin', huy: 'telaşlı: hızlı koşar, geç düşünür', hiz: 1.1, tepki: 1.35, hata: 1, yol: 1, guc: 1 },
    { ad: 'Nöbetçiler', huy: 'dengeli ve dikkatli', hiz: 1, tepki: 0.92, hata: 0.9, yol: 1.1, guc: 3 },
    { ad: 'Gece Bekçileri', huy: 'yavaş ama hiç ıskalamaz', hiz: 0.92, tepki: 0.8, hata: 0.4, yol: 0.8, guc: 3 },
  ];
  const TURLAR = ['Çeyrek final', 'Yarı final', 'Final'];
  class Turnuva {
    constructor(seed) {
      const r = mulberry32(seed || 1), d = [1, 2, 3, 4, 5, 6, 7];
      for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
      this.seed = seed || 1; this.tur = 0; this.bitti = 0;            // bitti: 1 kupa, -1 elendi
      this.turlar = [[0].concat(d)];                                 // her turun takımları; ikişer ikişer eşleşir
    }
    static ac(o) {                                                   // kayıttan aç; bozuksa null
      if (!o || !Array.isArray(o.turlar) || !Number.isInteger(o.tur) || o.tur < 0 || o.tur > 2 || o.turlar.length < o.tur + 1) return null;
      const son = o.turlar.length === o.tur + 1 || (o.bitti && o.turlar.length === o.tur + 2);
      if (!son || !o.turlar.every((t, i) => Array.isArray(t) && t.length === 8 >> i && t.every(n => Number.isInteger(n) && TAKIMLAR[n]))) return null;
      if (!o.turlar.slice(0, o.tur + 1).every(t => t[0] === 0)) return null;
      return Object.assign(Object.create(Turnuva.prototype), { seed: o.seed | 0, tur: o.tur, bitti: Math.sign(Number(o.bitti) || 0), turlar: o.turlar });
    }
    get rakip() { return TAKIMLAR[this.turlar[this.tur][1]]; }
    beceri(zorluk) { return clamp(zorluk + this.tur - 1, 0, 2); }    // çeyrek bir kademe kolay, final bir kademe zor
    sonuc(kazandi) {                                                 // senin maçın bitti: öbür maçlar da sonuçlanır
      if (this.bitti) return;
      const r = mulberry32(this.seed * 31 + this.tur * 977 + 5), t = this.turlar[this.tur], y = [kazandi ? 0 : t[1]];
      for (let i = 2; i < t.length; i += 2) { const a = TAKIMLAR[t[i]].guc, b = TAKIMLAR[t[i + 1]].guc; y.push(r() * (a + b) < a ? t[i] : t[i + 1]); }
      this.turlar.push(y);
      if (!kazandi) this.bitti = -1; else if (this.tur === 2) this.bitti = 1; else this.tur++;
    }
  }
  // Takımın huyunu maçtaki kırmızı botlara işler.
  function takimUygula(g, k) {
    for (const b of g.bots) if (b && b.h.team === 1) {
      b.react *= k.tepki; b.err *= k.hata; b.usePaths = clamp(b.usePaths * k.yol, 0, 1); b.h.speedMul *= k.hiz;
    }
  }

  return { TAKIMLAR, TURLAR, Turnuva, takimUygula, W, H, F, CY, CASTLE, CASTLE_X, ROCKS, ARENAS, HERO, INK, PATH, BALL, SPECIAL, MATCH, OVERTIME, Game, Bot, castleRect, mulberry32, len, clamp };
}));
