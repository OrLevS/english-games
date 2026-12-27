'use strict';
const voices={"welcome":"Hi! I'd love to hear your paragraph. Take your time.","model":"I usually play football with my friends after school. But right now, I'm reading a book at home.","usually":"What do you usually do after school?","now":"What are you doing right now?","where":"Where do you usually play?","what":"What do you like to read?","draw":"What do you like to draw?","who":"Who do you usually spend time with?","why":"Why do you like it?","hear":"Let's try that again. One short sentence is enough.","pause":"Nice work. Try a little pause between your ideas.","loud":"Thanks for sharing. Try speaking a little closer to the microphone.","detail":"That's a good start. Tell me one more thing about it.","am":"Listen to this example. Right now, I am reading.","times":"Nice contrast! I can hear what you usually do, and what you're doing now.","good":"Thanks for telling me about yourself. Let's try one more question.","final":"You did it! Listen to both recordings. What sounds clearer the second time?","speak":"Your turn. Say the word out loud.","try":"Listen to the word, then try it in a short sentence.","yes":"That's the word. Well done!","readEx":"I read a book.","writeEx":"I write my name.","listenEx":"I listen to music.","lookEx":"I look at the board.","eatEx":"I eat pizza.","drinkEx":"I drink water.","sleepEx":"I sleep at night.","walkEx":"I walk to school.","playEx":"I play football.","runEx":"I run in the park.","watchEx":"I watch TV.","singEx":"I sing a song."},sounds=[["s", "snake", "נחש"], ["a", "apple", "תפוח"], ["t", "tent", "אוהל"], ["p", "pen", "עט"], ["i", "in", "בפנים"], ["n", "nut", "אגוז"], ["m", "moon", "ירח"], ["d", "door", "דלת"], ["o", "octopus", "תמנון"], ["g", "gift", "מתנה"], ["c", "cat", "חתול"]];

