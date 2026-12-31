// BaneleTrades alert server (Cloudflare Worker, runs on a schedule).
// It checks your watchlist for BUY and SELL signals from BaneleTrades, Supply & Demand and CRT,
// and sends each new one to Telegram, even when your phone or the app is closed.
// The signal rules below are copied from the app so the alerts match your chart.
// Not financial advice. Trading carries a high risk of loss.

const ALLOWED = 'https://banele-ui.github.io';
const PRD = {'1m':'1m','5m':'5m','15m':'15m','30m':'30m','1h':'1h','2h':'1h','3h':'1h','4h':'4h','1D':'1d','1W':'1w'};
const NAMES = { bt: 'BaneleTrades', sd: 'Supply & Demand', crt: 'CRT', brk: 'Breakout' };

const TFS={'1m':60,'5m':300,'15m':900,'30m':1800,'1h':3600,'2h':7200,'3h':10800,'4h':14400,'1D':86400,'1W':604800},TFL=Object.keys(TFS);
const SLN=['HTF alignment','Break of structure','Fib 0.71','Imbalance','Order block','Liquidity sweep','EMA trend','Volume spike'];
const O = { len: 5, min: 75, p: SLN.slice(0, 4), bos: 1, ch: 1, imb: 1, ob: 1, fib: 1, marks: 1, vp: 1, tally: 1, rm: 1, mit: 'Full fill' };
const ZS = { k: 1.2, max: 6, fresh: 0, crtTf: 'auto', mid: 1, bN: 20 };
let DATA = {};
const gen = (y, f) => DATA[y + '|' + f];
const HS={'1h':3600,'4h':14400,'1D':86400,'1W':604800},AUTO={'1m':900,'5m':3600,'15m':14400,'30m':14400,'1h':86400,'2h':86400,'3h':86400,'4h':604800,'1D':604800,'1W':604800};

const SLC=new Map();
function slHtf(y){const d=gen(y,'4h'),n=O.len;let ph=NaN,pl=NaN,t=0;
 for(let i=2*n;i<d.length-1;i++){const m=i-n,w=d.slice(m-n,m+n+1);if(w.every((b,j)=>j==n||b.high<d[m].high||(j<n&&b.high==d[m].high)))ph=d[m].high;if(w.every((b,j)=>j==n||b.low>d[m].low||(j<n&&b.low==d[m].low)))pl=d[m].low;
  if(d[i].close>ph)t=1;else if(d[i].close<pl)t=-1}return t}
