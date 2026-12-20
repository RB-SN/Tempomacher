/* ---- screenshots read by layout: every number belongs to the column whose heading stands above it (Pace vs SAP, Ø vs max. HR),
   values of an overview belong to the label right above or below them; very large numbers are read in a second, smaller pass ---- */
const LYN=s=>String(s).replace(/[’'`]/g,'').replace(/^[\[(|{]+|[\])|}.,;:]+$/g,'');
function lyLines(W){const ws=W.filter(w=>w.t&&w.t.trim()).map(w=>({...w,t:w.t.trim(),cy:(w.y0+w.y1)/2,h:w.y1-w.y0})).sort((a,b)=>a.cy-b.cy),L=[];
  for(const w of ws){const l=L[L.length-1];if(l&&Math.abs(l.cy-w.cy)<Math.max(8,Math.min(l.h,w.h)*.6)){l.ws.push(w);l.h=Math.max(l.h,w.h)}else L.push({cy:w.cy,h:w.h,ws:[w]})}
  L.forEach(l=>{l.ws.sort((a,b)=>a.x0-b.x0);l.txt=l.ws.map(w=>w.t).join(' ');l.mh=l.ws.map(w=>w.h).sort((a,b)=>a-b)[Math.floor(l.ws.length/2)]});return L}
// value parsers (OCR quirks: «450» for 4:50, «1,00» for 1.00, «0,3»)
const lyPace=s=>{s=LYN(s).replace(/\/?(min\/)?km$/i,'');let m=s.match(/^(\d{1,2})[:.](\d{2})$/);if(!m&&/^\d{3}$/.test(s))m=[0,s[0],s.slice(1)];if(!m)return null;const v=+m[1]*60+ +m[2];return+m[2]<60&&v>=120&&v<=1200?v:null};
const lyTime=s=>{s=LYN(s);let m=s.match(/^(\d{1,2}):(\d{2}):(\d{2})(?:[.,](\d))?$/);if(m)return+m[1]*3600+ +m[2]*60+ +m[3]+(m[4]?+m[4]/10:0);m=s.match(/^(\d{1,3}):(\d{2})(?:[.,](\d))?$/);return m&&+m[2]<60?+m[1]*60+ +m[2]+(m[3]?+m[3]/10:0):null};
const lyNum=s=>{s=LYN(s).replace(/^[−–]/,'-');return/^-?\d+([.,]\d+)?$/.test(s)?+s.replace(',','.'):null};
const LYCOL=[[/^(int|int\.)$/i,'int'],[/^(gesamtzeit|cumulative)$/i,'cum'],[/^(runde|runden|lap|laps|km|split|unde|nde|ınde|ıde|ide|de)$/i,'n'],[/^(distanz|stanz|distance|dist\.?)$/i,'dist'],[/^(zeit|time|dauer)$/i,'time'],[/^(pace|tempo)$/i,'pace'],[/^(sap|gap)$/i,'gap'],[/^(herzfrequenz|hf|hr|puls|heart)$/i,'hr'],[/^(anstie\w*|anstieg|aufstieg|elev\w*|h[öo]he)$/i,'el']];
function lyTable(L){
  const hi=L.findIndex(l=>{const k=l.ws.map(w=>{const c=LYCOL.find(([re])=>re.test(LYN(w.t)));return c&&c[1]}).filter(Boolean);return k.includes('n')&&k.length>=3||k.length>=3&&k.includes('pace')&&k.includes('hr')});
  if(hi<0)return null;const H=L[hi],cols=[];
  H.ws.forEach((w,i)=>{const c=LYCOL.find(([re])=>re.test(LYN(w.t)));if(!c)return;let k=c[1];if(k==='hr'&&i>0&&/^max/i.test(H.ws[i-1].t))k='hrMax';if(k==='n'&&cols.some(x=>x.k==='n'))k='dist';
    const x0=k==='hrMax'?H.ws[i-1].x0:w.x0;cols.push({k,x0,x1:w.x1})});
  {const ic=cols.find(c=>c.k==='int');if(ic)ic.k=cols.some(c=>c.k==='n')?'skip':'n'}
  if(!cols.some(c=>c.k==='pace'||c.k==='time'))return null;
  const body=L.slice(hi+1).filter(l=>!/^(min\/km|bpm|km|m)$/i.test(l.ws[0].t)||l.ws.some(w=>/\d/.test(w.t)));
  const mh=body.map(l=>l.mh).sort((a,b)=>a-b)[Math.floor(body.length/2)]||20,rows=[];let total=null;
  for(const l of body){if(!l.ws.some(w=>/\d/.test(w.t)))continue;if(rows.length&&l.cy-rows[rows.length-1].cy>mh*6)break;
    const o={cy:l.cy,cut:l.mh<mh*.82,conf:Math.round(l.ws.reduce((a,w)=>a+w.c,0)/l.ws.length)},tot=/^(gesamt|total|summe|zusammenfassung)$/i.test(l.ws[0].t);
    for(const w of l.ws){if(tot&&w===l.ws[0])continue;let best=null,bs=-1e9;for(const c of cols){const ov=Math.min(w.x1,c.x1)-Math.max(w.x0,c.x0),sc=ov>0?ov:-Math.min(Math.abs(w.x1-c.x1),Math.abs(w.x0-c.x0));if(sc>bs){bs=sc;best=c}}
      if(!best||bs<-120||o[best.k]!=null)continue;const k=best.k,s=w.t;
      if(k==='skip')continue;
      o[k]=k==='pace'||k==='gap'?lyPace(s):k==='time'||k==='cum'?lyTime(s):k==='n'?(/^\d{1,3}$/.test(LYN(s))?+LYN(s):lyNum(s)!=null&&lyNum(s)<1?{part:lyNum(s)}:null):k==='dist'?lyNum(s):k==='el'?lyNum(s):(/^\d{2,3}$/.test(LYN(s))?+LYN(s):null)}
    if(o.n&&typeof o.n==='object'){o.dist=o.dist||o.n.part;o.n=null;o.part=true}
    if(tot){total=o;continue}
    if(o.pace==null&&o.time==null)continue;o.noN=o.n==null;rows.push(o)}
  // interval filter views: the last row without a number is the summary of the shown laps
  if(cols.some(c=>c.k==='cum')){const z=rows[rows.length-1];if(z&&z.noN&&rows.length>=2){rows.pop();total=z}}
  // lap numbers: fill gaps and fix misreads (e.g. «1» for 11) from the neighbours
  const seq=!cols.some(c=>c.k==='cum');
  if(seq)for(let i=0;i<rows.length;i++){const p=rows[i-1],q=rows[i+1];if(p&&p.n!=null&&(rows[i].n==null||rows[i].n!==p.n+1&&q&&q.n===p.n+2))rows[i].n=p.n+1}
  if(seq)for(let i=rows.length-2;i>=0;i--)if(rows[i].n==null&&rows[i+1].n!=null)rows[i].n=rows[i+1].n-1;
  // consistency: distance = time / pace (OCR drops decimal points, e.g. «214» for 2.14)
  const fix=o=>{if(o.time&&o.pace){const e=o.time/o.pace;if(o.dist==null||Math.abs(o.dist-e)>Math.max(.03,e*.12))o.dist=Math.round(e*100)/100}else if(o.dist&&o.pace&&o.time==null&&!cols.some(c=>c.k==='time'))o.time=Math.round(o.dist*o.pace)};
  rows.forEach(fix);if(total)fix(total);
  const keep=rows.filter(o=>!o.cut&&(o.n!=null||!seq)||o.part);return keep.length>=2||total?{cols:cols.map(c=>c.k),rows:keep,total,hy:H.cy}:null}
// Strava «Runden»: rows without a heading: «1  1,00 km  5:06  5:06 /km»
function lyLapRows(L){const out=[];for(const l of L){const t=l.ws.map(w=>w.t);if(t.length<5)continue;const n=/^\d{1,3}$/.test(t[0])?+t[0]:null,ki=t.findIndex(x=>/^km$/i.test(x));
    if(n==null||ki!==2)continue;const d=lyNum(t[1]),tm=lyTime(t[3]),p=lyPace(t[4]);if(d==null||!(d>0&&d<=50)||tm==null)continue;out.push({n,dist:d,time:tm,pace:p||Math.round(tm/d),cut:l.mh<12})}
  return out.length>=2?out:null}
// overview: label → value right above, below or to the right of it
const LYLAB=[[/^distanz|^distance/i,'dist'],[/^(gesamtzeit|bewegungszeit|verstrichene|zeit|dauer|moving|elapsed|time)$/i,'time'],[/^(h[öo]henzunahme|hohenzunahme|anstieg|aufstieg|elevation|h[öo]henmeter)$/i,'gain'],[/^(pace|tempo)$/i,'pace'],[/^(herzfrequenz|hf|puls|hr)$/i,'hr']];
function lyOverview(L,stopY){const F={};
  L.forEach((l,i)=>{if(stopY!=null&&l.cy>=stopY)return;l.ws.forEach((w,j)=>{const lab=LYLAB.find(([re])=>re.test(LYN(w.t)));if(!lab)return;let k=lab[1];const prev=(l.ws[j-1]||{}).t||'';
      if(k==='hr'||k==='pace'){if(/^max/i.test(prev))k=k==='hr'?'hrMax':null;else if(!/^(ø|@|©|0|durchschn\.?|avg\.?|average|mittl\w*)$/i.test(prev))k=null}
      if(!k||F[k]!=null)return;const x0=k==='hr'||k==='pace'||k==='hrMax'?(l.ws[j-1]||w).x0:w.x0,x1=w.x1;
      const near=[L[i-1],L[i+1]].filter(Boolean).map(v=>({v,d:Math.abs(v.cy-l.cy)})).filter(o=>o.d<Math.max(l.h,o.v.h)*3.2).sort((a,b)=>a.d-b.d);
      const cand=[];const right=l.ws.filter(v=>v.x0>w.x1+20);if(right.length)cand.push(right);near.forEach(o=>cand.push(o.v.ws.filter(v=>Math.min(v.x1,x1+60)-Math.max(v.x0,x0-60)>0)));
      for(const ws of cand){const val=lyVal(k,ws);if(val!=null){F[k]=val;break}}})});
  return F}
function lyVal(k,ws){for(const w of ws){const s=w.t;
    if(k==='dist'){const v=lyNum(s);if(v!=null&&v>0&&v<400&&/[.,]\d/.test(s))return v}
    if(k==='time'){const v=lyTime(s);if(v!=null&&v>=60)return v}
    if(k==='pace'){const v=lyPace(s);if(v)return v}
    if(k==='hr'||k==='hrMax'){const v=/^\d{2,3}$/.test(LYN(s))?+LYN(s):null;if(v&&v>=60&&v<=230)return v}
    if(k==='gain'){const v=/^\d{1,4}$/.test(LYN(s).replace(/[’']/g,''))?+LYN(s):null;if(v!=null)return v}}return null}
// where a very large number is expected but missing (e.g. Garmin «15.31 km» above «Distanz»): area for a second pass
function lyBigArea(W,h){const L=lyLines(W);for(let i=0;i<L.length;i++){const w=L[i].ws.find(x=>/^distanz|^distance/i.test(LYN(x.t)));if(!w)continue;
    const F=lyOverview([L[i-1],L[i],L[i+1]].filter(Boolean));if(F.dist!=null)return null;const top=Math.max(0,w.y0-w.h*7);return{x:0,y:top,h:w.y0-top}}return null}
function layoutFix(r,P){if(!r||!P||!P.words||!P.words.length)return r;const L=lyLines(P.words);
  // Garmin interval views (Warm up / Laufen / Erholung / Cool Down, cumulative «Gesamtzeit»): handled by the interval reader
  if(L.some(l=>/\bint\.?\s+typ\b|\btyp\s+zeit\b|\btype\s+time\b/i.test(l.txt)))return r;
  const tb=lyTable(L),lr=tb?null:lyLapRows(L);
  const F=lyOverview(L,tb?tb.hy:null);
  if(F.dist!=null)r.km=Math.round(F.dist*100)/100;if(F.time!=null)r.mov=F.time;if(F.hr!=null)r.avgHr=F.hr;if(F.hrMax!=null)r.hrMax=F.hrMax;if(F.gain!=null)r.gain=F.gain;
  if(F.pace!=null)r.avgPace=F.pace;else if(F.dist&&F.time)r.avgPace=F.time/F.dist;
  if(F.dist&&F.time&&Math.abs(F.time/F.dist-(r.avgPace||0))>8)r.avgPace=F.time/F.dist;
  const src=tb&&tb.cols.includes('gap')?'garmin':tb&&tb.cols[0]==='n'&&tb.cols.includes('el')&&!tb.cols.includes('gap')?'strava':lr?'strava':null;if(src)r.app=src;
  if(tb&&tb.rows.length){const isSplit=r.app==='strava'&&!tb.cols.includes('time');
    const noD=!tb.cols.includes('dist')&&!tb.cols.includes('time');const laps=tb.rows.map(o=>{const d=o.dist!=null?o.dist:noD&&!o.part?1:null;return{num:o.n,cum:o.cum!=null?o.cum:null,dist:d,time:o.time!=null?o.time:o.pace&&d?Math.round(o.pace*d):null,pace:o.pace||(o.time&&d?Math.round(o.time/d):null),hr:o.hr||null,hrMax:o.hrMax||null,gap:o.gap||null,el:o.el!=null?o.el:null,conf:o.conf,part:!!o.part}});
    let last=laps.filter(l=>l.num!=null).reduce((m,l)=>Math.max(m,l.num),0);laps.forEach(l=>{if(l.num==null&&l.part)l.num=++last});
    if(isSplit){r.splits=laps.map(l=>({n:l.num,pace:l.pace,dist:l.dist||null,time:l.time,hr:l.hr,el:l.el,conf:l.conf}));r.laps=null}
    else{if(tb.cols.includes('cum')&&tb.total){const z=tb.total;laps.push({num:null,cum:z.cum!=null?z.cum:z.time,dist:z.dist,time:z.time,pace:z.pace||null,hr:z.hr||null,hrMax:z.hrMax||null,total:true})}
      for(let i=laps.length-1;i>=0;i--){const x=laps[i],n=laps[i+1];if(x.total||!n||n.total)continue;if(x.cum==null&&n.cum!=null&&n.time!=null)x.cum=Math.round((n.cum-n.time)*10)/10}
      laps.forEach((x,i)=>{const p=laps[i-1];if(!x.total&&p&&!p.total&&x.cum!=null&&p.cum!=null&&(x.time==null||Math.abs(x.time-(x.cum-p.cum))>2&&Math.abs(x.cum-p.cum-(x.pace||0)*(x.dist||0))<Math.abs(x.time-(x.pace||0)*(x.dist||0))))x.time=Math.round((x.cum-p.cum)*10)/10});
      laps.forEach((x,i)=>{const n=laps[i+1];if(n&&!x.total&&!n.total&&x.cum!=null&&n.cum!=null&&Math.abs((x.cum-x.time)-(n.cum-n.time))<1.5&&x.time>n.time+2)x.grp=true});
      r.laps=laps;r.splits=null}
    r.rows=laps.length;r.lyTable=true;
    if(tb.total&&!tb.cols.includes('cum')){const t=tb.total;if(t.dist!=null&&r.km==null)r.km=t.dist;if(t.pace&&r.avgPace==null)r.avgPace=t.pace;if(t.hr&&r.avgHr==null)r.avgHr=t.hr;if(t.hrMax&&r.hrMax==null)r.hrMax=t.hrMax;r.lapTot=t}
    r.iv=null;r.dec=null;r.decNote=null}
  else if(lr){r.laps=lr.filter(o=>!o.cut).map(o=>({num:o.n,dist:o.dist,time:o.time,pace:o.pace,hr:null})) ;r.rows=r.laps.length;r.lyTable=true;r.splits=null;r.iv=null;r.dec=null;r.decNote=null;
    if(r.km&&r.rows<=2)r.km=null}
  if(tb||lr){if(F.dist==null)r.km=null;if(F.time==null)r.mov=null;if(F.pace==null)r.avgPace=null}
  r.lab=['dist','time','pace','hr','gain'].filter(k=>F[k]!=null).length;return r}
// ---- check table after reading screenshots: every lap editable, doubtful values marked ----
function shotReview(f){const a=f.imp;if(!a||a.src!=='screenshot'||!a.lapRows||a.lapRows.length<2)return'';const R=a.lapRows,sd=R.reduce((x,r)=>x+r.dist,0),st=R.reduce((x,r)=>x+r.time,0);
  const doubt=r=>r.conf!=null&&r.conf<85||Math.abs(r.time/r.dist-r.pace)>3||r.hr!=null&&(r.hr<60||r.hr>220);
  const off=a.km&&Math.abs(sd-a.km)>a.km*.02;
  return`<details class="srev" open><summary><b>${T(`Gelesene Runden prüfen (${R.length})`,`Check the laps read (${R.length})`)}</b>${R.some(doubt)?` <span class="pill warn">${T('bitte prüfen','please check')}</span>`:''}</summary>
  <p class="hint" style="margin:4px 0 8px">${T('Wert antippen und korrigieren, falls etwas falsch gelesen wurde. Gelb markiert: unsicher.','Tap a value to correct it if something was misread. Yellow: uncertain.')}</p>
  <table class="srt"><thead><tr><th>${T('Runde','Lap')}</th><th>km</th><th>${T('Pace','Pace')}</th><th>${T('Ø Puls','Avg. HR')}</th></tr></thead><tbody>${R.map((r,i)=>`<tr class="${doubt(r)?'dbt':''}"><td>${r.n!=null?r.n:i+1}</td>
    <td><input class="srin" inputmode="decimal" data-lr="${i}:dist" value="${fk(r.dist)}"></td><td><input class="srin" inputmode="decimal" data-lr="${i}:pace" value="${pace(r.pace).replace(/\s*\/km/,'')}"></td><td><input class="srin" inputmode="numeric" data-lr="${i}:hr" value="${r.hr||''}"></td></tr>`).join('')}</tbody></table>
  <p class="hint" style="margin:6px 0 0">${T('Summe der Runden','Sum of laps')}: ${fk(Math.round(sd*100)/100)} km · ${fmtTime(Math.round(st))}${off?` · <b style="color:var(--warn)">${T(`Übersicht: ${fk(a.km)} km, fehlt eine Runde?`,`Summary: ${fk(a.km)} km, is a lap missing?`)}</b>`:''}</p></details>`}
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||!el.dataset.lr)return;const f=ui.lf,a=f&&f.imp;if(!a||!a.lapRows)return;
  const[i,k]=el.dataset.lr.split(':'),r=a.lapRows[+i];if(!r)return;const v=el.value.trim();
  if(k==='dist'){const d=pnum(v);if(d>0&&d<100){r.dist=d;r.time=Math.round(r.pace*d)}}
  else if(k==='pace'){const p=parsePace(v);if(p){r.pace=p;r.time=Math.round(p*r.dist)}}
  else if(k==='hr'){const h=Math.round(+v);r.hr=h>=60&&h<=230?h:null}
  r.conf=100;
  // the laps give the run again: decoupling and core part from the corrected rows
  const D0=decFrom(a.lapRows.map(x=>({t:x.time,d:x.dist,hr:x.hr,g:null})),a.gain!=null&&a.km?a.gain/a.km:null);if(D0){a.dec=D0.dec;a.decNote=D0.why;a.decSeg=null}
  if(a.dec0)a.dec0={dec:a.dec,decNote:a.decNote,decSeg:null,decCh:null};partsPrefill(f);setTimeout(renderSheet,0)});
