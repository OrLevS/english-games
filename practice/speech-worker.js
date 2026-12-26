import {pipeline,env} from './asr/transformers.min.js';
env.allowRemoteModels=false;
env.allowLocalModels=true;
env.localModelPath=new URL('./asr/',self.location.href).href;
env.backends.onnx.wasm.wasmPaths=env.localModelPath;
env.backends.onnx.wasm.numThreads=1;
env.useBrowserCache=true;
let model;
function clean(raw){
 const text=raw.replace(/\[[^\]]*\]|\([^)]*\)|<\|[^|]*\|>/g,' ')
  .replace(/\b(?:thanks? (?:you )?for watching|please (?:like and )?subscribe|subtitles by [^.!?]+|amara\.org)\b[.!]*/gi,' ')
  .replace(/\s+/g,' ').replace(/\s+([,.!?])/g,'$1').trim();
 if(!/[a-z]/i.test(text)||/^(?:subscribe|subtitles|music|applause|silence|inaudible)[.!?]*$/i.test(text))return '';
 // Skip repeated decoder loops instead of giving a pupil feedback on invented words.
 return text.replace(/\b([a-z][a-z' ]{0,28}?)(?:[,.!?\s]+\1\b){3,}[,.!?\s]*/gi,' ').trim();
}
function slower(input){
 const out=new Float32Array(Math.ceil(input.length/.94)+5600);
 for(let i=0;i<out.length-5600;i++){
  const at=i*.94,j=Math.floor(at);
  out[i+2400]=input[j]+(at-j)*((input[j+1]??0)-input[j]);
 }
 return out;
}
const count=text=>(text.match(/[a-z]+(?:['’][a-z]+)?/gi)||[]).length;
self.onmessage=async({data:{id,samples,short,active}})=>{
 const send=r=>postMessage({id,...r});
 try{
  if(!model)model=await pipeline('automatic-speech-recognition','tiny',{quantized:true,progress_callback(p){if(p.status==='progress')send({step:p.file,bytes:p.loaded})}});
  const decode=async(input,chunk)=>clean((await model(input,{chunk_length_s:chunk,stride_length_s:chunk===26?3:2,return_timestamps:false,do_sample:false,max_new_tokens:short?24:150})).text);
  send({listen:true});
  let text=await decode(samples,26);
  if(!count(text)||(!short&&active>1.4&&count(text)<active*1.25)){
   send({retry:true});
   // A slightly slower version with different padding and shorter windows gives
   // the recognizer a second chance. Never substitute words from the exercise.
   try{
    const second=await decode(slower(samples),14);
    if(count(second)>count(text)&&count(second)<=Math.max(6,active*7))text=second;
   }catch{} // Preserve the first result if the retry fails.
  }
  send({text});
 }catch(e){send({error:String(e)})}
};
