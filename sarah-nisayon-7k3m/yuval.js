'use strict';
// One screen: record, then feedback. The recording stays on the device; the text is sent automatically.
// Two listeners: recorder.js writes the sentence, hear-worker.js checks what was really said (verbatim.js).
(()=>{
const D=document,app=D.getElementById('app'),get=id=>D.getElementById(id),api=D.querySelector('meta[name="sarah-api"]').content,LIMIT=60;
const esc=s=>String(s).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';'),en=s=>'<bdi lang="en" dir="ltr">'+esc(s)+'</bdi>';
// Hebrew with English inside: isolate each English run so punctuation stays in place
const he=s=>String(s).split(/([A-Za-z](?:[A-Za-z ,…'’]*[A-Za-z])?)/).map((x,i)=>i%2?en(x):esc(x)).join('');
const paths={sound:'<path d="M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8m3-11q7 7 0 14"/>',mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0014 0v-2M12 19v3M8 22h8"/>',stop:'<rect x="5" y="5" width="14" height="14" fill="currentColor"/>'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
const words=s=>s.match(/[a-z0-9]+(?:['’][a-z]+)?/gi)||[];
let hot=false,take=null,last=null,strength=0,ctrl=null,turn=0;

app.innerHTML='<h1>מדברים עם יובל</h1><img id="pic" class="art" src="pics/sing.webp" alt=""><p id="lead">ספרו על עצמכם באנגלית: מה אתם עושים בדרך כלל, ומה אתם עושים עכשיו.</p>'+
 '<div class="row"><button id="recBtn" class="primary bigRec"></button></div><div id="level" hidden><div class="track"><div id="volume"></div></div></div><div id="recStatus" role="status"></div>'+
 '<div id="out" aria-live="polite"></div>';
const b=get('recBtn'),out=get('out'),status=s=>get('recStatus').textContent=s;
const ready=()=>{hot=false;b.disabled=false;b.className='primary bigRec';b.innerHTML=icon('mic')+(last?'מקליטים שוב':'מתחילים להקליט')};
const hush=()=>{window.speechSynthesis?.cancel();SpeechPractice.stopPlayback()};
const say=text=>{hush();if(!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(text.replace(/_+/g,', '));u.lang='en-US';u.rate=.85;speechSynthesis.speak(u)};
const sayBtn=t=>'<button class="mini" data-say="'+esc(t)+'">'+icon('sound')+'להאזנה</button>';
ready();

b.onclick=async()=>{
 if(hot)return finish();
 ctrl?.abort();hush();turn++;out.innerHTML='';b.disabled=true;status('מאשרים שימוש במיקרופון…');
 try{
  await SpeechPractice.start(LIMIT,finish,(v)=>{if(!hot)return;strength=Math.max(strength*.86,Math.min(1,Math.max(0,(Math.log10(v+.00005)+4.1)/3.3)));get('volume').style.transform='scaleX('+strength+')'});
  hot=true;strength=0;b.disabled=false;b.className='red bigRec';b.innerHTML=icon('stop')+'סיימתי';get('level').hidden=false;status('מקליטים, עד דקה');
 }catch{ready();status('המיקרופון לא נפתח. פתחו את הקישור ישירות ב־Safari או ב־Chrome ואשרו גישה למיקרופון.')}
};
async function finish(){
 if(!hot)return;
 hot=false;get('level').hidden=true;b.disabled=true;b.textContent='רק רגע…';
 try{
  take=await SpeechPractice.end(false,status);
  if(!take.text)throw Error(take.offline?'offline':'silent');
  const mine=turn,heard=await listenAgain(take);if(mine!==turn)return;
  status('');coach(heard.text,pace(take),heard);
 }catch(e){if(e.message==='cancelled')return;ready();status(e.message==='silent'?'לא שמעתי דיבור ברור. נסו שוב, קצת יותר קרוב למיקרופון.':e.message==='short'?'ההקלטה קצרה מדי. לוחצים על "סיימתי" אחרי המילה האחרונה.':'זיהוי הדיבור לא נטען. בדקו את החיבור ונסו שוב.')}
}

// Returns the sentence as it was said. If the second listener is unavailable, the first text is used.
async function listenAgain(t){
 const plain={text:t.text,shown:null,sounds:[]};let w,timer;
 try{
  SpeechPractice.terminate(); // free memory before loading the second model
  const n=Math.ceil(t.buffer.duration*16000),c=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,n,16000),src=c.createBufferSource();
  src.buffer=t.buffer;src.connect(c.destination);src.start();const samples=(await c.startRendering()).getChannelData(0).slice();
  status('מקשיבים שוב, מילה במילה…');
  return await new Promise((ok,no)=>{
   w=new Worker(new URL('../sarah-nisayon-7k3m/hear-worker.js?v=1',document.baseURI),{type:'module'});
   const wait=()=>{clearTimeout(timer);timer=setTimeout(()=>no(Error('timeout')),60000)};wait();
   w.onerror=no;w.onmessage=({data:d})=>{wait();if(d.bytes)status('מקשיבים שוב, מילה במילה… '+Math.floor(d.bytes/1e6)+' מתוך 95 MB');else if(d.result)ok(d.result);else no(Error(d.error))};
   w.postMessage({samples,text:t.text},[samples.buffer]);
  });
 }catch(e){console.warn('second listener:',e.message);return plain}
 finally{clearTimeout(timer);w?.terminate()}
}
function soundsHtml(list){
 if(!list?.length)return '';
 const seen=[...new Map(list.map(x=>[x.word,x])).values()].slice(0,3);
 return '<div class="panel warm"><h2>הצליל '+en('TH')+'</h2>'+seen.map(x=>'<div class="fix"><p>המילה '+'<b>'+en(x.word)+'</b> נשמעה לי כמו '+en(x.heard)+'.</p>'+sayBtn(x.word)+'</div>').join('')+
  '<p>שמים את קצה הלשון בין השיניים ומוציאים אוויר. ב־'+en('think')+' בלי קול, וב־'+en('this')+' עם קול.</p></div>';
}
// Speaking pace, measured from the recording itself on the device.
function pace(t){
 const a=t.buffer.getChannelData(0),step=Math.round(t.buffer.sampleRate*.02),lv=[];
 for(let i=0;i+step<=a.length;i+=step){let s=0;for(let j=i;j<i+step;j++)s+=a[j]*a[j];lv.push(Math.sqrt(s/step))}
 const sorted=lv.slice().sort((x,y)=>x-y),low=sorted[Math.floor(sorted.length*.1)],high=sorted[Math.floor(sorted.length*.9)],gate=Math.max(low*2,high*.08);
 const on=lv.map(v=>v>=gate),first=on.indexOf(true),end=on.lastIndexOf(true);
 let gap=0,stops=0;for(let i=first;i<=end;i++){if(on[i]){if(gap*.02>=1)stops++;gap=0}else gap++}
 return {seconds:(end-first+1)*.02,stops};
}
function paceHtml(p,text){
 const n=words(text).length;if(!p||n<8||p.seconds<4)return '';
 const wpm=Math.round(n/p.seconds*60/5)*5;
 const tip=wpm>150?'זה קצב מהיר. עצירה קצרה בסוף כל משפט תעזור לשמוע כל רעיון.':
  p.stops>=3||wpm<65?'היו רגעים של חיפוש מילה, וזה טבעי. בפעם הבאה נסו לומר שלוש או ארבע מילים ברצף, ואז לעצור.':
  'זה קצב שנוח לעקוב אחריו.';
 return '<div class="panel"><h2>קצב</h2><p>בערך '+wpm+' מילים בדקה'+(p.stops?p.stops===1?', ועצירה ארוכה אחת':', ו־'+p.stops+' עצירות ארוכות':'')+'. '+tip+'</p></div>';
}
// Highlight the words that differ from what the pupil said
function better(quote,model){
 const w=s=>s.split(/\s+/).filter(Boolean),k=s=>s.toLowerCase().replace(/[^a-z0-9]/g,''),a=w(quote),c=w(model),L=Array.from({length:a.length+1},()=>Array(c.length+1).fill(0));
 for(let i=a.length-1;i>=0;i--)for(let j=c.length-1;j>=0;j--)L[i][j]=k(a[i])===k(c[j])?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
 let i=0,j=0,o=[];while(j<c.length){if(i<a.length&&k(a[i])===k(c[j])){o.push(esc(c[j]));i++;j++}else if(i<a.length&&L[i+1][j]>=L[i][j+1])i++;else{o.push('<mark>'+esc(c[j])+'</mark>');j++}}
 return '<bdi lang="en" dir="ltr">'+o.join(' ')+'</bdi>';
}
function html(r,text,p,h){
 const reply='<p class="en coachReply" style="text-align:center">'+en(r.reply_en)+'</p>';
 if(r.care)return reply+'<div class="panel"><p>מה שסיפרתם חשוב. כדאי לדבר על זה עם מבוגר שאתם סומכים עליו, כמו הורה, מורה או יועצת.</p><p>אפשר גם להתקשר לער״ן, <bdi dir="ltr">1201</bdi>, בכל שעה. במצב חירום מתקשרים ל־<bdi dir="ltr">100</bdi>.</p></div>';
 if(r.unclear)return reply+'<p>לא הבנתי מספיק. נסו להקליט משפט אחד קצר.</p>';
 return reply+
 (r.misheard?'<p>שמעתי '+en(r.misheard)+'. אם אמרתם מילה אחרת, תקנו למעלה.</p>':'')+
 '<div class="panel"><h2>מה עבד טוב</h2>'+(r.progress_he?'<p>'+he(r.progress_he)+'</p>':'')+(r.strengths.map(s=>'<p><b>'+en(s.quote)+'</b><br>'+he(s.note_he)+'</p>').join('')||(r.progress_he?'':'<p>דיברתם באנגלית וסיפרתם על עצמכם.</p>'))+'</div>'+
 (r.syntax.length?'<div class="panel warm"><h2>איך בונים את המשפט</h2>'+r.syntax.map(s=>'<div class="fix"><p class="en said">'+en(s.quote)+'</p><p class="en better">'+better(s.quote,s.model_en)+'</p><p>'+he(s.why_he)+'</p>'+sayBtn(s.model_en)+'</div>').join('')+'</div>':'')+
 soundsHtml(h?.sounds)+paceHtml(p,text)+
 (r.expression?'<div class="panel"><h2>רעיון להוסיף</h2><p>'+he(r.expression.hint_he)+'</p><p class="en"><b>'+en(r.expression.model_en)+'</b></p></div>':'');
}
async function coach(text,p,h){
 const mine=++turn,before=last&&last.take!==take?last:null;
 ready();
 out.innerHTML='<div class="panel"><h2>מה ששמעתי</h2><p class="en">'+(h?.shown?'<bdi lang="en" dir="ltr">'+h.shown.map(x=>x.th?'<mark>'+esc(x.t)+'</mark>':esc(x.t)).join(' ')+'</bdi>':en(text))+'</p><div class="row"><button class="mini" id="replay">'+icon('sound')+'ההקלטה שלי</button><button class="mini" id="fix">לא אמרתי את זה</button></div><div id="editor"></div></div><div id="fb"><p>רגע, המשוב בדרך…</p></div>';
 const mark=take;
 get('replay').onclick=()=>{if(!hot){hush();SpeechPractice.play(mark)}};
 get('fix').onclick=()=>{
  get('editor').innerHTML='<label for="transcript">תקנו למה שאמרתם</label><textarea id="transcript" dir="ltr" lang="en" rows="3" maxlength="1500" autocomplete="off" spellcheck="false"></textarea><button id="send" class="primary">משוב על הטקסט הזה</button>';
  get('transcript').value=text;get('transcript').focus();
  get('send').onclick=()=>{const v=get('transcript').value.trim();if(/[a-z]/i.test(v))coach(v,p)};
 };
 out.scrollIntoView({block:'start',behavior:'smooth'});
 ctrl?.abort();ctrl=new AbortController();const t=setTimeout(()=>ctrl.abort(),45000);
 try{
  const res=await fetch(api,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,before:before?.text||'',tip:before?.tip||''}),signal:ctrl.signal,credentials:'omit'});
  if(!res.ok)throw Error();
  const r=await res.json();if(mine!==turn)return;
  get('fb').innerHTML=html(r,text,p,h);
  last={text,take:mark,tip:r.syntax?.[0]?.why_he||r.expression?.hint_he||''};ready();
 }catch{if(mine===turn){get('fb').innerHTML='<p>המשוב לא הגיע.</p><button id="retry" class="primary">לנסות שוב</button>'+soundsHtml(h?.sounds)+paceHtml(p,text);get('retry').onclick=()=>coach(text,p,h)}}
 finally{clearTimeout(t)}
}
D.addEventListener('click',e=>{const x=e.target.closest('[data-say]');if(x&&!hot)say(x.dataset.say)});
window.addEventListener('pagehide',()=>{hush();SpeechPractice.reset();SpeechPractice.terminate()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
})();
