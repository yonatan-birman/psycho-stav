{
/* ---------- utils ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
const fr=(n,d)=>{const g=gcd(n,d);n/=g;d/=g;return d===1?String(n):`<span class="en">${n}/${d}</span>`};
const L=s=>`<span class="en">${s}</span>`;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pad=n=>String(n).padStart(2,'0');
const dkey=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const addD=(k,n)=>{const d=new Date(k+'T12:00:00');d.setDate(d.getDate()+n);return dkey(d)};
const HEDAY=['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'];

/* ---------- state ---------- */
const KEY='stav-psy-v1';
const DEF={goal:20,days:{},topics:{},words:{},sims:[],official:[],exam:'',remind:'20:00',autoSay:false,rate:0.9,celebrated:{},seen:{},newPerDay:10,essays:[],used:{}};
let S;
try{S=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){S=Object.assign({},DEF)}
/* ---------- server sync (Supabase) ---------- */
const SYNC=(window.SYNC_CONFIG&&SYNC_CONFIG.url&&SYNC_CONFIG.key)?SYNC_CONFIG:null;
let syncSt={s:SYNC?'connecting':'off',at:0},pushT=null,dirty=false,pulled=false;const loadStamp=S.updated||0;
const sHead=()=>{const h={apikey:SYNC.key,'Content-Type':'application/json'};if(!SYNC.key.startsWith('sb_'))h.Authorization='Bearer '+SYNC.key;return h};
const sURL=()=>SYNC.url.replace(/\/+$/,'')+'/rest/v1/progress';
/* Daily goal per area. Saves from before this had one goal for all areas, so each area starts at that number. */
const AREAS=['en','q','v'],AREAN={en:'אמירנט',q:'חשיבה כמותית',v:'חשיבה מילולית'};
function migrate(){let c=false;if(!S.m1){S.autoSay=false;S.m1=1;c=true}if(!S.goals){S.goals={en:S.goal,q:S.goal,v:S.goal};c=true}return c}
function save(){S.updated=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(SYNC){dirty=true;clearTimeout(pushT);pushT=setTimeout(push,1200)}}
async function push(keep){if(!SYNC||!dirty||!pulled)return;dirty=false;try{const r=await fetch(sURL(),{method:'POST',keepalive:!!keep,headers:Object.assign(sHead(),{Prefer:'resolution=merge-duplicates,return=minimal'}),body:JSON.stringify({id:'stav',data:S,updated_at:new Date(S.updated||Date.now()).toISOString()})});if(!r.ok)throw r.status;setSync('ok')}catch(e){dirty=true;setSync('err')}}
/* Settings carry their own change time, so a device with older progress can never bring back an older setting. */
const SETK=['goal','goals','exam','autoSay','rate'];
function stampSet(k){S.setAt=Object.assign({},S.setAt);S.setAt[k]=Date.now()}
function mergeSettings(dst,src){let ch=false;const sa=src.setAt||{};dst.setAt=Object.assign({},dst.setAt);for(const k of SETK){if((sa[k]||0)>(dst.setAt[k]||0)){dst[k]=src[k];dst.setAt[k]=sa[k];ch=true}}const td=dst.days&&dst.days[dkey()];if(td&&td.G&&(dst.setAt.goals||0)>0){td.G=Object.assign({},dst.goals)}return ch}
async function pull(){if(!SYNC)return;try{const r=await fetch(sURL()+'?id=eq.stav&select=data',{headers:sHead()});if(!r.ok)throw r.status;const rows=await r.json(),rem=rows[0]&&rows[0].data;
  const base=pulled?(S.updated||0):loadStamp;pulled=true;
  if(rem&&(rem.updated||0)>base){const loc=S;S=Object.assign({},DEF,rem);dirty=false;if(mergeSettings(S,loc)){dirty=true;S.updated=Date.now()}if(migrate())save();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(dirty)await push();if(!SES&&!FC)route()}
  else if(!rem||(S.updated||0)>(rem.updated||0)){if(rem&&mergeSettings(S,rem)&&!SES&&!FC)route();dirty=true;await push()}
  setSync('ok')}catch(e){setSync('err')}}
function setSync(x){syncSt={s:x,at:Date.now()};const el=document.getElementById('syncSt');if(el)el.textContent=syncTxt()}
const syncTxt=()=>({off:'השרת לא מוגדר. ההתקדמות נשמרת רק בדפדפן הזה.',connecting:'מתחבר לשרת...',ok:`מסונכרן עם השרת · ${new Date(syncSt.at).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'})}`,err:'אין חיבור לשרת כרגע. ההתקדמות נשמרת במכשיר ותעלה כשהחיבור יחזור.'})[syncSt.s];
document.addEventListener('visibilitychange',()=>{if(!SYNC)return;if(document.visibilityState==='hidden')push(true);else pull()});
window.addEventListener('online',()=>{if(SYNC){dirty=true;pull()}});
let pendingCele=false;

const JKEY='stav-psy-jmode';
const JM=()=>{try{return localStorage.getItem(JKEY)==='1'}catch(e){return false}};
function applyJM(){let b=document.getElementById('jbadge');if(!b){b=document.createElement('div');b.id='jbadge';b.textContent='מצב יונתן · שום דבר לא נרשם';document.body.appendChild(b)}document.body.classList.toggle('jmode',JM())}
/* Color theme: per device, saved in localStorage; 'auto' follows the phone's light/dark setting. */
const THEMES=[['auto','אוטומטי','#fff6f0','#1a1312'],['light','בהיר','#ffffff','#ff5a4e'],['dark','כהה','#1a1312','#ff5a4e'],['pink','ורוד','#fff0f5','#e84a86']];
const themePicker=()=>`<div class="themes">${THEMES.map(([k,l,a,b])=>`<button class="thm ${curTheme()===k?'on':''}" data-theme-set="${k}"><span class="sw" style="background:linear-gradient(135deg,${a} 50%,${b} 50%)"></span>${l}</button>`).join('')}</div>`;
const curTheme=()=>{try{return localStorage.getItem('stav-psy-theme')||'auto'}catch(e){return 'auto'}};
function applyTheme(t){const r=document.documentElement;if(t==='auto')delete r.dataset.theme;else r.dataset.theme=t;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='pink'?'#e84a86':t==='dark'?'#1a1312':'#ff5a4e'}
/* Practice answers count the moment they are given, so leaving mid-round (even closing the app) keeps them. Flashcards too: each graded card counts at once. */
let PEND=null;
function flushPend(){const p=PEND||[];PEND=null;p.forEach(([t,o])=>record(t,o));return p.length}
function record(topic,ok){if(PEND){PEND.push([topic,ok]);return}if(JM())return;
  const t=dkey();const d=S.days[t]||(S.days[t]={q:0,c:0});
  d.q++;if(ok)d.c++;d.G=Object.assign({},S.goals);const ar=topic?topic.split('.')[0]:'en';d.a=d.a||{};d.a[ar]=(d.a[ar]||0)+1;
  if(topic){const o=S.topics[topic]||(S.topics[topic]={n:0,c:0});o.n++;if(ok)o.c++}
  if(met(t)&&!S.celebrated[t]){S.celebrated[t]=1;pendingCele=true}
  save();
}
/* A day counts toward the streak when every area reached its own goal. Days saved before per-area goals keep the old rule (total answers against the old goal). */
const met=k=>{const d=S.days[k];if(!d)return false;if(!d.G)return d.q>=(d.g||S.goal);return AREAS.every(ar=>((d.a||{})[ar]||0)>=(d.G[ar]||0))};
function streak(){let k=dkey(),s=0;if(!met(k))k=addD(k,-1);while(met(k)){s++;k=addD(k,-1)}return s}
function bestStreak(){const ks=Object.keys(S.days).sort();let b=0,c=0,prev=null;for(const k of ks){if(met(k)){c=(prev&&addD(prev,1)===k)?c+1:1;prev=k;b=Math.max(b,c)}else{c=0;prev=null}}return b}
const areaN=(ar,k=dkey())=>((S.days[k]||{}).a||{})[ar]||0;
const goalSum=g=>AREAS.reduce((s,ar)=>s+(g[ar]||0),0);
const todayLeft=()=>AREAS.reduce((s,ar)=>s+Math.max(0,S.goals[ar]-areaN(ar)),0);

/* ---------- Yonatan ---------- */
const IMG={proud:'img/proud.jpg',happy:'img/happy.jpg',sad:'img/sad.jpg'};
const proudImg=()=>{const d=new Date();return (d.getDate()+d.getHours())%2?IMG.happy:IMG.proud};
const LINES={
 proud:['יונתן גאה בך! תמשיכי ללמוד','יונתן אוהב את סתיו האלופה והחכמה','סתיו, את מכונה. יונתן מתפוצץ מגאווה','עוד יום של למידה? יונתן כבר מספר לכולם','האמירנט לא יודע מה מחכה לו','יונתן שולח נשיקה לגאונית שלו','ככה בונים ציון. יונתן מוחא כפיים','מי זאת החכמה הזאת? אה, זאת סתיו','יונתן רשמית הבן זוג הכי גאה בארץ'],
 sad:['יונתן מאוכזב','יונתן לא כועס. רק מאוכזב','הרצף נשבר, והלב של יונתן גם','יונתן מחכה... והמילים באנגלית גם','אפילו 5 דקות. יונתן מתחנן','יונתן שואל: איפה סתיו שלי?','זה הפרצוף של יונתן כשאין תרגול'],
 worry:['יונתן מתחיל לדאוג... הרצף בסכנה','השעה מתאחרת והרצף עוד לא נשמר','עוד מעט נגמר היום. יונתן מסתכל עלייך'],
 keep:['יונתן מחכה לתרגול של היום','הרצף חי. עוד קצת ושומרים עליו','יונתן מאמין בך. בואי נתחיל'],
 hello:['יונתן כבר גאה בך שהתחלת','ברוכה הבאה, אלופה. תרגול ראשון?']
};
function mood(){
  const t=dkey(),any=Object.keys(S.days).length>0,left=todayLeft();
  if(met(t))return{k:'proud',img:proudImg()};
  if(!any)return{k:'hello',img:proudImg()};
  if(!Object.keys(S.days).some(k=>k<t))return{k:'keep',img:proudImg(),left};
  if(met(addD(t,-1)))return new Date().getHours()>=20?{k:'worry',img:IMG.sad,left}:{k:'keep',img:proudImg(),left};
  return{k:'sad',img:IMG.sad,left};
}
const lineOf=k=>{const a=LINES[k];return a[(new Date().getDate()+Math.floor(Date.now()/36e5))%a.length]};

/* ---------- speech ---------- */
let voice=null;
function pickVoice(){try{const vs=speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang));voice=vs.find(v=>/Samantha|Google US English|Aria|Jenny/i.test(v.name))||vs.find(v=>/en[-_]US/i.test(v.lang))||vs[0]||null}catch(e){}}
try{pickVoice();speechSynthesis.onvoiceschanged=pickVoice}catch(e){}
function say(text,rate){
  try{const s=window.speechSynthesis;if(!s||!window.SpeechSynthesisUtterance){toast('ההקראה לא נתמכת בדפדפן הזה');return}
  if(!voice)pickVoice();
  /* long clips are queued sentence by sentence: some browsers cut off one long utterance */
  const parts=text.length>200?text.match(/[^.?!]+[.?!]*\s*/g):[text];
  const us=parts.map(x=>{const u=new SpeechSynthesisUtterance(x);u.lang='en-US';if(voice)u.voice=voice;u.rate=rate||S.rate||0.9;u.volume=1;
  u.onerror=e=>{if(e.error!=='interrupted'&&e.error!=='canceled')toast('ההקראה נכשלה ('+e.error+')')};return u});
  window.__utt=us;/* keeps iOS from dropping the utterances */
  const go=()=>{us.forEach(u=>s.speak(u));s.resume()};
  if(s.speaking||s.pending){s.cancel();setTimeout(()=>{if(window.__utt===us)go()},80)}else go()
  }catch(e){toast('ההקראה לא זמינה כאן')}
}
const hush=()=>{window.__utt=null;try{speechSynthesis.cancel()}catch(e){}};
const SPK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const sayBtn=(t,label='',rate)=>`<button class="say" data-say="${esc(t)}"${rate?` data-rate="${rate}"`:''} aria-label="השמעה">${SPK}${label}</button>`;

/* ---------- vocab ---------- */
let UNITS=[];
const POS={v:'verb',n:'noun',adj:'adjective',adv:'adverb',conn:'connector'};
const W=VOCAB_RAW.trim().split('\n').map((l,i)=>{const[w,p,h,e]=l.split('|');return{id:w,w,p,h,e,u:Math.floor(i/20)}});
const WID=Object.fromEntries(W.map(w=>[w.id,w]));
if(window.EX2_RAW)EX2_RAW.trim().split('\n').forEach(l=>{const i=l.indexOf('|'),w=WID[l.slice(0,i)];if(w)w.e2=l.slice(i+1)});
{const PH={conn:'מילות קישור',v:'פעלים',adj:'תארים',n:'שמות עצם',adv:'תארי פועל'},LT='אבגדהוזחטיכלמנ',cnt={};for(let u=0;u<Math.ceil(W.length/20);u++){const c={};W.filter(w=>w.u===u).forEach(w=>c[w.p]=(c[w.p]||0)+1);const p=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];cnt[p]=(cnt[p]||0)+1;UNITS.push(`${PH[p]} ${LT[cnt[p]-1]}׳`)}}
const IV=[0,1,2,4,7,14,30];
function grade(id,ok){if(JM())return;const t=dkey();const r=S.words[id]||{b:0,ok:0,bad:0};if(ok){r.b=Math.min(6,r.b+1);r.ok++;r.d=addD(t,IV[r.b])}else{r.b=0;r.bad++;r.d=t}S.words[id]=r;save()}
const due=()=>W.filter(w=>S.words[w.id]&&S.words[w.id].d<=dkey());
const mastered=()=>W.filter(w=>(S.words[w.id]||{}).b>=4).length;
const exHTML=e=>esc(e).replace(/\*(.+?)\*/,'<mark>$1</mark>');
const exPlain=e=>e.replace(/\*/g,'');
function wordPool(n){
  const ds=shuf(due());const seen=W.filter(w=>S.words[w.id]);const mu=seen.length?Math.max(...seen.map(w=>w.u)):0;
  const rest=shuf(W.filter(w=>w.u<=mu+1));const out=[],ids=new Set();
  for(const w of [...ds.slice(0,Math.ceil(n/2)),...rest,...shuf(W)]){if(!ids.has(w.id)){ids.add(w.id);out.push(w)}if(out.length>=n)break}
  return out;
}
function others(w,k,f=x=>x){const same=shuf(W.filter(x=>x.p===w.p&&x.id!==w.id));const pool=same.length>=k?same:shuf(W.filter(x=>x.id!==w.id));const seen=new Set([f(w)]);const o=[];for(const x of pool){if(!seen.has(f(x))){seen.add(f(x));o.push(x)}if(o.length>=k)break}return o}

/* ---------- question factory ---------- */
function mkQ(o){const idx=shuf(o.opts.map((_,i)=>i));return Object.assign({},o,{opts:idx.map(i=>o.opts[i]),a:idx.indexOf(o.a)})}
function mkNum(t,area,prompt,ans,dis,ex,fmt=x=>String(x)){
  const vals=[ans];for(const d of dis){if(Number.isFinite(d)&&!vals.includes(d))vals.push(d);if(vals.length===4)break}
  let k=1;while(vals.length<4){for(const c of [ans+k,ans-k]){if(vals.length<4&&!vals.includes(c)&&c>=0)vals.push(c)}k++}
  return mkQ({t,area,prompt,opts:vals.map(fmt),a:0,ex});
}
function mkStr(t,area,prompt,opts,ex){const u=[...new Set(opts)];return mkQ({t,area,prompt,opts:u,a:0,ex})}

