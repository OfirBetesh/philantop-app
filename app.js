'use strict';
/* PhilanTop - פיילוט. הנתונים על אנשים שהמשתמש מכיר נשארים בטלפון שלו עד שהוא שולח בקשה. */
const API=(window.PT_CFG||{}).API||'', KEY='philantop_v2', DAY=864e5;
const HOME=location.origin+location.pathname;
const rid=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');
const $=s=>document.querySelector(s), app=$('#app');
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S=null, old=null;
try{S=JSON.parse(localStorage.getItem(KEY));old=JSON.parse(localStorage.getItem('philantop_v1'))}catch(e){}
if(!S){S={uid:rid(),name:'',code:'',in:false,effort:[],people:[],hidden:{},cache:null,op:''};
  if(old){S.name=old.name||'';S.code=old.code||'';S.effort=old.effort||[];S.people=(old.captures||[]).map(c=>({id:c.id,name:c.name,how:c.how,good:c.good,ts:c.ts}))}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const D=()=>S.cache||{opps:[],mine:[],reqs:[],incoming:[]};
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),3200)}

/* ---------- שרת ---------- */
async function post(action,data){
  try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,uid:S.uid,code:S.code,name:S.name,...data})});return await r.json()}
  catch(e){return{ok:false,error:'net'}}}
async function get(q){try{return await(await fetch(API+'?'+new URLSearchParams(q))).json()}catch(e){return{ok:false,error:'net'}}}
const ERR={net:'אין חיבור כרגע. שום דבר לא נשלח, אפשר לנסות שוב',code:'הקוד לא מתאים. כדאי לבדוק אותו',gone:'ההזדמנות הזאת כבר נסגרה',state:'משהו השתנה בינתיים. הנה המצב העדכני',missing:'חסר פרט אחד',contact:'חסרה דרך ליצור קשר',link:'הקישור לא נמצא',action:'השרת עוד לא עודכן לגרסה החדשה'};
const fail=r=>toast(ERR[r&&r.ok?'action':r&&r.error]||'משהו השתבש. אפשר לנסות שוב');
const take=r=>{if(r&&r.ok&&r.v>=2&&r.opps){S.cache=r;save();return true}return false};
async function sync(){if(!S.in||G)return;const b=JSON.stringify(S.cache),r=await get({action:'state',uid:S.uid,code:S.code});
  if(take(r)&&b!==JSON.stringify(S.cache)&&['today','impact'].includes(cur()[0]))draw(true)}