function sl(y,f){const d=gen(y,f),N=d.length,last=d[N-1],key=[y,f,N,last.time,last.close,JSON.stringify(O)].join();const hit=SLC.get(y+f);if(hit&&hit.key==key)return hit;
 const n=O.len,htf=slHtf(y),X=NaN;let sh=X,sl_=X,shB=0,slB=0,shOk=0,slOk=0,runLo=X,runHi=X,runLoB=0,runHiB=0,trend=0,prot=X,protB=0,dir=0,one=X,oneB=0,zero=X,zeroB=0,bosB=0,used=0,tap=0,lastUp=X,lastDn=X,
  b=null,c=null,u=null,dn_=null,ob=null,sl2=X,slL=X,slLB=X,sh2=X,shL=X,shLB=X,lq=0,volOk=0,obTap=0,ema=d[0].close,entry=X,score=0,pts=[0,0,0,0],T=null,w=0,l=0;const M=[],vol=[];
 for(let i=0;i<N;i++){const k=d[i],ok=i<N-1,v=k.volume||0;vol.push(v);ema+=(k.close-ema)*2/201;
  let ph=X,pl=X;const m=i-n;if(m>=n){ph=d[m].high;pl=d[m].low;for(let j=m-n;j<=i;j++){if(j==m)continue;if(d[j].high>d[m].high||(j>m&&d[j].high==d[m].high))ph=X;if(d[j].low<d[m].low||(j>m&&d[j].low==d[m].low))pl=X}}
  let lo=Infinity,hi=-Infinity,loI=i,hiI=i;for(let j=Math.max(0,i-n+1);j<=i;j++){if(d[j].low<=lo){lo=d[j].low;loI=j}if(d[j].high>=hi){hi=d[j].high;hiI=j}}
  if(ph===ph){sh=ph;shB=m;shOk=1}if(pl===pl){sl_=pl;slB=m;slOk=1}
  if(ph===ph){runLo=lo;runLoB=loI}else if(runLo!==runLo||k.low<runLo){runLo=k.low;runLoB=i}
  if(pl===pl){runHi=hi;runHiB=hiI}else if(runHi!==runHi||k.high>runHi){runHi=k.high;runHiB=i}
  const bullCh=ok&&trend==-1&&k.close>prot,bearCh=ok&&trend==1&&k.close<prot,up=bullCh||(ok&&trend>=0&&shOk&&k.close>sh),dn=!up&&(bearCh||(ok&&trend<=0&&slOk&&k.close<sl_)),isCh=bullCh||bearCh,isBos=(up||dn)&&!isCh;
  const brkY=isCh?prot:up?sh:sl_,brkX=isCh?protB:up?shB:slB;
  if(up){prot=runLo;protB=runLoB;trend=1;shOk=0}if(dn){prot=runHi;protB=runHiB;trend=-1;slOk=0}
  if(isBos)dir=up?1:-1;else if(isCh)dir=0;
  if(up||dn){one=prot;oneB=protB;zero=X;bosB=i;used=0;tap=0}
  if((dir==1&&k.low<one)||(dir==-1&&k.high>one))dir=0;
  const pv=dir==1?ph:dir==-1?pl:X,conf=dir!=0&&zero!==zero&&pv===pv&&m>=bosB;if(conf){zero=pv;zeroB=m}
  entry=zero+.71*(one-zero);if(conf&&(dir==1?lo<=entry:hi>=entry)){used=1;tap=1}
  const sig=ok&&dir!=0&&zero===zero&&!used&&(dir==1?k.low<=entry:k.high>=entry);if(sig){used=1;tap=1}
  const gu=ok&&i>1&&k.low>d[i-2].high,gd=ok&&i>1&&k.high<d[i-2].low;if(gu)lastUp=i;if(gd)lastDn=i;
  const imb=dir==1?lastUp>=oneB+2:dir==-1?lastDn>=oneB+2:false;
  if(isBos)b={x1:brkX,x2:i,y:brkY,inv:prot,dir:up?1:-1};else if(O.rm&&b&&(b.dir==1?k.close<b.inv:k.close>b.inv))b=null;
  if(isCh)c={x1:brkX,x2:i,y:brkY,inv:prot,dir:up?1:-1};else if(O.rm&&c&&(c.dir==1?k.close<c.inv:k.close>c.inv))c=null;
  const mid=(z,first)=>O.mit=='First touch'?first:O.mit=='Halfway'?(z.top+z.bot)/2:null;
  if(gu)u={x:i-2,top:k.low,bot:d[i-2].high};else if(ok&&u&&O.mit!='Never'&&k.low<=(mid(u,u.top)??u.bot))u=null;
  if(gd)dn_={x:i-2,top:d[i-2].low,bot:k.high};else if(ok&&dn_&&O.mit!='Never'&&k.high>=(mid(dn_,dn_.bot)??dn_.top))dn_=null;
  const off=Math.max(0,Math.min(i-protB,900)),q=d[i-off],obOff=(up?q.close<q.open:q.close>q.open)?off:off+1;
  if(up||dn){const z=d[Math.max(0,i-obOff)];ob={x:Math.max(0,i-obOff),top:z.high,bot:z.low,dir:up?1:-1}}
  if(O.rm&&ob&&(ob.dir==1?k.close<ob.bot:k.close>ob.top))ob=null;
  if(pl===pl){sl2=slL;slL=pl;var slPB=slLB;slLB=m}if(ph===ph){sh2=shL;shL=ph;shLB=m}
  if(up)lq=q.low<(slLB<protB?slL:sl2)&&q.close>(slLB<protB?slL:sl2);if(dn)lq=q.high>(shLB<protB?shL:sh2)&&q.close<(shLB<protB?shL:sh2);
  if(up||dn){volOk=i>=19&&v>vol.slice(-20).reduce((a,x)=>a+x,0)/20*1.5;obTap=0}else obTap=obTap||(dir!=0&&zero===zero&&ob!=null&&(dir==1?k.low<=ob.top:k.high>=ob.bot));
  const C=[dir!=0&&htf==dir,true,!!tap,imb,!!obTap,!!lq,dir==1?k.close>ema:dir==-1?k.close<ema:false,!!volOk];
  pts=O.p.map(p=>dir!=0&&C[SLN.indexOf(p)]?25:0);score=pts.reduce((a,x)=>a+x,0);
  const free=!T;let done=0;
  if(T&&ok){const tp=T.dir==1?k.high>=T.t:k.low<=T.t,st=T.dir==1?k.low<=T.s:k.high>=T.s;if(tp||st){done=1;if(st)l++;else w++;M.push({i,k:st?'SL':'TP'});T=null}}
  if(free&&!done&&sig&&score>=O.min){T={dir,e:entry,s:one,t:zero,oneB,zeroB,b,ob,score,pts};M.push({i,k:dir>0?'B':'S'})}
  if(i==N-1){const live=dir!=0&&zero===zero;var R={key,d,u,dn:dn_,c,w,l,M,T,b:T?T.b:b,ob:T?T.ob:ob,dir:T?T.dir:dir,score:T?T.score:score,pts:T?T.pts:pts,
   fib:T?T:live?{dir,e:entry,s:one,t:zero,oneB,zeroB}:null,C}}}
 SLC.set(y+f,R);return R}

