'use strict';
// The card groups, prompts and order follow the three printed worksheets.
function startSentences(level=0,index=0){
 const sets=[[0,5,9,11],[1,3,4,10],[2,6,7,8]];
 const verbsHe='קוראת כותבת מקשיבה מסתכלת אוכלת שותה ישנה הולכת משחקת רצה צופה שרה'.split(' ');
 const endsHe=['ספר','את שמי','למוזיקה','על הלוח','פיצה','מים','בלילה','לבית הספר','כדורגל','בפארק','בטלוויזיה','שיר'];
 const cardsFor=j=>['I',words[j],voices[words[j]+'Ex'].slice(words[j].length+3,-1),'.'];
 const j=sets[level][index],verb=words[j],parts=cardsFor(j),sentence=voices[verb+'Ex'];
 const complete=level===2,needed=complete?0:2-level;
 const labels=['המשך','פעולה','משפט שלם'];
 const stages='<div class="stages" role="group" aria-label="בחירת שלב">'+labels.map((name,i)=>
  '<button data-stage="'+i+'" aria-pressed="'+(i===level)+'">'+(i+1)+' · '+name+'</button>').join('')+'</div>';
 const choices=complete?mix(parts):mix([parts[needed],cardsFor(sets[level][(index+1)%4])[needed]]);
 const translation=['אני',verbsHe[j],endsHe[j],'נקודה'];
 const instruction=complete?'לחצי על הכרטיסים לפי הסדר, משמאל לימין.':'החליפי את המילה בעברית בכרטיס מתאים.';
 const prompt=complete?'<p class="source">אני '+verbsHe[j]+' '+endsHe[j]+'.</p>':'';
 page('בונות משפטים',stages+prog(index+1,4)+art(verb,heb[j],'scene')+
  prompt+'<div id="line" lang="en" dir="ltr" aria-live="polite"></div>'+
  row(playBtn(verb+'Ex','למשפט')+playBtn(verb+'Ex','לאט',.75))+
  '<div id="task"><p>'+instruction+'</p><div dir="ltr" class="bank">'+choices.map((s,i)=>
   '<button lang="en" data-card="'+i+'"'+(s==='.'?' aria-label="נקודה"':'')+'>'+esc(s)+'</button>').join('')+
  '</div></div><div id="fb" role="status"></div><div id="forward"></div>');
 app.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>startSentences(+b.dataset.stage));
 let pos=needed;
 function paint(){
  get('line').innerHTML=parts.map((s,i)=>{
   if(complete&&i>=pos)return '<span class="slot s'+i+(pos===i?' waiting':'')+'"></span>';
   if(!complete&&pos===i)return '<bdi class="missing" lang="he" dir="rtl">'+translation[i]+'</bdi>';
   return '<span'+(s==='.'?' class="period"':'')+'>'+esc(s)+'</span>';
  }).join('');
 }
 paint();
 app.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{
  const choice=choices[+b.dataset.card];
  if(choice!==parts[pos]){
   get('fb').textContent=(complete?'חפשי עכשיו את הכרטיס המתאים ל':'חפשי את הכרטיס שמתאים ל')+'״'+translation[pos]+'״.';
   if(pos===1)sound(verb,.82);else sound(verb+'Ex',.78);
   return;
  }
  get('fb').textContent='';b.disabled=true;
  if(complete&&++pos<parts.length){
   paint();if(pos===2)sound(verb);return;
  }
  get('task').hidden=true;
  get('line').className='done';get('line').textContent=sentence;
  get('fb').textContent='נכון! עכשיו אמרי את המשפט בקול.';
  const last=index===3;
  get('forward').innerHTML=row(btn('next',!last?'למשפט הבא':level===2?'סיימתי':'לשלב הבא','primary'));
  bind('next',()=>{
   if(!last)startSentences(level,index+1);
   else if(level<2)startSentences(level+1);
   else page('סיימת את השלב',art('play','','scene')+'<p>איזה משפט תוכלי להגיד בלי להסתכל?</p>'+row(restart('לסיבוב נוסף','primary')));
  });
  sound(verb+'Ex',.9);
 });
}