const words='read write listen look eat drink sleep walk play run watch sing'.split(' '), heb='לקרוא לכתוב להקשיב להסתכל לאכול לשתות לישון לצעוד לשחק לרוץ לצפות לשיר'.split(' ');
heb[7]='ללכת ברגל';
const D=document, app=D.querySelector('#app'), get=id=>D.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';'), en=s=>'<bdi lang="en" dir="ltr">'+esc(s)+'</bdi>', art=(v,alt='',cls='')=>'<img class="'+v+' '+cls+'" src="pics/'+v+'.webp" alt="'+esc(alt)+'">',
icons={sound:'<path d="M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8m3-11q7 7 0 14"/>',mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0014 0v-2M12 19v3M8 22h8"/>',stop:'<rect x="5" y="5" width="14" height="14" fill="currentColor"/>'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
const btn=(id,txt,cls='')=>'<button id="'+id+'" class="'+cls+'">'+txt+'</button>',restart=(txt,cls="quiet")=>'<button class="'+cls+'" data-restart>'+txt+'</button>',playBtn=(k,txt='להאזנה',speed=1)=>'<button class="mini" data-play="'+k+'" data-speed="'+speed+'">'+icon('sound')+txt+'</button>',bind=(id,f)=>get(id).onclick=f;
const prog=(i,n)=>'<div class="note">'+i+' מתוך '+n+'</div><progress value="'+i+'" max="'+n+'"></progress>', row=s=>'<div class="row">'+s+'</div>',panel=s=>'<div class="panel">'+s+'</div>';
const mix=arr=>{let a=arr.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let epoch=0,audio=new Audio(),tm,hot=false,gridStop;
function tell(t){clearTimeout(tm);get('msg').textContent=t;tm=setTimeout(()=>get('msg').textContent='',4600)}
function quiet(){SarahCoach.hush();audio.pause();audio.onended=null;SpeechPractice.stopPlayback()}
function sound(k,rate=1){if(hot)return;quiet();audio.src='audio/'+k+'.mp3';audio.playbackRate=rate;audio.play().catch(e=>{if(!['AbortError','NotAllowedError'].includes(e.name))tell('השמע לא נטען. אפשר לנסות שוב.')})}
D.addEventListener('click',e=>{let b=e.target.closest('[data-play]');if(b)sound(b.dataset.play,+b.dataset.speed)});
function reset(){epoch++;SarahCoach.stop();hot=false;quiet();SpeechPractice.reset();clearTimeout(gridStop);tell('')}
function page(title,body){reset();app.innerHTML='<h1>'+title+'</h1>'+body;D.title=title+' · English';window.scrollTo(0,0)}
window.addEventListener('pagehide',()=>{reset();SpeechPractice.terminate();session=[];app.innerHTML=''});
window.addEventListener('pageshow',e=>{if(e.persisted)router()});
D.addEventListener('visibilitychange',()=>{if(D.hidden&&hot){router();tell('ההקלטה נעצרה. אפשר להתחיל שוב.')}});
function home(){page('רגע של אנגלית','<div class="links">'+[
 ['talk','sing','מדברים עם שרה','מקליטים פסקה ומקבלים משוב'],
 ['listen','listen','מקשיבים לשיחה','איפה נפגשים ומתי?'],
 ['verbs','run','מילים בתנועה','שומעים, מזהים ואומרים 12 פעלים'],
 ['sentences','write','בונות משפטים','מרכיבות משפטים באנגלית עם תמונות ושמע'],
 ['memory','read','משחק זיכרון','מוצאים תמונה ומילה מתאימה'],
 ['sounds','write','אות וצליל','מתרגלים את שתי הקבוצות הראשונות']
].map(([id,v,t,s])=>'<a href="'+id+'/">'+art(v)+'<div><b>'+t+'</b>'+s+'</div></a>').join('')+'</div>')}
let group=0;
function selection(){return '<div class="row" aria-label="בחירת קבוצת מילים">'+['1–4','5–8','9–12','כל המילים'].map((s,i)=>'<button dir="ltr" data-group="'+i+'" aria-pressed="'+(i===group)+'" class="mini '+(i===group?'active':'')+'">'+s+'</button>').join('')+'</div>'}
function bindGroups(cb){app.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{group=+b.dataset.group;cb()})}
const chosen=()=>group===3?words:words.slice(group*4,group*4+4);
function verbs(){
 page('מילים בתנועה','<p>בוחרות ארבע מילים ומתחילות להקשיב.</p>'+selection()+
 '<div dir="ltr" class="grid choice">'+chosen().slice(0,4).map(v=>'<button data-play="'+v+'" data-speed="1" aria-label="'+v+'">'+art(v)+'</button>').join('')+'</div>'+
 row(btn('cards','לומדות את המילים','primary')+btn('test','מה שמעתי?')+btn('speak','עכשיו תורי לדבר')));
 bindGroups(verbs);bind('cards',()=>flash(0));bind('test',()=>test(mix(chosen()),0));bind('speak',()=>sayIt(mix(chosen()),0))
}
function flash(i){
 const W=chosen(),v=W[i],j=words.indexOf(v);
 page('איזו פעולה זאת?',prog(i+1,W.length)+art(v,heb[j],'art')+'<div class="word" dir="ltr">'+v+'</div><p>'+heb[j]+'</p>'+row(playBtn(v,'מילה')+playBtn(v,'לאט',.72))+
 panel('<p class="en" lang="en" dir="ltr">'+voices[v+'Ex']+'</p>'+playBtn(v+'Ex','שומעות משפט'))+
 row((i?btn('back','הקודמת'):'')+btn('next',i+1===W.length?'למשחק ההאזנה':'המילה הבאה','primary'))+restart('לבחירת מילים'));
 if(i)bind('back',()=>flash(i-1));bind('next',()=>i+1===W.length?test(mix(W),0):flash(i+1));sound(v)
}
function test(arr,i){
 let v=arr[i],opts=mix([v,...mix(arr.filter(x=>x!==v)).slice(0,3)]);
 page('מה שמעתי?',prog(i+1,arr.length)+'<p>שומעות מילה ובוחרות תמונה.</p>'+row(playBtn(v,'האזנה')+playBtn(v,'לאט',.74))+
 '<div class="grid choice">'+opts.map((x,j)=>'<button data-answer="'+x+'" aria-label="תמונה '+(j+1)+'">'+art(x)+'</button>').join('')+'</div><div id="fb" role="status"></div>'+row(restart('חזרה למילים')));
 app.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{
 if(b.dataset.answer!==v){b.className='wrong';get('fb').textContent='נקשיב שוב ונחפש עוד תמונה.';sound(v,.78);return}
 app.querySelectorAll('[data-answer]').forEach(k=>k.disabled=true);b.className='right';get('fb').innerHTML='נכון, '+en(v)+' '+row(btn('next',i+1===arr.length?'עכשיו אומרות בקול':'למילה הבאה','primary'));sound(v+'Ex');bind('next',()=>i+1===arr.length?sayIt(mix(arr),0):test(arr,i+1))
 });sound(v)
}
function memory(round=0){
 let sets=group===3?[words.slice(0,4),words.slice(4,8),words.slice(8)]:[chosen()],arr=sets[round];
 let cards=[...mix(arr).map(x=>[x,'p']),...mix(arr).map(x=>[x,'w'])],flip=[],matched=0,locked=false;
 page('מה מתאים למה?',selection()+'<p>פותחים קלף מנטה וקלף אפרסק.<br>מחפשים תמונה ומילה שמתאימות זו לזו.</p>'+ (group===3?prog(round+1,3):'')+
 '<div class="grid mem" dir="ltr">'+cards.map(([x,t],j)=>'<button data-type="'+t+'" aria-label="'+(t==='w'?'מילה':'תמונה')+' '+(j%4+1)+'">'+(t==='p'?'?':icon('sound'))+'</button>').join('')+'</div><div role="status" id="fb">נמצאו 0 מתוך 4 זוגות</div>'+
 row(btn('shuffle','ערבוב מחדש','quiet')));
 bindGroups(()=>memory());bind('shuffle',()=>memory(round));
 const nodes=[...app.querySelectorAll('[data-type]')];
 function close(j){let b=nodes[j];b.className='';b.innerHTML=cards[j][1]==='p'?'?':icon('sound');b.setAttribute('aria-label',(j<4?'תמונה ':'מילה ')+(1+j%4))}
 nodes.forEach((b,j)=>b.onclick=()=>{
 if(locked||b.disabled||flip.includes(j))return;
 let [x,t]=cards[j];if(flip.length&&cards[flip[0]][1]===t){close(flip.pop())}
 b.className='open';b.innerHTML=t==='p'?art(x):en(x);b.setAttribute('aria-label',t==='p'?heb[words.indexOf(x)]:x);if(t==='w')sound(x);
 flip.push(j);if(flip.length!==2)return;
 let [m,n]=flip;if(cards[m][0]===cards[n][0]){
 matched++;for(let k of flip){nodes[k].disabled=true;nodes[k].className='found'}flip=[];sound(x);
 get('fb').innerHTML='מצאתן זוג · '+en(x)+' ('+matched+' מתוך 4)';
 if(matched===4){let more=round<sets.length-1;get('fb').innerHTML='כל הזוגות נמצאו'+row(btn('next',more?'לעוד ארבע מילים':'סיבוב נוסף','primary'));bind('next',()=>memory(more?round+1:0))}
 }else{locked=true;get('fb').textContent='ננסה חיבור אחר.';gridStop=setTimeout(()=>{flip.forEach(close);flip=[];locked=false;get('fb').textContent='נמצאו '+matched+' מתוך 4 זוגות'},1600)}
 })
}
function listening(i=0){
 const q=[['מתי נועה משחקת כדורגל?',['בימי שני בארבע','בימי חמישי בחמש'],0,'Noa plays football on Mondays at four.'],['מתי בן ונועה פנויים להיפגש?',['ביום חמישי בארבע','ביום חמישי בחמש'],1,'They are free on Thursday at five.'],['איזו מטרייה שייכת לנועה?',['הכחולה','האדומה'],1,'Her umbrella is red.']][i];
 page('מקשיבים לנועה ובן',prog(i+1,3)+art('listen','','art')+'<h2>'+q[0]+'</h2>'+row(playBtn('chat'+i,'לשיחה')+playBtn('chat'+i,'לאט',.78))+row(btn('a',q[1][0])+btn('b',q[1][1]))+'<div id="fb" role="status"></div>');
 ['a','b'].forEach((k,n)=>bind(k,()=>{if(n!==q[2]){get('fb').textContent='מוזמנים לשמוע שוב ולשים לב למה שכל אחד אומר.';return}
 get('a').disabled=get('b').disabled=true;get(k).className='active';get('fb').innerHTML=panel(en(q[3]))+row(i===2?'<p>כל הכבוד! סיימתם להקשיב לכל שלושת הקטעים.</p>'+restart('להאזנה חוזרת','primary'):btn('next','לקטע הבא','primary'));if(i<2)bind('next',()=>listening(i+1))
 }))
}


