// What was really said? The first recognizer tends to repair a learner's sentence. For each word that learners
// often say differently, compare how well both versions fit the sound (CTC score). Works on the device.
const VOICED='this that these those they them their there then the mother father brother other another weather'.split(' '),
 UNVOICED='think thing things thank thanks three thirty thirteen third thursday throw through bathroom birthday math mouth teeth something everything nothing anything'.split(' ');
const VERBS='play read write listen look eat drink sleep walk run watch sing draw dance swim cook study talk speak sit stand go do make take ride help work learn like love want need live wear wait clean jump train paint call meet buy see'.split(' ');
const DOUBLE=new Set(['run','swim','sit']);
const ing=v=>/(ee|ye|o)$/.test(v)?v+'ing':v.endsWith('e')?v.slice(0,-1)+'ing':DOUBLE.has(v)?v+v.at(-1)+'ing':v+'ing';
const third=v=>v==='go'||v==='do'?v+'es':v==='study'?'studies':/(ch|sh|s|x)$/.test(v)?v+'es':v+'s';
const FORMS=new Map();for(const v of VERBS)for(const f of [v,ing(v),third(v)])FORMS.set(f,[v,ing(v),third(v)]);
for(const v of VERBS){const past=v.endsWith('e')?v+'d':v==='study'?'studied':v+'ed';if(!FORMS.has(past))FORMS.set(past,[v,ing(v),third(v)])}
const BE=new Set(['am','is','are']);
const NUM='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
export function toWords(text){
 return text.replace(/[“”"]/g,' ').replace(/[’]/g,"'").replace(/\b\d+\b/g,n=>NUM[n]??' ').split(/\s+/).map(raw=>({raw,w:raw.toLowerCase().replace(/[^a-z']/g,'')})).filter(x=>x.w.replace(/'/g,''));
}
// Every candidate changes one place: {i, n: words replaced, to, kind}
export function candidates(words){
 const out=[];
 words.forEach(({w},i)=>{
  const next=words[i+1]?.w,add=(to,kind,n=1)=>out.push({i,n,to,kind});
  if(VOICED.includes(w))for(const c of ['d','z'])add(w.replace('th',c),'th');
  if(w==='with')for(const c of ['s','z','d','t','f'])add('wi'+c,'th');
  if(UNVOICED.includes(w))for(const c of ['s','t','f'])add(w.replace('th',c),'th');
  if(FORMS.has(w))for(const f of FORMS.get(w))if(f!==w)add(f,'form');
  if(FORMS.has(w)&&w===FORMS.get(w)[0]&&next==='in')add(ing(FORMS.get(w)[0]),'form',2);
  if(['i','you','we','they','he','she','it'].includes(w)&&BE.has(next))add(w,'be',2);
  const m=w.match(/^(i|you|we|they|he|she|it)'(m|re|s)$/);if(m)add(m[1],'be');
  if((w==='listen'||w==='listening')&&next==='to'){add('listen','to',2);add('listening','to',2)}
 });
 return out;
}
export const apply=(words,c)=>[...words.slice(0,c.i).map(x=>x.w),...(c.to?[c.to]:[]),...words.slice(c.i+c.n).map(x=>x.w)];
const NONE=-1e9,plus=(x,y)=>{if(x<y){const t=x;x=y;y=t}return y<x-30?x:x+Math.log1p(Math.exp(y-x))};
function labels(ids,list){const lab=[ids['|']],at=[];for(const w of list){at.push(lab.length-1);for(const ch of w.toUpperCase())if(ids[ch]!=null)lab.push(ids[ch]);lab.push(ids['|'])}at.push(lab.length-1);return {lab,at}}
// logp: frames × letters, log probabilities. One full CTC pass for the sentence (forward and backward), then each
// candidate only recomputes its own few letters between the two word boundaries around it.
export function compare(logp,frames,V,ids,text){
 const words=toWords(text);if(!words.length||frames<2)return {words,found:[]};
 const B=ids['<pad>'],{lab,at}=labels(ids,words.map(x=>x.w)),L=lab.length*2+1,A=new Float32Array(frames*L).fill(NONE),Z=new Float32Array(frames*L).fill(NONE);
 const em=(t,s)=>logp[t*V+(s&1?lab[s>>1]:B)],hop=s=>(s&1)&&s>1&&lab[s>>1]!==lab[(s>>1)-1];
 // the opening and closing word boundary may be silent
 A[0]=em(0,0);A[1]=em(0,1);A[3]=em(0,3);
 for(let t=1;t<frames;t++)for(let s=0,o=t*L,p=o-L;s<L;s++){let v=A[p+s];if(s)v=plus(v,A[p+s-1]);if(hop(s))v=plus(v,A[p+s-2]);A[o+s]=v+em(t,s)}
 for(let k=1;k<5;k++)Z[(frames-1)*L+L-k]=0;
 for(let t=frames-2;t>=0;t--)for(let s=L-1,o=t*L,n=o+L;s>=0;s--){let v=Z[n+s]+em(t+1,s);if(s+1<L)v=plus(v,Z[n+s+1]+em(t+1,s+1));if(s+2<L&&hop(s+2))v=plus(v,Z[n+s+2]+em(t+1,s+2));Z[o+s]=v}
 let base=NONE;for(let k=1;k<5;k++)base=plus(base,A[(frames-1)*L+L-k]);
 const bar=ids['|'];
 function score(c){
  const mid=[];if(c.to)for(const ch of c.to.toUpperCase())if(ids[ch]!=null)mid.push(ids[ch]);
  const from=at[c.i]*2+1,to=at[c.i+c.n]*2+1,last=c.i+c.n===words.length,seq=[bar,...mid,bar],N=mid.length*2+2; // states: 0 = first boundary … N = next boundary
  let a=new Float64Array(N+1).fill(NONE),b=new Float64Array(N+1),sum=NONE;
  const e=(t,s)=>logp[t*V+(s&1?B:seq[s>>1])];
  a[0]=A[from];if(c.i===0)a[2]=e(0,2);
  for(let t=1;t<frames;t++){
   b[0]=A[t*L+from];
   for(let s=1;s<N;s++){let v=plus(a[s],a[s-1]);if(!(s&1)&&seq[s>>1]!==seq[(s>>1)-1])v=plus(v,a[s-2]);b[s]=v+e(t,s)}
   sum=plus(sum,plus(a[N-1],a[N-2])+e(t,N)+Z[t*L+to]);[a,b]=[b,a];
  }
  return last?plus(sum,plus(a[N-1],a[N-2])):sum;
 }
 return {words,base,found:candidates(words).map(c=>({...c,from:words.slice(c.i,c.i+c.n).map(x=>x.w).join(' '),gain:score(c)-base}))};
}
// Keep only clear differences: better to miss one than to invent a mistake.
export function settle({words,found}){
 const need=c=>c.kind==='th'?(/f/.test(c.to)&&!/f/.test(c.from)?7:c.from==='the'?8:2.5):/ing$/.test(c.to)&&!/ing\b/.test(c.from)?10:6,used=new Set(),kept=[];
 for(const c of found.filter(c=>c.gain>=need(c)).sort((a,b)=>b.gain-a.gain)){
  const span=Array.from({length:c.n},(_,k)=>c.i+k);if(span.some(k=>used.has(k)))continue;
  span.forEach(k=>used.add(k));kept.push(c);
 }
 const shape=(c)=>{const first=words[c.i].raw,end=words[c.i+c.n-1].raw.match(/[^A-Za-z']*$/)[0];return (/^[A-Z]/.test(first)?c.to[0].toUpperCase()+c.to.slice(1):c.to)+end};
 const build=use=>{const o=[];for(let i=0;i<words.length;i++){const c=kept.find(c=>c.i===i&&use(c));if(c){o.push({t:shape(c),th:c.kind==='th'});i+=c.n-1}else o.push({t:words[i].raw})}return o};
 return {text:build(c=>c.kind!=='th').map(x=>x.t).join(' '),shown:build(()=>true),
  sounds:kept.filter(c=>c.kind==='th').sort((a,b)=>a.i-b.i).map(c=>({word:c.from,heard:c.to}))};
}