/* English */
function vq(w,mode){
  const os=others(w,3,x=>mode==='he2en'?x.w:x.h);
  const ex=`<b class="en">${esc(w.w)}</b> = ${esc(w.h)}<div class="en small mute" style="margin-top:6px">${exHTML(w.e)}</div>`;
  if(mode==='he2en')return mkQ({t:'en.vocab',area:'en',kind:'אוצר מילים',prompt:`איך אומרים באנגלית: <b>${esc(w.h)}</b>?`,opts:[w,...os].map(x=>`<span class="en">${esc(x.w)}</span>`),a:0,ex,wid:w.id,say:w.w});
  if(mode==='listen')return mkQ({t:'en.vocab',area:'en',kind:'הקשבה',prompt:`הקשיבי למילה ובחרי את הפירוש`,listenWord:w.w,opts:[w,...os].map(x=>esc(x.h)),a:0,ex,wid:w.id,say:w.w});
  return mkQ({t:'en.vocab',area:'en',kind:'אוצר מילים',prompt:`מה הפירוש של <b class="en" style="font-size:26px">${esc(w.w)}</b> <span class="pill">${POS[w.p]}</span>`,wordSay:w.w,opts:[w,...os].map(x=>esc(x.h)),a:0,ex,wid:w.id,say:w.w});
}
/* Sentence completion uses its own sentences (data6.js), never the ones on the flashcards. */
const SCS=Object.fromEntries(SC_RAW.trim().split('\n').map(l=>{const i=l.indexOf('|');return[l.slice(0,i),l.slice(i+1)]}));
const CLOSE={};SC_CLOSE.trim().split('\n').forEach(l=>{const g=l.split(' ');g.forEach(a=>{const c=CLOSE[a]||(CLOSE[a]=new Set());g.forEach(b=>c.add(b))})});
const hebs=w=>w.h.replace(/\(.*?\)/g,'').split(/[,;]/).map(x=>x.trim()).filter(Boolean);
function scq(w){
  const raw=SCS[w.w],cap=raw[0]==='_',fix=x=>cap?x[0].toUpperCase()+x.slice(1):x,H=new Set(hebs(w));
  /* distractors: same part of speech, not close in meaning */
  const os=shuf(W.filter(x=>x.p===w.p&&x.id!==w.id&&!(CLOSE[w.w]&&CLOSE[w.w].has(x.w))&&!hebs(x).some(h=>H.has(h)))).slice(0,3);
  /* "a(n)" so that the article does not give the answer away */
  const show=raw.replace(/\b([Aa])n? _/,'$1(n) _').replace('_','_____');
  return mkQ({t:'en.sc',u:'sc:'+w.w,area:'en',kind:'השלמת משפטים',dir:'ltr',prompt:`<div class="en">${esc(show)}</div>`,opts:[w,...os].map(x=>`<span class="en">${esc(fix(x.w))}</span>`),a:0,ex:`<div><b class="en">${esc(w.w)}</b>: ${esc(w.h)}</div><div class="small mute" style="margin-top:6px">שאר האפשרויות:</div>${os.map(x=>`<div class="small"><span class="en">${esc(x.w)}</span>: ${esc(x.h)}</div>`).join('')}`,wid:w.id,say:raw.replace('_',fix(w.w))});
}
/* No repeats: S.used[bank][id] is the order in which a question was last answered. Unseen questions come first, then the ones seen longest ago.
   Ids are positions in the banks, so new content must only be appended. */
const usedAt=(b,id)=>((S.used||{})[b]||{})[id]||0;
function fresh(b,arr,n){return shuf(arr.map((x,i)=>[x,i])).sort((x,y)=>usedAt(b,x[1])-usedAt(b,y[1])).slice(0,n)}
function markUsed(q){if(!q.u||JM())return;const i=q.u.indexOf(':'),b=q.u.slice(0,i),id=q.u.slice(i+1);const U=S.used=Object.assign({},S.used);U.n=(U.n||0)+1;U[b]=Object.assign({},U[b],{[id]:U.n});save()}
const fq=(b,arr,n,f)=>fresh(b,arr,n).map(([x,i])=>Object.assign(f(x),{u:b+':'+i}));
const fclip=(b,arr,n,one)=>fresh(b,arr,n).flatMap(([p,i])=>clipQs(p,one?[pick(p.qs)]:p.qs).map(q=>Object.assign(q,{u:b+':'+i})));
function scWords(n,ws=W){
  const D=new Set(due().map(w=>w.id)),mu=Math.max(0,...W.filter(w=>S.words[w.id]).map(w=>w.u));let d=0;
  /* among unseen sentences: up to half from words due for review, then the units already started, then the rest */
  const rank=new Map(shuf(ws).map(w=>[w,D.has(w.id)&&!usedAt('sc',w.w)&&d++<n/2?0:w.u<=mu+1?1:2]));
  return[...rank.keys()].sort((a,b)=>usedAt('sc',a.w)-usedAt('sc',b.w)||rank.get(a)-rank.get(b)).slice(0,n);
}
const rsq=r=>mkQ({t:'en.rs',area:'en',kind:'ניסוח מחדש',dir:'ltr',prompt:`<div class="small mute">בחרי את המשפט הקרוב ביותר במשמעותו:</div><div class="en" style="font-weight:700">${esc(r[0])}</div>`,opts:r[1].map(o=>`<span class="en">${esc(o)}</span>`),a:r[2],ex:esc(r[3]),say:r[0]});
const rcqs=pi=>{const p=PASSAGES[pi];return p.qs.map(q=>mkQ({t:'en.rc',area:'en',kind:'הבנת הנקרא',dir:'ltr',pass:p,u:'rc:'+pi,prompt:`<div class="en">${esc(q[0])}</div>`,opts:q[1].map(o=>`<span class="en">${esc(o)}</span>`),a:q[2],ex:esc(q[3])}))};

/* Experimental AMIRNET chapters */
const clipQs=(p,qs=p.qs)=>qs.map(q=>mkQ({t:'en.ls',area:'en',kind:'הרצאה או שיחה',dir:'ltr',listen:p,prompt:`<div class="en">${esc(q[0])}</div>`,opts:q[1].map(o=>`<span class="en">${esc(o)}</span>`),a:q[2],ex:esc(q[3])}));
const lectCh=()=>[...fclip('ls',LISTEN,1,true),...fclip('lm',LECT.m,1),...fclip('ll',LECT.l,1)];
const lcq=c=>mkQ({t:'en.lc',area:'en',kind:'השלמת קטע שמע',dir:'ltr',listen:{title:c[0],text:c[1]},prompt:'הקטע נעצר לפני הסוף. איזה המשך הכי מתאים?',opts:c[2].map(o=>`<span class="en">${esc(o)}</span>`),a:0,ex:esc(c[3])});
const grq=g=>mkQ({t:'en.gr',area:'en',kind:'דקדוק בהקשר',dir:'ltr',prompt:`<div class="en">${esc(g[0])}</div>`,opts:g[1].map(o=>`<span class="en">${esc(o)}</span>`),a:0,ex:esc(g[2]),say:g[0].replace('_____',g[1][0])});
const wfq=w=>({t:'en.wf',area:'en',kind:'יצירת מילה',inp:true,word:w.a[0],alts:w.a,ph:'type the word',prompt:`<div class="small mute">כתבי את הצורה המתאימה של המילה <b class="en" style="font-size:19px;color:var(--ink)">${esc(w.b)}</b></div><div class="en" style="margin-top:8px">${esc(w.s)}</div>`,opts:[],a:-1,ex:`<b class="en">${esc(w.b)} → ${esc(w.a[0])}</b><div>${esc(w.e)}</div>`,say:w.s.replace('_____',w.a[0])});
const WMIN=90,WMAX=120,wcount=t=>(String(t||'').match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g)||[]).length;
const wrq=w=>({t:'en.wr',area:'en',kind:'מטלת כתיבה',write:true,pilot:true,task:w[0],sample:w[1],prompt:`<div class="en">${esc(w[0])}</div>`,opts:[],a:-1,ex:''});
/* The real chapters: type, number of questions, minutes (NITE, checked Dec 2026) */
const CH={'en.sc':['השלמת משפטים',4,4],'en.rc':['הבנת הנקרא',5,15],'en.rs':['ניסוח מחדש',3,6],'en.ls':['הרצאה או שיחה',5,7],'en.lc':['השלמת קטע שמע',4,4],'en.wf':['יצירת מילה',4,3],'en.gr':['דקדוק בהקשר',4,4],'en.wr':['מטלת כתיבה',1,12]};
const chQs=k=>k==='en.ls'?lectCh():build(k,CH[k][1]);
const chTxt=k=>k==='en.wr'?'מטלה אחת ב־12 דקות':`${CH[k][1]} שאלות ב־${CH[k][2]} דקות, כמו בבחינה`;

const spq=w=>({t:'en.vocab',area:'en',kind:'כתיב',inp:true,word:w.w,listenWord:w.w,wid:w.id,say:w.w,prompt:`הקשיבי והקלידי את המילה באנגלית. רמז: <b>${esc(w.h)}</b>`,opts:[],a:-1,ex:`<b class="en">${esc(w.w)}</b> = ${esc(w.h)}<div class="en small mute" style="margin-top:6px">${exHTML(w.e)}</div>`});
const norm=x=>String(x==null?'':x).trim().toLowerCase();
const isRight=(q,a)=>q.write?wcount(a)>=WMIN&&wcount(a)<=WMAX:q.inp?(q.alts||[q.word]).some(w=>norm(a)===norm(w)):a===q.a;
/* Verbal (Hebrew) */
const anq=x=>mkQ({t:'v.an',area:'v',kind:'אנלוגיות',prompt:`<div class="small mute">איזה זוג דומה ביחס שבין מילותיו ליחס שבין:</div><div style="font-size:24px;font-weight:800">${esc(x[0])}</div>`,opts:x[1].map(esc),a:x[2],ex:'הכלל: '+esc(x[3])});
const lgq=x=>mkQ({t:'v.lg',area:'v',kind:'היסק לוגי',prompt:esc(x[0]),opts:x[1].map(esc),a:x[2],ex:esc(x[3])});
const hwq=x=>{const os=shuf(HEB_WORDS.filter(y=>y[0]!==x[0])).slice(0,3);return mkQ({t:'v.hw',area:'v',kind:'מילים בעברית',prompt:`מה פירוש המילה <b style="font-size:24px">${esc(x[0])}</b>?`,opts:[x,...os].map(y=>esc(y[1])),a:0,ex:`<b>${esc(x[0])}</b>: ${esc(x[1])}`})};

const NAMES=['אורי','בר','גיל','דנה','הדס','יעל','נועם','רון','שירה','תמר','עמית','מאיה'];
const DAYS=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
function genLogic(){const v=R(1,4);
 if(v===1){const ns=shuf(NAMES).slice(0,4);const rel=shuf([0,1,2].map(i=>R(0,1)?`התוצאה של ${ns[i]} טובה מזו של ${ns[i+1]}.`:`התוצאה של ${ns[i+1]} גרועה מזו של ${ns[i]}.`));const [qq,ai]=pick([['של מי התוצאה הטובה ביותר?',0],['של מי התוצאה הגרועה ביותר?',3],['של מי התוצאה השנייה בטיבה?',1]]);
  return mkQ({t:'v.lg',area:'v',kind:'היסק לוגי',prompt:`ארבעה חברים השתתפו במרוץ. ${rel.join(' ')} ${qq}`,opts:ns.map(esc),a:ai,ex:`הסדר מהטוב לגרוע: ${ns.join(' > ')}`})}
 if(v===2){const ns=shuf(NAMES).slice(0,3),z=R(18,40),y=R(1,6),x=R(1,6),a=z-y+x;return mkNum('v.lg','v',`הגיל של ${ns[0]} גדול ב־${x} שנים מהגיל של ${ns[1]}. הגיל של ${ns[1]} קטן ב־${y} שנים מהגיל של ${ns[2]}. הגיל של ${ns[2]} הוא ${z}. מה הגיל של ${ns[0]}?`,a,[z+y+x,z-y-x,z+y-x],`${ns[1]}: ${z} − ${y} = ${z-y}. ${ns[0]}: ${z-y} + ${x} = ${a}`)}
 if(v===3){const d=R(0,6),k=R(8,40),f=R(0,1),ans=((d+(f?k:-k))%7+7)%7;return mkStr('v.lg','v',`היום יום ${DAYS[d]}. איזה יום ${f?`יהיה בעוד ${k} ימים`:`היה לפני ${k} ימים`}?`,[DAYS[ans],DAYS[(ans+1)%7],DAYS[(ans+6)%7],DAYS[(ans+3)%7]],`${k} ימים = ${Math.floor(k/7)} שבועות שלמים ועוד ${k%7} ימים. שבועות שלמים לא משנים את היום, אז סופרים ${k%7} ימים ${f?'קדימה':'אחורה'} מיום ${DAYS[d]}.`)}
 const oa=R(3,15),ob=R(3,15),b=R(2,10),n=R(1,8),T=oa+ob+b+n,A=oa+b,B=ob+b;return mkNum('v.lg','v',`בקבוצה ${T} אנשים. ${A} מנגנים בגיטרה, ${B} שרים, ו־${n} לא עושים אף אחד מהשניים. כמה גם מנגנים וגם שרים?`,b,[A+B-T,T-n-A,b+n],`עושים לפחות אחד: ${T} − ${n} = ${T-n}. החפיפה: ${A} + ${B} − ${T-n} = ${b}`)}
