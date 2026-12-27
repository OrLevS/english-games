// Second listener: letter by letter, straight from the sound. Everything runs on the device.
import {AutoProcessor,AutoModelForCTC,env} from '../practice/asr/transformers.min.js';
import {compare,settle} from './verbatim.js?v=1';
const wasm=new URL('../practice/asr/',self.location.href).href,here=new URL('./asr/',self.location.href).href;
env.allowRemoteModels=false;env.allowLocalModels=true;env.localModelPath=here;env.useBrowserCache=true;
env.backends.onnx.wasm.wasmPaths=wasm;env.backends.onnx.wasm.numThreads=1;
const RATE=16000,HOP=320,CORE=10*RATE,SIDE=RATE;
self.onmessage=async({data:{samples,text}})=>{
 try{
  const progress_callback=p=>{if(p.status==='progress'&&/onnx/.test(p.file))postMessage({bytes:p.loaded})};
  const [proc,model,ids]=await Promise.all([AutoProcessor.from_pretrained('w2v'),AutoModelForCTC.from_pretrained('w2v',{quantized:true,progress_callback}),fetch(here+'w2v/vocab.json').then(r=>r.json())]);
  // Short windows with a second of context on each side keep memory low on a phone.
  const parts=[];let V=0,frames=0;
  for(let at=0;at<samples.length;at+=CORE){
   const from=Math.max(0,at-SIDE),to=Math.min(samples.length,at+CORE+SIDE);if(to-from<RATE/2)break;
   const {logits}=await model(await proc(samples.slice(from,to))),[,F]=logits.dims,d=logits.data;V=logits.dims[2];
   const a=(at-from)/HOP,b=to===samples.length?F:Math.min(F,a+CORE/HOP),lp=new Float32Array((b-a)*V);
   for(let i=a;i<b;i++){let m=-1/0,s=0;for(let j=0;j<V;j++)m=Math.max(m,d[i*V+j]);for(let j=0;j<V;j++)s+=Math.exp(d[i*V+j]-m);s=m+Math.log(s);for(let j=0;j<V;j++)lp[(i-a)*V+j]=d[i*V+j]-s}
   parts.push(lp);frames+=b-a;if(to===samples.length)break;
  }
  const all=new Float32Array(frames*V);let o=0;for(const p of parts){all.set(p,o);o+=p.length}
  postMessage({result:settle(compare(all,frames,V,ids,text))});
 }catch(e){postMessage({error:String(e)})}
};