let session=[],follow=[];
const privacy='<p class="note">הקול נשאר במכשיר עד היציאה מהתרגול. אין צורך בשם או בפרטים אישיים. בטעינה הראשונה של זיהוי הדיבור יורדים כ־52 מ״ב. עדיף להתחבר לרשת אלחוטית.</p>';
function recorder(short,callback){
 let token=epoch,limit=short?8:60;
 get('rec').innerHTML=row(btn('recBtn',icon('mic')+'מתחילים להקליט','primary'))+'<div id="level" hidden><div class="track"><div id="volume"></div></div><span id="levelNote"></span></div><div id="recStatus" role="status"></div><div id="result"></div>'+privacy;
 let status=s=>{if(token===epoch)get('recStatus').textContent=s};
 const b=get('recBtn'),level=get('level'),volume=get('volume'),levelNote=get('levelNote');
 let strength=0,heard=0;
 function meter(value,seconds){
  if(token!==epoch||!hot)return;
  strength=Math.max(strength*.86,Math.min(1,Math.max(0,(Math.log10(value+.00005)+4.1)/3.3)));
  volume.style.transform='scaleX('+strength+')';
  if(value>.0005)heard++;
  const label=heard>2?'המיקרופון קולט צליל':seconds>1.8?'כמעט אין צליל. נסו להתקרב מעט למיקרופון.':'עוצמת הקול';
  if(levelNote.textContent!==label)levelNote.textContent=label;
 }
 function normal(){hot=false;b.disabled=false;b.innerHTML=icon('mic')+'להקלטה חדשה';b.className='primary'}
 async function end(){
 if(token!==epoch||!hot)return;
 hot=false;level.hidden=true;b.disabled=true;b.textContent='רק רגע…';status('בודקים את ההקלטה במכשיר');
 try{let r=await SpeechPractice.end(short,status);if(token!==epoch)return;
 status('');normal();get('result').innerHTML='<div class="panel" id="response"></div>'+row(btn('replay',icon('sound')+'ההקלטה שלי'))+'<div id="forward"></div>';
 bind('replay',()=>{if(!hot){quiet();SpeechPractice.play(r)}});
 callback(r);
 get('response').scrollIntoView({block:'nearest'});
 }catch(e){if(token!==epoch)return;normal();status(e.message==='silent'?'לא זיהיתי דיבור ברור. נסו להקליט שוב וראו אם הפס זז כשאתם מדברים.':e.message==='short'?'ההקלטה קצרה מדי. לחצו על סיום אחרי המילה האחרונה.':'הייתה תקלה בעיבוד ההקלטה. אפשר לנסות שוב.')} }
 bind('recBtn',async()=>{
 if(hot){end();return}
 b.disabled=true;quiet();get('result').innerHTML='';status('מאשרים שימוש במיקרופון…');
 try{await SpeechPractice.start(limit,end,meter);if(token!==epoch)return;hot=true;b.disabled=false;b.className='red';b.innerHTML=icon('stop')+'סיום הקלטה';strength=heard=0;level.hidden=false;meter(0,0);status('מקליטים עכשיו. לחצו בסיום · עד '+limit+' שניות')}
 catch(e){if(token!==epoch)return;normal();status('המיקרופון לא נפתח. פתחו את הקישור ישירות ב־Safari או ב־Chrome ואשרו גישה למיקרופון. אפשר בינתיים להקשיב לדוגמה ולתרגל בזוג.')}
 })
}
function sayIt(arr,i){
 const v=arr[i],j=words.indexOf(v);
 page('עכשיו תורי לדבר',prog(i+1,arr.length)+art(v,heb[j],'art')+'<div class="word" dir="ltr">'+v+'</div>'+row(playBtn(v,'למילה')+playBtn(v+'Ex','למשפט'))+'<p>הקליטי את המילה או את כל המשפט.</p><p class="en">'+en(voices[v+'Ex'])+'</p><div id="rec"></div>'+row(restart('בחירת מילים')));
 recorder(true,r=>{
 let tokens=r.text.toLowerCase().match(/[a-z]+/g)||[],hit=tokens.includes(v)||(v==='write'&&tokens.includes('right'))||(v==='read'&&tokens.includes('reed'));
 get('response').innerHTML=hit?'שמעתי את המילה '+en(v)+(tokens.length>1?' בתוך משפט. נהדר.':'. עכשיו נסי להגיד אותה במשפט.'):'הזיהוי לא בטוח. השווי את ההקלטה שלך לדוגמה. אפשר לנסות שוב עם כל המשפט.';
 get('response').innerHTML+=row(playBtn(v,'שומעות שוב',.78));sound(hit?'yes':'try');
 get('forward').innerHTML=row(btn('next',i+1===arr.length?'סיימתי את הסבב':'למילה הבאה','primary'));
 bind('next',()=>i+1<arr.length?sayIt(arr,i+1):page('סיימת את הסבב','<p>תרגלת בקול '+arr.length+' מילים. מה תרצי לעשות עכשיו?</p>'+row(restart('לעוד מילים','primary'))))
 });sound('speak')
}
const hints={welcome:['בחרו פסקה משלכם. אפשר להיעזר בדף או להמציא פרטים.','I usually … But right now, I am …'],usually:['מה אתם עושים בדרך כלל אחרי הלימודים?','I usually …'],now:['מה אתם עושים כרגע?','Right now, I am …'],where:['איפה אתם משחקים בדרך כלל?','I usually play …'],what:['מה אתם אוהבים לקרוא?','I like to read …'],draw:['מה אתם אוהבים לצייר?','I like to draw …'],who:['עם מי אתם בדרך כלל מבלים?','I spend time with …'],why:['למה אתם אוהבים את זה?','I like it because …']};
function feedback(r,stage,key){
 const s=r.text.toLowerCase().replace(/’/g,"'"),words=s.match(/[a-z']+/g)||[],habit=/\b(usually|every|always|sometimes|on \w+days)\b/.test(s),now=/\b(now|at the moment|today)\b/.test(s),continuous=/\bi(?: am|'m)\s+(\w+ly\s+)?\w+ing\b/.test(s),linker=words.find(w=>'with without before after until during also only but if when so because'.split(' ').includes(w));
 let good=habit&&now?'ציינת גם הרגל וגם מה קורה עכשיו.':linker?'המילה '+en(linker)+' עוזרת לחבר את הפרטים במשפט.':habit?'ברור מתי הפעולה חוזרת על עצמה.':continuous?'שמעתי משפט על מה שקורה כרגע.':'תודה על ההקלטה. אפשר להקשיב לה שוב כאן.';
 if(!words.length&&r.offline)return ['hear','ההקלטה מוכנה. הזיהוי האוטומטי לא נטען.','אפשר לשמוע את ההקלטה ולהקליד את המשפט באנגלית כדי לקבל משוב.'];
 if(!words.length)return ['hear','ניסיתי פעמיים ועדיין לא זיהיתי מילים ברורות.','אפשר להקשיב להקלטה, לכתוב מה אמרתם או להקליט שוב.'];
 if(/\bi (?:playing|reading|eating|going|writing|watching|drawing|running|doing|listening|singing|working|walking)\b/.test(s)|| (key==='now'&&!continuous&&/\b\w+ing\b/.test(s)))return ['am',good,'בדקו אם שומעים גם את המילה '+en('am')+' לפני הפעולה. הנה דוגמה שאפשר לחקות.'];
 if(!r.edited&&words.length>=8&&(r.maxGap<.18||words.length/r.seconds>3.25))return ['pause',good,'נסו לעצור לרגע בין שני רעיונות, למשל לפני '+en('but')+'.'];
 if((stage===0||stage===3)&&!now&&!continuous)return ['detail',good,'הוסיפו מה קורה כרגע. אפשר להתחיל במילים '+en('Right now, I am …')];
 if((stage===0||stage===3)&&!habit)return ['detail',good,'ספרו גם על הרגל. אפשר להתחיל במילים '+en('I usually …')];
 if(stage===1||stage===2){
 const followup={
 where:[/\b(in|at|on|park|home|school|outside|gym|garden|yard|court|field)\b/,'הפעם שאלתי איפה. נסו להוסיף מקום, למשל '+en('in the park')+'.','הוספת מקום. אפשר לספר גם עם מי.'],
 who:[/\b(with|alone|friends?|brothers?|sisters?|family|parents?|mom|dad|mum|cousins?|classmates?)\b/,'השאלה היא עם מי. אפשר להתחיל כך · '+en('I spend time with …'),'שמעתי עם מי. נסו להוסיף מה אתם עושים יחד.'],
 now:[continuous||now,'נסו לתאר מה קורה ברגע זה. למשל '+en('I am reading a book.'),'מתי עוד אתם עושים את זה? אפשר להוסיף הרגל.'],
 usually:[habit,'אפשר להדגיש את ההרגל בעזרת '+en('I usually …'),'אפשר להוסיף למי ששומע אתכם פרט על המקום.'],
 why:[/\b(because|fun|nice|interesting|happy|relax|exciting)\b/,'נסו להסביר את הסיבה. אפשר להתחיל עם '+en('I like it because …'),'נסו להדגיש בקול את המילה שנותנת את הסיבה.'],
 what:[/\b(read|books?|stories|comics?|magazines?|manga)\b/,'נסו לספר מה אתם קוראים. '+en('I like to read …'),'אפשר להוסיף מתי אתם קוראים.'],
 draw:[/\b(draw|animals?|cats?|dogs?|flowers?|people|faces?)\b/,'נסו לספר מה אתם מציירים. '+en('I like to draw …'),'אפשר להוסיף למי אתם מראים את הציור.']
 }[key];
 if(followup){let [p,t,u]=followup,matched=typeof p==='boolean'?p:p.test(s);return [matched&&stage===1?'good':'detail',good,matched?u:t]}
 }
 if(words.length<3)return ['detail',good,'נסו להוסיף עוד פרט. אפשר להיעזר בפתיח '+en(hints[key][1])];
 if(habit&&now)return ['times',good,'בהקלטה הבאה הדגישו בקול את ההבדל בין '+en('usually')+' לבין '+en('now')+'.'];
 return [stage===1?'good':'detail',good,'נסו להוסיף עוד פרט קטן, כמו איפה או עם מי.']
}
function talk(stage=0,auto=false){
 if(!stage){session=[];follow=[]}
 let key=stage===0?'welcome':stage===3?'model':follow[stage-1]||'usually',hint=hints[stage===3?'welcome':key];
 page(['מדברים עם שרה','שאלה עליי','עוד שאלה','הפסקה שלי שוב'][stage],
 prog(stage+1,4)+(stage===0?art('sing','','art'):'')+
 '<div class="big" dir="ltr" lang="en">'+(stage===3?'My paragraph · Take 2':voices[key])+'</div>'+
 row(playBtn(key,stage===3?'לדוגמה':'להאזנה')+playBtn(key,'לאט',.75))+
 (stage===0?'<p>קראו את הפסקה שכתבתם על עצמכם.</p><details><summary>איך זה נשמע באנגלית?</summary>'+panel(en(voices.model)+row(playBtn('model','לדוגמה')))+'</details>':
 stage===3?'<p>מקליטים שוב את הפסקה מההתחלה. בוחרים שיפור אחד קטן.</p>'+panel(session[0].tip):'<details><summary>תרגום והתחלה לתשובה</summary>'+panel(hint[0]+'<p>'+en(hint[1])+'</p>')+'</details>')+
 '<div id="rec" class="take"></div>'+row(btn('erase','מחיקת ההקלטות והתחלה מחדש','quiet')));
 bind('erase',()=>talk(0));recorder(false,showFeedback);
 function showFeedback(r){
 let [cue,good,tip]=feedback(r,stage,stage===3?'welcome':key);r.tip=tip;session[stage]=r;
 if(stage===0){let t=r.text.toLowerCase();
 let first=/\bplay(ing)?\b/.test(t)?'where':/\bdraw(ing)?\b/.test(t)?'draw':/\bread(ing)?\b/.test(t)?'what':/\b(love|like)\b/.test(t)?'why':/\busually\b/.test(t)?'who':'usually';
 follow=[first,/\bnow\b/.test(t)&&first!=='who'?'who':'now']}
 get('response').innerHTML='<h2>'+(r.edited?'משוב על הטקסט שתיקנתם':'מה שמעתי?')+'</h2>'+(r.text?'<p class="trans" dir="ltr" lang="en">'+esc(r.text)+'</p>':'')+
 '<details id="correction"><summary>'+(r.text?'פספסתי מילה? אפשר לתקן כאן':'כתיבת המשפט שאמרתי')+'</summary>'+
 '<label for="transcript">מה אמרתם באנגלית?</label><textarea dir="ltr" lang="en" id="transcript" rows="3" maxlength="1500" autocomplete="off" spellcheck="false"></textarea>'+
 btn('updateText','משוב על הטקסט','mini')+'<div id="editStatus" role="status"></div></details>'+
 '<div id="coach" aria-live="polite"></div>';
 const ai=SarahCoach.on&&r.text,local='<p><b>'+good+'</b></p><p>'+tip+'</p>'+row((r.text?playBtn(cue,'משוב באנגלית'):'')+playBtn('model','דוגמה לאט',.78));
 if(ai)askSarah(r,stage,key,local);else get('coach').innerHTML=local;
 if(stage===3&&session[0]?.text&&r.text){
 const prev=session[0].text.toLowerCase(),fresh=r.text.toLowerCase();
 const newWord=['usually','now','because','but','after','with','when','if','also','before','without','so'].find(x=>fresh.split(/[^a-z]+/).includes(x)&&!prev.split(/[^a-z]+/).includes(x));
 if(newWord)get('response').innerHTML+=panel('בטקסט השני הופיעה גם המילה '+en(newWord)+'. הקשיבו לשתי ההקלטות ובדקו מה היא מוסיפה.');
 }
 get('transcript').value=r.text;
 bind('updateText',()=>{
  const value=get('transcript').value.trim();
  if(!/[a-z]/i.test(value)){get('editStatus').textContent='הקלידו לפחות מילה אחת באנגלית.';return}
  quiet();r.text=value;r.edited=true;showFeedback(r);
  get('response').scrollIntoView({block:'nearest'});
 });
 if(r.text&&!r.edited&&!ai)sound(cue);
 get('forward').innerHTML=row(btn('next',['לשאלה הראשונה','לשאלה נוספת','להקלטה השנייה','להשוואת ההקלטות'][stage],'primary'));
 bind('next',()=>stage===3?summary():talk(stage+1,true))
 }
 if(auto)sound(key)
}
// The pupil first checks what was heard, then chooses to send the text.
function askSarah(r,stage,key,local){
 get('coach').innerHTML='<p>קראו מה שמעתי. אם זה מה שאמרתם, שלחו לשרה.</p>'+row(btn('askSarah','למשוב של שרה','primary'))+'<p class="note">רק הטקסט נשלח, בלי ההקלטה. אל תכתבו שם מלא, טלפון או כתובת.</p>';
 bind('askSarah',async()=>{
  const box=get('coach'),token=epoch,first=session[0];
  box.innerHTML='<p>שרה קוראת מה שאמרתם…</p>';
  const again=stage===3&&first&&first!==r&&first.text;
  try{
   const out=await SarahCoach.ask({text:r.text,question:stage===1||stage===2?voices[key]:'',before:again?first.text:'',tip:again?(first.tipText||''):''});
   if(token!==epoch||!box.isConnected)return;
   box.innerHTML=SarahCoach.html(out);
   const t=SarahCoach.tip(out);if(t){r.tip=t;r.tipText=out[out.first].hint_he}
  }catch(e){
   if(token!==epoch||!box.isConnected)return;
   box.innerHTML=(e.message==='too_long'?'<p>הטקסט ארוך מדי לשרה. אפשר לקצר אותו ולשלוח שוב.</p>':'<p>שרה לא זמינה כרגע. הנה משוב קצר בינתיים.</p>')+local;
  }
  box.scrollIntoView({block:'nearest'});
 })
}
function summary(){page('מה השתנה?',panel(en(voices.final)+row(playBtn('final','להאזנה')))+row(btn('one',icon('sound')+'פעם ראשונה')+btn('two',icon('sound')+'פעם שנייה'))+
 '<p>בחרו דבר אחד ששמתם לב אליו בהקלטה השנייה.</p>'+row(['קצב הדיבור','הפסקות בין משפטים','הוספתי פרט','אני רוצה לתרגל שוב'].map((s,i)=>btn('opt'+i,s,'mini')).join(''))+'<div id="fb" role="status"></div>'+row(btn('finish','סיום ומחיקת ההקלטות','primary')));
 bind('one',()=>{quiet();SpeechPractice.play(session[0])});bind('two',()=>{quiet();SpeechPractice.play(session[3])});bind('finish',()=>{session=[];follow=[];SpeechPractice.terminate();page('סיימתם את התרגול','<p>ההקלטות נמחקו מהמכשיר.</p>'+row(restart('לתרגול נוסף','primary')))});
 for(let i=0;i<4;i++)bind('opt'+i,()=>{get('fb').innerHTML=['בפעם הבאה נסו להגיד משפט אחד בשני קצבים ולבחור מה נשמע ברור יותר.','אפשר לסמן קו קטן בדף בכל מקום שבו תרצו לעצור.','אפשר להקיף את המילים שעזרו להוסיף את הפרט.',btn('again','מתחילים מחדש')][i];if(i===3)bind('again',()=>talk(0))});sound('final')}
// Each activity has a stable URL. Keep the original QR codes working.
const routes={talk,listen:listening,sounds:()=>soundLab(),sentences:()=>startSentences(),memory,verbs};
const activity=D.body.dataset.activity;
function router(){
 session=[];follow=[];
 if(Object.hasOwn(routes,activity)){routes[activity]();return}
 const old=location.hash.slice(1);
 if(Object.hasOwn(routes,old)){location.replace(old+'/');return}
 home();
}
if(!activity)window.addEventListener('hashchange',router);
D.addEventListener('click',e=>{if(e.target.closest('[data-restart]'))router()});
router();