/* ---------- quant ---------- */
const sh=s=>s>=0?`+ ${s}`:`− ${-s}`;
const QT=[
{k:'pct',n:'אחוזים',th:['p% מ־X = <span class="f">X·p/100</span>','הנחה של p% → נשאר <span class="f">(100−p)%</span>','עלייה ב־p% ואז ירידה ב־p% → <b>ירידה</b> של <span class="f">p²/100 %</span>','a הוא כמה אחוז מ־b: <span class="f">a/b·100</span>'],
 g:()=>{const v=R(1,3);
  if(v===1){const X=R(4,30)*20,p=pick([10,20,25,30,40,50,75]),a=X*(100-p)/100;return mkNum('q.pct','q',`מחיר של מוצר הוא ${X} ש״ח. המחיר הוזל ב־${p}%. מה המחיר החדש?`,a,[X*p/100,X*(100+p)/100,X-p],`אחרי הנחה של ${p}% נשארים ${100-p}% מהמחיר: ${X} × ${(100-p)/100} = ${a}`,x=>x+' ש״ח')}
  if(v===2){const p=pick([10,20,30,50]),d=p*p/100;return mkStr('q.pct','q',`מחיר עלה ב־${p}%, ולאחר מכן ירד ב־${p}%. מה השינוי הכולל לעומת המחיר המקורי?`,[`ירידה של ${d}%`,'אין שינוי',`עלייה של ${d}%`,`ירידה של ${p}%`],`נניח מחיר 100: אחרי עלייה ${100+p}, אחרי ירידה ${100+p} × ${(100-p)/100} = ${100-d}. כלומר ירידה של ${d}%. הירידה מחושבת מסכום גדול יותר.`)}
  let b,p,a;do{b=pick([40,50,80,120,200,250,400]);p=pick([10,20,25,40,60,75,150]);a=b*p/100}while(a%1);return mkNum('q.pct','q',`${a} הם כמה אחוזים מ־${b}?`,p,[p*2,Math.round(p/2),p+15],`${a} ÷ ${b} × 100 = ${p}%`,x=>x+'%')}},
{k:'ratio',n:'שברים ויחסים',th:['יחס a:b בסך N → החלק הראשון <span class="f">N·a/(a+b)</span>','אם n/d מכמות = k, הכמות כולה <span class="f">k·d/n</span>','חיבור שברים: מכנה משותף <span class="f">1/a+1/b=(a+b)/ab</span>'],
 g:()=>{const v=R(1,3);
  if(v===1){let a=R(1,5),b=R(1,5);if(a===b)b=a+1;const k=R(2,7),N=k*(a+b);return mkNum('q.ratio','q',`היחס בין מספר הבנים למספר הבנות בכיתה הוא ${L(a+':'+b)}. בכיתה ${N} תלמידים. כמה בנות בכיתה?`,k*b,[k*a,N-k,b*(a+b)],`${a+b} "חלקים" = ${N}, כלומר חלק = ${k}. בנות: ${b} × ${k} = ${k*b}`)}
  if(v===2){const d=pick([3,4,5,6,8]);let n=R(1,d-1);while(gcd(n,d)!==1)n=R(1,d-1);const tot=d*R(3,12),part=tot*n/d;return mkNum('q.ratio','q',`${fr(n,d)} מכמות מסוימת הם ${part}. מהי הכמות כולה?`,tot,[Math.round(part*n/d),part*d,part+d],`חלק אחד מתוך ${d} = ${part} ÷ ${n} = ${tot/d}. הכמות כולה: ${tot/d} × ${d} = ${tot}`)}
  let a=R(2,7),b=R(2,9);if(a===b)b++;return mkStr('q.ratio','q',`${L(`1/${a} + 1/${b} = ?`)}`,[fr(a+b,a*b),fr(2,a+b),fr(1,a*b),fr(1,a+b)],`מכנה משותף ${a*b}: ${L(`${b}/${a*b} + ${a}/${a*b} = ${a+b}/${a*b}`)}. אסור לחבר מכנים!`)}},
{k:'eq',n:'משוואות',th:['מעבירים אגפים ומחלקים במקדם','מערכת: <span class="f">x+y=S, x−y=D → x=(S+D)/2</span>','לפעמים לא צריך את x עצמו: מכפילים את כל המשוואה'],
 g:()=>{const v=R(1,3);
  if(v===1){const a=R(2,9),x=R(-5,12),b=R(-10,20),c=a*x+b;return mkNum('q.eq','q',`${L(`${a}x ${sh(b)} = ${c}`)}. מה ערכו של ${L('x')}?`,x,[-x,x+1,(c+b)%a===0?(c+b)/a:x+2],`מעבירים: ${L(`${a}x = ${c-b}`)}, ולכן ${L(`x = ${x}`)}`)}
  if(v===2){const x=R(3,15),y=R(1,x-1);return mkNum('q.eq','q',`${L(`x + y = ${x+y}`)}, ${L(`x − y = ${x-y}`)}. מה ערכו של ${L('x')}?`,x,[y,x+y,x-y],`מחברים את המשוואות: ${L(`2x = ${2*x}`)}, ולכן ${L(`x = ${x}`)}`)}
  const k=R(2,5),m=R(1,9),x=R(1,8),r=k*x-m,ans=2*k*x+1;return mkNum('q.eq','q',`נתון: ${L(`${k}x − ${m} = ${r}`)}. מה ערכו של ${L(`${2*k}x + 1`)}?`,ans,[x,2*r+1,k*x+1],`${L(`${k}x = ${k*x}`)}, ולכן ${L(`${2*k}x = ${2*k*x}`)} ו־${L(`${2*k}x+1 = ${ans}`)}. טריק: לא חייבים למצוא את x.`)}},
{k:'avg',n:'ממוצעים',th:['<span class="f">סכום = ממוצע × מספר האיברים</span>','כשמוסיפים איבר: סכום חדש פחות סכום ישן = האיבר שנוסף','ממוצע תמיד בין המינימום למקסימום'],
 g:()=>{const v=R(1,3);
  if(v===1){const n=R(4,6),m=R(10,30),na=m+R(1,4),k=(n+1)*na-n*m;return mkNum('q.avg','q',`הממוצע של ${n} מספרים הוא ${m}. מוסיפים מספר נוסף, והממוצע החדש הוא ${na}. מה המספר שנוסף?`,k,[na,k-n,m+na],`סכום ישן: ${n}×${m}=${n*m}. סכום חדש: ${n+1}×${na}=${(n+1)*na}. ההפרש: ${k}`)}
  if(v===2){const a=R(70,84),t=a+R(1,3),need=5*t-4*a;return mkNum('q.avg','q',`ממוצע הציונים של סתיו ב־4 מבחנים הוא ${a}. איזה ציון עליה לקבל במבחן החמישי כדי שהממוצע יהיה ${t}?`,need,[t,t+(t-a),need-5],`צריך סכום ${5}×${t}=${5*t}. יש ${4}×${a}=${4*a}. חסר: ${need}`)}
  const n=R(3,7),m=R(6,15);return mkNum('q.avg','q',`ממוצע הגילים של ${n} ילדים הוא ${m}. מה סכום הגילים שלהם?`,n*m,[n+m,m,n*m-n],`סכום = ממוצע × מספר = ${m}×${n} = ${n*m}`)}},
{k:'move',n:'תנועה והספק',th:['<span class="f">דרך = מהירות × זמן</span>','נעים זה לקראת זה: מחברים מהירויות','הספק: <span class="f">1/t₁ + 1/t₂ = 1/T</span>','מהירות ממוצעת = דרך כוללת ÷ זמן כולל (לא ממוצע המהירויות!)'],
 g:()=>{const v=R(1,3);
  if(v===1){const a=pick([40,50,60,70,80]),b=pick([30,50,60,90,100]),t=R(1,4),D=(a+b)*t;return mkNum('q.move','q',`שתי מכוניות יוצאות זו לקראת זו משתי ערים שהמרחק ביניהן ${D} ק״מ, במהירויות ${a} ו־${b} קמ״ש. בעוד כמה שעות ייפגשו?`,t,[t*2,t+1,Math.max(1,t-1)+0.5],`מתקרבות ב־${a+b} קמ״ש. ${D} ÷ ${a+b} = ${t}`,x=>x+' שעות')}
  if(v===2){const [a,b,T]=pick([[3,6,2],[4,12,3],[10,15,6],[12,6,4],[20,30,12],[5,20,4],[6,12,4],[8,24,6]]);return mkNum('q.move','q',`פועל א׳ מסיים עבודה לבד ב־${a} שעות, ופועל ב׳ לבד ב־${b} שעות. בכמה שעות יסיימו אותה יחד?`,T,[(a+b)/2,a+b,Math.min(a,b)+1],`בשעה: ${L(`1/${a} + 1/${b} = 1/${T}`)}, ולכן ${T} שעות. יחד תמיד מהר יותר מהמהיר מביניהם.`,x=>x+' שעות')}
  const [a,b,m]=pick([[30,60,40],[40,60,48],[20,30,24],[60,90,72],[40,120,60]]);return mkNum('q.move','q',`רוכב נסע לעיר במהירות ${a} קמ״ש וחזר באותה דרך במהירות ${b} קמ״ש. מה המהירות הממוצעת שלו בכל הדרך?`,m,[(a+b)/2,b-a,m+10],`נניח דרך ${a*b/gcd(a,b)} ק״מ בכל כיוון. זמן: ${a*b/gcd(a,b)/a} + ${a*b/gcd(a,b)/b} = ${a*b/gcd(a,b)/a+a*b/gcd(a,b)/b} שעות. סה״כ ${2*a*b/gcd(a,b)} ק״מ ÷ זמן = ${m}. מלכודת: ${(a+b)/2} הוא לא התשובה.`,x=>x+' קמ״ש')}},
{k:'pow',n:'חזקות ושורשים',th:['<span class="f">aᵐ·aⁿ = aᵐ⁺ⁿ</span>','<span class="f">aᵐ/aⁿ = aᵐ⁻ⁿ</span>','<span class="f">(aᵐ)ⁿ = aᵐⁿ</span>','<span class="f">√(a²·b) = a√b</span>','<span class="f">(−a)² = a²</span> אבל <span class="f">−a² = −(a²)</span>'],
 g:()=>{const v=R(1,3),sp=(b,e)=>`${b}<sup>${e}</sup>`;
  if(v===1){const a=R(2,6),b=R(3,7);return mkStr('q.pow','q',`${L(`2<sup>${a}</sup> · 2<sup>${b}</sup> = ?`)}`,[L(sp(2,a+b)),L(sp(2,a*b)),L(sp(4,a+b)),L(sp(4,a*b))],`בכפל בסיסים שווים מחברים מעריכים: ${a}+${b}=${a+b}`)}
  if(v===2){const k=R(1,4);let m=R(2,5);if(m===k)m++;return mkStr('q.pow','q',`${L(`√${2*k*k} + √${2*m*m} = ?`)}`,[L(`${k+m}√2`),L(`√${2*k*k+2*m*m}`),L(`${2*(k+m)}`),L(`${k*m}√2`)],`${L(`√${2*k*k} = ${k}√2`)}, ${L(`√${2*m*m} = ${m}√2`)}. ביחד ${L(`${k+m}√2`)}. אסור לחבר מתחת לשורש!`)}
  const a=R(2,7);return mkNum('q.pow','q',`${L(`(−${a})<sup>2</sup> − ${a}<sup>2</sup> = ?`)}`,0,[2*a*a,-2*a*a,a*a],`${L(`(−${a})² = ${a*a}`)}, ולכן ${a*a} − ${a*a} = 0`)}},
{k:'area',n:'שטחים והיקפים',th:['מלבן: <span class="f">S=a·b, P=2(a+b)</span>','משולש: <span class="f">S=בסיס·גובה/2</span>','מעגל: <span class="f">S=πr², P=2πr</span>','הגדלה פי k של כל האורכים → שטח גדל פי <span class="f">k²</span>'],
 g:()=>{const v=R(1,4);
  if(v===1){const s=R(3,12),P=4*s;return mkNum('q.area','q',`היקפו של ריבוע הוא ${P} ס״מ. מה שטחו (בסמ״ר)?`,s*s,[P,2*s,P*s],`צלע = ${P} ÷ 4 = ${s}. שטח = ${s}² = ${s*s}`)}
  if(v===2){const r=R(2,9);return mkStr('q.area','q',`רדיוס של מעגל הוא ${r}. מה שטח המעגל?`,[L(`${r*r}π`),L(`${2*r}π`),L(`${2*r*r}π`),L(`${r}π`)],`${L(`S = πr² = ${r*r}π`)}. ${L(`${2*r}π`)} הוא ההיקף.`)}
  if(v===3){const b=R(2,10)*2,h=R(3,12);return mkNum('q.area','q',`במשולש, אורך הבסיס ${b} וגובה לבסיס ${h}. מה שטח המשולש?`,b*h/2,[b*h,b+h,b*h/4],`${b} × ${h} ÷ 2 = ${b*h/2}`)}
  const a=R(2,4),b=R(2,4);return mkNum('q.area','q',`אורך מלבן הוגדל פי ${a} ורוחבו הוגדל פי ${b}. פי כמה גדל שטחו?`,a*b,[a+b,Math.max(a,b),a*b*2],`השטח הוא אורך × רוחב, ולכן גדל פי ${a}×${b} = ${a*b}`)}},
{k:'tri',n:'משולשים וזוויות',th:['סכום זוויות במשולש <span class="f">180°</span>','במשולש שווה שוקיים זוויות הבסיס שוות','פיתגורס: <span class="f">a²+b²=c²</span> (שלשות: 3-4-5, 5-12-13, 8-15-17)','סכום זוויות במצולע: <span class="f">(n−2)·180°</span>'],
 g:()=>{const v=R(1,4);
  if(v===1){const a=R(30,80),b=R(30,80);return mkNum('q.tri','q',`במשולש, שתי זוויות הן ${a}° ו־${b}°. מה גודל הזווית השלישית?`,180-a-b,[360-a-b,a+b-90,90-Math.abs(a-b)],`180 − ${a} − ${b} = ${180-a-b}`,x=>x+'°')}
  if(v===2){const t=R(10,70)*2;return mkNum('q.tri','q',`במשולש שווה שוקיים זווית הראש היא ${t}°. מה גודלה של כל אחת מזוויות הבסיס?`,(180-t)/2,[180-t,t/2,90-t/4|0],`(180 − ${t}) ÷ 2 = ${(180-t)/2}`,x=>x+'°')}
  if(v===3){const [a,b,c]=pick([[3,4,5],[5,12,13],[8,15,17],[6,8,10],[9,12,15],[7,24,25]]);return R(0,1)?mkNum('q.tri','q',`במשולש ישר זווית אורכי הניצבים ${a} ו־${b}. מה אורך היתר?`,c,[a+b,c+1,c-2],`${L(`√(${a}² + ${b}²) = √${c*c} = ${c}`)}`):mkNum('q.tri','q',`במשולש ישר זווית אורך היתר ${c} ואורך ניצב אחד ${a}. מה אורך הניצב השני?`,b,[c-a,b+1,c],`${L(`√(${c}² − ${a}²) = √${b*b} = ${b}`)}`)}
  const n=R(5,9);return mkNum('q.tri','q',`מה סכום הזוויות הפנימיות במצולע בעל ${n} צלעות?`,(n-2)*180,[n*180,(n-1)*180,360],`(${n} − 2) × 180 = ${(n-2)*180}`,x=>x+'°')}},
{k:'prob',n:'הסתברות וקומבינטוריקה',th:['הסתברות = <span class="f">מקרים רצויים / כל המקרים</span>','אירועים בלתי תלויים: מכפילים','סידור n עצמים בשורה: <span class="f">n!</span>','בחירה של אחד מכל סוג: מכפילים את מספר האפשרויות'],
 g:()=>{const v=R(1,5);
  if(v===1){const r=R(2,8);let b=R(2,8);if(b===r)b++;return mkStr('q.prob','q',`בכד ${r} כדורים אדומים ו־${b} כחולים. מוציאים כדור אחד באקראי. מה ההסתברות שהוא אדום?`,[fr(r,r+b),fr(r,b),fr(b,r+b),fr(1,r)],`רצויים ${r}, סה״כ ${r+b}: ${fr(r,r+b)}`)}
  if(v===2){const n=R(3,6),f=[1,1,2,6,24,120,720][n];return mkNum('q.prob','q',`בכמה דרכים שונות אפשר להושיב ${n} חברים בשורה של ${n} כיסאות?`,f,[n*n,n*(n-1),2**n],`${n}! = ${Array.from({length:n},(_,i)=>n-i).join('×')} = ${f}`)}
  if(v===3){const a=R(3,7),b=R(2,6);return mkNum('q.prob','q',`לסתיו ${a} חולצות ו־${b} מכנסיים. כמה הרכבים שונים של חולצה ומכנסיים היא יכולה ללבוש?`,a*b,[a+b,2*(a+b),a*b-1],`לכל חולצה ${b} אפשרויות: ${a}×${b} = ${a*b}`)}
  if(v===4){const n=R(2,4);return mkStr('q.prob','q',`מטילים מטבע הוגן ${n} פעמים. מה ההסתברות שכל ההטלות ייצאו "עץ"?`,[fr(1,2**n),fr(1,n+1),fr(1,2),fr(n,2**n)],`הטלות בלתי תלויות: ${L(`(1/2)<sup>${n}</sup> = 1/${2**n}`)}`)}
  const [s,c]=pick([[7,6],[12,1],[2,1],[11,2],[10,3],[8,5]]);return mkStr('q.prob','q',`מטילים שתי קוביות הוגנות. מה ההסתברות שסכום התוצאות יהיה ${s}?`,[fr(c,36),fr(1,12),fr(c+1,36),fr(1,s)],`יש 36 תוצאות אפשריות, מהן ${c} עם סכום ${s}: ${fr(c,36)}`)}},
{k:'num',n:'תכונות מספרים',th:['זוגי±זוגי=זוגי, אי־זוגי±אי־זוגי=זוגי, זוגי±אי־זוגי=אי־זוגי','מכפלה זוגית אם לפחות גורם אחד זוגי','<span class="f">N = d·q + r</span>, כש־0 ≤ r < d','ראשוני: מתחלק רק ב־1 ובעצמו (1 אינו ראשוני, 2 הראשוני הזוגי היחיד)'],
 g:()=>{const v=R(1,4);
  if(v===1)return mkStr('q.num','q',`${L('x')} הוא מספר שלם אי־זוגי. איזה מהבאים הוא <b>בהכרח</b> זוגי?`,[L('x + 1'),L('2x + 1'),L('x²'),L('3x')],`אי־זוגי + 1 = זוגי. השאר אי־זוגיים תמיד.`);
  if(v===2){const d=R(3,9),q=R(5,20),r=R(1,d-1),N=d*q+r;return mkNum('q.num','q',`מה השארית בחלוקה של ${N} ב־${d}?`,r,[q,d-r,(r+1)%d],`${d} × ${q} = ${d*q}, ו־${N} − ${d*q} = ${r}`)}
  if(v===3){const [a,b,c,l]=pick([[1,10,4,'2, 3, 5, 7'],[10,20,4,'11, 13, 17, 19'],[20,30,2,'23, 29'],[30,40,2,'31, 37'],[40,50,3,'41, 43, 47']]);return mkNum('q.num','q',`כמה מספרים ראשוניים יש בין ${a} ל־${b}?`,c,[c+1,c-1,c+2],`הראשוניים: ${l}`)}
  return mkStr('q.num','q',`מכפלה של שני מספרים שלמים עוקבים היא תמיד:`,['זוגית','אי־זוגית','מתחלקת ב־3','ראשונית'],`אחד משני מספרים עוקבים תמיד זוגי, ולכן המכפלה זוגית.`)}},
{k:'table',n:'גרפים וטבלאות',th:['קודם קוראים כותרות ויחידות','שינוי באחוזים = ההפרש ÷ הערך ההתחלתי × 100','ממוצע = סכום ÷ מספר הערכים','לפעמים מספיק להשוות, בלי לחשב הכול'],
 g:()=>{const M=['ינואר','פברואר','מרץ','אפריל'],A=M.map(()=>R(2,12)*10),B=M.map(()=>R(2,12)*10),v=R(1,4),i=R(0,3);
  const T=()=>`<table class="tbl"><tr><th>חודש</th><th>מוצר א׳</th><th>מוצר ב׳</th></tr>${M.map((m,j)=>`<tr><td>${m}</td><td>${A[j]}</td><td>${B[j]}</td></tr>`).join('')}</table><div class="small mute">מכירות (ביחידות)</div>`;
  if(v===1)return mkNum('q.table','q',`${T()}מה סך המכירות של שני המוצרים יחד ב${M[i]}?`,A[i]+B[i],[A[i],B[i],Math.abs(A[i]-B[i])],`${A[i]} + ${B[i]} = ${A[i]+B[i]}`);
  if(v===2){let df;do{for(let j=0;j<4;j++){A[j]=R(2,12)*10;B[j]=R(2,12)*10}df=A.map((a,j)=>Math.abs(a-B[j]))}while(df.filter(x=>x===Math.max(...df)).length>1);const k=df.indexOf(Math.max(...df));return mkStr('q.table','q',`${T()}באיזה חודש ההפרש בין המכירות של שני המוצרים היה הגדול ביותר?`,[M[k],...M.filter((_,j)=>j!==k)],`ההפרשים: ${M.map((m,j)=>`${m} ${df[j]}`).join(', ')}`)}
  if(v===3){const s3=A[0]+A[1]+A[2];for(let c=20;c<=120;c+=10)if((s3+c)%40===0){A[3]=c;break}const sm=A.reduce((a,b)=>a+b,0);return mkNum('q.table','q',`${T()}מה ממוצע המכירות החודשי של מוצר א׳?`,sm/4,[sm,sm/4+10,A[3]],`(${A.join(' + ')}) ÷ 4 = ${sm} ÷ 4 = ${sm/4}`)}
  const a0=pick([20,40,50,80,100]),p=pick([10,20,25,50,-20,-25,-50]),a1=a0*(100+p)/100;if(a1%1)return QTK.table.g();A[0]=a0;A[1]=a1;const w=p>0?'עלייה':'ירידה',ap=Math.abs(p),d1=Math.abs(a1-a0),d2=Math.round(d1/a1*100);
  return mkStr('q.table','q',`${T()}בכמה אחוזים השתנו המכירות של מוצר א׳ מינואר לפברואר?`,[`${w} של ${ap}%`,`${p>0?'ירידה':'עלייה'} של ${ap}%`,`${w} של ${d1===ap?ap*2:d1}%`,`${w} של ${d2===ap?ap+5:d2}%`],`(${a1} − ${a0}) ÷ ${a0} × 100 = ${p}%. מחלקים תמיד בערך ההתחלתי.`)}}
];
const QTK=Object.fromEntries(QT.map(t=>[t.k,t]));
const TOPN=Object.assign({'en.vocab':'אוצר מילים','en.sc':'השלמת משפטים','en.rs':'ניסוח מחדש','en.rc':'הבנת הנקרא','en.ls':'הרצאה או שיחה','en.lc':'השלמת קטע שמע','en.wf':'יצירת מילה','en.gr':'דקדוק בהקשר','v.an':'אנלוגיות','v.lg':'היסק לוגי','v.hw':'מילים בעברית'},Object.fromEntries(QT.map(t=>['q.'+t.k,t.n])));

