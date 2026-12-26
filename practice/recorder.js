// One local Whisper worker. Only static assets are requested over the network.
const SpeechPractice=(()=>{
let worker=null,request=0,busy=null,rec=null,ctx,lastPlayback,serial=0;
const rate=16000,frame=320;
function cancelInference(reason='cancelled'){
 worker?.terminate();worker=null;
 if(busy){clearTimeout(busy.timer);busy.reject(Error(reason));busy=null}
}
function infer(samples,short,active,status){
 return new Promise((resolve,reject)=>{
  if(busy)cancelInference();
  const id=++request,loaded={};
  if(!worker)worker=new Worker(new URL('speech-worker.js?v=3',document.baseURI),{type:'module'});
  busy={reject,timer:setTimeout(()=>cancelInference('timeout'),95000)};
  worker.onerror=()=>cancelInference('model unavailable');
  worker.onmessage=({data:r})=>{
   if(!busy||id!==r.id)return;
   if(r.step){loaded[r.step]=r.bytes;status('טוענים את זיהוי הדיבור למכשיר · '+Math.floor(Object.values(loaded).reduce((a,b)=>a+b,0)/1e6)+' MB');return}
   if(r.error){cancelInference('inference failed');return}
   if(r.listen){status('מקשיבים להקלטה…');return}
   if(r.retry){status('מנסים לזהות עוד מילים באותה הקלטה…');return}
   clearTimeout(busy.timer);busy=null;resolve(r.text);
  };
  worker.postMessage({id,samples,short,active},[samples.buffer]);
 })
}
function stopPlayback(){try{lastPlayback?.stop()}catch{}lastPlayback=null}
function play(take){
 stopPlayback();if(!take)return;
 ctx.resume();const node=ctx.createBufferSource(),gain=ctx.createGain();
 node.buffer=take.buffer;gain.gain.value=take.playGain;node.connect(gain);gain.connect(ctx.destination);
 node.onended=()=>{node.disconnect();gain.disconnect();if(lastPlayback===node)lastPlayback=null};
 node.start();lastPlayback=node;
}
function release(){
 if(!rec)return;
 clearTimeout(rec.timer);rec.stream.getTracks().forEach(t=>t.stop());
 rec.source.disconnect();rec.node.disconnect();rec.node.onaudioprocess=null;rec=null;
}
function reset(){serial++;stopPlayback();release();if(busy)cancelInference()}
function rms(a,start=0,end=a.length){
 let sum=0;for(let i=start;i<end;i++)sum+=a[i]*a[i];return Math.sqrt(sum/(end-start));
}
async function start(limit,onLimit,onLevel){
 reset();const current=serial;
 if(!navigator.mediaDevices?.getUserMedia)throw Error('mic');
 ctx??=new (window.AudioContext||window.webkitAudioContext)();
 ctx.resume().catch(()=>{});
 const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
 if(current!==serial){stream.getTracks().forEach(t=>t.stop());return}
 try{
  await ctx.resume();if(current!==serial)throw Error('cancelled');
  const source=ctx.createMediaStreamSource(stream),node=ctx.createScriptProcessor(2048,1,1),blocks=[];
  node.onaudioprocess=e=>{
   const a=e.inputBuffer.getChannelData(0).slice();blocks.push(a);
   onLevel?.(rms(a),blocks.length*a.length/ctx.sampleRate);
  };
  source.connect(node);node.connect(ctx.destination);
  rec={stream,source,node,blocks,timer:setTimeout(onLimit,1000*limit)};
 }catch(e){stream.getTracks().forEach(t=>t.stop());throw e}
}
async function resample(buffer){
 const length=Math.ceil(buffer.duration*rate);
 try{
  // The browser resamples with a low-pass filter. Remove DC and low rumble before measuring volume.
  const render=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,length,rate);
  const src=render.createBufferSource(),hp=render.createBiquadFilter();
  hp.type='highpass';hp.frequency.value=75;src.buffer=buffer;
  src.connect(hp);hp.connect(render.destination);src.start();
  return (await render.startRendering()).getChannelData(0);
 }catch{
  const a=buffer.getChannelData(0),out=new Float32Array(length),ratio=buffer.sampleRate/rate;
  for(let i=0;i<length;i++){
   const first=Math.floor(i*ratio),end=Math.min(a.length,Math.max(first+1,Math.floor((i+1)*ratio)));
   for(let j=first;j<end;j++)out[i]+=a[j]/(end-first);
  }
  return out;
 }
}
function prepare(a){
 const levels=[];
 for(let i=0;i+frame<=a.length;i+=frame)levels.push(rms(a,i,i+frame));
 const sorted=levels.filter(v=>v>.000015).sort((x,y)=>x-y);
 if(sorted.length<4)throw Error('silent');
 const low=sorted[Math.floor(.15*sorted.length)],high=sorted[Math.floor(.9*sorted.length)];
 // A brief tap must not set the threshold for a much quieter sentence.
 const gate=Math.max(.00012,Math.min(high*.45,Math.max(low*1.7,high*.055)));
 const on=levels.map(x=>x>=gate),first=on.indexOf(true),last=on.lastIndexOf(true);
 const active=on.filter(Boolean).length;
 if(active<4||high<low*1.18)throw Error('silent');
 let gap=0,maxGap=0;
 for(let i=first;i<last;i++){gap=on[i]?0:gap+1;maxGap=Math.max(gap,maxGap)}
 // Preserve soft consonants around speech. Add silence even when the speaker starts immediately.
 const start=Math.max(0,(first-12)*frame),stop=Math.min(a.length,(last+18)*frame);
 const samples=new Float32Array(stop-start+11200),gain=Math.min(160,Math.max(1,.095/high));
 for(let i=start;i<stop;i++){
  const v=a[i]*gain;
  samples[i-start+4000]=Math.abs(v)<.85?v:Math.sign(v)*(.85+.15*Math.tanh((Math.abs(v)-.85)/.15));
 }
 return {samples,active:active*.02,seconds:(last-first+1)*.02,maxGap:maxGap*.02,gain};
}
async function end(short,status){
 if(!rec)throw Error('missing');
 const {blocks}=rec,current=serial;release();
 if(blocks.length<2)throw Error('short');
 const n=blocks.length*2048,buffer=ctx.createBuffer(1,n,ctx.sampleRate),a=buffer.getChannelData(0);
 blocks.forEach((x,i)=>a.set(x,i*2048));blocks.length=0;
 let peak=0;for(let i=0;i<a.length;i++)peak=Math.max(peak,Math.abs(a[i]));
 const mono=await resample(buffer);
 if(current!==serial)throw Error('cancelled');
 const {samples,active,seconds,maxGap,gain}=prepare(mono);
 const take={buffer,seconds,maxGap,playGain:Math.max(1,Math.min(gain,.86/peak)),text:''};
 try{take.text=await infer(samples,short,active,status)}catch(e){if(e.message==='cancelled')throw e;take.offline=true}
 return take;
}
return {start,end,play,reset,stopPlayback,terminate:cancelInference}
})();
