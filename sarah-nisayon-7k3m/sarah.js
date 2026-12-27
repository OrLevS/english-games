'use strict';
// AI feedback from Sarah. Only the text the pupil approved is sent; the recording stays on the device.
// With no address in <meta name="sarah-api">, the activity keeps its built-in feedback.
const SarahCoach=(()=>{
const url=document.querySelector('meta[name="sarah-api"]')?.content||'';
const say=text=>{if(!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text.replace(/_+/g,', '));u.lang='en-US';u.rate=.85;speechSynthesis.speak(u)};
const hush=()=>window.speechSynthesis?.cancel();
let ctrl;
async function ask(payload){
 ctrl?.abort();ctrl=new AbortController();const mine=ctrl,t=setTimeout(()=>mine.abort(),45000);
 try{
  const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),signal:mine.signal,credentials:'omit'});
  if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'no_feedback');
  return await r.json();
 }finally{clearTimeout(t)}
}
// Hebrew text with English inside: isolate each English run so punctuation stays in place
const he=s=>String(s).split(/([A-Za-z](?:[A-Za-z ,…'’]*[A-Za-z])?)/).map((x,i)=>i%2?en(x):esc(x)).join('');
const point=(p,title)=>'<div class="panel warm coachPoint"><h3>'+title+'</h3>'+(p.quote?'<p class="en">'+en(p.quote)+'</p>':'')+'<p>'+he(p.hint_he)+'</p>'+
 '<details><summary>אפשר לראות דוגמה</summary><p class="en">'+en(p.model_en)+'</p><button class="mini" data-say="'+esc(p.model_en)+'">'+icon('sound')+'להאזנה</button></details></div>';
const names={syntax:'איך בונים את המשפט',expression:'איך מספרים יותר'};
function html(r){
 const reply='<p class="en coachReply">'+en(r.reply_en)+'</p><button class="mini" data-say="'+esc(r.reply_en)+'">'+icon('sound')+'להאזנה</button>';
 if(r.care)return reply+'<div class="panel"><p>מה שסיפרתם חשוב. כדאי לדבר על זה עם מבוגר שאתם סומכים עליו, כמו הורה, מורה או יועצת.</p><p>אפשר גם להתקשר לער״ן, <bdi dir="ltr">1201</bdi>, בכל שעה. במצב חירום מתקשרים ל־<bdi dir="ltr">100</bdi>.</p></div>';
 if(r.unclear)return reply+'<p>לא הצלחתי להבין מספיק מהטקסט. אפשר לתקן אותו למעלה או להקליט משפט אחד קצר.</p>';
 const other=r.first==='syntax'?'expression':'syntax';
 return reply+(r.misheard?'<p>שמעתי '+en(r.misheard)+'. אם אמרתם מילה אחרת, אפשר לתקן למעלה ולשלוח שוב.</p>':'')+(r.progress_he?'<div class="panel"><h3>מה השתנה מהפעם הקודמת</h3><p>'+he(r.progress_he)+'</p></div>':'')+
 (r.strengths.length?'<div class="panel"><h3>מה עבד טוב</h3>'+r.strengths.map(s=>'<p><b>'+en(s.quote)+'</b><br>'+he(s.note_he)+'</p>').join('')+'</div>':'')+
 (r.first?point(r[r.first],'הצעד הבא · '+names[r.first]):r.strengths.length?'<p>הדברים ברורים. אפשר להמשיך.</p>':'')+
 (r.first&&r[other]?'<details class="coachMore"><summary>רוצים עוד רעיון?</summary>'+point(r[other],names[other])+'</details>':'');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b&&!hot){quiet();say(b.dataset.say)}});
return {on:!!url,ask,html,hush,stop(){ctrl?.abort();hush()},tip:r=>r.first?he(r[r.first].hint_he):''};
})();