function atr(d,i,len){len=len||14;let s=0,c=0;for(let j=Math.max(1,i-len+1);j<=i;j++){const h=d[j].high,l=d[j].low,pc=d[j-1].close;s+=Math.max(h-l,Math.abs(h-pc),Math.abs(l-pc));c++}return c?s/c:0}
/* Supply and demand: a tight base, then one big fast candle away from it. Zones end when price closes through them. */
function mergeZ(z){const out=[];z.forEach(q=>{const m=out.find(o=>o.type==q.type&&Math.min(o.hi,q.hi)-Math.max(o.lo,q.lo)>.3*Math.min(o.hi-o.lo,q.hi-q.lo));if(m){m.lo=Math.min(m.lo,q.lo);m.hi=Math.max(m.hi,q.hi);m.start=Math.min(m.start,q.start);m.touches=Math.max(m.touches,q.touches);m.ti=(m.ti||[]).concat(q.ti||[]).sort((x,y)=>x-y)}else out.push(Object.assign({},q))});return out}
function sdZones(d,k,max,fresh){const n=d.length,z=[];
 for(let i=4;i<n;i++){const c=d[i],body=Math.abs(c.close-c.open),a=atr(d,i-1);if(!a||body<k*a)continue;const up=c.close>c.open;
  let b0=i-1;while(b0>=i-3&&b0>=1&&Math.abs(d[b0].close-d[b0].open)<=.6*a&&(d[b0].high-d[b0].low)<=1.2*a)b0--;b0++;if(b0>=i)continue;
  let hi=-1e18,lo=1e18,bh=-1e18,bl=1e18;for(let j=b0;j<i;j++){hi=Math.max(hi,d[j].high);lo=Math.min(lo,d[j].low);bh=Math.max(bh,Math.max(d[j].open,d[j].close));bl=Math.min(bl,Math.min(d[j].open,d[j].close))}
  const q=up?{type:'demand',lo:lo,hi:bh}:{type:'supply',lo:bl,hi:hi};if(q.hi-q.lo<=0)continue;
  const pz=z[z.length-1];if(pz&&pz.type==q.type&&i-pz.imp<4)continue;
  let broken=false,touches=0,inz=false;const ti=[];
  for(let j=i+1;j<n;j++){const x=d[j];if(up){if(x.close<q.lo){broken=true;break}if(x.low<=q.hi){if(!inz){touches++;ti.push(j)}inz=true}else inz=false}else{if(x.close>q.hi){broken=true;break}if(x.high>=q.lo){if(!inz){touches++;ti.push(j)}inz=true}else inz=false}}
  if(!broken){q.start=b0;q.imp=i;q.touches=touches;q.ti=ti;z.push(q)}}
 return mergeZ(z).filter(q=>!(fresh&&q.touches>0)).slice(-max)}
