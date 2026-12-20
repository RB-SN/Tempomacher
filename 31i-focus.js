/* ---- focus point: one cue per session, taken from the runner's own last 4 weeks (mistakes and good things) ---- */
function focusPoint(date,s){if(!s||['rest','alt','race','shakeout','fun'].includes(s.type)||date<today())return null;
  const c=ctxFor(S),Z=c.zones||{},top=k=>Z[k]&&Z[k].hr?Z[k].hr[1]:null,E=c.pc.E||[],eLo=Math.min(...E),eHi=Math.max(...E),from=addD(date,-28);
  const R=allRuns().filter(l=>l.done&&l.date>=from&&l.date<date&&!(l.s&&l.s.type==='alt')).sort((a,b)=>a.date<b.date?-1:1),ty=s.type;
  const md=a=>{const b=[...a].sort((x,y)=>x-y);return b[Math.floor(b.length/2)]};
  if(['easy','recovery'].includes(ty)||ty==='long'&&!s.variant){
    const ez=R.filter(l=>['easy','recovery'].includes(logType(l))&&l.hr&&l.pace).slice(-4),z2=top(ty==='recovery'?'Z1':'Z2');
    if(ty==='long'){const L=R.filter(l=>logType(l)==='long'&&l.dec!=null).slice(-1)[0];
      if(L&&L.dec>5)return T(`Erste Hälfte ruhiger: Beim letzten langen Lauf lag das Decoupling bei ${fk(L.dec)} %. Die ersten 5 km bewusst am langsamen Rand (${pace(eHi)}).`,`Calmer first half: your last long run decoupled by ${fk(L.dec)} %. Run the first 5 km at the slow end (${pace(eHi)}).`);
      if(L&&L.dec<3)return T(`Deine Grundlage trägt (Decoupling zuletzt ${fk(L.dec)} %). Heute: ab km 10 alle 20 min trinken, damit es so bleibt.`,`Your base holds (last decoupling ${fk(L.dec)} %). Today: drink every 20 min from km 10 to keep it that way.`)}
    const hi=z2?ez.filter(l=>l.hr>z2):[];
    if(ez.length>=2&&hi.length>=2)return T(`Puls unter ${z2} halten: In ${hi.length} der letzten ${ez.length} lockeren Läufe lagst du darüber (Ø ${Math.round(md(hi.map(l=>l.hr)))}). Lieber 10 s/km langsamer.`,`Keep your heart rate below ${z2}: in ${hi.length} of your last ${ez.length} easy runs you were above (avg ${Math.round(md(hi.map(l=>l.hr)))}). Rather 10 s/km slower.`);
    const fa=ez.filter(l=>l.pace<eLo*.98);if(ez.length>=2&&fa.length>=2)return T(`Nicht schneller als ${pace(eLo)}: Zuletzt warst du locker bei ${pace(md(fa.map(l=>l.pace)))} unterwegs. Locker macht dich für die harten Tage frisch.`,`No faster than ${pace(eLo)}: lately your easy runs were at ${pace(md(fa.map(l=>l.pace)))}. Easy keeps you fresh for the hard days.`);
    const rp=ez.filter(l=>l.rpe>=6);if(rp.length>=2)return T(`Die lockeren Läufe fühlten sich zuletzt nach ${Math.round(md(rp.map(l=>l.rpe)))}/10 an. Heute die ersten 2 km extra ruhig, dann ins Gesprächstempo.`,`Your easy runs lately felt like ${Math.round(md(rp.map(l=>l.rpe)))}/10. Today keep the first 2 km extra calm, then settle into talking pace.`);
    if(ez.length>=2)return T(`Zuletzt alles im grünen Bereich (Puls Ø ${Math.round(md(ez.map(l=>l.hr)))}). Heute: kurze, leichte Schritte und lockere Schultern.`,`All in the green lately (avg HR ${Math.round(md(ez.map(l=>l.hr)))}). Today: short, light steps and relaxed shoulders.`);
    return T('Gesprächstempo: Du kannst ganze Sätze sprechen. Wenn nicht, langsamer.','Talking pace: you can speak in full sentences. If not, slow down.')}
  if(['vo2','cruise','rp','tempo','mpace','hills','fartlek','mptest','test'].includes(ty)){
    const g=effGroup({type:ty,done:true}),same=R.filter(l=>{const t=logType(l);return t===ty||(g&&effGroup(l)===g)}),L=same.slice(-1)[0];
    if(ty==='test'||ty==='mptest')return T('Die ersten 1–2 km kontrolliert, die Zeit machst du in der zweiten Hälfte.','Controlled first 1–2 km; the time is made in the second half.');
    const reps=L&&L.impSum&&L.impSum.iv&&L.impSum.iv.reps?L.impSum.iv.reps.filter(r=>r.p):[];
    if(reps.length>=3){const a=reps[0].p,b=reps[reps.length-1].p,d=Math.round(b-a);
      if(d>a*.03)return T(`Gleichmässiger starten: Am ${fshort(L.date)} war die letzte Wiederholung ${d} s/km langsamer als die erste.`,`Start more evenly: on ${fshort(L.date)} your last rep was ${d} s/km slower than the first.`);
      if(-d>a*.03)return T(`Am ${fshort(L.date)} war die letzte Wiederholung die schnellste (${-d} s/km schneller als die erste). Heute von Anfang an ins Zieltempo, aber nicht darüber.`,`On ${fshort(L.date)} your last rep was the fastest (${-d} s/km quicker than the first). Today hit target pace from the start, but not faster.`)}
    const tp=Array.isArray(s.pace)?(s.pace[0]+s.pace[1])/2:s.pace,zt=top(s.zone);
    if(L&&L.pace&&tp&&L.pace<tp*.97&&['cruise','tempo','mpace','rp'].includes(ty))return T(`Nicht schneller als die Vorgabe: Zuletzt Ø ${pace(L.pace)} statt ${pace(tp)}. Schneller bringt hier keinen grösseren Reiz, nur mehr Müdigkeit.`,`No faster than the target: last time avg ${pace(L.pace)} instead of ${pace(tp)}. Faster adds fatigue, not stimulus.`);
    if(L&&L.hr&&zt&&L.hr>zt+2&&['cruise','tempo','mpace'].includes(ty))return T(`In den Blöcken nicht über Puls ${zt}: Zuletzt lagst du bei ${L.hr}. Lieber das Tempo halten und ruhig atmen.`,`Stay at or below ${zt} in the blocks: last time you were at ${L.hr}. Hold the pace and breathe calmly.`);
    if(L&&L.rpe>=9)return T(`Letztes Mal war es ${L.rpe}/10. Heute die erste Wiederholung bewusst 2–3 s langsamer, dann einpendeln.`,`Last time it was ${L.rpe}/10. Today run the first rep 2–3 s slower on purpose, then settle in.`);
    if(L)return T(`Am ${fshort(L.date)} sauber gelaufen. Heute gleich gleichmässig, Fokus auf lockere Arme in den letzten Wiederholungen.`,`Clean session on ${fshort(L.date)}. Same evenness today, focus on loose arms in the last reps.`);
    return ty==='hills'?T('Bergauf: kurze Schritte, aufrecht, Arme aktiv. Bergab locker traben.','Uphill: short steps, tall posture, active arms. Jog easily downhill.'):T('Die erste Wiederholung ist die schwierigste zum Dosieren: lieber leicht zu langsam beginnen.','The first rep is the hardest to judge: rather start slightly too slow.')}
  if(ty==='long')return T('Die ersten 5 km am langsamen Rand, das Tempo kommt am Schluss.','First 5 km at the slow end; the pace comes at the end.');
  return null}
