/* ---- how are you today? good · tired · cold · ill · pain ----
   A cold (only above the neck, no fever): easy runs up to 40 min, no intensity. Ill (fever, aching limbs, stomach): rest.
   Afterwards at least as many easy days as you were ill (at least 2); the first hard session only after 2 runs without
   symptoms, and then a gentle tempo run instead of intervals. The plan adapts at once; the app asks every day until you are well. */
const FEELK=()=>[['ok',T('Gut','Good')],['tired',T('Müde','Tired')],['spent',T('Erschöpft','Exhausted')],['cold',T('Erkältet','Cold')],['sick',T('Krank','Ill')],['pain',T('Schmerzen','Pain')]];
const healthOn=()=>{const H=S.health;return H&&H.kind&&!H.to?H:null};
const healthOff=()=>{S.health={at:Date.now()}};
const runsAfter=d=>allRuns().filter(l=>l.done&&l.date>d&&logKm(l)>0&&!(l.s&&l.s.type==='alt'));
// the illness and the return to training: what applies on this day?
function healthState(date){const H=S.health;if(!H||!H.kind||date<H.from)return null;
  if(!H.to)return{k:H.kind,phase:'ill'};if(date<=H.to)return{k:H.kind,phase:'ill'};
  const ill=daysBetween(H.from,H.to)+1,R=Math.max(2,ill),R0=runsAfter(H.to),hardDone=R0.some(l=>l.s&&l.s.quality);
  if(date<=addD(H.to,R))return{k:H.kind,phase:'easy',ill,R};
  if(R0.filter(l=>l.date<date).length<2)return{k:H.kind,phase:'wait',ill,R};
  if(!hardDone)return{k:H.kind,phase:'soft',ill,R};return null}
function healthAdj(c,s,base,date){if(!s||date<today())return null;const notes=[],tag=o=>({...o,adjusted:true,orig:base.title});
  {const r=fatigueAdj(c,s,base,date,tag);if(r)return r}
  const h=healthState(date);if(!h||s.type==='rest')return null;
  if(s.type==='race'){notes.push(h.phase==='ill'?T('Du bist noch krank gemeldet: mit Fieber oder Gliederschmerzen nicht starten. Bei einer leichten Erkältung nur, wenn du dich gut fühlst, und konservativ beginnen.','You are still marked as ill: do not race with fever or aching limbs. With a light cold only if you feel good, and start conservatively.'):T('Nach der Krankheit: konservativ starten, die ersten Kilometer 5–10 s/km langsamer.','After being ill: start conservatively, the first kilometres 5–10 s/km slower.'));return{s,notes}}
  if(h.phase==='ill'){
    if(h.k==='sick')return{s:restS(T('Ruhe · gute Besserung','Rest · get well soon'),base.title),notes:[T('Krank: heute kein Training. Mit Fieber belastet Sport Herz und Kreislauf; erst 1–2 Tage nach dem Abklingen wieder locker beginnen.','Ill: no training today. With fever, exercise strains heart and circulation; start easy again only 1–2 days after it has gone.')]};
    if(h.k==='pain'){const al=prefersAlt();return{s:al?tag({...W.alt(c,0),title:T('Alternativtraining schmerzfrei','Pain-free cross-training'),dur:30}):restS(T('Pause wegen Beschwerden','Break because of pain'),base.title),notes:[T('Beschwerden: heute nicht laufen. Wird es nach 2–3 Tagen nicht besser, ärztlich abklären lassen.','Pain: no running today. If it does not improve after 2–3 days, have it checked by a doctor.')]}}
    if(s.type==='alt')return{s,notes};const km=Math.min(s.km||6,Math.round(2400/c.pc.E[1]*2)/2);
    return{s:tag({...W.easy(c,km),title:T('Locker, höchstens 40 min','Easy, 40 min at most')}),notes:[T('Erkältet: nur locker und höchstens 40 min, keine Intensität. Hast du Fieber, Gliederschmerzen oder Husten mit Auswurf, tippe «Krank» und lass das Training ganz weg.','Cold: easy only and 40 min at most, no intensity. If you have fever, aching limbs or a chesty cough, tap «Ill» and skip training altogether.')]}}
  if(!s.quality&&!['test','mptest','long'].includes(s.type))return null;
  if(h.phase==='easy'){if(s.type==='long')return{s:tag(W.long(c,Math.max(6,r05(s.km*.7)))),notes:[T(`Wiedereinstieg nach ${h.ill} ${h.ill===1?'Tag':'Tagen'} krank: der lange Lauf ist kürzer und ganz locker.`,`Return after ${h.ill} ${h.ill===1?'day':'days'} of illness: the long run is shorter and fully easy.`)]};
    return{s:tag(W.easy(c,Math.max(5,s.km*.8))),notes:[T(`Wiedereinstieg nach ${h.ill} ${h.ill===1?'Tag':'Tagen'} krank: noch ${h.R} Tage nur locker.`,`Return after ${h.ill} ${h.ill===1?'day':'days'} of illness: ${h.R} easy days first.`)]}}
  if(s.type==='long')return null;
  if(h.phase==='wait')return{s:tag(W.easy(c,Math.max(5,s.km*.85))),notes:[T('Die erste harte Einheit kommt nach zwei Läufen ohne Beschwerden. Bis dahin locker.','The first hard session comes after two runs without symptoms. Easy until then.')]};
  if(h.phase==='soft'&&!['tempo','race','test','mptest'].includes(s.type))return{s:tag(W.tempo(c,0,true)),notes:[T('Erste harte Einheit nach der Krankheit: ein kurzer Tempolauf statt Intervallen. Danach gilt wieder der normale Plan.','First hard session after being ill: a short tempo run instead of intervals. Then the normal plan applies again.')]};
  return null}
