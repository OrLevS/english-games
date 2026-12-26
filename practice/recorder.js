// One local Whisper worker; the only network requests load static assets.
const SpeechPractice=(()=>{
let worker=null,request=0,busy=null,rec=null,ctx,lastPlayback;
function cancelInference(reason='cancelled'){
 worker?.terminate();worker=null;
 if(busy){clearTimeout(busy.timer);busy.reject(Error(reason));busy=null;}
}
function infer(samples,short,status){
 return new Promise((resolve,reject)=>{
 if(busy)cancelInference();
 let id=++request,loaded={};
 if(!worker)worker=new Worker('speech-worker.js',{type:'module'});
 busy={resolve,reject,timer:setTimeout(()=>cancelInference('timeout'),95000)};
 worker.onerror=()=>cancelInference('model unavailable');
 worker.onmessage=({data:r})=>{
 if(r.step){loaded[r.step]=r.bytes;status('טוענים את זיהוי הדיבור למכשיר · '+Math.floor(Object.values(loaded).reduce((a,b)=>a+b,0)/1e6)+' MB');return}
 if(r.error){cancelInference('inference failed');return}
 if(r.id===id&&busy){clearTimeout(busy.timer);busy=null;resolve(r.text)}
 if(r.listen)status('מקשיבים להקלטה…');
 };
 worker.postMessage({id,samples,short},[samples.buffer]);
 })
}
function stopPlayback(){try{lastPlayback?.stop()}catch{}lastPlayback=null}
function play(take){
 stopPlayback(); if(!take)return;
 ctx.resume();let node=ctx.createBufferSource();node.buffer=take.buffer;node.connect(ctx.destination);node.start();lastPlayback=node;
}
function release(){if(!rec)return;clearTimeout(rec.timer);rec.stream.getTracks().forEach(t=>t.stop());rec.source.disconnect();rec.node.disconnect();rec.node.onaudioprocess=null;rec=null}
let serial=0;
function reset(){serial++;stopPlayback();release();if(busy)cancelInference()}
async function start(limit,onLimit){
 reset(); const current=serial;
 if(!navigator.mediaDevices?.getUserMedia)throw Error('mic');
 ctx??=new (window.AudioContext||window.webkitAudioContext)();
 ctx.resume().catch(()=>{});
 let stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
 if(current!==serial){stream.getTracks().forEach(t=>t.stop());return}
 try{
 await ctx.resume();if(current!==serial)throw Error('cancelled');
 let source=ctx.createMediaStreamSource(stream),node=ctx.createScriptProcessor(2048,1,1),blocks=[];
 node.onaudioprocess=e=>blocks.push(e.inputBuffer.getChannelData(0).slice());
 source.connect(node);node.connect(ctx.destination);
 rec={stream,source,node,blocks,timer:setTimeout(onLimit,1000*limit)};
 }catch(e){stream.getTracks().forEach(t=>t.stop());throw e}
}
async function end(short,status){
 if(!rec)throw Error('missing');
 let {blocks}=rec;release();
 if(blocks.length<2)throw Error('short');
 const n=blocks.length*2048,buffer=ctx.createBuffer(1,n,ctx.sampleRate),a=buffer.getChannelData(0);
 blocks.forEach((x,i)=>a.set(x,i*2048));blocks.length=0;
 const size=Math.round(n*16000/ctx.sampleRate), s=new Float32Array(size+12800);
 let peak=0;
 for(let i=0;i<size;i++){const v=a[Math.floor(i*ctx.sampleRate/16000)];s[4800+i]=v;peak=Math.max(peak,Math.abs(v))}
 let rms=[];
 for(let k=0;k<size-319;k+=320){let q=0;for(let j=0;j<320;j++)q+=s[k+j+4800]**2;rms.push(Math.sqrt(q/320))}
 const loud=Math.max(...rms),gate=Math.max(.003,Math.min(.027,loud*.09)),on=rms.map(v=>v>gate),first=on.indexOf(true),last=on.lastIndexOf(true);
 if(first<0||on.filter(Boolean).length<4||peak<.009)throw Error('silent');
 let gap=0,maxGap=0;
 for(let i=first;i<last;i++){gap=on[i]?0:gap+1;maxGap=Math.max(gap,maxGap)}
 const take={buffer,seconds:(last-first+1)*.02,maxGap:maxGap*.02,loud,text:''};
 let input=s.slice(first*320,Math.min(s.length,(last+1)*320+12800));
 if(peak<.35)for(let i=0;i<input.length;i++)input[i]*=Math.min(8,.55/peak);
 try{take.text=await infer(input,short,status)}catch(e){if(e.message==='cancelled')throw e;take.offline=true}
 return take;
}
return {start,end,play,reset,stopPlayback,terminate:cancelInference}
})();
