'use strict';
// The two week sets follow pages 1–11. Only one instruction is visible at a time.
const phonicsHints=[
 'השמיעי צליל ארוך של נחש.','פתחי את הפה כמו בתחילת מילת הרמז.',
 'געי בלשון מאחורי השיניים העליונות. השמיעי צליל קצר.','סגרי שפתיים ושחררי מעט אוויר.',
 'הקשיבי לתנועה הקצרה בתחילת מילת הרמז.','הרימי את קצה הלשון ותני לאוויר לעבור באף.',
 'סגרי שפתיים וזמזמי.','געי בלשון מאחורי השיניים העליונות. השמיעי צליל קצר.',
 'הקשיבי לתנועה הקצרה בתחילת מילת הרמז.','כאן שומעים ג כמו בתחילת המילה גמל.','כאן שומעים ק כמו בתחילת המילה קוף.'
];
const blendPages=[
 ['שתי אותיות',['at','it','in','an'],[['it','at'],['in','it'],['at','an']],['an','it']],
 ['שלושה צלילים',['sat','sit','pin','pan'],[['pin','pan'],['pan','pin'],['tin','tip']],['nap','sip']],
 ['מה השתנה?',['mat','map','pan','man'],[['mat','map'],['mad','mat'],['dot','pot']],['dip','pad']],
 ['מחליפות צליל',['cat','cap','dog','dig'],[['pig','dig'],['pot','cot'],['cot','cat']],['can','got']]
];
let week=new URLSearchParams(location.search).get('week')==='2'?1:0;
const weekLetters=()=>sounds.slice(week?6:0,week?11:6).map(s=>s[0]);
const backToLab=()=>row(restart('לבחירת אות או מילה'));
function soundLab(){
 const group=weekLetters();
 page('אות וצליל','<div class="weeks" role="group" aria-label="בחירת שבוע">'+[0,1].map(n=>
  '<button data-week="'+n+'" aria-pressed="'+(week===n)+'">שבוע '+(n+1)+'</button>').join('')+'</div>'+
  '<h2>באיזו אות נתחיל?</h2><div class="letters lab" dir="ltr">'+group.map(c=>btn(c,c)).join('')+'</div>'+
  '<p>לחצי על אות כדי לשמוע ולשחק איתה.</p>'+
  row(btn('quiz','זיהוי צליל בין שלוש אותיות','quiet'))+
  '<div class="blends"><h2>מחברות צלילים למילה</h2>'+row([0,1].map(k=>btn('set'+k,blendPages[week*2+k][0],'mini')).join(''))+'</div>');
 app.querySelectorAll('[data-week]').forEach(b=>b.onclick=()=>{
  week=+b.dataset.week;
  history.replaceState(null,'',location.pathname+(week?'?week=2':''));
  soundLab();
 });
 group.forEach(c=>bind(c,()=>letterFocus(sounds.findIndex(v=>v[0]===c))));
 bind('quiz',()=>earChoice(mix(group)));
 [0,1].forEach(k=>bind('set'+k,()=>blend(week*2+k,0)));
}
function letterFocus(n){
 const [c,key,meaning]=sounds[n];
 const other='asastismnom'[n];
 const order=['0110','1001','0100','1101','1010','0011','1011','1000','0111','0101','1100'][n];
 const pair=[c,other],trials=[...order].map(d=>pair[+d]);
 const recall=n%2?[other,c]:pair;
 const stages=['מכירות את האות','מחפשות אותה','מקשיבות ובוחרות','נזכרות לבד'];
 const header=s=>'<p class="note">שבוע '+(week+1)+' · שלב '+(s+1)+' מתוך 4</p>';
 const stage=(s,body)=>page(stages[s],header(s)+body+backToLab());
 function learn(){
  stage(0,'<button class="heroLetter" data-play="snd-'+c+'" data-speed="1" aria-label="השמעת הצליל '+c+'">'+c+'</button>'+
   row(playBtn('snd-'+c,'צליל'))+'<div class="panel"><p class="keyword">'+en(key)+' · '+meaning+'</p>'+
   playBtn('w-'+key,'מילת רמז')+'<p>'+phonicsHints[n]+'</p></div>'+row(btn('find','למשחק הראשון','primary')));
  bind('find',scan);sound('snd-'+c);
 }
 function scan(){
  const pattern=['01011','10110','00101','11010'][n%4];
  const letters=[...pattern].map(k=>pair[+k]);let left=letters.filter(v=>v===c).length;
  stage(1,'<div class="sample" dir="ltr">'+c+'</div><p>לחצי על כל האותיות שנראות כמו הדוגמה.</p>'+
   '<div class="letters scan" dir="ltr">'+letters.map((s,i)=>btn('find'+i,s)).join('')+'</div>'+row(playBtn('snd-'+c,'לצליל'))+
   '<div id="fb" role="status"></div>');
  letters.forEach((s,i)=>bind('find'+i,()=>{
   if(s!==c){get('fb').textContent='הביטי שוב בצורה של האות למעלה.';return}
   const b=get('find'+i);b.disabled=true;b.className='chosen';sound('snd-'+c);left--;
   if(left){get('fb').textContent='מצאת! חפשי עוד אות כזאת.';return}
   app.querySelectorAll('.scan button').forEach(b=>b.disabled=true);
   get('fb').innerHTML='מצאת את כולן!'+row(btn('next','עכשיו נקשיב','primary'));
   bind('next',()=>choose(0));
  }));
 }
 function choose(i){
  hearAndChoose('מקשיבות ובוחרות',header(2)+prog(i+1,4),pair,trials[i],false,i===3?'לתרגול מהזיכרון':'לצליל הבא',()=>i===3?draw(0):choose(i+1));
 }
 function draw(i){
  const target=recall[i];
  stage(3,prog(i+1,2)+'<p>הקשיבי לצליל וכתבי את האות באצבע.</p>'+row(playBtn('snd-'+target,'שוב'))+
   '<div class="pad"><canvas width="600" height="360" id="pad" aria-label="מקום לכתיבה באצבע"></canvas></div>'+
   row(btn('show','גלי את האות','primary')+btn('clear','מחיקה','mini'))+
   '<div id="checkLetter" role="status"></div>'+row(btn('pick','מעדיפה לבחור בין שני קלפים','quiet')));
  const pad=get('pad'),ctx=pad.getContext('2d');
  ctx.strokeStyle='#20404A';ctx.lineWidth=12;ctx.lineCap='round';ctx.lineJoin='round';
  let pointer=null;
  const point=e=>{const r=pad.getBoundingClientRect();return [(e.clientX-r.left)*pad.width/r.width,(e.clientY-r.top)*pad.height/r.height]};
  pad.onpointerdown=e=>{
   if(pointer!==null)return;
   pointer=e.pointerId;pad.setPointerCapture(pointer);ctx.beginPath();ctx.moveTo(...point(e));ctx.lineTo(...point(e));ctx.stroke();
  };
  pad.onpointermove=e=>{if(pointer===e.pointerId){ctx.lineTo(...point(e));ctx.stroke()}};
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null};
  bind('clear',()=>{ctx.clearRect(0,0,pad.width,pad.height)});
  const advance=()=>i===0?draw(1):finish();
  const next=i?'לסיום':'לצליל הבא';
  bind('show',()=>{
   sound('snd-'+target);
   get('checkLetter').innerHTML='<div class="compare"><span>'+target+'</span>השווי למה שכתבת.</div>'+row(btn('next',next,'primary')+btn('again','לנסות שוב','mini'));
   bind('next',advance);bind('again',()=>draw(i));
   get('checkLetter').scrollIntoView({block:'nearest'});
  });
  bind('pick',()=>hearAndChoose(stages[3],header(3)+prog(i+1,2),pair,target,false,next,advance));
  sound('snd-'+target);
 }
 function finish(){
  page('סיימת את הסבב','<p>איזה צליל האות משמיעה? אמרי אותו בקול.</p><div dir="ltr" class="sample">'+c+'</div>'+
   row(playBtn('snd-'+c,'לבדיקה'))+row(btn('again','שוב עם אותה אות','primary'))+backToLab());
  bind('again',learn);
 }
 learn();
}
// The target stays hidden during listening, including in the labels of replay controls.
function hearAndChoose(title,above,options,target,whole,next,advance){
 const choices=mix(options),clip=(whole?'w-':'snd-')+target;
 page(title,above+'<p>הקשיבי ובחרי את '+(whole?'המילה':'האות')+' המתאימה.</p>'+
  row(playBtn(clip,'להאזנה')+playBtn(clip,'לאט',.78))+
  '<div class="letters pair" dir="ltr">'+choices.map((s,k)=>btn('pick'+k,s)).join('')+'</div>'+
  '<div id="fb" role="status"></div>'+backToLab());
 choices.forEach((v,i)=>bind('pick'+i,()=>{
  if(v!==target){get('fb').textContent='נקשיב שוב. אפשר לנסות עוד פעם.';sound(clip,.85);return}
  app.querySelectorAll('.pair button').forEach(b=>b.disabled=true);get('pick'+i).className='chosen';
  get('fb').innerHTML='מצאת!'+row(btn('next',next,'primary'));bind('next',advance);sound(clip);
 }));
 sound(clip);
}
function earChoice(set,i=0){
 const target=set[i],others=mix(set.filter(x=>x!==target)).slice(0,2);
 hearAndChoose('איזו אות שמעת?',prog(i+1,set.length),[target,...others],target,false,i===set.length-1?'סיימתי':'לצליל הבא',()=>i+1===set.length?soundLab():earChoice(set,i+1));
}