// tired / exhausted: today easy, the next days lighter with the same stimulus. Exhausted (or tired twice within 3 days):
// two more days without intensity, the long run shorter.
function fatigueAdj(c,s,base,date,tag){if(!S.feel||s.type==='race'||s.type==='rest'||s.type==='alt')return null;const td=today(),fe=d=>S.feel[d],dd=daysBetween(td,date);if(dd<0||dd>3)return null;
  const B=[0,1,2].map(k=>addD(td,-k)),sp=B.find(d=>fe(d)==='spent')||(B.filter(d=>fe(d)==='tired').length>=2?B.find(d=>fe(d)==='tired'):null),tiredToday=fe(td)==='tired';
  if(sp&&daysBetween(sp,date)<=2){const hard=s.quality||['test','mptest'].includes(s.type);
    if(date===td&&(hard||s.type==='long'||(s.km||0)>8))return{s:tag({...W.recovery(c,Math.min(s.km||5,Math.round(2400/c.pc.E[1]*2)/2)),title:T('Regeneration, höchstens 40 min','Recovery, 40 min at most')}),notes:[T('Erschöpft: heute nur ganz locker oder frei. Die nächsten zwei Tage ohne Intensität.','Exhausted: today only very easy or a day off. The next two days without intensity.')]};
    if(hard)return{s:tag(W.easy(c,Math.max(5,(s.km||8)*.75))),notes:[T('Nach der Erschöpfung: noch locker. Die harte Einheit kommt, wenn du dich wieder gut fühlst.','After being exhausted: still easy. The hard session comes once you feel good again.')]};
    if(s.type==='long')return{s:tag(W.long(c,Math.max(6,r05(s.km*.75)),'plain')),notes:[T('Nach der Erschöpfung: der lange Lauf ist kürzer und ganz locker.','After being exhausted: the long run is shorter and fully easy.')]};
    return null}
  if(!tiredToday)return null;
  if(date===td&&s.quality&&!['race','test'].includes(s.type))return{s:tag(W.easy(c,s.km*.8)),notes:[T('Müde: heute locker statt intensiv, die Intensität holen wir später.','Tired: easy today instead of hard; the intensity comes later.')]};
  if(dd>=1&&dd<=2&&s.quality&&!['race','test','mptest'].includes(s.type)){const L=liteOf(s);if(L)return{s:tag(L),notes:[T('Du warst müde: eine Wiederholung weniger, gleicher Reiz. Fühlst du dich frisch, darfst du die volle Einheit laufen.','You were tired: one repetition less, same stimulus. If you feel fresh, you may run the full session.')]}}
  return null}