const focusHTML=(date,s)=>{const f=focusPoint(date,s);return f?`<div class="focus"><b>${date===today()?T('Fokus heute','Focus today'):T('Fokus','Focus')}</b> ${esc(f)}</div>`:''};
// each part of a session with its own pace and heart-rate target: warm-up and cool-down easy, the main part at the session's targets
function structParts(s){const st=s.structure||[];if(noRef()||s.type==='alt')return st.map(x=>({t:x}));
  const c=ctxFor(S),Z=c.zones||{},E=c.pc.E||[],z2=Z.Z2&&Z.Z2.hr?Z.Z2.hr[1]:null,zh=s.hr||(Z[s.zone]&&Z[s.zone].hr),pr=p=>p?`${fmtPace(Math.min(...p))}–${fmtPace(Math.max(...p))} /km`:'';
  const easyM=[E.length?pr(E):'',z2?`♥ ${T('bis','up to')} ${z2}`:''].filter(Boolean).join(' · '),mainM=[s.pace?pr(s.pace):'',zh?`♥ ${zh[0]}–${zh[1]}`:''].filter(Boolean).join(' · ');
  const wu=/einlaufen|warm-up/i,cd=/auslaufen|cool-down/i,hrL=/^(Puls|Heart rate)/i;let main=false;
  return st.filter(x=>!(hrL.test(x)&&mainM)).map(x=>{if(wu.test(x)||cd.test(x))return{t:x,m:easyM,k:'e'};
    if(!main&&/\d/.test(x)&&!/^Trabpause|^Jog|^Pause|^Recovery|^Dazwischen|between/i.test(x)){main=true;return{t:x,m:mainM,k:'m'}}return{t:x}})}
const structHTML=s=>`<ul class="struct">${structParts(s).map(p=>`<li><span>${esc(p.t)}${p.m?`<span class="pm${p.k==='m'?' main':''}">${p.m}</span>`:''}</span></li>`).join('')}</ul>`;
