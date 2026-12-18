const T=require('../mantik.js');
function run(N, setup){ let w=[0,0,0], ball=0, melee=0, dur=0;
 for(let s=1;s<=N;s++){ const g=new T.Game({seed:s,ctrl:['bot','bot','bot','bot'],skill:[1,1,1,1]}); setup(g);
  let n=0; while(g.state==='play'&&n<60*300){g.step(1/60);n++; for(const e of g.drain()){ if(e.type==='castlehit'){ if(e.dmg>=2) ball+=e.dmg; else melee+=e.dmg; } } }
  w[g.winner<0?2:g.winner]++; dur+=g.time; }
 return {w, ball:(ball/N).toFixed(1), melee:(melee/N).toFixed(1), sure:(dur/N).toFixed(0)}; }
console.log('ikisi de yol:', JSON.stringify(run(60,g=>{})));
console.log('yalniz mavi yol:', JSON.stringify(run(60,g=>{g.bots[2].usePaths=0;g.bots[3].usePaths=0;})));
console.log('yalniz kirmizi yol:', JSON.stringify(run(60,g=>{g.bots[0].usePaths=0;g.bots[1].usePaths=0;})));
console.log('yol kapali:', JSON.stringify(run(60,g=>{g.pathsOn=false;})));