// a lighter version of a hard session: one repetition (or one set) less, same paces
function liteOf(s){if(!s.structure)return null;let done=false,cut=0;const st=s.structure.map(x=>{if(done)return x;const m=/^(\d+) × /.exec(x);if(!m||+m[1]<3&&!/\(/.test(x))return x;const n=+m[1];if(n<2)return x;done=true;cut=1/n;return x.replace(/^\d+ × /,`${n-1} × `)});
  if(!done)return null;const wk=(s.km||8)-4.5;return{...s,structure:st,reps:s.reps?Math.max(1,Math.round(s.reps*(1-cut))):s.reps,km:r05(Math.max(4,(s.km||8)-Math.max(0,wk)*cut))}}
// tap in the today card
function feelSet(k){const t=today();S.feel=S.feel||{};Object.keys(S.feel).forEach(d=>{if(d<addD(t,-30))delete S.feel[d]});S.feel[t]=k;const H=S.health;
  if(k==='cold'||k==='sick'||k==='pain'){if(!H||!H.kind||H.to){S.health={kind:k,from:t,to:null,at:Date.now()}}else{H.kind=k==='sick'||H.kind==='sick'&&k!=='pain'?'sick':k;H.at=Date.now()}}
  else if(H&&H.kind&&!H.to){if(H.from>=t)healthOff();else{H.to=addD(t,-1);H.at=Date.now()}}
  if(k==='pain'){ui.ci=Object.assign({pain:1,sleep:null,legs:null,rhr:'',hrv:''},ui.ci||{},{pain:1});ui.ciOpen=true}
  healthClean();save();render()}
function healthClean(){const H=S.health;if(!H||!H.kind||!H.to)return;const st=healthState(addD(today(),1));if(!st&&today()>addD(H.to,3)||today()>addD(H.to,35))healthOff()}
// row of chips in the today card
function feelRow(){const t=today(),f=S.feel&&S.feel[t],H=healthOn(),ask=H&&!f;
  const q=ask?{cold:T('Noch erkältet?','Still got a cold?'),sick:T('Noch krank?','Still ill?'),pain:T('Noch Beschwerden?','Still in pain?')}[H.kind]:T('Wie geht\'s dir?','How are you?');
  const st=healthState(t),msg=!st?'':st.phase==='ill'?{cold:T('Gute Besserung. Bis du «Wieder gut» tippst: nur locker und höchstens 40 min, keine Intensität. Die nächsten Tage sind angepasst.','Get well soon. Until you tap «Well again»: easy only and 40 min at most, no intensity. The next days are adjusted.'),sick:T('Gute Besserung. Bis du «Wieder gut» tippst, ist der Plan leer. Erst 1–2 Tage nach dem Fieber wieder locker beginnen.','Get well soon. Until you tap «Well again», the plan is empty. Start easy again only 1–2 days after the fever.'),pain:T('Bis du «Wieder gut» tippst: nicht laufen, schmerzfreies Alternativtraining ist erlaubt.','Until you tap «Well again»: no running; pain-free cross-training is fine.')}[st.k]
    :st.phase==='easy'?T(`Wiedereinstieg: bis ${fdate(addD(S.health.to,st.R))} nur locker.`,`Return: easy only until ${fdate(addD(S.health.to,st.R))}.`):st.phase==='wait'?T('Wiedereinstieg: die erste harte Einheit kommt nach zwei Läufen ohne Beschwerden.','Return: the first hard session comes after two runs without symptoms.'):T('Wiedereinstieg: die nächste harte Einheit ist ein sanfter Tempolauf.','Return: the next hard session is a gentle tempo run.');
  return`<div class="feel"><span class="fq">${q}</span><div class="chips">${FEELK().map(([k,l])=>`<button type="button" class="chip${ask&&H.kind===k?' was':''}" data-act="feelAct" data-v="${k}" aria-pressed="${f===k}">${ask&&k==='ok'?T('Wieder gut','Well again'):l}</button>`).join('')}</div>${msg?`<p class="hint" style="margin:8px 0 0">${msg}</p>`:''}</div>`}