/* ---------- set builders ---------- */
function build(kind,n=10){
  switch(kind){
   case 'en.vocab':return wordPool(n).map(w=>vq(w,pick(['en2he','en2he','he2en','listen'])));
   case 'en.listen':return wordPool(n).map(w=>vq(w,'listen'));
   case 'en.en2he':return wordPool(n).map(w=>vq(w,'en2he'));
   case 'en.he2en':return wordPool(n).map(w=>vq(w,'he2en'));
   case 'en.spell':return wordPool(n).map(spq);
   case 'en.scconn':return scWords(n,W.filter(w=>w.p==='conn')).map(scq);
   case 'en.rc2':return fresh('rc',PASSAGES,2).flatMap(x=>rcqs(x[1]));
   case 'en.mix':return shuf([...build('en.sc',5),...build('en.rs',5)]);
   case 'v.lggen':return Array.from({length:n},genLogic);
   case 'en.sc':return scWords(n).map(scq);
   case 'en.rs':return fq('rs',RESTATE,n,rsq);
   case 'en.rc':return rcqs(fresh('rc',PASSAGES,1)[0][1]);
   case 'en.ls':return fclip('ls',LISTEN,2);
   case 'en.lect':return lectCh();
   case 'en.lc':return fq('lc',LCOMP,n,lcq);
   case 'en.wf':return fq('wf',WFORM,n,wfq);
   case 'en.gr':return fq('gr',GRAM,n,grq);
   case 'en.wr':return fq('wr',WRITE,1,wrq);
   case 'en.hard':{const h=W.filter(w=>(S.words[w.id]||{}).bad>0).sort((a,b)=>(S.words[b.id].bad-S.words[b.id].ok)-(S.words[a.id].bad-S.words[a.id].ok)).slice(0,n);return h.map(w=>vq(w,pick(['en2he','he2en'])))}
   case 'v.an':return fq('an',ANALOGIES,n,anq);
   case 'v.lg':return shuf([...fq('lg',LOGIC,Math.ceil(n/2),lgq),...Array.from({length:Math.floor(n/2)},genLogic)]);
   case 'v.hw':return fq('hw',HEB_WORDS,n,hwq);
   case 'v.mix':return shuf([...fq('an',ANALOGIES,5,anq),...fq('lg',LOGIC,2,lgq),genLogic(),genLogic(),genLogic()]);
   case 'q.mix':return Array.from({length:n},(_,i)=>QT[i%QT.length].g());
   case 'quick':return shuf([...build('en.sc',3),...build('en.rs',2),...build('q.mix',3),...build('v.mix',10).slice(0,2)]);
  }
  if(kind.startsWith('q.'))return Array.from({length:n},()=>QTK[kind.slice(2)].g());
  return [];
}
/* AMIRNET simulation: the six core chapters in the real order, then either two experimental chapters or a writing task. */
function amirnetSim(pilots=true){
  const sc=build('en.sc',12),rs=fq('rs',RESTATE,6,rsq);
  const parts=[['en.sc',sc.slice(0,4)],['en.sc',sc.slice(4,8)],['en.rc',chQs('en.rc')],['en.rs',rs.slice(0,3)],['en.rs',rs.slice(3)],['en.sc',sc.slice(8)]];
  if(pilots)(Math.random()<1/3?['en.wr']:shuf(['en.ls','en.lc','en.wf','en.gr']).slice(0,2)).forEach(k=>parts.push([k,chQs(k),true]));
  return mkChs(parts);
}
function mkChs(parts){const qs=[],chs=[];for(const[k,q,pilot]of parts){chs.push({k,name:CH[k][0],from:qs.length,n:q.length,time:CH[k][2]*60,pilot:!!pilot});q.forEach(x=>{if(pilot)x.pilot=true;qs.push(x)})}return{qs,chs}}
function startChs(title,o,extra){startSes(Object.assign({title,mode:'exam',ch:0,time:o.chs[0].time},o,extra))}
function psySim(){return[...shuf(QT.flatMap(t=>[t.g(),t.g()])).slice(0,20),...shuf([...fq('an',ANALOGIES,10,anq),...fq('lg',LOGIC,4,lgq),...Array.from({length:6},genLogic)])]}

/* ---------- estimates ---------- */
function est(c,n){if(!n)return null;const p=c/n,adj=Math.max(0,(p-.25)/.75),s=50+100*adj,se=Math.sqrt(Math.max(p*(1-p),.04)/n)/.75*100,m=1.96*se+8;return{s:Math.round(clamp(s,50,150)),lo:Math.round(clamp(s-m,50,150)),hi:Math.round(clamp(s+m,50,150)),n,p}}
function general(V,Q){const s=200+((V.s+Q.s)/2-50)*6,m=((V.hi-V.lo)+(Q.hi-Q.lo))/4*6;return{s:Math.round(clamp(s,200,800)),lo:Math.round(clamp(s-m,200,800)),hi:Math.round(clamp(s+m,200,800))}}
const conf=n=>n<20?'מהימנות נמוכה מאוד':n<40?'מהימנות נמוכה':'מהימנות בינונית';
function amirLevel(s){return s>=134?'פטור':s>=120?'מתקדמים ב׳':s>=100?'מתקדמים א׳':s>=85?'בסיסי':s>=70?'טרום בסיסי ב׳':'טרום בסיסי א׳'}
function rangeBar(e,min,max){const x=v=>(v-min)/(max-min)*100;return`<div class="range"><i style="right:${x(e.lo)}%;width:${x(e.hi)-x(e.lo)}%"></i><b style="right:calc(${x(e.s)}% - 3px)"></b></div><div class="row small mute" style="justify-content:space-between"><span>${min}</span><span>${max}</span></div>`}
function aggregate(area,last=3){const xs=S.sims.filter(s=>s.secs[area]&&s.secs[area].n).slice(-last);const c=xs.reduce((a,s)=>a+s.secs[area].c,0),n=xs.reduce((a,s)=>a+s.secs[area].n,0);return n>=10?est(c,n):null}
function estBlock(E,V,Q){
  let h='<div class="est">';
  if(E)h+=`<div><b>אמירנט</b><div class="big">${E.s}</div><div class="small">טווח סביר: ${E.lo}–${E.hi} · ${amirLevel(E.s)}</div>${rangeBar(E,50,150)}<div class="small mute">${conf(E.n)} (${E.n} שאלות)</div></div>`;
  if(Q)h+=`<div><b>חשיבה כמותית</b><div class="big">${Q.s}</div><div class="small">טווח סביר: ${Q.lo}–${Q.hi}</div>${rangeBar(Q,50,150)}<div class="small mute">${conf(Q.n)} (${Q.n} שאלות)</div></div>`;
  if(V)h+=`<div><b>חשיבה מילולית</b><div class="big">${V.s}</div><div class="small">טווח סביר: ${V.lo}–${V.hi}</div>${rangeBar(V,50,150)}<div class="small mute">${conf(V.n)} (${V.n} שאלות)</div></div>`;
  if(V&&Q){const G=general(V,Q);h+=`<div><b>ציון פסיכומטרי כללי</b><div class="big">${G.s}</div><div class="small">טווח סביר: ${G.lo}–${G.hi}</div>${rangeBar(G,200,800)}<div class="small mute">בהנחת משקל שווה למילולי ולכמותי</div></div>`}
  return h+'</div>';
}
const ESTNOTE=`<details><summary>כמה זה אמין?</summary><div class="small mute">ההערכה מבוססת על אחוז ההצלחה שלך בשאלות האפליקציה, עם תיקון לניחוש (25% זה ציון 50). השאלות כאן לא כוילו מול נבחנים אמיתיים והן בדרך כלל קלות יותר מהבחינה, ואמירנט האמיתי אדפטיבי, אז ההערכה כנראה אופטימית וגסה. לכן מוצג טווח ולא מספר אחד, והוא מצטמצם ככל שעונים על יותר שאלות. להערכה אמינה באמת: מבחני התרגול הרשמיים באתר מאל״ו, עם טבלת ההמרה שלהם. אפשר לרשום את התוצאה שם במסך ההתקדמות. רמות האמירנט כאן הן החלוקה המקובלת; כל מוסד קובע לעצמו, אז כדאי לבדוק.</div></details>`;

