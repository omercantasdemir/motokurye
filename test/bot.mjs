import { Route } from '../src/route.js';
import { Ride, lightState } from '../src/sim.js';
import { offers } from '../src/data.js';
const types={};for(const [k,L,W,n,x] of [['taksi',4.3,1.8,5],['sedan',4.35,1.8,5],['hatch',3.9,1.75,4],['kirmizi',3.8,1.76,2],['lacivert',4.2,1.76,2],['siyah',4.6,1.82,2],['toros',4.1,1.65,2],['dolmus',5.8,2.05,4,{stops:1}],['kamyonet',5.6,2.05,2],['otobus',11,2.5,1.4,{wide:1}]]) types[k]={L,W,n,...(x||{})};
export function bot(R){const p=R.p,rt=R.rt;const h=rt.at(rt.half,p.s);const togo=rt.goal-p.s;
 const med=rt.zone(p.s).z.med;const lo=(med>0.3?1.0:0.5),hi=h-0.6;let best=null;
 const near=togo<55;
 for(let x=lo;x<=hi+.01;x+=0.3){let clear=80;for(const l of [R.cars,R.statics,R.cross])for(const c of l){const ds=c.s-p.s-c.L/2-1;const lat=Math.abs(c.x-x)-c.W/2-.42;if(ds>-c.L-2&&ds<80&&lat<0){const cv=l===R.cross?0:c.v*(c.dir||1);const ttc=Math.max(0,ds)/Math.max(.5,(p.v-cv));clear=Math.min(clear,cv>p.v?80:Math.max(0,ds)+cv*1.2);}}
  for(const o of R.loose)if(!o.hit&&o.s>p.s&&o.s<p.s+18&&Math.abs(o.x-x)<o.r+.4)clear=Math.min(clear,40);
  const sc=Math.min(clear,60)-Math.abs(x-p.x)*3-(near?Math.abs(x-(h-1.6))*14:0);if(!best||sc>best.sc)best={sc,x,clear};}
 // blocked between here and there?
 let own=80;for(const l of [R.cars,R.statics,R.cross])for(const c of l){const ds=c.s-p.s-c.L/2-1;if(ds>-1&&ds<own&&Math.abs(c.x-p.x)<c.W/2+.4)own=Math.max(0,ds)+(l===R.cross?0:c.v*(c.dir||1)*1.2);}
 let vt=Math.min(40,Math.sqrt(2*7*Math.max(0,own-2)));
 for(const l of R.lights){const st=lightState(l,R.t);const g=l.s-9-p.s;if(st&&g>0&&g<50&&!(st===1&&g<p.v))vt=Math.min(vt,Math.sqrt(2*6*Math.max(0,g-1)));}
 for(const b of R.bumps){const g=b.s-p.s;if(g>0&&g<25)vt=Math.min(vt,Math.sqrt(7.5**2+2*6*g));}
 if(togo<60)vt=Math.min(vt,Math.sqrt(2*5*Math.max(0,togo-.5)));if(togo<1)vt=0;
 let steer=Math.max(-1,Math.min(1,(best.x-p.x)*0.8));
 const sideBusy=R.cars.some(c=>Math.abs(c.s-p.s)<c.L/2+1.3&&(c.x-p.x)*steer>0&&Math.abs(c.x-p.x)<c.W/2+.6);if(sideBusy)steer=0;
 return {gas:p.v<vt?1:0,brake:p.v>vt+1?1:0,steer,horn:own<12,boost:p.boost>.5&&own>50};}
if(process.argv[1].includes('bot')){for(let d=1;d<=6;d++)for(let sl=0;sl<3;sl++)for(const o of offers(d,sl,4)){const rt=new Route(o.plan,o.seed);const R=new Ride(rt,{up:{motor:Math.min(4,d-1),fren:Math.min(3,d>>1),lastik:Math.min(3,d>>1),amortisor:1,canta:1},rain:o.rain,kind:o.item.kind,day:d},types);const ev={};let n=0;while(!R.done&&n<60*400){R.step(1/60,bot(R));for(const e of R.ev)ev[e.k]=(ev[e.k]||0)+1;R.ev.length=0;n++;}
const q=R.result(o.pay);console.log(d,o.rota.padEnd(24),o.item.kind.padEnd(9),o.rain?'Y':'-',o.m+'m','lim',R.limit,'t',R.t.toFixed(0),R.done,'*'+q.stars,'₺'+q.total,'whole',q.whole.toFixed(0),'temp',q.temp.toFixed(0),'hp',q.hp.toFixed(0),'cars',R.cars.length,'makas',R.makas,'dus',R.falls,'surt',ev.surttu||0,'tampon',ev.tampon||0);}}