/* ---------- לחבר את הנקודות: למי מהאנשים שלי זה מתאים, ולמה ---------- */
const TOPICS=[['דאטה',/דאטה|data|sql|אנליס|analyst|\bbi\b|מדע(ן|נית)/i],['פיתוח',/מפתח|פיתוח|מתכנת|develop|full.?stack|פולסטאק|back.?end|front.?end|react|python|java|node|תוכנה/i],['QA',/\bqa\b|בדיקות|בודק|אוטומציה/i],['מוצר',/מוצר|product/i],['עיצוב',/עיצוב|מעצב|design|\bux\b|\bui\b|figma/i],['DevOps ותשתיות',/devops|דבאופס|cloud|ענן|aws|kubernetes|תשתיות|\bsre\b|\bit\b/i],['AI',/\bai\b|בינה מלאכותית|machine learning|\bml\b|\bllm\b/i],['סייבר',/סייבר|אבטח|security|cyber/i],['שיווק',/שיווק|marketing|תוכן|content|קמפיינ/i],['מכירות ולקוחות',/מכירות|sales|לקוחות|customer|תמיכה|support/i],['גיוס ו-HR',/גיוס|recruit|\bhr\b|משאבי אנוש/i],['ניהול פרויקטים',/ניהול פרויקט|מנהל(ת)? פרויקט|project manag|scrum/i],['כספים',/כספים|finance|חשב|הנהלת חשבונות/i],['משפטים',/עו"?ד|משפט|legal/i]];
const topics=t=>TOPICS.filter(x=>x[1].test(t)).map(x=>x[0]);
function fits(o){const a=topics([o.title,o.skills,o.why].join(' '));
  return S.people.map(p=>({p,on:topics([p.name,p.how,p.good].join(' ')).filter(x=>a.includes(x))})).filter(x=>x.on.length&&!D().reqs.some(r=>r.opp===o.id&&r.person===p_(x.p))).sort((x,y)=>y.on.length-x.on.length)}
const p_=p=>p.name.slice(0,60);

/* ---------- ניווט ---------- */
let G=null, stack=[['today']];
const cur=()=>stack[stack.length-1];
function go(v,p){stack.push([v,p||{}]);history.pushState({},'');draw()}
function root(v){stack=[[v,{}]];draw()}
addEventListener('popstate',()=>{if(stack.length>1){stack.pop();draw()}});
function draw(keep){
  const y=scrollY;let [v,p]=cur();
  if(G)v='guest';else if(!S.in&&!['join','rules','terms'].includes(v)){stack=[['join',{}]];[v,p]=cur()}
  app.innerHTML='<div class="stack">'+V[v](p||{})+'</div>';
  const tabs=!G&&['today','impact','me'].includes(v);$('#nav').hidden=!tabs;
  if(tabs)$('#nav').innerHTML=tab('today','היום',I.sun,v)+`<button class="plus" data-go="capture"><i>${I.plus}</i>אני מכיר מישהו</button>`+tab('impact','השפעה',I.heart,v)+tab('me','אני',I.user,v);
  scrollTo(0,keep?y:0);
}
const svg=(d,z=24)=>`<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I={sun:svg('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'),heart:svg('<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>'),user:svg('<circle cx="12" cy="8" r="4"/><path d="M4.500 20c1-4 4-6 7.500-6s6.500 2 7.500 6"/>'),plus:svg('<path d="M12 5v14M5 12h14"/>',28),back:svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),next:svg('<path d="m14 6-6 6 6 6"/>',20),mic:svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',28)};
const tab=(v,t,i,on)=>`<button data-root="${v}"${v===on?' aria-current="page"':''}>${i}${t}</button>`;
const top_=t=>`<div class="top"><button class="icon" data-do="back" aria-label="חזרה">${I.back}</button><h3>${t}</h3></div>`;
const pic=(n,w)=>`<img class="arrive" src="img/${n}.webp" alt="" width="${w}">`;
const btn=(t,a,c='')=>`<button class="btn ${c}" ${a}>${t}</button>`;
const act=(f,id='')=>`data-do="${f}" data-id="${esc(id)}"`;
const nav_=(v,id='',x='')=>`data-go="${v}" data-id="${esc(id)}" data-x="${esc(x)}"`;
const item=(t,s,a)=>`<button ${a}><span><b>${t}</b>${s?`<small>${s}</small>`:''}</span>${I.next}</button>`;
const field=(id,l,ph,v='',area)=>`<label class="field">${l}${area?`<textarea id="${id}" placeholder="${esc(ph)}">${esc(v)}</textarea>`:`<input id="${id}" placeholder="${esc(ph)}" value="${esc(v)}">`}</label>`;
const val=id=>($('#'+id)?.value||'').trim();
const kindT=k=>k==='seek'?'מישהו מחפש עבודה':'משרה פתוחה';
const ago=t=>{const d=Math.floor((Date.now()-t)/DAY);return d<1?'היום':d===1?'אתמול':`לפני ${d} ימים`};

/* ---------- מסכים ---------- */
const V={};
V.join=()=>`<div class="center">${pic('hello',210)}<h1>להפוך רצון טוב<br>לעזרה אמיתית</h1></div>
<p class="muted center">כולנו מכירים מישהו שיכול לעזור למישהו. פשוט לא נזכרים בזמן. כאן נזכרים.</p>
<form data-form="join" class="stack">${field('nm','שם פרטי','איך לקרוא לך?',S.name)}${field('cd','קוד הקהילה','הקוד שקיבלת עם ההזמנה',S.code)}
<label class="check"><input type="checkbox" id="a18"><span>מלאו לי 18, וקראתי את <button type="button" class="link" style="padding:0" data-go="terms">כללי השימוש</button></span></label>${btn('המשך','type="submit"')}</form>`;
V.rules=()=>`<div class="center">${pic('calm',150)}<h2>שלושה דברים שחשוב לדעת</h2></div>
<div class="list"><div><span><b>לא פונים לאף אחד מאחורי הגב שלו</b><small>רק מי שקיבל ממך קישור ואישר, מתחבר.</small></span></div><div><span><b>מי שאתה מכיר נשאר אצלך</b><small>האנשים שתשמור נשארים בטלפון שלך, עד שתבחר לשלוח בקשה.</small></span></div><div><span><b>בלי נקודות ובלי תחרות</b><small>את ההשפעה שלך רואים רק כאן, אצלך.</small></span></div></div>
<h3 class="sec">כמה זמן נוח לך לתת?</h3>${chips()}${btn('יאללה, מתחילים',act('start'))}`;
const EFF=['דקה-שתיים','רבע שעה','חצי שעה'];
const chips=()=>`<div class="chips">${EFF.map((t,i)=>`<button class="chip" aria-pressed="${S.effort.includes(i)}" ${act('eff',i)}>${t}</button>`).join('')}</div>`;
V.terms=()=>`${top_('כללי השימוש')}<div class="card"><p>זו גרסת פיילוט לקהילה סגורה, מגיל 18.</p><p>האנשים שאתה שומר נשמרים בטלפון שלך בלבד. כשאתה שולח בקשה, השם, המשפט שכתבת עליו וההודעה נשמרים בגיליון של מפעיל הפיילוט.</p><p>דרך ליצור קשר נחשפת לצד השני רק אחרי ששני הצדדים אישרו. מפעיל הפיילוט יכול לראות אותה כדי לטפל בבקשה.</p><p>אפשר למחוק הכול בכל רגע, מהמסך "אני". מי שקיבל קישור יכול למחוק את הפרטים שלו מתוך הקישור.</p><p class="muted">הנוסח זמני עד לבדיקה משפטית.</p></div>`;

function weekLine(){const n=Date.now(),w=k=>D().reqs.filter(r=>r.status==='אומת'&&n-r.vts>=k*7*DAY&&n-r.vts<(k+1)*7*DAY).length,a=w(0),b=w(1);
  if(!a)return'';const t=a===1?'השבוע עזרת לאדם אחד':`השבוע עזרת ל-${a} אנשים`;return a>b&&b?t+', יותר מהשבוע שעבר':t}
function cards(){const c=[],d=D();
  d.incoming.filter(r=>!r.open).forEach(r=>c.push(`<span class="tag">מישהו חשב עליך</span><h3>${esc(r.via)} רוצה לחבר אותך למישהו</h3><p class="muted">בנושא "${esc(r.title)}". ${r.good?`"${esc(r.good)}". `:''}הצד השני כבר אישר.</p><div class="row">${btn('כן, לחבר',act('ownerYes',r.id))}${btn('לא הפעם',act('ownerNo',r.id),'line')}</div>`));
  d.incoming.filter(r=>r.open&&!S.hidden[r.id]).forEach(r=>c.push(`<span class="tag">החיבור פתוח</span><h3>${esc(r.person)} מחכה לשמוע ממך</h3><p>${contact(r.contact)}</p>${btn('דיברנו, תודה',act('hide',r.id),'line')}`));
  d.reqs.filter(r=>r.status==='אושר'&&!r.confirmed).forEach(r=>c.push(`<span class="tag">יש חיבור</span><h3>${esc(r.person)} והצד השני אישרו</h3><p class="muted">שניהם קיבלו דרך ליצור קשר. כשתדע שהם דיברו, נסגור את המעגל.</p>${btn('הם דיברו',act('confirm',r.id))}`));
  const seen=o=>S.hidden[o.id]||d.reqs.some(r=>r.opp===o.id&&r.status!=='נדחה');
  const op=d.opps.filter(o=>!seen(o)).map(o=>({o,f:fits(o)[0]})).sort((a,b)=>!!b.f-!!a.f);
  op.forEach(({o,f})=>c.push(`<span class="tag">${kindT(o.kind)}</span><h3>${esc(o.title)}</h3>${o.why?`<p class="muted">${esc(o.why)}</p>`:''}${f?`<p class="why">אולי ${esc(f.p.name)}? שמרת עליו או עליה משהו על ${esc(f.on.join(' ו'))}.</p>`:''}<div class="row">${f?btn('לחבר את '+esc(f.p.name),nav_('ask',o.id,f.p.id)):btn(o.kind==='seek'?'יש לי רעיון':'יש לי מישהו',nav_('opp',o.id))}${btn('לא הפעם',act('hide',o.id),'line')}</div>`));
  return c.slice(0,5)}
const contact=c=>{const s=String(c||''),n=s.replace(/[^\d]/g,'');
  if(/^\S+@\S+\.\S+$/.test(s))return`<a class="link" href="mailto:${esc(s)}">${esc(s)}</a>`;
  if(/^[\d\s()+-]{9,}$/.test(s))return`<a class="link" href="https://wa.me/${n.replace(/^0/,'972')}" target="_blank" rel="noopener">וואטסאפ: <bdi>${esc(s)}</bdi></a>`;
  if(/^https:\/\//.test(s))return`<a class="link" href="${esc(s)}" target="_blank" rel="noopener">${esc(s)}</a>`;
  return s?`<bdi>${esc(s)}</bdi>`:'מפעיל הפיילוט ייצור איתך קשר.'};
V.today=()=>{const c=cards(),w=weekLine(),d=D(),wait=d.reqs.filter(r=>r.status==='ממתין'||r.status==='צד אחד אישר'||(r.status==='אושר'&&r.confirmed));
return `<div class="hero"><div><p class="muted">שלום ${esc(S.name)}</p><h1>${c.length?'את מי נחבר היום?':'היום מגדילים את המעגל'}</h1>${w?`<p class="muted">${w}</p>`:''}</div>${pic(c.length?'point':'calm',104)}</div>
${c.map((h,i)=>`<section class="card${i?'':' lead'}">${h}</section>`).join('')}
${wait.length?`<h3 class="sec">בדרך</h3><div class="list">${wait.map(r=>item(esc(r.person),r.status==='ממתין'?'עוד לא ענו. '+ago(r.ts):r.status==='אושר'?'אמרת שדיברו, מחכים לאישור מהם':'אישרו. מחכים לצד השני',nav_('sent',r.id))).join('')}</div>`:''}
<h3 class="sec">${c.length?'ועוד דרכים לעזור':'מה אפשר לעשות עכשיו'}</h3>
<div class="list">${item('יש לי משרה, או שאני מחפש','לפרסם לקהילה',nav_('post'))}${S.people.length<3?item('להיזכר בשלושה אנשים טובים','דקה אחת, וזה כבר עוזר לחבר',nav_('capture')):''}${item('לשאול חבר אם הוא מחפש עבודה','הודעה מוכנה, אפשר לערוך',act('askFriend'))}${item('להזמין חבר לקהילה','עם קישור וקוד',act('invite'))}${item('להציע קהילה נוספת','',nav_('community'))}</div>`};
V.opp=({id})=>{const o=D().opps.find(x=>x.id===id);if(!o)return gone();const f=fits(o),rest=S.people.filter(p=>!f.some(x=>x.p.id===p.id));
return `${top_(kindT(o.kind))}<h2>${esc(o.title)}</h2>${o.why?`<p>${esc(o.why)}</p>`:''}${o.time?`<p class="muted">מה נדרש: ${esc(o.time)}</p>`:''}
<h3 class="sec">${o.kind==='seek'?'מי יכול לעזור כאן?':'מי מתאים?'}</h3>
${S.people.length?`<div class="list">${f.map(x=>item(esc(x.p.name),'אולי מתאים: '+esc(x.on.join(', ')),nav_('ask',id,x.p.id))).join('')}${rest.map(p=>item(esc(p.name),esc(p.good||p.how),nav_('ask',id,p.id))).join('')}</div>`:'<p class="muted">עוד לא שמרת אף אחד. מי עולה לך לראש?</p>'}
${btn('מישהו אחר',nav_('capture','',id),'line')}`};
const gone=()=>`${top_('')}<div class="center">${pic('care',150)}<h2>זה כבר נסגר</h2><p class="muted">תודה שרצית לעזור.</p></div>${btn('חזרה להיום','data-root="today"')}`;
V.ask=({id,x})=>{const o=D().opps.find(a=>a.id===id),p=S.people.find(a=>a.id===x);if(!o||!p)return gone();
return `${top_('רגע לפני')}<h2>לחבר את ${esc(p.name)}</h2><p class="muted">ניצור קישור אישי, ואתה שולח אותו בעצמך. זה מה שיופיע בו:</p>
<div class="card"><dl class="kv"><dt>מי חשב עליך</dt><dd>${esc(S.name)}</dd><dt>במה מדובר</dt><dd>${esc(o.title)}</dd><dt>מה נדרש</dt><dd>${esc(o.time||'שיחת היכרות קצרה')}</dd><dt>האם זה רציני</dt><dd>נבדק על ידי מפעיל הפיילוט</dd></dl></div>
<form data-form="ask" data-id="${esc(id)}" data-x="${esc(x)}" class="stack">${field('msg','משפט אישי ממך',`${p.name}, חשבתי עליך כי...`,'',1)}${field('gd','מה לספר לצד השני, בלי שם',p.good||'למשל: אנליסטית מנוסה, חזקה ב-SQL',p.good)}${btn('ליצור קישור','type="submit"')}</form>`};
V.sent=({id})=>{const r=D().reqs.find(x=>x.id===id);if(!r||r.status==='נדחה')return gone();const w=r.status==='ממתין'&&r.token,t=linkText(r);
return `${top_('')}<div class="center">${pic(w?'point':'calm',160)}<h2>${w?`הקישור של ${esc(r.person)} מוכן`:`${esc(r.person)} בדרך לחיבור`}</h2></div>
<p class="muted center">${w?'שלח אותו בהודעה פרטית. רק מי שיש לו את הקישור יכול לאשר.':r.status==='צד אחד אישר'?'יש אישור ראשון. מחכים לצד השני.':r.personConfirmed?'קיבלנו אישור שהייתה שיחה.':'שני הצדדים קיבלו דרך ליצור קשר.'}</p>
${w?`<a class="btn" href="https://wa.me/?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">לשלוח בוואטסאפ</a>${btn('להעתיק את ההודעה',act('copy',id),'line')}`:''}${r.status==='אושר'&&!r.confirmed?btn('הם דיברו',act('confirm',id)):''}
${r.confirmed?'':btn('לבטל את הבקשה',act('cancel',id),'text')}`};
const linkText=r=>`היי ${r.person}, חשבתי עליך בקשר ל"${r.title}". כל הפרטים כאן, ואפשר לאשר או לדלג בלחיצה:\n${HOME}?c=${r.token}`;
V.capture=({x})=>`${top_('רגע, אני מכיר מישהו')}${SR?`<div class="voice"><button class="mic" id="mic" type="button" ${act('mic')} aria-label="להקליט">${I.mic}</button><p class="muted" id="mh">אפשר פשוט לספר: מי זה ובמה הוא טוב</p></div>`:''}
<form data-form="capture" data-x="${esc(x||'')}" class="stack">${field('cn','שם פרטי או כינוי','למשל: מיכל, או דב מהדאטה')}${field('cg','במה הוא או היא טובים?','למשל: אנליסטית מנוסה, חזקה ב-SQL','',1)}${field('ch','מאיפה מכירים? (לא חובה)','למשל: עבדנו יחד')}
<p class="muted small">נשמר רק בטלפון שלך. בלי שם משפחה ובלי טלפון.</p>${btn('לשמור','type="submit"')}</form>`;
V.post=()=>`${top_('לפרסם לקהילה')}<form data-form="post" class="stack"><div class="chips" id="kind" data-v="job"><button type="button" class="chip" aria-pressed="true" ${act('kind','job')}>יש לי משרה</button><button type="button" class="chip" aria-pressed="false" ${act('kind','seek')}>אני מחפש עבודה</button></div>
${field('pt','כותרת','למשל: מחפשים אנליסט דאטה בתל אביב')}${field('pw','מה כדאי לדעת?','שניים-שלושה משפטים. בלי שם מלא','',1)}${field('pm','מה נדרש ממי שמתחבר?','','שיחת היכרות של 15 דקות')}${field('pc','איך ליצור איתך קשר?','טלפון, מייל או קישור ללינקדאין')}
<p class="muted small">הדרך ליצור קשר תיחשף רק למי ששניכם אישרתם. הפרסום יעלה אחרי בדיקה של מפעיל הפיילוט.</p>${btn('לשלוח לבדיקה','type="submit"')}</form>`;
V.community=()=>`${top_('להציע קהילה')}<form data-form="community" class="stack">${field('cm','איזו קהילה?','למשל: בוגרי הקורס, פורום מפתחים')}<p class="muted small">ההצעה מגיעה למפעיל הפיילוט בלבד.</p>${btn('להציע','type="submit"')}</form>`;
V.done=({id})=>{const r=D().reqs.find(x=>x.id===id)||{};const ok=r.status==='אומת';return `<div class="center" style="padding-top:32px">${pic('cheer',220)}<h1>${ok?'המעגל נסגר':'איזה יופי'}</h1><p class="muted">${ok?`${esc(r.person)} אישר או אישרה שהייתה שיחה. זה קרה בזכותך.`:`כש${esc(r.person)} יאשרו מהצד שלהם, זה ייכנס להשפעה שלך.`}</p></div>${r.thanks?`<p class="quote">${esc(r.thanks)}</p>`:''}${btn('להשפעה שלי','data-root="impact"')}${btn('חזרה להיום','data-root="today"','text')}`};
V.impact=()=>{const v=D().reqs.filter(r=>r.status==='אומת').sort((a,b)=>b.vts-a.vts),w=weekLine();
return `<h1>ההשפעה שלי</h1><p class="muted">${w||'רק אתה רואה את זה.'}</p>${v.map(r=>`<section class="card"><h3>${esc(r.person||'מישהו שעזרת לו')}</h3><p class="muted">${esc(r.title)}, ${ago(r.vts)}</p>${r.thanks?`<p class="quote">${esc(r.thanks)}</p>`:''}</section>`).join('')||`<div class="center" style="padding-top:24px">${pic('calm',170)}<h2>כאן יישמרו הסיפורים</h2><p class="muted">כל חיבור שנסגר, עם מה שאמרו לך עליו.</p></div>${btn('להתחיל ממישהו אחד',nav_('capture'))}`}`};
V.me=()=>{const d=D();return `<h1>${esc(S.name)}</h1>
${inst?btn('להתקין על מסך הבית',act('install')):''}
<h3 class="sec">האנשים שלי</h3>${S.people.length?`<div class="list">${S.people.map(p=>`<div><span><b>${esc(p.name)}</b><small>${esc(p.good||p.how)}</small></span><button class="link" ${act('forget',p.id)} aria-label="למחוק את ${esc(p.name)}">מחיקה</button></div>`).join('')}</div>`:'<p class="muted">עוד לא שמרת אף אחד.</p>'}
${d.mine.length?`<h3 class="sec">מה שפרסמתי</h3><div class="list">${d.mine.map(o=>`<div><span><b>${esc(o.title)}</b><small>${{live:'באוויר',pending:'בבדיקה',closed:'סגור'}[o.state]}</small></span>${o.state==='closed'?'':`<button class="link" ${act('close',o.id)}>לסגור</button>`}</div>`).join('')}</div>`:''}
<h3 class="sec">כמה זמן נוח לי לתת</h3>${chips()}
<h3 class="sec">עוד</h3><div class="list"><a href="${CAL}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none"><span><b>תזכורת יומית ביומן Google</b><small>שורה אחת ביום, עם קישור לכאן</small></span>${I.next}</a>${item('משהו לא בסדר?','דיווח ישיר למפעיל הפיילוט',nav_('report'))}${item('כללי השימוש','',nav_('terms'))}${item('כניסת מפעיל','',nav_('op'))}${item('למחוק את כל מה שלי','מהטלפון ומהשרת',nav_('wipe'))}</div>`};
const CAL=(()=>{const z=n=>String(n).padStart(2,'0'),t=new Date(Date.now()+DAY),d=`${t.getFullYear()}${z(t.getMonth()+1)}${z(t.getDate())}`;return'https://calendar.google.com/calendar/render?'+esc(new URLSearchParams({action:'TEMPLATE',text:'את מי אפשר לחבר היום?',details:HOME,dates:`${d}T183000/${d}T183500`,ctz:'Asia/Jerusalem',recur:'RRULE:FREQ=DAILY'}))})();
V.report=()=>`${top_('משהו לא בסדר?')}<form data-form="report" class="stack">${field('rp','מה קרה?','אפשר בקצרה, ואפשר בלי שמות','',1)}<p class="muted small">מגיע רק למפעיל הפיילוט.</p>${btn('לשלוח','type="submit"')}</form>`;
V.wipe=()=>`${top_('')}<div class="center">${pic('care',150)}<h2>למחוק הכול?</h2><p class="muted">האנשים ששמרת, הפרסומים, הבקשות וההשפעה שלך יימחקו מהטלפון ומהשרת. אי אפשר לשחזר.</p></div>${btn('למחוק הכול',act('wipe'))}${btn('להשאיר','data-do="back"','line')}`;

/* ---------- מי שקיבל קישור ---------- */
V.guest=()=>{const g=G.d;if(!g)return `<div class="center" style="padding-top:60px">${pic(G.err?'care':'calm',150)}<h2>${G.err?(G.err==='net'?'אין חיבור כרגע':'הקישור הזה כבר לא פעיל'):'רגע אחד...'}</h2></div>${G.err==='net'?btn('לנסות שוב',act('gload')):''}`;
const foot=`<div class="center"><button class="link" ${act('greport')}>לדווח על בעיה</button>${g.status==='נדחה'?'':`<button class="link" ${act('gno')}>למחוק את הפרטים שלי</button>`}</div>`;
if(G.report)return `<h2>מה קרה?</h2><form data-form="greport" class="stack">${field('gr','','אפשר בקצרה','',1)}${btn('לשלוח למפעיל','type="submit"')}${btn('חזרה',act('gback'),'text')}</form>`;
if(g.status==='נדחה')return `<div class="center" style="padding-top:60px">${pic('calm',170)}<h2>הכול בסדר</h2><p class="muted">הבקשה נסגרה והפרטים שלך נמחקו.</p></div>`;
if(g.status==='ממתין')return `<div class="center">${pic('hello',170)}<h1>${esc(g.via)} חשב עליך</h1></div>${g.msg?`<p class="quote">${esc(g.msg)}</p>`:''}
<div class="card"><dl class="kv"><dt>במה מדובר</dt><dd>${esc(g.title)}</dd>${g.why?`<dt>עוד קצת</dt><dd>${esc(g.why)}</dd>`:''}<dt>מה נדרש</dt><dd>${esc(g.time||'שיחת היכרות קצרה')}</dd><dt>האם זה רציני</dt><dd>נבדק על ידי מפעיל הפיילוט</dd></dl></div>
<form data-form="gyes" class="stack">${field('gc','איך נוח שיצרו איתך קשר?','טלפון, מייל או קישור ללינקדאין')}<p class="muted small">ייחשף רק אם גם הצד השני יאשר, ורק לו ולמפעיל הפיילוט. אישור מתאים מגיל 18.</p>${btn('כן, אשמח להכיר','type="submit"')}</form>${btn('לא מתאים עכשיו',act('gno'),'line')}
<p class="muted small center">PhilanTop עוזרת לאנשים בקהילה לחבר בין מי שצריך למי שיכול.</p>${foot}`;
if(g.status==='צד אחד אישר')return `<div class="center" style="padding-top:32px">${pic('point',190)}<h1>מעולה</h1><p class="muted">עכשיו הצד השני צריך לאשר. שמור את הקישור הזה: כשיאשרו, כאן יופיע איך ליצור קשר.</p></div>${foot}`;
return `<div class="center" style="padding-top:16px">${pic('cheer',190)}<h1>${g.status==='אומת'?'המעגל נסגר':'החיבור פתוח'}</h1></div><div class="card"><p class="muted">${esc(g.title)}</p><p>${contact(g.contact)}</p></div>
${g.confirmed?'<p class="muted center">תודה שסיפרת. זה מגיע למי שחיבר אותך.</p>':`<form data-form="gconfirm" class="stack"><h3 class="sec">אחרי שדיברתם</h3>${field('gt',`מילה טובה ל${g.via}? (לא חובה)`,'למשל: השיחה פתחה לי דלת','',1)}${btn('כן, דיברנו','type="submit"')}</form>`}${foot}`};
const gpost=async(a,x)=>{const r=await post(a,{t:G.t,...x});if(r.ok)G.d=r;else fail(r);draw();return r.ok};
async function gload(){const r=await get({action:'guest',t:G.t});G.d=r.ok?r:null;G.err=r.ok?'':r.error||'link';draw(true)}

/* ---------- מפעיל ---------- */
let O=null;
V.op=()=>{if(!O)return `${top_('כניסת מפעיל')}<form data-form="op" class="stack">${field('oc','קוד מפעיל','נמצא בגיליון, בלשונית Config',S.op)}${btn('כניסה','type="submit"')}</form>`;
const s=O.stats,pct=s.members?Math.round(s.active/s.members*100):0,st=(l,v,g)=>`<div><b>${v}</b>${l}<br><span class="muted small">יעד: ${g}</span></div>`;
return `${top_('מסך מפעיל')}<div class="stats">${st('הזדמנויות באוויר',s.opps,'15')}${st('חיבורים שנפתחו',s.open,'8')}${st('עזרות מאומתות',s.verified,'4')}${st(`פעילים מתוך ${s.members}`,pct+'%','25%')}</div>
<h3 class="sec">מחכה לבדיקה שלך (${O.pending.length+O.reqs.filter(r=>r.needsMe).length})</h3>
${O.pending.map(o=>`<section class="card"><span class="tag">${kindT(o.kind)}</span><h3>${esc(o.title)}</h3><p class="muted">${esc(o.why)}</p><p class="small">קשר: <bdi>${esc(o.contact)}</bdi></p><div class="row">${btn('לפרסם',act('opYes',o.id))}${btn('לא לפרסם',act('opNo',o.id),'line')}</div></section>`).join('')}
${O.reqs.filter(r=>r.needsMe).map(r=>`<section class="card"><span class="tag">משרה שהזנת</span><h3>${esc(r.person)} ל"${esc(r.title)}"</h3><p class="muted">${esc(r.good)} דרך ${esc(r.via)}. קשר: <bdi>${esc(r.contact)}</bdi></p><div class="row">${btn('לפתוח חיבור',act('rqYes',r.id))}${btn('לסגור',act('rqNo',r.id),'line')}</div></section>`).join('')}
${btn('להוסיף משרה',nav_('opadd'),'line')}
${O.reqs.some(r=>!r.needsMe)?`<h3 class="sec">בקשות פתוחות</h3><div class="list">${O.reqs.filter(r=>!r.needsMe).map(r=>`<div><span><b>${esc(r.person)}, ${esc(r.title)}</b><small>${esc(r.status)}. דרך ${esc(r.via)}, ${ago(r.ts)}</small></span></div>`).join('')}</div>`:''}
${O.live.length?`<h3 class="sec">באוויר</h3><div class="list">${O.live.map(o=>`<div><span><b>${esc(o.title)}</b></span><button class="link" ${act('opNo',o.id)}>להוריד</button></div>`).join('')}</div>`:''}
${O.reports.length?`<h3 class="sec">דיווחים</h3><div class="list">${O.reports.map(r=>`<div><span><b>${esc(r.text)}</b><small>${esc(r.kind)}, ${ago(r.ts)}</small></span></div>`).join('')}</div>`:''}`};
V.opadd=()=>`${top_('משרה חדשה')}<form data-form="opadd" class="stack">${field('pt','כותרת','למשל: מחפשים מפתחת Full-Stack')}${field('pw','מה כדאי לדעת?','','',1)}${field('pm','מה נדרש?','','שיחת היכרות של 15 דקות')}${field('pc','איך המועמד יוצר קשר?','טלפון, מייל או קישור. ייחשף רק אחרי אישור שלך')}${btn('לפרסם','type="submit"')}</form>`;
const op=async(a,x)=>{const r=await post(a,{op:S.op,...x});if(r.ok){O=r;return true}fail(r);return false};

/* ---------- פעולות ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null,inst=null;
const mine=async(a,x)=>{const r=await post(a,x);if(take(r))return true;fail(r);if(r.error==='state'||r.error==='gone')await sync();return false};
const share=t=>navigator.share?navigator.share({text:t}).catch(()=>{}):open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener');
const A={
  back:()=>stack.length>1?history.back():root('today'),
  eff:i=>{i=+i;S.effort=S.effort.includes(i)?S.effort.filter(x=>x!==i):[...S.effort,i];save();draw(true)},
  start:async()=>{if(await mine('join',{effort:S.effort})){S.in=true;save();root('today');if(startCapture)go('capture')}},
  hide:id=>{S.hidden[id]=1;save();draw(true)},
  ownerYes:async id=>{if(await mine('owner',{id,yes:true}))toast('החיבור נפתח');draw(true)},
  ownerNo:async id=>{await mine('owner',{id,yes:false});draw(true)},
  confirm:async id=>{if(await mine('confirm',{id}))go('done',{id});else draw(true)},
  cancel:async id=>{if(await mine('cancel',{id})){toast('בוטל, והפרטים נמחקו');root('today')}},
  close:async id=>{await mine('close',{id});draw(true)},
  copy:async id=>{const r=D().reqs.find(x=>x.id===id);try{await navigator.clipboard.writeText(linkText(r));toast('הועתק')}catch(e){toast('לא הצלחתי להעתיק')}},
  forget:id=>{S.people=S.people.filter(p=>p.id!==id);save();draw(true)},
  invite:()=>share(`היי, הצטרפתי ל-PhilanTop: קהילה קטנה שעוזרת לחברים למצוא עבודה דרך היכרויות. בא לך להצטרף?\n${HOME}#${encodeURIComponent(S.code)}`),
  askFriend:()=>share('היי, מה שלומך? אני מנסה לעזור לחברים למצוא עבודה. את או אתה, או מישהו שקרוב אליך, מחפשים עכשיו?'),
  kind:(k,b)=>{const c=$('#kind');c.dataset.v=k;c.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#pt').placeholder=k==='seek'?'למשל: בודקת תוכנה מחפשת תפקיד ראשון':'למשל: מחפשים אנליסט דאטה בתל אביב'},
  install:async()=>{const e=inst;inst=null;await e.prompt();draw(true)},
  wipe:async()=>{const r=await post('delete');if(!r.ok)return fail(r);localStorage.removeItem(KEY);localStorage.removeItem('philantop_v1');location.href=HOME},
  mic:()=>{if(rec)return rec.stop();const b=$('#mic');rec=new SR();rec.lang='he-IL';rec.onresult=e=>{const g=$('#cg');if(g)g.value=(g.value+' '+e.results[0][0].transcript).trim()};
    rec.onerror=()=>toast('לא הצלחתי לשמוע. אפשר גם לכתוב');rec.onend=()=>{rec=null;b.classList.remove('on')};b.classList.add('on');rec.start()},
  gload,gno:async()=>{const x=await post('guest_no',{t:G.t});if(x.ok){G.d={status:'נדחה'};draw()}else fail(x)},greport:()=>{G.report=1;draw()},gback:()=>{G.report=0;draw()},
  opYes:async id=>{await op('op_opp',{id,yes:true});draw(true)},opNo:async id=>{await op('op_opp',{id,yes:false});draw(true)},
  rqYes:async id=>{await op('op_req',{id,yes:true});draw(true)},rqNo:async id=>{await op('op_req',{id,yes:false});draw(true)}
};
const F={
  join:()=>{if(!val('nm')||!val('cd'))return toast('צריך שם וקוד קהילה');if(!$('#a18').checked)return toast('צריך לאשר גיל 18 ואת הכללים');S.name=val('nm');S.code=val('cd');save();go('rules')},
  capture:(f)=>{if(!val('cn'))return toast('איך לקרוא לו או לה?');const p={id:rid(),name:val('cn').slice(0,60),good:val('cg'),how:val('ch'),ts:Date.now()};S.people.unshift(p);save();
    const x=f.dataset.x;stack.pop();if(x){stack.push(['ask',{id:x,x:p.id}]);return draw()}
    const m=D().opps.find(o=>!S.hidden[o.id]&&fits(o).some(y=>y.p.id===p.id));if(m){stack.push(['ask',{id:m.id,x:p.id}]);draw();return toast(`יש התאמה אפשרית ל${p.name}`)}
    root('today');toast(`נשמר. נזכיר לך את ${p.name} כשיהיה משהו מתאים`)},
  ask:async f=>{const p=S.people.find(a=>a.id===f.dataset.x),id=rid().slice(0,16);if(await mine('request',{id,opp:f.dataset.id,person:p.name,good:val('gd'),msg:val('msg')})){stack=[['today',{}],['sent',{id}]];draw()}},
  post:async()=>{if(!val('pt')||!val('pc'))return toast('צריך כותרת ודרך ליצור קשר');if(await mine('post',{kind:$('#kind').dataset.v,title:val('pt'),why:val('pw'),time:val('pm'),contact:val('pc')})){root('today');toast('נשלח לבדיקה. תודה')}},
  community:async()=>{if(val('cm')&&await mine('community',{community:val('cm')})){root('today');toast('תודה, זה הגיע')}},
  report:async()=>{if(val('rp')&&await mine('report',{text:val('rp')})){root('me');toast('הדיווח התקבל')}},
  gyes:()=>val('gc')?gpost('guest_yes',{contact:val('gc')}):toast('איך יצרו איתך קשר?'),
  gconfirm:()=>gpost('guest_confirm',{thanks:val('gt')}),
  greport:async()=>{if(!val('gr'))return;const t=val('gr');G.report=0;if(await gpost('guest_report',{text:t}))toast('הדיווח התקבל')},
  op:async()=>{S.op=val('oc');if(await op('op_state'))save();draw()},
  opadd:async()=>{if(!val('pt'))return toast('חסרה כותרת');if(await op('op_add',{title:val('pt'),why:val('pw'),time:val('pm'),contact:val('pc')})){toast('באוויר');history.back()}}
};
const busy=async(b,f)=>{if(b){if(b.disabled)return;b.disabled=true}try{await f()}finally{if(b)b.disabled=false}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do],[data-go],[data-root]');if(!b)return;const d=b.dataset;
  if(d.do)busy(b,()=>A[d.do](d.id,b));else if(d.go)go(d.go,{id:d.id,x:d.x});else root(d.root)});
document.addEventListener('submit',e=>{e.preventDefault();busy(e.target.querySelector('[type=submit]'),()=>F[e.target.dataset.form](e.target))});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;if(cur()[0]==='me')draw(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!G)sync();else if(G.d&&!document.activeElement.matches('input,textarea')&&!G.report)gload()}});
setInterval(()=>{if(!document.hidden)sync()},45000);

const Q=new URLSearchParams(location.search), startCapture=Q.get('do')==='capture';
const readCode=()=>{if(location.hash.length>1){if(!S.in)try{S.code=decodeURIComponent(location.hash.slice(1))}catch(e){}history.replaceState({},'',location.pathname+location.search);return true}};
readCode();addEventListener('hashchange',()=>{if(readCode()&&!G&&!S.in)draw()});
if(Q.get('c')){G={t:Q.get('c')};draw();gload()}
else{if(startCapture)history.replaceState({},'',location.pathname);draw();if(S.in&&startCapture)go('capture');sync()}
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