/* ---------- UI helpers ---------- */
function toast(t){const e=document.createElement('div');e.className='toast';e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),2600)}
function confetti(){const cs=['#ff5a4e','#ffc83d','#0f8b8d','#fff'];for(let i=0;i<60;i++){const c=document.createElement('i');c.className='conf';c.style.left=Math.random()*100+'vw';c.style.background=pick(cs);c.style.animationDuration=(1.6+Math.random()*1.6)+'s';c.style.animationDelay=Math.random()*.4+'s';document.body.appendChild(c);setTimeout(()=>c.remove(),3800)}}
function modal(html){const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="card">${html}</div>`;m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-close]'))m.remove()});document.body.appendChild(m);return m}
function celebrate(){if(!pendingCele||(SES&&SES.mode==='exam'&&!SES.done))return;pendingCele=false;confetti();modal(`<img src="${proudImg()}" alt="יונתן גאה"><h2 style="margin:14px 0 6px">היעד היומי הושלם!</h2><p>${esc(lineOf('proud'))}</p><p class="mute">רצף: ${streak()} ימים</p>${dailyUnseen()?`<button class="btn wide sun" data-act="daily" style="margin-bottom:8px">🎁 לחשוף את הסתיו היומית</button><button class="btn wide ghost" data-close>אחר כך</button>`:`<button class="btn wide" data-close>יאללה, ממשיכים</button>`}`)}

/* ---------- הסתיו היומית: a daily picture that unlocks when the day's goal is reached ---------- */
const dailyImg=k=>(window.DAILY||[]).includes(k)?`img/daily/${k}.jpg`:null;
const goalPct=()=>{const gs=goalSum(S.goals);return gs?Math.min(100,AREAS.reduce((s,ar)=>s+Math.min(areaN(ar),S.goals[ar]),0)/gs*100):0};
const dailyUnseen=()=>{const k=dkey();return dailyImg(k)&&met(k)&&!(S.seen||{})[k]};
function dailyCard(){
  const k=dkey(),src=dailyImg(k);if(!src)return '';
  const seen=(S.seen||{})[k],ok=met(k),left=todayLeft();
  const coll=Object.keys(S.seen||{}).some(x=>dailyImg(x))?`<button class="dcoll" data-act="dcoll">האוסף שלי</button>`:'';
  if(ok&&!seen)return`<button class="dcard ready" data-act="daily"><img src="${src}" alt=""><div class="dov"><div class="dgift">🎁</div><b>הסתיו היומית שלך מוכנה!</b><span>לחצי כדי לפתוח</span></div></button>${coll}`;
  if(seen)return`<button class="dcard seen" data-act="dview"><img src="${src}" alt="הסתיו היומית"><div class="dov"><b>הסתיו היומית של היום</b><span>לחצי לצפייה</span></div></button>${coll}`;
  return`<button class="dcard lock" data-act="dlocked"><img src="${src}" alt=""><div class="dov"><div class="dgift" style="animation:none">🔒</div><b>הסתיו היומית מחכה לך</b><span>${left?`עוד ${left} תרגולים ליעד היומי`:'מתרגלים ופותחים'}</span><div class="bar"><div style="width:${goalPct()}%"></div></div></div></button>${coll}`;
}
function dailyShow(k,reveal){
  const src=dailyImg(k);if(!src)return;
  document.querySelectorAll('.modal').forEach(m=>m.remove());
  const dt=new Date(k+'T12:00').toLocaleDateString('he-IL',{weekday:'long',day:'numeric',month:'long'});
  const fin=(pre)=>`<img class="rvimg${pre?' pre':''}" src="${src}" alt="הסתיו היומית"><h2>הסתיו היומית</h2><p class="mute" style="margin:0 0 4px">${dt}</p><p class="small mute">לחיצה ארוכה על התמונה לשמירה</p><button class="btn wide" data-close>סגירה</button>`;
  const m=document.createElement('div');m.className='modal rv';
  m.innerHTML=`<div class="card rvc">${reveal?`<div class="rvstage"><button class="rvgift" id="rvg" aria-label="פתיחה">🎁</button><div class="rvcount" id="rvc"></div><b id="rvt">הסתיו היומית שלך מוכנה</b><span class="rvhint" id="rvh">לחצי על המתנה כדי לפתוח</span></div>`:fin(false)}</div>`;
  m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-close]'))m.remove()});
  document.body.appendChild(m);
  if(!reveal)return;
  const card=m.firstChild,g=m.querySelector('#rvg');let started=false;
  const alive=()=>m.isConnected;
  g.addEventListener('click',()=>{
    if(started)return;started=true;card.classList.add('shake');m.querySelector('#rvh').style.display='none';m.querySelector('#rvt').textContent='רגע...';
    const cnt=m.querySelector('#rvc');
    [3,2,1].forEach((n,i)=>setTimeout(()=>{if(alive())cnt.innerHTML=`<b>${n}</b>`},i*800));
    setTimeout(()=>{
      if(!alive())return;
      card.classList.remove('shake');
      const f=document.createElement('div');f.className='rvflash';document.body.appendChild(f);setTimeout(()=>f.remove(),1000);
      confetti();setTimeout(confetti,500);
      if(!JM()){S.seen=S.seen||{};S.seen[k]=1;save()}
      card.innerHTML=fin(true);
      const w=$('#dwrap');if(w&&(location.hash||'#home').slice(1)==='home')w.innerHTML=dailyCard();
      const im=card.querySelector('.rvimg');const go=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>im&&im.classList.remove('pre')));
      if(im.complete)go();else{im.onload=go;im.onerror=go}
    },2500);
  });
}
function dailyCollection(){
  const ks=Object.keys(S.seen||{}).filter(k=>dailyImg(k)).sort().reverse();
  modal(`<h3>האוסף של סתיו</h3><div class="dgrid">${ks.map(k=>`<button data-act="dshow:${k}"><img src="${dailyImg(k)}" alt="" loading="lazy"><span>${k.slice(8)}/${k.slice(5,7)}</span></button>`).join('')}</div><button class="btn wide" data-close>סגירה</button>`);
}
const acc=t=>{const o=S.topics[t];return o&&o.n?Math.round(o.c/o.n*100):null};
const accTxt=t=>{const a=acc(t);return a===null?'עוד לא תרגלת':`דיוק ${a}% · ${S.topics[t].n} שאלות`};
const tile=(cls,ic,title,sub,act)=>`<button class="tile ${cls}" data-act="${act}"><div><i>${ic}</i><b>${title}</b></div><span>${sub}</span></button>`;

/* ---------- icons/nav ---------- */
const IC={pal:'<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="14.5" cy="7" r="1.2"/>',home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',en:'<path d="M4 5h11a3 3 0 0 1 3 3v12H7a3 3 0 0 1-3-3z"/><path d="M8 10h6M8 14h4"/>',q:'<path d="M5 5h14M5 12h14M12 5v14M5 19h14"/>',v:'<path d="M4 6h16M4 12h10M4 18h13"/>',t:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12l2 2 4-4"/>',set:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
const NAV=[['home','בית','home'],['amirnet','אמירנט','en'],['quant','כמותי','q'],['verbal','מילולי','v'],['tests','מבחנים','t']];
function drawNav(cur){const ar=SUBS[cur]?{en:'amirnet',q:'quant',v:'verbal'}[SUBS[cur].area]:cur==='words'?'amirnet':cur;$('#nav').innerHTML=NAV.map(([h,l,i])=>`<a href="#${h}" class="${ar===h?'on':''}">${svg(i)}${l}</a>`).join('')}

/* ---------- views ---------- */
const V={};
/* break mode: the mini games in arcade/ are separate pages; their home button returns to #break */
const GAMES=[['melon','Stavmelon','שתי סתיו זהות נפגשות והופכות לסתיו גדולה יותר'],['stack','Stav Stack','מגדל המבורגר בנגיעה אחת, בלי תקרת גובה'],['feed','רק ביס','לתפוס את הטעים, להתחמק מהגרב']];
const gameBest=k=>{try{return +JSON.parse(localStorage.getItem('stav.'+k+'.best'))||0}catch(e){return 0}};
V.break=()=>`<div class="top"><h1>מצב הפסקה</h1><button class="iconbtn" data-go="home" aria-label="חזרה">→</button></div>
  <p class="mute" style="margin:0 0 14px">גם המוח צריך לנשום. בחרי משחק, הלימודים יחכו לך כאן.</p>
  <div class="modes">${GAMES.map(([k,t,d])=>{const b=gameBest(k);return`<a class="game" href="arcade/${k}/index.html"><img src="arcade/${k}/icon-180.png" alt="" width="76" height="76"><div><b>${t}</b><span>${d}</span>${b?`<span class="gbest">השיא שלך: ${b}</span>`:''}</div></a>`}).join('')}</div>
  <p class="small mute" style="text-align:center;margin-top:16px">המשחקים לא נספרים ליעד היומי.</p>`;
const RUNT=Object.assign({quick:'תרגול מהיר','en.listen':'שמיעת מילים','en.hard':'המילים הקשות שלי','q.mix':'כמותי מעורב','v.mix':'מילולי מעורב','en.mix':'אנגלית מעורבת','en.en2he':'מאנגלית לעברית','en.he2en':'מעברית לאנגלית','en.spell':'כתיב','en.scconn':'השלמת מילות קישור','en.rc2':'שני קטעי קריאה','en.lect':'קטע קצר, בינוני וארוך','v.lggen':'סדרים, גילים וקבוצות'},TOPN);
const SPR=n=>`${n} שאלות ב־${Math.round(n*0.75)} דקות, משוב בסוף`;
const SUBS={
 'en-vocab':{area:'en',name:'אוצר מילים',ic:'Aa',t:'en.vocab',d:()=>`${W.length} מילים אקדמיות ב־${UNITS.length} יחידות. ${mastered()} כבר נשלטות.`,
  modes:()=>[['flash','כרטיסיות חכמות',`${due().length} מילים לחזרה ועד ${S.newPerDay} מילים חדשות. מילים שטעית בהן חוזרות מהר יותר`],['run:en.en2he','חידון מילים','10 מילים באנגלית, בוחרים את הפירוש. כמו בבחינה: מזהים משמעות, לא כותבים'],['go:words','מאגר המילים','כל המילים לפי יחידות, עם חיפוש וכרטיסיות ליחידה']],
  tips:['מילות הקישור (היחידה הראשונה) הכי משתלמות: הן קובעות את כיוון המשפט.','עדיף 10 דקות כרטיסיות כל יום משעה פעם בשבוע. המילים חוזרות בדיוק כשהן מתחילות להישכח.','תשמעי כל מילה ותגידי אותה בקול. זה מחזק את הזיכרון.']},
 'en-sc':{area:'en',name:'השלמת משפטים',ic:'__',t:'en.sc',d:()=>`משפט עם מילה חסרה וארבע אפשרויות. ${W.length} משפטים במאגר, אחד לכל מילה, ואף אחד מהם לא מופיע בכרטיסיות.`,
  modes:()=>[['run:en.sc','תרגול','10 משפטים, הסבר אחרי כל תשובה'],['chap:en.sc','פרק אמיתי',chTxt('en.sc')],['sprint:en.sc','ספרינט',SPR(12)]],
  tips:['לקרוא את כל המשפט לפני שמסתכלים על התשובות.','לחפש מילת קישור (but, although, because): היא אומרת אם החסר דומה או מנוגד.','לנחש מילה משלך ורק אז לחפש אותה בין האפשרויות.']},
 'en-rs':{area:'en',name:'ניסוח מחדש',ic:'⇄',t:'en.rs',d:()=>`משפט וארבעה ניסוחים. בוחרים את זה ששומר על המשמעות. ${RESTATE.length} משפטים במאגר.`,
  modes:()=>[['run:en.rs','תרגול','10 משפטים, הסבר אחרי כל תשובה'],['chap:en.rs','פרק אמיתי',chTxt('en.rs')],['sprint:en.rs','ספרינט',SPR(8)]],
  tips:['לפסול תשובות שמוסיפות מידע שלא היה במשפט.','לשים לב למילים מוחלטות: all, never, always.','הכיוון חשוב: מי גרם למה.']},
 'en-rc':{area:'en',name:'הבנת הנקרא',ic:'¶',t:'en.rc',d:()=>`קטע אקדמי קצר וחמש שאלות. ${PASSAGES.length} קטעים במאגר.`,
  modes:()=>[['run:en.rc','תרגול','קטע ו־5 שאלות, הסבר אחרי כל תשובה'],['chap:en.rc','פרק אמיתי',chTxt('en.rc')],['sprint:en.rc','קטע על זמן','5 שאלות ב־7 דקות, משוב בסוף']],
  tips:['לקרוא קודם את השאלות ואחר כך את הקטע.','התשובה כמעט תמיד כתובה בקטע, במילים אחרות.','בשאלת "רעיון מרכזי" נכונה התשובה שמכסה את כל הקטע, לא פסקה אחת.']},
 'en-ls':{area:'en',pilot:true,name:'הרצאה או שיחה',ic:'◉',t:'en.ls',d:()=>`קטעי שמע עם שאלות. בבחינה: קטע קצר, בינוני וארוך. ${LISTEN.length+LECT.m.length+LECT.l.length} קטעים במאגר.`,
  modes:()=>[['run:en.ls','תרגול','שני קטעים קצרים. אפשר להשמיע שוב, והתמליל נפתח אחרי שעונים'],['run:en.lect','קצר, בינוני וארוך','3 קטעים ו־5 שאלות, הסבר אחרי כל תשובה'],['chap:en.ls','פרק אמיתי',chTxt('en.ls')]],
  tips:['לקרוא את השאלה לפני ההשמעה.','בהשמעה הראשונה מבינים את הכללי, בשנייה מחפשים פרטים.','מצב "לאט" מצוין להתחלה.']},
 'en-lc':{area:'en',pilot:true,name:'השלמת קטע שמע',ic:'…',t:'en.lc',d:()=>`קטע קצר שנעצר לפני הסוף, ובוחרים את ההמשך. ${LCOMP.length} קטעים במאגר.`,
  modes:()=>[['run5:en.lc','תרגול','5 קטעים, תמליל והסבר אחרי כל תשובה'],['chap:en.lc','פרק אמיתי',chTxt('en.lc')]],
  tips:['להקשיב במיוחד למשפט האחרון ולמילת הקישור שבו.','but, however ו־on the contrary הופכים את הכיוון.','לנחש סוף משלך לפני שקוראים את האפשרויות.']},
 'en-wf':{area:'en',pilot:true,name:'יצירת מילה',ic:'ab',t:'en.wf',d:()=>`משפט עם מקום ריק ומילת בסיס. מקלידים את הצורה הנכונה. ${WFORM.length} משפטים במאגר.`,
  modes:()=>[['run:en.wf','תרגול','10 משפטים, הסבר אחרי כל תשובה'],['chap:en.wf','פרק אמיתי',chTxt('en.wf')]],
  tips:['קודם להחליט מה חסר: שם עצם, תואר, פועל או תואר פועל.','אחרי the, a או her בדרך כלל חסר שם עצם. לפני שם עצם חסר תואר.','לבדוק אם המשמעות שלילית: <span class="en" style="display:inline-block">un-, im-, dis-, -less</span>','לשים לב ליחיד ולרבים.']},
 'en-gr':{area:'en',pilot:true,name:'דקדוק בהקשר',ic:'✓',t:'en.gr',d:()=>`משפט וארבע אפשרויות לחלק החסר. רק אחת נכונה דקדוקית. ${GRAM.length} משפטים במאגר.`,
  modes:()=>[['run:en.gr','תרגול','10 משפטים, הכלל מוסבר אחרי כל תשובה'],['chap:en.gr','פרק אמיתי',chTxt('en.gr')]],
  tips:['לחפש מילות זמן: since, by the time, while.','לבדוק מי הנושא ואם הוא יחיד או רבים.','יש פעלים שגוררים צורה קבועה: suggest doing, make someone do.']},
 'en-wr':{area:'en',pilot:true,name:'מטלת כתיבה',ic:'✎',t:'en.wr',d:()=>`חיבור קצר באנגלית, ${WMIN} עד ${WMAX} מילים ב־12 דקות. ${WRITE.length} נושאים במאגר.`,
  modes:()=>[['chap:en.wr','לכתוב חיבור','נושא אקראי, מונה מילים, ובסוף חיבור לדוגמה ורשימת בדיקה']],extra:()=>essayList(),
  tips:['2 דקות תכנון, 8 דקות כתיבה, 2 דקות בדיקה.','משפט ראשון: הדעה שלך. אחר כך שני נימוקים עם דוגמה, ומשפט סיכום.','מילות קישור עוזרות: first, moreover, however, in conclusion.','משפט קצר ונכון עדיף על משפט ארוך עם טעויות.']},
 'v-an':{area:'v',name:'אנלוגיות',ic:'≈',t:'v.an',d:()=>`זוג מילים וארבעה זוגות. מוצאים את הזוג עם אותו יחס. ${ANALOGIES.length} שאלות במאגר.`,
  modes:()=>[['run:v.an','תרגול','10 שאלות, הכלל מוסבר אחרי כל תשובה'],['sprint:v.an','ספרינט',SPR(10)]],
  tips:['לנסח משפט שמחבר את שתי המילים ("סופר יוצר ספר").','להציב את אותו משפט בכל תשובה.','אם שתיים מתאימות, לחדד את המשפט.','הסדר חשוב: א׳ : ב׳, לא ב׳ : א׳.']},
 'v-lg':{area:'v',name:'היסק לוגי',ic:'∴',t:'v.lg',d:()=>'מה בהכרח נכון, סדרים, גילים, ימים וקבוצות. חלק מהשאלות נוצרות מחדש בכל פעם.',
  modes:()=>[['run:v.lg','תרגול','10 שאלות, הסבר אחרי כל תשובה'],['sprint:v.lg','ספרינט',SPR(10)]],
  tips:['"אם א׳ אז ב׳" לא אומר "אם ב׳ אז א׳".','"רק מי ש..." הוא תנאי הכרחי.','בשאלות סדר: לצייר קו ולסמן עליו את השמות.','בקבוצות: סה״כ = א׳ + ב׳ − שניהם + אף אחד.']},
 'v-hw':{area:'v',name:'אוצר מילים בעברית',ic:'א',t:'v.hw',d:()=>`${HEB_WORDS.length} מילים גבוהות. אין עליהן שאלות נפרדות בבחינה, אבל הן מופיעות באנלוגיות ובקטעים.`,
  modes:()=>[['run:v.hw','תרגול','10 מילים, בוחרים פירוש']],
  tips:['לפרק מילה לשורש: להניא (נ־ו־א) קשור ל"לא".','מילים לועזיות באות בזוגות מבלבלים (אפתיה ואמפתיה). כדאי ללמוד אותן יחד.']}
};
QT.forEach(t=>{SUBS['q-'+t.k]={area:'q',name:t.n,ic:t.n[0],t:'q.'+t.k,d:()=>'השאלות נוצרות מחדש בכל פעם, אז אפשר לתרגל בלי סוף.',theory:t.th,modes:()=>[['run:q.'+t.k,'תרגול','10 שאלות, פתרון מלא אחרי כל תשובה'],['sprint:q.'+t.k,'ספרינט',SPR(10)]]}});
const modeBtn=(a,t,d,tag='‹')=>`<button class="mode" data-act="${a}"><b>${t}</b><span>${d}</span><i>${tag}</i></button>`;
function essayList(){const xs=(S.essays||[]).slice().reverse();return xs.length?`<div class="card" style="margin-top:14px"><h3>החיבורים שלך</h3>${xs.map(x=>`<details style="margin-top:10px"><summary>${esc(x.d)} · ${wcount(x.x)} מילים</summary><div class="en small mute" style="margin:8px 0">${esc(x.p)}</div><div class="passage en" style="white-space:pre-wrap">${esc(x.x)}</div></details>`).join('')}</div>`:''}
function subView(id){const s=SUBS[id];const back={en:'amirnet',q:'quant',v:'verbal'}[s.area];const a=acc(s.t);
 return `<div class="top"><div><h1>${s.name}</h1><div class="mute">${s.d()}</div></div><button class="iconbtn" data-go="${back}" aria-label="חזרה">→</button></div>
 ${s.pilot?'<div class="card small"><b>פרק ניסיוני.</b> לא כל נבחן מקבל אותו. טעויות בו לא מורידות את הציון, ותשובות נכונות יכולות להוסיף נקודה או שתיים.</div>':''}
 ${id==='en-wr'?'':`<div class="card"><div class="row" style="justify-content:space-between"><span>${accTxt(s.t)}</span></div>${a!==null?`<div class="bar" style="margin-top:8px"><div style="width:${a}%;background:${a<60?'var(--coral)':'var(--teal)'}"></div></div>`:''}</div>`}
 ${s.theory?`<div class="card theory"><h3>מה צריך לדעת</h3><ul>${s.theory.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}
 <h3 style="margin:18px 0 10px">סוגי תרגול</h3><div class="modes">${s.modes().map(([a,t,d],i)=>modeBtn(a,t,d,i===0?'מומלץ':'‹')).join('')}</div>
 ${s.tips?`<div class="card" style="margin-top:14px"><h3>טיפים</h3><ul class="small">${s.tips.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}${s.extra?s.extra():''}`}
function areaView(ar,title,intro,extra){const all=Object.entries(SUBS).filter(([,s])=>s.area===ar),subs=all.filter(([,s])=>!s.pilot),pil=all.filter(([,s])=>s.pilot);const tiles=xs=>`<div class="grid">${xs.map(([id,s],i)=>tile(['c1','c2','c3'][i%3],s.ic,s.name,id==='en-wr'?`${(S.essays||[]).length} חיבורים עד עכשיו`:accTxt(s.t),'go:'+id)).join('')}</div>`;
 return `<div class="top"><div><h1>${title}</h1><div class="mute">${intro}</div></div></div>
 <h3 style="margin:4px 0 10px">נושאים</h3>${tiles(subs)}${extra||''}${pil.length?`<h3 style="margin:18px 0 4px">פרקים ניסיוניים</h3><p class="small mute" style="margin:0 0 10px">מופיעים בסוף הבחינה. יכולים להוסיף עד 2 נקודות וטעות בהם לא פוגעת בציון.</p>${tiles(pil)}`:''}`}
function weakList(pre){const xs=Object.keys(S.topics).filter(k=>k.startsWith(pre)&&S.topics[k].n>=5).map(k=>[k,acc(k)]).sort((a,b)=>a[1]-b[1]).slice(0,4);return xs.length?xs.map(([k,a])=>`<div style="margin:10px 0"><div class="row" style="justify-content:space-between"><span>${TOPN[k]}</span><b>${a}%</b></div><div class="bar"><div style="width:${a}%;background:${a<60?'var(--coral)':'var(--teal)'}"></div></div></div>`).join(''):'<p class="mute">אחרי 5 שאלות בנושא הוא יופיע כאן.</p>'}
V.amirnet=()=>areaView('en','אמירנט','ממוחשב ואדפטיבי, עד 50 דקות. כל נושא פותח עמוד עם כמה סוגי תרגול.',
 `<h3 style="margin:18px 0 10px">תרגול משולב</h3><div class="modes">${modeBtn('run:en.mix','אנגלית מעורבת','10 שאלות: 5 השלמת משפטים ו־5 ניסוח מחדש')}${modeBtn('sim:en','סימולציית אמירנט מלאה','6 פרקי הליבה ועוד פרקים ניסיוניים, 45 עד 53 דקות')}${modeBtn('sim:encore','רק פרקי הליבה','6 פרקים, 23 שאלות, 39 דקות. מספיק להערכת ציון')}</div>`);
V.quant=()=>areaView('q','חשיבה כמותית','שני פרקים בבחינה. בכל נושא יש דף נוסחאות, והשאלות נוצרות מחדש בכל פעם.',
 `<h3 style="margin:18px 0 10px">תרגול משולב</h3><div class="modes">${modeBtn('run:q.mix','כמותי מעורב','10 שאלות, כל אחת מנושא אחר')}${modeBtn('sim:psy','סימולציית פסיכומטרי','20 כמותי ו־20 מילולי ב־40 דקות')}</div>
 <div class="card" style="margin-top:14px"><h3>הנושאים הכי חלשים שלך</h3>${weakList('q.')}</div>`);
V.verbal=()=>areaView('v','חשיבה מילולית','שני פרקים בבחינה (23 שאלות ו־20 דקות לפרק) ומטלת כתיבה.',
 `<h3 style="margin:18px 0 10px">תרגול משולב</h3><div class="modes">${modeBtn('run:v.mix','מילולי מעורב','10 שאלות: 5 אנלוגיות ו־5 היסק לוגי')}</div>
 <div class="card" style="margin-top:14px"><h3>מטלת הכתיבה</h3><ul class="small"><li>30 דקות לחיבור טיעוני על נושא שמוצג.</li><li>מבנה: פתיחה עם עמדה ברורה, שתי פסקאות נימוק, התייחסות לטענה הנגדית, סיכום.</li><li>שתי דקות תכנון חוסכות עשר דקות של בלגן.</li></ul></div>`);
function weakTopic(a){return Object.keys(S.topics).filter(k=>k.startsWith(a+'.')&&S.topics[k].n>=5).sort((x,y)=>acc(x)-acc(y))[0]}
function suggestions(){
 const t=dkey(),out=[],seen=new Set(),add=x=>{if(!seen.has(x.act)&&out.length<3){seen.add(x.act);out.push(x)}};
 const tot=Object.values(S.days).reduce((a,d)=>a+d.q,0);
 const wk={en:0,q:0,v:0};let wt=0;for(let i=0;i<7;i++){const d=S.days[addD(t,-i)];if(d&&d.a)for(const k in d.a){wk[k]=(wk[k]||0)+d.a[k];wt+=d.a[k]}}
 const QK='10 שאלות: 3 השלמת משפטים, 2 ניסוח מחדש, 3 כמותי, 2 מילולי',P=n=>/^תרגול/.test(n)?n:'תרגול '+n;
 if(!tot){add({t:'תרגול כרטיסיות אנגלית: מילות קישור',b:'יחידת מילות הקישור',act:'flashu:0'});add({t:'תרגול מהיר מכל התחומים',b:QK,act:'run:quick'});add({t:'תרגול כמותי: אחוזים',b:'עמוד הנושא, עם דף נוסחאות',act:'go:q-pct'});return out}
 const dn=due().length;
 if(dn>=5)add({t:'תרגול כרטיסיות אנגלית',b:`${dn} מילים לחזרה ועד ${S.newPerDay} מילים חדשות`,act:'flash'});
 for(const a of ['q','v','en']){if(!(wt>=20?wk[a]/wt<0.15:wt>0&&!wk[a]))continue;const w=weakTopic(a);
  if(a==='q')add({t:w?`תרגול כמותי: ${TOPN[w]}`:'תרגול כמותי מעורב',b:'10 שאלות',act:'run:'+(w||'q.mix')});
  if(a==='v')add({t:'תרגול מילולי מעורב',b:'10 שאלות: 4 אנלוגיות, 3 היסק לוגי, 3 מילים בעברית',act:'run:v.mix'});
  if(a==='en')add({t:'תרגול כרטיסיות אנגלית',b:`${dn} מילים לחזרה ועד ${S.newPerDay} מילים חדשות`,act:'flash'})}
 const wkst=Object.keys(S.topics).filter(k=>S.topics[k].n>=8&&acc(k)<65).sort((a,b)=>acc(a)-acc(b))[0];
 if(wkst)add({t:P(TOPN[wkst]),b:`10 שאלות · הדיוק שלך ${acc(wkst)}%`,act:'run:'+wkst});
 const ls=S.sims.length?S.sims[S.sims.length-1].d:null;
 if(tot>=80&&(!ls||ls<addD(t,-7)))add({t:'סימולציית אמירנט',b:'6 פרקי הליבה, 39 דקות, עם הערכת ציון',act:'sim:encore'});
 const st=Object.keys(S.topics).filter(k=>S.topics[k].n>=20&&acc(k)>=85).sort((a,b)=>acc(b)-acc(a))[0];
 if(st)add({t:`ספרינט ${TOPN[st]}`,b:'שאלות על זמן, משוב בסוף',act:'sprint:'+st});
 if(S.last&&RUNT[S.last])add({t:P(RUNT[S.last]),b:'מה שתרגלת בפעם האחרונה · עוד סבב',act:'run:'+S.last});
 if(out.length<2)add({t:'תרגול מהיר מכל התחומים',b:QK,act:'run:quick'});
 return out;
}
V.home=()=>{
  const m=mood(),st=streak(),gs=goalSum(S.goals),pct=gs?Math.min(100,AREAS.reduce((s,ar)=>s+Math.min(areaN(ar),S.goals[ar]),0)/gs*100):0;
  let line=lineOf(m.k);if(m.k==='keep'||m.k==='worry'||m.k==='sad')if(m.left)line+=`. עוד ${m.left} תרגולים ליעד`;
  const week=Array.from({length:7},(_,i)=>{const k=addD(dkey(),i-6),d=S.days[k];return`<div><span class="${met(k)?'ok':d&&d.q?'part':''}"></span>${HEDAY[new Date(k+'T12:00').getDay()]}</div>`}).join('');
  const dl=S.exam?Math.ceil((new Date(S.exam+'T09:00')-new Date())/864e5):null;
  const E=aggregate('en'),Q=aggregate('q'),Vv=aggregate('v');
  const ta=(S.days[dkey()]||{}).a||{};const dn=due().length;const sg=suggestions().map(x=>x.act);
  const area=(go,c,ic,t,subs,ar)=>{const n=ta[ar]||0,g=S.goals[ar];const txt=g?(n?`היום: ${n} מתוך ${g}`:`היום: עוד לא · יעד ${g}`):(n?`היום: ${n}`:'היום: עוד לא · בלי יעד');return`<button class="tile ${c}" data-act="go:${go}"><div><i>${ic}</i><b>${t}</b></div><span>${subs}</span><span style="color:${g&&n>=g?'var(--teal)':'var(--ink)'};font-weight:500">${txt}</span></button>`};
  return `<section class="hero ${m.img===IMG.sad?'sad':''}"><div class="htop"><div class="streak"><b>${st}</b><span>ימי רצף</span></div><div class="row hicons"><button class="iconbtn" data-go="progress" aria-label="התקדמות">${svg('chart')}</button><button class="iconbtn" data-go="settings" aria-label="הגדרות">${svg('set')}</button><button class="iconbtn" data-act="themes" aria-label="ערכת צבעים">${svg('pal')}</button></div></div>
  <div class="hmid"><div class="line">${esc(line)}</div><img src="${m.img}" alt="${m.img===IMG.sad?'יונתן מאוכזב':'יונתן שמח'}"></div>
  <div class="goals">${AREAS.map(ar=>{const g=S.goals[ar],n=areaN(ar);return g?`<div class="grow${n>=g?' done':''}"><span class="gn">${AREAN[ar]}</span><span class="gv"><b>${n}</b> מתוך ${g}</span><div class="bar"><div style="width:${Math.min(100,n/g*100)}%"></div></div></div>`:`<div class="grow"><span class="gn">${AREAN[ar]}</span><span class="gv"><b>${n}</b> היום</span></div>`}).join('')}</div><div class="week">${week}</div></section>
  <div id="dwrap">${dailyCard()}</div>
  <div class="card"><h3>מה כדאי עכשיו</h3><div class="modes" style="margin-top:10px">${suggestions().map(x=>modeBtn(x.act,x.t,x.b)).join('')}</div></div>
  <a class="game brk" href="#break"><div class="gics">${GAMES.map(([k])=>`<img src="arcade/${k}/icon-180.png" alt="" width="44" height="44">`).join('')}</div><div><b>מצב הפסקה</b><span>שלושה משחקים קטנים להתרעננות</span></div></a>
  ${dl!==null&&dl>=0?`<div class="card row" style="justify-content:space-between"><div><b>${dl} ימים</b> <span class="mute">עד הבחינה</span></div><span class="pill">${dl>60?'יש זמן, אבל כל יום נחשב':dl>14?'שלב הסימולציות':'ישורת אחרונה'}</span></div>`:''}
  <h3 style="margin:18px 0 10px">הנושאים</h3><div class="grid">
   ${area('amirnet','c1','Aa','אמירנט (אנגלית)','אוצר מילים · השלמת משפטים · ניסוח מחדש · הבנת הנקרא · פרקים ניסיוניים','en')}
   ${area('quant','c2','∑','חשיבה כמותית',`${QT.length} נושאים: אחוזים, משוואות, גאומטריה, הסתברות ועוד`,'q')}
   ${area('verbal','c3','א','חשיבה מילולית','אנלוגיות · היסק לוגי · אוצר מילים · מטלת כתיבה','v')}
   <button class="tile c1" data-act="go:tests"><div><i>⏱</i><b>מבחנים וסימולציות</b></div><span>סימולציות עם הערכת ציון, ומבחן עצמי לפי תחום</span><span style="color:var(--ink);font-weight:500">${S.sims.length} מבחנים עד עכשיו</span></button>
  </div>
  ${(()=>{const b=[['run:quick','תרגול מהיר','10 שאלות: 3 השלמת משפטים, 2 ניסוח מחדש, 3 כמותי, 2 מילולי'],['flash','כרטיסיות מילים',dn?`${dn} מילים לחזרה ועוד מילים חדשות`:`${S.newPerDay} מילים חדשות להיום`]].filter(x=>!sg.includes(x[0]));return b.length?`<h3 style="margin:18px 0 10px">תרגולים משולבים</h3><div class="modes">${b.map(x=>modeBtn(...x)).join('')}</div>`:''})()}
  <div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between"><h3>הערכת ציון עדכנית</h3><span class="small mute">לפי 3 הסימולציות האחרונות</span></div>
  ${E||Q||Vv?estBlock(E,Vv,Q)+ESTNOTE:'<p class="mute">עוד אין מספיק נתונים. אחרי סימולציה אחת תופיע כאן הערכה עם טווח.</p>'}</div>`;
};

let wf={q:'',f:'all'};
V.words=()=>{
  const fl=[['all','הכול'],['new','חדשות'],['learn','בלמידה'],['done','נשלטות'],['hard','קשות']];
  return `<div class="top"><div><h1>מאגר המילים</h1><div class="mute">${W.length} מילים אקדמיות נפוצות בבחינות אנגלית, מסודרות ביחידות</div></div><button class="iconbtn" data-go="en-vocab" aria-label="חזרה">→</button></div>
  <div class="card"><input id="wsearch" placeholder="חיפוש באנגלית או בעברית" value="${esc(wf.q)}"><div class="row" style="margin-top:10px">${fl.map(([k,l])=>`<button class="btn ${wf.f===k?'':'ghost'}" style="min-height:40px;padding:6px 12px" data-wf="${k}">${l}</button>`).join('')}</div></div>
  <div id="wlist"></div>`;
};
function drawWords(){
  const q=wf.q.trim().toLowerCase();
  const ok=w=>{const r=S.words[w.id];if(q&&!w.w.includes(q)&&!w.h.includes(q))return false;if(wf.f==='new')return!r;if(wf.f==='learn')return r&&r.b<4;if(wf.f==='done')return r&&r.b>=4;if(wf.f==='hard')return r&&r.bad>0;return true};
  const byU=UNITS.map((u,i)=>[u,W.filter(w=>w.u===i&&ok(w))]).filter(x=>x[1].length);
  $('#wlist').innerHTML=byU.length?byU.map(([u,ws],i)=>`<div class="card"><div class="row" style="justify-content:space-between"><h3>${u}</h3><button class="btn alt" style="min-height:40px;padding:6px 12px" data-act="flashu:${UNITS.indexOf(u)}">כרטיסיות ליחידה</button></div><div class="list">${ws.map(w=>{const r=S.words[w.id];const b=r?r.b:0;return`<details class="it" style="display:block"><summary><span class="en" style="font-weight:700;flex:1">${esc(w.w)}</span><span style="flex:1.3">${esc(w.h)}</span><span class="small" style="color:var(--teal);min-width:44px;text-align:center">${'●'.repeat(Math.min(b,4))}${'○'.repeat(4-Math.min(b,4))}</span></summary><div class="row" style="padding:4px 0 8px">${sayBtn(w.w)}${sayBtn(exPlain(w.e),' משפט')}<span class="en small" style="flex:1">${exHTML(w.e)}</span></div></details>`}).join('')}</div></div>`).join(''):'<p class="mute">אין מילים שמתאימות לחיפוש.</p>';
}
V.tests=()=>`<div class="top"><div><h1>מבחנים</h1><div class="mute">תרגול עם טיימר, בלי תשובות באמצע. בסוף: ציון, הערכה וטעויות.</div></div></div>
  <div class="card"><h3>סימולציית אמירנט</h3><p class="small mute">כמו בבחינה: לכל פרק שעון משלו, הזמן לא עובר הלאה ואי אפשר לחזור לפרק שנסגר. הערכת הציון לפי 23 שאלות הליבה בלבד.</p><button class="btn wide" data-act="sim:en">מלאה, עם פרקים ניסיוניים (45 עד 53 דקות)</button><button class="btn wide ghost" data-act="sim:encore" style="margin-top:10px">רק פרקי הליבה (39 דקות)</button></div>
  <div class="card"><h3>סימולציית פסיכומטרי (כמותי + מילולי)</h3><p class="small mute">40 שאלות · 40 דקות · 20 כמותי מכל הנושאים ו־20 מילולי</p><button class="btn wide sun" data-act="sim:psy">להתחיל</button></div>
  <div class="card"><h3>מבחן עצמי</h3><label for="stA">תחום</label><select id="stA"><option value="en">אנגלית</option><option value="q">כמותי</option><option value="v">מילולי</option><option value="mix">מעורב</option></select>
  <label for="stN">מספר שאלות</label><select id="stN"><option>10</option><option selected>15</option><option>20</option></select>
  <label><input type="checkbox" id="stT" checked style="width:auto;min-height:0"> עם טיימר (דקה לשאלה)</label><button class="btn wide alt" data-act="selftest" style="margin-top:8px">להתחיל מבחן</button></div>
  <div class="card"><h3>היסטוריה</h3>${S.sims.length?`<div class="list">${S.sims.slice().reverse().slice(0,12).map(s=>`<div class="it"><div style="flex:1"><b>${esc(s.title)}</b><div class="small mute">${esc(s.d)}</div></div>${Object.entries(s.secs).filter(([,v])=>v.n).map(([a,v])=>`<span class="pill">${{en:'אנג׳',q:'כמ׳',v:'מיל׳'}[a]} ${v.c}/${v.n}</span>`).join(' ')}</div>`).join('')}</div>`:'<p class="mute">עוד לא היו מבחנים.</p>'}</div>`;
V.progress=()=>{
  const days=Array.from({length:14},(_,i)=>addD(dkey(),i-13)),mx=Math.max(1,goalSum(S.goals),...days.map(k=>(S.days[k]||{q:0}).q));
  const tot=Object.values(S.days).reduce((a,d)=>a+d.q,0);
  return `<div class="top"><h1>ההתקדמות שלך</h1><button class="iconbtn" data-go="home" aria-label="חזרה">→</button></div>
  <div class="grid"><div class="card"><div class="big">${streak()}</div><div class="mute">רצף נוכחי</div></div><div class="card"><div class="big">${bestStreak()}</div><div class="mute">שיא רצף</div></div><div class="card"><div class="big">${tot}</div><div class="mute">תרגולים בסך הכול</div></div><div class="card"><div class="big">${mastered()}</div><div class="mute">מילים נשלטות</div></div></div>
  <div class="card"><h3>14 הימים האחרונים</h3><div class="chart">${days.map(k=>{const q=(S.days[k]||{q:0}).q;return`<div><span class="${met(k)?'met':''}" style="height:${q/mx*100}%"></span>${k.slice(8)}</div>`}).join('')}</div><div class="small mute">טורקיז = יעד הושלם</div></div>
  <div class="card"><h3>דיוק לפי נושא</h3>${Object.keys(TOPN).filter(k=>S.topics[k]).map(k=>{const a=acc(k);return`<div style="margin:10px 0"><div class="row" style="justify-content:space-between"><span>${TOPN[k]}</span><span><b>${a}%</b> <span class="small mute">(${S.topics[k].n})</span></span></div><div class="bar"><div style="width:${a}%;background:${a<60?'var(--coral)':'var(--teal)'}"></div></div></div>`}).join('')||'<p class="mute">עוד אין נתונים.</p>'}</div>
  <div class="card"><h3>ציונים ממבחני תרגול רשמיים</h3><p class="small mute">המדד הכי אמין: מבחן רשמי מאתר מאל״ו + טבלת ההמרה שלו.</p>
  <div class="row"><select id="ofT" style="flex:1"><option value="אמירנט">אמירנט (50–150)</option><option value="פסיכומטרי">פסיכומטרי כללי (200–800)</option></select><input id="ofS" type="number" inputmode="numeric" placeholder="ציון" style="flex:1"><button class="btn" data-act="official">הוספה</button></div>
  <div class="list">${S.official.slice().reverse().map(o=>`<div class="it"><span style="flex:1">${esc(o.t)}</span><b>${esc(o.s)}</b><span class="small mute">${esc(o.d)}</span></div>`).join('')}</div></div>`;
};
let resetArm=false;
V.settings=()=>`<div class="top"><h1>הגדרות</h1><button class="iconbtn" data-go="home" aria-label="חזרה">→</button></div>
  <div class="card"><h3>יעד יומי לכל תחום</h3><p class="small mute">הרצף נשמר ביום שבו מגיעים ליעד בכל שלושת התחומים.</p>${AREAS.map(ar=>{const L=[...new Set([0,5,10,15,20,25,30,40,50,60,80,100,120,150,200,S.goals[ar]])].sort((a,b)=>a-b);return`<label for="sGoal_${ar}">${AREAN[ar]} (תרגולים)</label><select id="sGoal_${ar}">${L.map(n=>`<option value="${n}" ${n===S.goals[ar]?'selected':''}>${n?n:'ללא יעד'}</option>`).join('')}</select>`}).join('')}
  <label for="sExam">תאריך הבחינה (לא חובה)</label><input id="sExam" type="date" value="${esc(S.exam)}">
  <label><input type="checkbox" id="sSay" ${S.autoSay?'checked':''} style="width:auto;min-height:0"> הקראה אוטומטית של מילים באנגלית</label>
  <label for="sRate">מהירות הקראה</label><select id="sRate">${[[0.7,'איטית'],[0.9,'רגילה'],[1.05,'מהירה']].map(([v,l])=>`<option value="${v}" ${v===S.rate?'selected':''}>${l}</option>`).join('')}</select>
  <div style="margin-top:10px">${sayBtn('Hello Stav, ready to study?',' בדיקת הקראה')}</div><p class="small mute" style="margin-top:8px">באייפון ההקראה לא נשמעת כשהמכשיר במצב שקט. אם לא שומעים כלום, כדאי לבדוק את מתג השקט ואת עוצמת הקול.</p></div>
  <div class="card"><h3>ערכת צבעים</h3>${themePicker()}</div>
  <div class="card"><label class="row" style="justify-content:space-between;flex-wrap:nowrap;margin:0;font-weight:400"><span><b>מצב יונתן</b><br><span class="small mute">תרגול בלי שום דבר יירשם: לא רצף, לא מילים, לא דיוק בנושאים ולא מבחנים. חל רק על המכשיר הזה.</span></span><input type="checkbox" id="sJM" ${JM()?'checked':''} style="width:28px;height:28px;min-height:0;flex:none;accent-color:var(--coral)"></label></div>
  <div class="card"><h3>שמירה בשרת</h3><p class="small" id="syncSt">${syncTxt()}</p>${SYNC?'<button class="btn alt" data-act="syncnow">סנכרון עכשיו</button>':''}</div>
  <div class="card"><h3>גיבוי ידני</h3><p class="small mute">${SYNC?'לא חובה, השרת שומר הכול. שימושי אם רוצים עותק נוסף.':'כדי לעבור למכשיר אחר: מעתיקים את הקוד ומדביקים שם.'}</p>
  <button class="btn alt" data-act="copybk">העתקת קוד גיבוי</button><label for="bkIn">שחזור מגיבוי</label><textarea id="bkIn" rows="3" placeholder="הדביקי כאן קוד גיבוי"></textarea><button class="btn ghost" data-act="restore" style="margin-top:8px">שחזור</button></div>
  <div class="card"><h3>איפוס התקדמות</h3><p class="small mute">ההגדרות (יעד יומי, תאריך בחינה, הקראה) נשארות.${SYNC?' האיפוס חל גם על השרת.':''}</p>
  <div class="modes"><button class="mode" data-act="reset:words"><b>איפוס המילים בלבד</b><span>כל ${W.length} המילים חוזרות להיות חדשות. רצף, נושאים ומבחנים נשארים</span><i>‹</i></button>
  <button class="mode" data-act="reset:all"><b style="color:var(--bad)">איפוס כל ההתקדמות</b><span>רצף, מילים, דיוק בנושאים, מבחנים וציונים. מתחילים מאפס</span><i>‹</i></button></div></div>`;
function calURL(){const [h,m]=S.remind.split(':').map(Number);const d=new Date();d.setHours(h,m,0,0);const f=x=>`${x.getFullYear()}${pad(x.getMonth()+1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`;const e=new Date(d.getTime()+15*6e4);
  return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:'סתיו, זמן לתרגל פסיכומטרי',details:'יונתן מחכה. 20 תרגולים והרצף נשמר.',dates:f(d)+'/'+f(e),ctz:'Asia/Jerusalem',recur:'RRULE:FREQ=DAILY'})}

/* ---------- session runner ---------- */
let SES=null,TMR=null;
function startSes(o){PEND=null;SES=Object.assign({i:0,ans:Array(o.qs.length).fill(null),done:false,t0:Date.now()},o);if(!SES.qs.length){toast('אין שאלות כרגע');SES=null;return}
  document.body.classList.add('insession');clearInterval(TMR);
  if(SES.mode==='exam'&&SES.time){SES.end=Date.now()+SES.time*1000;TMR=setInterval(tick,1000)}
  drawSes();window.scrollTo(0,0)}
function tick(){if(!SES||SES.done){clearInterval(TMR);return}if(!SES.end)return;const l=Math.max(0,Math.round((SES.end-Date.now())/1000));const e=$('#timer');if(e){e.textContent=`${Math.floor(l/60)}:${pad(l%60)}`;e.classList.toggle('low',l<120)}if(!l){document.querySelectorAll('.modal').forEach(m=>m.remove());if(SES.chs&&SES.ch<SES.chs.length-1){toast('הזמן לפרק נגמר, עוברים לפרק הבא');nextCh()}else{toast('הזמן נגמר');finishExam()}}}
const curCh=()=>SES&&SES.chs?SES.chs[SES.ch]:null;
function nextCh(){const s=SES;hush();s.ch++;const c=s.chs[s.ch];s.i=c.from;s.end=Date.now()+c.time*1000;drawSes();window.scrollTo(0,0)}
function askNextCh(){const s=SES,c=curCh();if(!c||s.ch>=s.chs.length-1)return;const un=s.ans.slice(c.from,c.from+c.n).filter(x=>x===null).length;const m=modal(`<h3>לעבור לפרק הבא?</h3><p>${un?`${un===1?'שאלה אחת':un+' שאלות'} בלי תשובה, ואין קנס על ניחוש. `:''}אי אפשר לחזור לפרק הזה, והזמן שנשאר לא עובר הלאה.</p><div class="row" style="justify-content:center"><button class="btn ghost" data-close>להישאר בפרק</button><button class="btn" id="doNx">לפרק הבא</button></div>`);m.querySelector('#doNx').onclick=()=>{m.remove();if(SES===s&&curCh()===c)nextCh()}}
function qCard(q,i,showAns,chosen){
  let h='';
  if(q.pass)h+=`<details class="card" open><summary>${esc(q.pass.title)}</summary><div class="passage en">${esc(q.pass.text)}</div></details>`;
  if(q.listen)h+=`<div class="card"><b>קטע שמע: ${esc(q.listen.title)}</b><div class="row" style="margin-top:10px">${sayBtn(q.listen.text,' השמעה')}${!showAns&&SES&&SES.mode==='exam'?'':sayBtn(q.listen.text,' לאט',0.7)}</div>${showAns?`<details style="margin-top:8px"><summary>תמליל</summary><div class="passage en">${esc(q.listen.text)}</div></details>`:''}</div>`;
  h+=`<div class="card"><div class="row" style="justify-content:space-between"><span class="pill">${esc(q.kind||TOPN[q.t]||'')}</span>${q.say&&(showAns||q.wordSay)&&!q.listenWord?sayBtn(q.say):''}</div>`;
  if(q.listenWord)h+=`<div class="row" style="margin:14px 0">${sayBtn(q.listenWord,' השמעה')}${sayBtn(q.listenWord,' לאט',0.6)}${showAns?`<b class="en" style="font-size:22px">${esc(q.listenWord)}</b>`:''}</div>`;
  if(q.write)h+=writeHTML(q,chosen);else if(q.inp)h+=inpHTML(q,showAns,chosen);else h+=`<div class="q">${q.prompt}</div><div class="opts">${q.opts.map((o,j)=>{let c='';if(showAns){if(j===q.a)c='right';else if(j===chosen)c='wrong'}else if(j===chosen)c='sel';return`<button class="opt ${c}" data-opt="${j}" ${showAns?'disabled':''}><span class="n">${j+1}</span><span style="flex:1">${o}</span></button>`}).join('')}</div>`;
  if(showAns)h+=`<div class="explain"><b>${isRight(q,chosen)?'נכון!':chosen===null?'לא נענתה':'לא נכון'}</b><div>${q.ex||''}</div></div>`;
  return h+'</div>';
}
function inpHTML(q,showAns,ch){let h=`<div class="q">${q.prompt}</div>`;
 if(showAns){const ok=isRight(q,ch);h+=`<div class="opt ${ok?'right':'wrong'}"><span class="en" style="flex:1">${esc(ch||'')}</span></div>`;if(!ok)h+=`<div class="opt right" style="margin-top:8px"><span class="en" style="flex:1">${esc(q.word)}</span></div>`}
 else h+=`<input id="spin" value="${SES&&SES.mode==='exam'?esc(ch||''):''}" class="en" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="type the word">${SES&&SES.mode==='exam'?'':'<button class="btn wide" data-act="chk" style="margin-top:10px">בדיקה</button>'}`;
 return h}
const wcTxt=t=>{const n=wcount(t);return`<b style="color:var(--${n>=WMIN&&n<=WMAX?'ok':'bad'})">${n} מילים</b> <span class="mute">מתוך ${WMIN} עד ${WMAX}</span>`};
function writeHTML(q,ch){return`<div class="q">${q.prompt}</div><div class="small" id="wcnt" style="margin-bottom:8px">${wcTxt(ch)}</div><textarea id="wrin" class="en" rows="11" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Write here">${esc(ch||'')}</textarea>`}
function essayCard(q,a){const n=wcount(a);return`<div class="card"><h3>החיבור שלך</h3><div class="en small mute" style="margin:6px 0">${esc(q.task)}</div>${n?`<div class="small" style="margin-bottom:8px">${wcTxt(a)}</div><div class="passage en" style="white-space:pre-wrap">${esc(a)}</div><button class="btn alt" data-act="copyes" data-txt="${esc(q.task+'\n\n'+a)}">העתקה, כדי לשלוח לבדיקה</button>`:'<p class="mute">לא נכתב חיבור.</p>'}<h3 style="margin-top:16px">לבדוק לבד</h3><ul class="small"><li>יש משפט פתיחה עם דעה ברורה?</li><li>יש שני נימוקים, ולפחות דוגמה אחת?</li><li>יש מילות קישור ומשפט סיכום?</li><li>הפעלים מתאימים לנושא ולזמן (he goes, they go)?</li></ul><details><summary>חיבור לדוגמה (${wcount(q.sample)} מילים)</summary><div class="passage en" style="margin-top:8px">${esc(q.sample)}</div></details><p class="small mute">האפליקציה לא נותנת ציון לכתיבה, רק סופרת מילים.</p></div>`}
function doChk(){const i=$('#spin');if(!i||!i.value.trim()){toast('הקלידי את המילה קודם');return}answer(i.value)}
function drawSes(){
  const s=SES,q=s.qs[s.i],ch=s.ans[s.i],C=curCh(),f=C?C.from:0,n=C?f+C.n:s.qs.length,multi=C&&s.chs.length>1,lastCh=!C||s.ch===s.chs.length-1;
  const showAns=s.mode==='practice'&&ch!==null;
  let h=`<div class="sbar"><button class="iconbtn" data-act="quit" aria-label="יציאה">✕</button><div style="flex:1"><b>${esc(s.title)}</b><div class="bar" style="height:8px;margin-top:4px"><div style="width:${(s.i-f+(showAns?1:0))/(n-f)*100}%"></div></div></div>${s.mode==='exam'&&s.time?'<span class="timer" id="timer"></span>':''}<span class="small mute">${s.i-f+1}/${n-f}</span></div>`;
  if(multi)h+=`<div class="row" style="margin-bottom:8px"><span class="pill">פרק ${s.ch+1} מתוך ${s.chs.length}</span><b>${C.name}</b>${C.pilot?'<span class="small mute">ניסיוני, לא נכנס להערכה</span>':''}</div>`;
  if(s.mode==='exam'&&n-f>1)h+=`<div class="dots">${s.qs.slice(f,n).map((_,k)=>{const j=f+k;return`<button data-jump="${j}" class="${s.ans[j]!==null?'ans':''} ${j===s.i?'cur':''}">${k+1}</button>`}).join('')}</div>`;
  h+=qCard(q,s.i,showAns,ch);
  if(s.mode==='practice'){if(showAns)h+=`<button class="btn wide" data-act="next">${s.i<n-1?'הבא':'לסיכום'}</button>`}
  else{const E=lastCh?['submit','sun',multi||!C?'הגשת המבחן':'הגשה']:['nextch','sun','לפרק הבא'];
   h+=`<div class="row">${n-f>1?`<button class="btn ghost" data-act="prev" ${s.i>f?'':'disabled'} style="flex:1">הקודם</button>`:''}${s.i<n-1?`<button class="btn" data-act="next" style="flex:1">הבא</button>`:`<button class="btn ${E[1]}" data-act="${E[0]}" style="flex:1">${E[2]}</button>`}</div>${s.i<n-1?`<button class="btn ghost wide" data-act="${E[0]}" style="margin-top:10px">${E[2]}</button>`:''}`}
  $('#app').innerHTML=h;if(SES.lastI!==s.i){SES.lastI=s.i;enter()}tick();if(q.inp&&!showAns){const i=$('#spin');if(i)i.focus()}
  if(S.autoSay&&!showAns&&(q.listenWord||q.wordSay))setTimeout(()=>say(q.listenWord||q.wordSay),250);
}
function answer(j){
  const s=SES;if(s.mode==='practice'){if(s.ans[s.i]!==null)return;s.ans[s.i]=j;const q=s.qs[s.i],ok=isRight(q,j);markUsed(q);record(q.t,ok);if(q.wid)grade(q.wid,ok);drawSes();if(S.autoSay&&q.say&&q.t==='en.vocab'&&!q.listenWord)say(q.say);celebrate()}
  else{s.ans[s.i]=j;drawSes()}
}
function finishPractice(){
  const s=SES;s.done=true;flushPend();const c=s.qs.filter((q,i)=>isRight(q,s.ans[i])).length,n=s.ans.filter(a=>a!==null).length;const p=n?c/n:0;
  const k=p>=.7?'proud':p>=.45?'keep':'sad';
  $('#app').innerHTML=`<div class="card" style="text-align:center"><img src="${k==='sad'?IMG.sad:proudImg()}" alt="" style="width:150px;aspect-ratio:1;border-radius:50%;object-fit:cover;border:5px solid var(--sun)"><h2 style="margin:12px 0 4px">${c} מתוך ${n}</h2><p>${esc(k==='proud'?lineOf('proud'):k==='keep'?'לא רע! עוד סבב ויונתן כבר יתחיל לחייך':'יונתן אומר: טעויות זה איך שלומדים. עוד סבב?')}</p>
  <div class="row" style="justify-content:center"><button class="btn" data-act="again">עוד סבב</button><button class="btn ghost" data-act="home">סיום</button></div></div>
  ${reviewList(s)}`;celebrate();
}
function reviewList(s){const wr=s.qs.map((q,i)=>[q,s.ans[i]]).filter(([q,a])=>!q.write&&!isRight(q,a));return wr.length?`<h3 style="margin:16px 0 10px">טעויות לחזרה (${wr.length})</h3>`+wr.map(([q,a])=>`<details class="card"><summary><span style="flex:1">${q.prompt.replace(/<[^>]+>/g,' ').slice(0,90)}</span></summary>${qCard(q,0,true,a)}</details>`).join(''):'<p class="mute" style="text-align:center">אפס טעויות. מושלם.</p>'}
/* One answered exam question. A writing task is saved as an essay, and counts toward the day once it has enough words. */
function recQ(q,a){if(a===null)return;markUsed(q);if(q.write){const n=wcount(a);if(n>=20&&!JM()){S.essays=[...(S.essays||[]),{d:dkey(),p:q.task,x:a}].slice(-30);save()}if(n>=WMIN)record('en.wr',true);return}const ok=isRight(q,a);record(q.t,ok);if(q.wid)grade(q.wid,ok)}
function chTable(s){return`<div class="card"><h3>לפי פרקים</h3><div class="list">${s.chs.map((c,i)=>{const qs=s.qs.slice(c.from,c.from+c.n),k=qs.filter((q,j)=>isRight(q,s.ans[c.from+j])).length;return`<div class="it"><span style="flex:1">${i+1}. ${c.name}${c.pilot?' <span class="small mute">(ניסיוני)</span>':''}</span><b>${c.k==='en.wr'?`${wcount(s.ans[c.from])} מילים`:`${k}/${c.n}`}</b></div>`}).join('')}</div></div>`}
function finishExam(){
  const s=SES;if(!s||s.done)return;s.done=true;clearInterval(TMR);
  const secs={en:{c:0,n:0},q:{c:0,n:0},v:{c:0,n:0}};
  /* experimental chapters stay out of the score estimate */
  s.qs.forEach((q,i)=>{if(!q.pilot){secs[q.area].n++;if(isRight(q,s.ans[i]))secs[q.area].c++}recQ(q,s.ans[i]);if(s.ans[i]===null)markUsed(q)});hush();
  const essays=s.qs.map((q,i)=>q.write?essayCard(q,s.ans[i]):'').join('');
  if(!s.sprint&&!JM())S.sims.push({d:dkey(),title:s.title,secs,min:Math.round((Date.now()-s.t0)/6e4)});save();
  const E=secs.en.n?est(secs.en.c,secs.en.n):null,Q=secs.q.n?est(secs.q.c,secs.q.n):null,Vv=secs.v.n?est(secs.v.c,secs.v.n):null;
  const c=secs.en.c+secs.q.c+secs.v.c,n=secs.en.n+secs.q.n+secs.v.n,p=n?c/n:1;
  $('#app').innerHTML=`<div class="card" style="text-align:center"><img src="${p>=.6?proudImg():IMG.sad}" alt="" style="width:140px;aspect-ratio:1;border-radius:50%;object-fit:cover;border:5px solid var(--sun)"><h2 style="margin:12px 0 4px">${n?`${c} מתוך ${n} (${Math.round(p*100)}%)`:'סיימת את המטלה'}</h2><p>${esc(p>=.6?lineOf('proud'):'יונתן קצת מאוכזב, אבל בשביל זה יש סימולציות. רואים איפה הטעויות ומתקנים')}</p></div>
  ${s.sprint?`<div class="card"><h3>זמן: ${Math.max(1,Math.round((Date.now()-s.t0)/6e4))} דקות</h3><p class="mute small">ספרינטים ופרקים בודדים לא נכנסים להערכת הציון. הם בשביל קצב.</p></div>`:`<div class="card"><h3>הערכת ציון לסימולציה הזו</h3>${n>=15?estBlock(E,Vv,Q):'<p class="mute">פחות מ־15 שאלות זה מעט מדי להערכה. במבחן ארוך יותר תופיע הערכה.</p>'}${ESTNOTE}</div>`}
  ${s.chs&&s.chs.length>1?chTable(s):''}${essays}
  <div class="row"><button class="btn" data-act="home">לדף הבית</button><button class="btn ghost" data-go="tests">למבחנים</button></div>${n?reviewList(s):''}`;
  document.body.classList.remove('insession');drawNav('tests');window.scrollTo(0,0);setTimeout(celebrate,600);
}
/* Leaving a practice round keeps the questions already answered in it. Flashcards are not counted when left early. */
function endSes(){if(SES&&SES.mode==='exam'&&!SES.done)SES.qs.forEach((q,i)=>recQ(q,SES.ans[i]));PEND=null;SES=null;clearInterval(TMR);document.body.classList.remove('insession');hush()}

/* ---------- flashcards ---------- */
let FC=null;
function startFlash(unit){PEND=null;
  let ids;if(unit!==undefined)ids=shuf(W.filter(w=>w.u===unit)).map(w=>w.id);
  else{const ds=shuf(due()).map(w=>w.id);const nw=W.filter(w=>!S.words[w.id]).slice(0,S.newPerDay).map(w=>w.id);ids=[...ds.slice(0,30),...nw];if(!ids.length)ids=shuf(W).slice(0,10).map(w=>w.id)}
  FC={ids,i:0,flip:false,ok:0,bad:0,again:new Set()};document.body.classList.add('insession');drawFlash();
}
function drawFlash(){
  if(FC.i>=FC.ids.length){flushPend();$('#app').innerHTML=`<div class="card" style="text-align:center"><img src="${proudImg()}" alt="" style="width:150px;aspect-ratio:1;border-radius:50%;object-fit:cover;border:5px solid var(--sun)"><h2 style="margin:12px 0">סיימת את הכרטיסיות!</h2><p><b>עברת על ${FC.ids.length-FC.again.size} מילים</b></p><div class="row" style="justify-content:center"><span class="pill">ידעת: ${FC.ids.length-2*FC.again.size}</span><span class="pill" style="background:var(--coral2);color:var(--coral)">לא ידעת: ${FC.again.size}</span></div><p class="small mute">${FC.again.size?'המילים שלא ידעת יחזרו בסבב הכרטיסיות הבא, עד שיישבו טוב.':'כל המילים יחזרו בעוד כמה ימים, לחיזוק.'}</p><p>${esc(lineOf('proud'))}</p><button class="btn" data-act="home">לדף הבית</button></div>`;FC=null;celebrate();return}
  const w=WID[FC.ids[FC.i]],r=S.words[w.id];FC.flip=false;
  $('#app').innerHTML=`<div class="sbar"><button class="iconbtn" data-act="quit" aria-label="יציאה">✕</button><div style="flex:1"><b>כרטיסיות</b><div class="bar" style="height:8px;margin-top:4px"><div style="width:${FC.i/FC.ids.length*100}%"></div></div></div><span class="small mute">${FC.i+1}/${FC.ids.length}</span></div>
  <div class="fc-wrap"><div class="fc" id="fcard" data-act="flip" role="button" tabindex="0" aria-label="הפיכת הכרטיסייה">
   <div class="face front"><span class="pill">${r?'חזרה':'מילה חדשה'} · ${POS[w.p]}</span><div class="w">${esc(w.w)}</div>${sayBtn(w.w,' השמעה')}<div class="tap">הקישי על הכרטיסייה לפירוש</div></div>
   <div class="face back"><div class="en mute" style="font-weight:700;font-size:20px">${esc(w.w)}</div><div class="h">${esc(w.h)}</div><div class="en ex">${exHTML(w.e)}</div>${sayBtn(exPlain(w.e),w.e2?' משפט 1':' המשפט')}${w.e2?`<div class="en ex" style="margin-top:10px">${exHTML(w.e2)}</div>${sayBtn(exPlain(w.e2),' משפט 2')}`:''}</div>
  </div></div>
  <div class="fcbtns" id="fcbtns"><button class="btn ghost" data-act="fc0" style="flex:1">לא ידעתי</button><button class="btn" data-act="fc1" style="flex:1">ידעתי</button></div>`;
  if(S.autoSay&&!FC.flip)setTimeout(()=>say(w.w),200);
}
function fcGrade(ok){if(!FC.flip)return;const id=FC.ids[FC.i];if(!FC.again.has(id)){grade(id,ok);record(null,ok)}if(ok)FC.ok++;else{FC.bad++;if(!FC.again.has(id)){FC.again.add(id);FC.ids.push(id)}}FC.i++;FC.flip=false;drawFlash();celebrate()}

/* ---------- routing & events ---------- */
function enter(){const a=$('#app');a.classList.remove('enter');void a.offsetWidth;a.classList.add('enter')}
function route(){
  document.querySelectorAll('.modal').forEach(m=>m.remove());endSes();FC=null;const h=(location.hash||'#home').slice(1);
  let html;if(SUBS[h])html=subView(h);else html=(V[h]||V.home)();
  $('#app').innerHTML=html;drawNav(h);enter();
  if(h==='words')drawWords();
  if(h==='settings'){const a=$('#calLink');if(a)a.href=calURL()}
}
function go(h){if(location.hash==='#'+h)route();else location.hash=h;window.scrollTo(0,0)}
let lastRun=null;
function run(kind,n=10){if(kind==='en.hard'&&!W.some(w=>(S.words[w.id]||{}).bad>0)){toast('עוד אין מילים קשות. מילים שתטעי בהן יופיעו כאן');return}lastRun=[kind,n];if(!JM()){S.last=kind;save()}startSes({title:RUNT[kind]||'תרגול',qs:build(kind,n),mode:'practice'})}
function sprint(kind){const n={'en.sc':12,'en.rs':8,'v.hw':12}[kind]||10;const qs=build(kind,n);startSes({title:'ספרינט · '+(RUNT[kind]||''),qs,mode:'exam',time:kind==='en.rc'?420:Math.round(qs.length*45),sprint:true})}
document.addEventListener('click',e=>{
  const th=e.target.closest('[data-theme-set]');if(th){const t=th.dataset.themeSet;try{localStorage.setItem('stav-psy-theme',t)}catch(err){}applyTheme(t);document.querySelectorAll('.thm').forEach(x=>x.classList.toggle('on',x===th));return}
  const sb=e.target.closest('[data-say]');if(sb){say(sb.dataset.say,sb.dataset.rate?+sb.dataset.rate:undefined);return}
  const g=e.target.closest('[data-go]');if(g){go(g.dataset.go);return}
  const o=e.target.closest('[data-opt]');if(o&&SES&&!SES.done){answer(+o.dataset.opt);return}
  const jb=e.target.closest('[data-jump]');if(jb&&SES){SES.i=+jb.dataset.jump;drawSes();return}
  const wf2=e.target.closest('[data-wf]');if(wf2){wf.f=wf2.dataset.wf;$('#app').innerHTML=V.words();drawWords();return}
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a.startsWith('run:'))return run(a.slice(4));
  if(a.startsWith('run5:'))return run(a.slice(5),5);
  if(a.startsWith('sprint:'))return sprint(a.slice(7));
  if(a==='chk')return doChk();
  if(a.startsWith('go:'))return go(a.slice(3));
  if(a==='daily')return dailyShow(dkey(),true);
  if(a==='dview')return dailyShow(dkey(),false);
  if(a==='dcoll')return dailyCollection();
  if(a.startsWith('dshow:'))return dailyShow(a.slice(6),false);
  if(a==='dlocked'){const l=todayLeft();toast(l?`עוד ${l} תרגולים ליעד היומי והסתיו היומית נפתחת`:'סיימי תרגול ליעד היומי והסתיו היומית נפתחת');return}
  if(a==='themes'){modal(`<h3>ערכת צבעים</h3>${themePicker()}<button class="btn wide" data-close style="margin-top:14px">סגירה</button>`);return}
  if(a==='flash')return startFlash();
  if(a.startsWith('flashu:'))return startFlash(+a.slice(7));
  if(a==='flip'){if(!FC)return;FC.flip=!FC.flip;$('#fcard').classList.toggle('on',FC.flip);if(FC.flip)$('#fcbtns').classList.add('show');return}
  if(a==='fc0'||a==='fc1')return fcGrade(a==='fc1');
  if(a==='next'){const c0=curCh();if(c0&&SES.i>=c0.from+c0.n-1)return;if(SES.i<SES.qs.length-1){SES.i++;drawSes();window.scrollTo(0,0)}else finishPractice();return}
  if(a==='prev'){const c0=curCh();if(SES.i<=(c0?c0.from:0))return;SES.i--;drawSes();return}
  if(a==='submit'){const c0=curCh(),un=(c0?SES.ans.slice(c0.from,c0.from+c0.n):SES.ans).filter(x=>x===null).length;if(un){const m=modal(`<h3>להגיש?</h3><p>${c0&&c0.k==='en.wr'?'עוד לא כתבת כלום.':`${un===1?'שאלה אחת':un+' שאלות'} בלי תשובה. בבחינה אין קנס על ניחוש, אז עדיף לנחש.`}</p><div class="row" style="justify-content:center"><button class="btn ghost" data-close>חזרה למבחן</button><button class="btn" id="doSub">הגשה</button></div>`);m.querySelector('#doSub').onclick=()=>{m.remove();finishExam()}}else finishExam();return}
  if(a==='quit'){if(FC){go('home');return}if(SES&&SES.mode==='exam'&&!SES.done){const m=modal(`<h3>לצאת מהמבחן?</h3><p>השאלות שכבר ענית עליהן נספרות ליעד של היום. המבחן עצמו לא יישמר ולא ייכנס להערכת הציון.</p><div class="row" style="justify-content:center"><button class="btn ghost" data-close>להמשיך</button><button class="btn" id="doQ">יציאה</button></div>`);m.querySelector('#doQ').onclick=()=>{m.remove();go('tests')};return}if(SES&&SES.ans.some(x=>x!==null)&&!SES.done){const m=modal(`<h3>לצאת באמצע?</h3><p>השאלות שכבר ענית עליהן נספרות ליעד של היום. הסבב עצמו נסגר ולא נשמר כסבב שהושלם.</p><div class="row" style="justify-content:center"><button class="btn ghost" data-close>להמשיך</button><button class="btn" id="doQ">יציאה</button></div>`);m.querySelector('#doQ').onclick=()=>{m.remove();go('home')};return}go('home');return}
  if(a==='again'){if(lastRun)run(...lastRun);return}
  if(a==='home')return go('home');
  if(a==='sim:en'||a==='sim:encore'){startChs('סימולציית אמירנט',amirnetSim(a==='sim:en'));return}
  if(a.startsWith('chap:')){const k=a.slice(5);startChs('פרק '+CH[k][0],mkChs([[k,chQs(k)]]),{sprint:true});return}
  if(a==='nextch'){askNextCh();return}
  if(a==='copyes'){const t=b.dataset.txt;navigator.clipboard.writeText(t).then(()=>toast('החיבור הועתק'),()=>toast('לא הצלחתי להעתיק'));return}
  if(a==='sim:psy'){startSes({title:'סימולציית פסיכומטרי',qs:psySim(),mode:'exam',time:40*60});return}
  if(a==='selftest'){const ar=$('#stA').value,n=+$('#stN').value,t=$('#stT').checked;let qs;
    if(ar==='en')qs=shuf([...build('en.sc',Math.ceil(n*.6)),...fq('rs',RESTATE,Math.ceil(n*.4),rsq)]).slice(0,n);
    else if(ar==='q')qs=shuf(build('q.mix',n));else if(ar==='v')qs=shuf([...fq('an',ANALOGIES,Math.ceil(n*.5),anq),...fq('lg',LOGIC,Math.ceil(n*.25),lgq),...Array.from({length:n},genLogic).slice(0,Math.ceil(n*.25))]).slice(0,n);
    else qs=shuf([...build('en.sc',Math.ceil(n/3)),...build('q.mix',Math.ceil(n/3)),...build('v.mix',10).slice(0,Math.ceil(n/3))]).slice(0,n);
    startSes({title:'מבחן עצמי',qs,mode:'exam',time:t?n*60:0});return}
  if(a==='official'&&JM()){toast('במצב יונתן לא נשמרים ציונים');return}
  if(a==='official'){const sc=+$('#ofS').value,t=$('#ofT').value,ok=t==='אמירנט'?sc>=50&&sc<=150:sc>=200&&sc<=800;if(!ok){toast('הציון מחוץ לטווח של הבחינה');return}S.official.push({d:dkey(),t,s:sc});save();go('progress');toast('נשמר');return}
  if(a==='copybk'){const t=btoa(unescape(encodeURIComponent(JSON.stringify(S))));navigator.clipboard.writeText(t).then(()=>toast('הקוד הועתק'),()=>{$('#bkIn').value=t;toast('לא הצלחתי להעתיק. הקוד בתיבה, העתיקי ידנית')});return}
  if(a==='restore'){try{const o=JSON.parse(decodeURIComponent(escape(atob($('#bkIn').value.trim()))));if(!o||typeof o!=='object'||!o.days)throw 0;S=Object.assign({},DEF,o);migrate();save();toast('שוחזר בהצלחה');go('home')}catch(err){toast('הקוד לא תקין')}return}
  if(a==='syncnow'){setSync('connecting');dirty=true;pull();return}
  if(a.startsWith('reset:')){const all=a==='reset:all';const m=modal(`<h3>${all?'לאפס את כל ההתקדמות?':'לאפס את המילים?'}</h3><p>${all?'הרצף, המילים, הדיוק בנושאים, המבחנים והציונים יימחקו.':'כל המילים יחזרו להיות חדשות.'} אי אפשר לבטל את זה.</p><div class="row" style="justify-content:center"><button class="btn ghost" data-close>ביטול</button><button class="btn" id="doReset" style="background:var(--bad)">כן, לאפס</button></div>`);
    m.querySelector('#doReset').onclick=()=>{m.remove();if(all){const keep={goal:S.goal,goals:S.goals,exam:S.exam,autoSay:S.autoSay,rate:S.rate,remind:S.remind,newPerDay:S.newPerDay};S=Object.assign({},DEF,{days:{},topics:{},words:{},sims:[],official:[],celebrated:{},essays:[],used:{}},keep);S.last=undefined}else S.words={};save();toast(all?'כל ההתקדמות אופסה':'המילים אופסו');go(all?'home':'settings')};return}
});
document.addEventListener('input',e=>{if(SES&&SES.mode==='exam'&&!SES.done&&(e.target.id==='spin'||e.target.id==='wrin')){const v=e.target.value;SES.ans[SES.i]=v.trim()?v:null;const d=document.querySelector('.dots .cur');if(d)d.classList.toggle('ans',!!v.trim());if(e.target.id==='wrin')$('#wcnt').innerHTML=wcTxt(v);return}if(e.target.id==='wsearch'){wf.q=e.target.value;drawWords()}});
document.addEventListener('change',e=>{const id=e.target.id;
  if(id==='sJM'){try{localStorage.setItem(JKEY,e.target.checked?'1':'0')}catch(err){}applyJM();toast(e.target.checked?'מצב יונתן פעיל. שום דבר לא נרשם':'מצב יונתן כבוי. התרגול נרשם כרגיל')}
  if(id.startsWith('sGoal_')){const ar=id.slice(6);S.goals=Object.assign({},S.goals,{[ar]:+e.target.value});stampSet('goals');const td=S.days[dkey()];if(td)td.G=Object.assign({},S.goals);save();toast(S.goals[ar]?`היעד ל${AREAN[ar]}: ${S.goals[ar]} תרגולים ביום. נשאר כך עד שמשנים`:`אין יעד ל${AREAN[ar]}. התרגולים עדיין נספרים`)}if(id==='sExam'){S.exam=e.target.value;stampSet('exam');save()}if(id==='sSay'){S.autoSay=e.target.checked;stampSet('autoSay');save()}if(id==='sRate'){S.rate=+e.target.value;stampSet('rate');save()}
  if(id==='sRem'){S.remind=e.target.value||'20:00';save();$('#calLink').href=calURL()}});
document.addEventListener('keydown',e=>{if(FC&&!SES&&e.target.tagName!=='INPUT'){if(e.key===' '||e.key==='Enter'){e.preventDefault();const c=$('#fcard');if(c)c.click()}else if(FC.flip&&(e.key==='ArrowLeft'||e.key==='1'))fcGrade(false);else if(FC.flip&&(e.key==='ArrowRight'||e.key==='2'))fcGrade(true);return}if(!SES||SES.done)return;if(e.target.id==='spin'){if(e.key==='Enter'){e.preventDefault();if(SES.mode==='practice')doChk();else{const nb=document.querySelector('[data-act=next]');if(nb)nb.click()}}return}if(/^(INPUT|TEXTAREA)$/.test(e.target.tagName)||SES.qs[SES.i].write)return;if(/^[1-4]$/.test(e.key))answer(+e.key-1);else if(e.key==='Enter'&&SES.mode==='practice'&&SES.ans[SES.i]!==null){const nb=document.querySelector('[data-act=next]');if(nb)nb.click()}});
window.addEventListener('hashchange',route);
window.addEventListener('pageshow',e=>{if(e.persisted&&location.hash==='#break')route()});
/* no zoom: Safari ignores user-scalable, so block pinch gestures too */
['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
applyTheme(curTheme());if(migrate())save();applyJM();route();pull();
}