/* CRT: the previous higher timeframe candle is the range. A sweep of one side that closes back inside points to the other side. */
function crtCalc(d,tfv){const st=TFS[tfv],hs=ZS.crtTf=='auto'?AUTO[tfv]:HS[ZS.crtTf];if(!hs||!st||hs<=st||d.length<20)return null;
 const g=[];d.forEach((c,i)=>{const b=Math.floor(c.time/hs)*hs,l=g[g.length-1];if(l&&l.b==b){l.h=Math.max(l.h,c.high);l.l=Math.min(l.l,c.low);l.e=i}else g.push({b:b,h:c.high,l:c.low,s:i,e:i})});
 if(g.length<2)return null;const r=g[g.length-2],cu=g[g.length-1],H=r.h,L=r.l,res={H:H,L:L,mid:(H+L)/2,rs:r.s,re:r.e,dir:0,state:'watching',sw:-1,en:-1};
 let ext=0;
 for(let i=cu.s;i<=cu.e;i++){const c=d[i];
  if(!res.dir){if(c.low<L&&c.high>H){res.state='unclear';break}if(c.low<L){res.dir=1;ext=c.low;res.sw=i}else if(c.high>H){res.dir=-1;ext=c.high;res.sw=i}}
  else if(res.en<0){ext=res.dir==1?Math.min(ext,c.low):Math.max(ext,c.high)}
  if(res.dir&&res.en<0&&((res.dir==1&&c.close>L)||(res.dir==-1&&c.close<H)))res.en=i}
 if(res.dir){res.ext=ext;res.state=res.en<0?'sweeping':'active';
  if(res.en>=0){res.entry=d[res.en].close;res.stop=ext;res.target=res.dir==1?H:L;
   for(let j=res.en+1;j<d.length;j++){const x=d[j];const hitS=res.dir==1?x.low<=ext:x.high>=ext,hitT=res.dir==1?x.high>=H:x.low<=L;if(hitS){res.state='stopped';break}if(hitT){res.state='target';break}}}}
 return res}

/* Breakout: price closes beyond the high or low of the last N candles. Entry on the retest of that level, stop a quarter of the range back inside, target one range height beyond the level. */
function brkCalc(d,N){const n=d.length,out=[];let nextOk=N;
 for(let i=N;i<n;i++){if(i<nextOk)continue;let hi=-1e18,lo=1e18;for(let j=i-N;j<i;j++){hi=Math.max(hi,d[j].high);lo=Math.min(lo,d[j].low)}const H=hi-lo;if(H<=0)continue;const c=d[i].close,dir=c>hi?1:c<lo?-1:0;if(!dir)continue;
  const lvl=dir==1?hi:lo,q={dir:dir,bo:i,rs:i-N,re:i-1,top:hi,bot:lo,level:lvl,stop:dir==1?lvl-.25*H:lvl+.25*H,target:dir==1?lvl+H:lvl-H,en:-1,state:'pending'};
  for(let j=i+1;j<n&&j<=i+12;j++){const x=d[j];if(dir==1?x.low<=lvl:x.high>=lvl){q.en=j;q.state='active';break}}
  if(q.en>=0){for(let k=q.en;k<n;k++){const x=d[k],hitS=dir==1?x.low<=q.stop:x.high>=q.stop,hitT=k>q.en&&(dir==1?x.high>=q.target:x.low<=q.target);if(hitS){q.state='stopped';q.end=k;break}if(hitT){q.state='target';q.end=k;break}}}
  else if(q.state=='pending'&&n-1>=i+12)q.state='expired';
  nextOk=(q.end!=null?q.end:q.fe!=null?q.fe:q.en>=0?n:i+12)+1;out.push(q)}
 return out}
function aggN(a, sec) { const o = []; a.forEach(c => { const t = Math.floor(c.time / sec) * sec, l = o[o.length - 1]; if (l && l.time == t) { l.high = Math.max(l.high, c.high); l.low = Math.min(l.low, c.low); l.close = c.close } else o.push({ time: t, open: c.open, high: c.high, low: c.low, close: c.close }) }); return o }
const slash = y => /^[A-Z]{6}$/.test(y) ? y.slice(0, 3) + '/' + y.slice(3) : y;

function brkSignals(d) { return brkCalc(d, ZS.bN).filter(q => q.en >= 0).map(q => ({ i: q.en, side: q.dir > 0 ? 'buy' : 'sell', lv: { entry: q.level, stop: q.stop, target: q.target } })); }
// every BUY or SELL each indicator shows, as { i: candle index, side, lv: levels or null }
function btSignals(d, y, f) {
  const r = sl(y, f), out = r.M.filter(m => m.k == 'B' || m.k == 'S').map(m => ({ i: m.i, side: m.k == 'B' ? 'buy' : 'sell' })), l = out[out.length - 1];
  if (l && r.T && ((r.T.dir > 0) == (l.side == 'buy'))) l.lv = { entry: r.T.e, stop: r.T.s, target: r.T.t };
  return out;
}
function sdSignals(d) {
  const n = d.length, a = atr(d, n - 1) || 0;
  return sdZones(d, ZS.k, ZS.max, 0).flatMap(q => (q.ti || []).map(j => {
    const dem = q.type == 'demand', e = dem ? q.hi : q.lo, st = dem ? q.lo - .1 * a : q.hi + .1 * a;
    return { i: j, side: dem ? 'buy' : 'sell', lv: { entry: e, stop: st, target: e + 3 * (e - st) } };
  }));
}
function crtSignals(d, f) {
  const r = crtCalc(d, f);
  return r && r.en >= 0 ? [{ i: r.en, side: r.dir > 0 ? 'buy' : 'sell', lv: { entry: r.entry, stop: r.stop, target: r.target } }] : [];
}

