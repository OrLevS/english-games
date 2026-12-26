import {pipeline,env} from './asr/transformers.min.js';
env.allowRemoteModels=false;
env.allowLocalModels=true;
env.localModelPath=new URL('./asr/',self.location.href).href;
env.backends.onnx.wasm.wasmPaths=env.localModelPath;
env.backends.onnx.wasm.numThreads=1;
env.useBrowserCache=true;
let model;
self.onmessage=async({data})=>{
 try{
 if(!model) model=await pipeline('automatic-speech-recognition','tiny',{quantized:true,progress_callback(p){if(p.status==='progress')postMessage({step:p.file,bytes:p.loaded})}});
 if(!data.samples){postMessage({ready:true});return}
 postMessage({listen:true});let r=await model(data.samples,{chunk_length_s:26,stride_length_s:3,return_timestamps:false,do_sample:false,max_new_tokens:data.short?15:118});
 postMessage({text:r.text.trim(),id:data.id});
 }catch(e){postMessage({error:String(e),id:data.id})}
};