// Pages 12–15. First hear parts, then blend, listen to a minimal pair and read independently.
function blend(set,step){
 const [title,models,questions,independent]=blendPages[set];
 const advance=()=>blend(set,step+1);
 if(step===9){
  page('סיימת לחבר צלילים','<p>בחרי מילה וקראי אותה בקול. לחצי עליה כדי לבדוק.</p>'+
   '<div class="wordList" dir="ltr">'+independent.map(x=>playBtn('w-'+x,x)).join('')+'</div>'+
   row(btn('repeat','לסיבוב נוסף','primary'))+backToLab());
  bind('repeat',()=>blend(set,0));return;
 }
 if(step>=4&&step<7){
  const q=questions[step-4];
  hearAndChoose('איזו מילה שמעת?',prog(step-3,3),q,q[0],true,step===6?'לקריאה לבד':'למילה הבאה',advance);
  return;
 }
 const solo=step>=7,word=solo?independent[step-7]:models[step],previous=step===1?models[0]:'';
 const prompt=solo?'נסי לקרוא בקול. לחצי על המילה כדי לבדוק.':previous?'לחצי על האות שהשתנתה במילה התחתונה.':step<2?'לחצי על כל אות משמאל לימין. אחר כך קראי ברצף.':'נסי לקרוא לבד. אפשר להיעזר בכל אות.';
 page(solo?'קוראת בעצמי':title,prog(solo?step-6:step+1,solo?2:4)+'<p>'+prompt+'</p>'+
  (previous?'<div class="prior" dir="ltr">'+[...previous].map(s=>'<span>'+s+'</span>').join('')+'</div>':'')+
  (solo?'<div class="wordList" dir="ltr">'+playBtn('w-'+word,word)+'</div>':
   '<div class="letters pair tiles" dir="ltr">'+[...word].map((s,i)=>btn('part'+i,s)).join('')+'</div>')+
  '<div role="status" id="fb"></div><div id="join"'+(previous?' hidden':'')+'>'+
  (!solo?'<div class="wordList" dir="ltr">'+playBtn('w-'+word,word)+'</div>':'')+
  row(btn('next',step===3?'להקשבה ולבחירה':step===8?'לסיום':'למילה הבאה','primary'))+'</div>'+backToLab());
 bind('next',advance);
 if(solo)return;
 let changed=Boolean(previous);
 [...word].forEach((c,i)=>bind('part'+i,()=>{
  if(changed&&previous[i]===c){get('fb').textContent='זאת אותה אות. חפשי אות שונה.';return}
  sound('snd-'+c);get('part'+i).className='chosen';
  if(changed){changed=false;get('fb').textContent='מצאת מה השתנה! עכשיו קראי ברצף.';get('join').hidden=false}
 }));
}