async function candles(env, y, f, n) {
  const mult = f == '2h' ? 2 : f == '3h' ? 3 : 1;
  const url = 'https://api.londonstrategicedge.com/vault/candles?symbol=' + encodeURIComponent(slash(y)) + '&timeframe=' + PRD[f] + '&limit=' + (n * mult) + '&order=desc';
  const r = await fetch(url, { headers: { 'x-api-key': env.LSE_KEY } });
  if (!r.ok) throw new Error('London Strategic Edge answered ' + r.status);
  const j = await r.json(), a = Array.isArray(j) ? j : (j.data || j.rows || j.candles || []);
  const rows = a.map(c => { const t = c.ts != null ? c.ts : c.timestamp != null ? c.timestamp : c.time; const ts = typeof t == 'number' ? (t > 1e12 ? Math.floor(t / 1000) : t) : Math.floor(Date.parse(String(t).replace(' ', 'T').slice(0, 19) + 'Z') / 1000); return { time: ts, open: +c.open, high: +c.high, low: +c.low, close: +c.close }; }).filter(c => c.time > 0).sort((p, q) => p.time - q.time);
  return mult > 1 ? aggN(rows, TFS[f]) : rows;
}

async function telegram(env, text) {
  const r = await fetch('https://api.telegram.org/bot' + env.TG_TOKEN + '/sendMessage', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: env.TG_CHAT, text }) });
  if (!r.ok) throw new Error('Telegram answered ' + r.status);
}

export async function run(env) {
  const watch = String(env.WATCH || 'EURUSD:15m').split(',').map(x => x.trim()).filter(Boolean).map(x => x.split(':'));
  const inds = String(env.INDICATORS || 'bt,sd,crt,brk').split(',').map(x => x.trim());
  const sent = [];
  for (const [y, f] of watch) {
    if (!TFS[f]) continue;
    try {
      DATA = {}; SLC.clear();
      DATA[y + '|' + f] = await candles(env, y, f, 500);
      if (inds.includes('bt')) DATA[y + '|4h'] = f == '4h' ? DATA[y + '|' + f] : await candles(env, y, '4h', 500);
      const d = DATA[y + '|' + f], n = d.length;
      if (n < 40) continue;
      const dp = /JPY/.test(y) ? 3 : y == 'XAUUSD' ? 2 : 5;
      for (const ind of inds) {
        let sg = [];
        try { sg = ind == 'bt' ? btSignals(d, y, f) : ind == 'sd' ? sdSignals(d) : ind == 'crt' ? crtSignals(d, f) : ind == 'brk' ? brkSignals(d) : []; } catch (e) { continue; }
        for (const s of sg.filter(x => x.i >= n - 2)) {
          const key = ['sig', ind, y, f, d[s.i].time, s.side].join('|');
          if (env.SEEN) { if (await env.SEEN.get(key)) continue; await env.SEEN.put(key, '1', { expirationTtl: 259200 }); }
          const lv = s.lv ? '\nEntry ' + s.lv.entry.toFixed(dp) + '  Stop ' + s.lv.stop.toFixed(dp) + '  Target ' + s.lv.target.toFixed(dp) : '';
          const text = s.side.toUpperCase() + ' ' + y + ' ' + f + '\n' + NAMES[ind] + ' signal' + lv + '\nNot financial advice.';
          await telegram(env, text); sent.push(text);
        }
      }
    } catch (e) { sent.push('error ' + y + ' ' + f + ': ' + e.message); }
  }
  return sent;
}

export { brkSignals };
export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(run(env)); },
  async fetch(request, env) {
    const cors = { 'Access-Control-Allow-Origin': ALLOWED, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin', 'Content-Type': 'application/json' };
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.headers.get('Origin') !== ALLOWED) return new Response(JSON.stringify({ error: 'Not allowed from this site.' }), { status: 403, headers: cors });
    if (request.method === 'POST' && url.pathname === '/test') {
      try { await telegram(env, 'Test message from your BaneleTrades alert server. If you can read this, alerts are working.'); return new Response(JSON.stringify({ ok: true }), { headers: cors }); }
      catch (e) { return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: cors }); }
    }
    return new Response(JSON.stringify({ error: 'Not found.' }), { status: 404, headers: cors });
  }
};
