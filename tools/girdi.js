// Tarayıcı olay hattından klavye girdisi (DevTools Input.dispatchKeyEvent) ile tuş bağlantılarını sınar.
// Kullanım: node tools/girdi.js   (sunucu 8767'de açık olmalı)
'use strict';
const { spawn } = require('child_process');
const os = require('os'), path = require('path'), fs = require('fs');
const prof = path.join(os.tmpdir(), 'tebesir_girdi_prof_' + process.pid);
const port = 9334;
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--mute-audio', `--remote-debugging-port=${port}`,
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', `--user-data-dir=${prof}`, '--window-size=1280,720',
  'http://127.0.0.1:8767/index.html'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const KEYS = { Enter: [13, 'Enter', '\r'], Escape: [27, 'Escape'], KeyD: [68, 'd', 'd'], KeyW: [87, 'w', 'w'], KeyG: [71, 'g', 'g'], KeyF: [70, 'f', 'f'],
  ArrowLeft: [37, 'ArrowLeft'], ArrowDown: [40, 'ArrowDown'], ShiftRight: [16, 'Shift'], KeyO: [79, 'o', 'o'], KeyS: [83, 's', 's'] };
let ok = 0, bad = 0;
function check(c, m) { if (c) { ok++; console.log('GECTI  ' + m); } else { bad++; console.log('KALDI  ' + m); } }
(async () => {
  let page = null;
  for (let i = 0; i < 40 && !page; i++) { await sleep(250); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch (e) { } }
  const ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0, sid;
  const call = (method, params) => new Promise(r => {
    const my = ++id;
    ws.addEventListener('message', function f(m) { const d = JSON.parse(m.data); if (d.id === my) { ws.removeEventListener('message', f); r(d); } });
    ws.send(JSON.stringify({ id: my, method, params: params || {}, sessionId: sid }));
  });
  sid = (await call('Target.attachToTarget', { targetId: page.id, flatten: true })).result.sessionId;
  await sleep(1500);
  const ev = async e => (await call('Runtime.evaluate', { expression: e, returnByValue: true })).result.result.value;
  const key = async (code, type) => { const k = KEYS[code]; await call('Input.dispatchKeyEvent', { type, code, key: k[1], windowsVirtualKeyCode: k[0], nativeVirtualKeyCode: k[0], text: type === 'keyDown' ? k[2] : undefined, location: code === 'ShiftRight' ? 2 : 0 }); };
  const down = c => key(c, 'keyDown'), up = c => key(c, 'keyUp');
  const tap = async c => { await down(c); await sleep(60); await up(c); };

  // 1) menü: Enter -> tek oyuncu
  check(await ev('__tk.app.screen') === 'menu', 'acilis menu');
  check(await ev('__tk.app.sel === __tk.MENU.findIndex(m => m.id === "ogretici")'), 'ilk acilista ogretici secili');
  await ev('localStorage.setItem("fo_sahne_tebesir_giris", "1"), __tk.app.sel = 0');   // giriş sahnesi tuş sınamasını bekletmesin
  await tap('Enter'); await sleep(300);
  check(await ev('__tk.app.screen + "/" + __tk.app.mode') === 'oyun/tek', 'Enter ile tek oyuncu basladi');
  await sleep(3300);                                     // geri sayım
  const x0 = await ev('__tk.app.game.heroes[0].x');
  await down('KeyD'); await down('KeyG'); await sleep(1400); await up('KeyG'); await up('KeyD');
  const st = await ev('({x: __tk.app.game.heroes[0].x, ink: __tk.app.game.heroes[0].stats.inkUsed, paths: __tk.app.game.paths.filter(p=>p.owner===0).length})');
  check(st.x > x0 + 120, `D ile saga yurudu (${(st.x - x0).toFixed(0)} px)`);
  check(st.ink > 100 && st.paths >= 1, `G basili tutunca yol cizildi (${st.ink.toFixed(0)} px tebesir)`);
  await tap('KeyF'); await sleep(100);
  check(await ev('__tk.app.game.heroes[0].cd') > 0, 'F ile vurus');
  await tap('Escape'); await sleep(200);
  check(await ev('__tk.app.paused') === true, 'Esc duraklatir');
  await tap('Enter'); await sleep(200);
  check(await ev('__tk.app.paused') === false, 'Enter devam ettirir');

  // 2) birlikte: 2P ok tuşları + Sağ Shift + Enter
  await ev('__tk.newGame("birlikte", 11), __tk.app.count = 0, true'); await sleep(200);
  const y0 = await ev('__tk.app.game.heroes[1].y');
  await down('ArrowDown'); await sleep(150); await down('ShiftRight'); await sleep(900); await up('ShiftRight'); await up('ArrowDown');
  const s2 = await ev('({x: __tk.app.game.heroes[1].y, ink: __tk.app.game.heroes[1].stats.inkUsed, x1: __tk.app.game.heroes[0].x})');
  check(s2.x > y0 + 100, `2P ok tusuyla yurudu (${(s2.x - y0).toFixed(0)} px)`);
  check(s2.ink > 80, `2P Sag Shift ile yol cizdi (${s2.ink.toFixed(0)} px)`);
  await tap('Enter'); await sleep(100);
  check(await ev('__tk.app.game.heroes[1].cd') > 0, '2P Enter ile vurus');
  check(await ev('__tk.app.game.heroes[0].stats.inkUsed') === 0, '1P 2P tuslarindan etkilenmedi');

  // 3) karşı karşıya: 2P kırmızı kahramanı (id 2) sürer, O vurur
  await ev('__tk.newGame("karsi", 12), __tk.app.count = 0, true'); await sleep(200);
  await tap('KeyO'); await sleep(100);
  check(await ev('__tk.app.game.heroes[2].cd') > 0, 'karsi: 2P O ile vurus');
  check(await ev('__tk.app.game.heroes[2].stats && __tk.app.game.ctrl[2]') === 'oyuncu2', 'karsi: kirmizi kahraman 2. oyuncuda');

  // 4) öğretici: gerçek tuşla yürüme ve yol, kalan adımlar sayaçla; bitince Enter maç açar
  await ev('__tk.newGame("ogretici", 5), true'); await sleep(1300);
  check(await ev('__tk.app.game.arena') === 0 && await ev('__tk.app.tut.i') === 0, 'ogretici basladi (adim 1)');
  await down('KeyD'); await sleep(1300); await up('KeyD'); await sleep(700);
  check(await ev('__tk.app.tut.i') >= 1, 'yuruyunce adim 2');
  await ev('__tk.app.game.heroes[0].stats.hits = 1'); await sleep(2200);
  check(await ev('__tk.app.tut.i') >= 2, 'vurusla adim 3');
  await down('KeyW'); await down('KeyG'); await sleep(1500); await up('KeyG'); await up('KeyW'); await sleep(700);
  check(await ev('__tk.app.tut.i') >= 3, `G ile yol cizince adim 4 (${(await ev('__tk.app.game.heroes[0].stats.inkUsed')).toFixed(0)} px)`);
  await ev('__tk.app.game.heroes[0].stats.pathTime = 1'); await sleep(2200);
  await ev('__tk.app.game.heroes[0].stats.ballHits = 1'); await sleep(2200);
  await ev('__tk.app.game.heroes[0].stats.castleDmg = 1'); await sleep(800);
  check(await ev('__tk.app.tut.done') === true, 'alti adim bitti');
  await tap('Enter'); await sleep(300);
  check(await ev('__tk.app.mode') === 'tek' && await ev('__tk.app.tut') === null, 'Enter ile tek oyunculu mac');
  check(await ev('__tk.app.game.heroes[0].stats.hits') === 0, 'Enter vurus sayilmadi');

  console.log(`SONUC: ${ok} gecti, ${bad} kaldi`);
  await call('Browser.close').catch(() => {});
  await sleep(1200); ws.close();
  try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) { console.log('profil silinemedi: ' + prof); }
  process.exit(bad ? 1 : 0);
})();
