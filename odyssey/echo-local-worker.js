/* Dedicated worker: synthesis never sends a sentence over the network.
 * The pinned open model and phonemizer/runtime data are downloaded once on
 * explicit user request; inference is CPU WASM, not competing for the game's GPU.
 */
importScripts("./piper.js","./ort.js");
const modelRoot="https://huggingface.co/rhasspy/piper-voices/resolve/8d2c956a41f53fda9e69322732b123196795ab29/en/en_US/ljspeech/medium/";
const modelFile="en_US-ljspeech-medium.onnx";
const assets="https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize";
let session, config, preparing, busy=false;
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");
async function verifiedAsset(file,expected) {
  const url=modelRoot+file;
  const cache=await globalThis.caches?.open("noid-echo-buddy-v1").catch(()=>null);
  let response=await cache?.match(url);
  let buf=response?await response.arrayBuffer():null;
  if(!buf || await hash(buf)!==expected){
    response=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer"});
    if(!response.ok)throw Error("Voice asset unavailable");
    buf=await response.arrayBuffer();
    if(await hash(buf)!==expected)throw Error("Voice asset integrity check failed");
    await cache?.put(url,new Response(buf)).catch(()=>{});
  }
  return buf;
}
async function prepare() {
  if(session)return;
  return preparing??=(async()=>{
    ort.env.wasm.numThreads=1;
    ort.env.wasm.wasmPaths="https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/";
    const [model,metadata]=await Promise.all([
      verifiedAsset(modelFile,"6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22"),
      verifiedAsset(modelFile+".json","141d612cc0a95ed7efc1ca936b845c2364967f2e9217c5dbfcf69fc4d6c65860")
    ]);
    config=JSON.parse(new TextDecoder().decode(metadata));
    session=await ort.InferenceSession.create(model,{executionProviders:["wasm"]});
  })().catch(error=>{preparing=null;throw error;});
}
async function phonemes(text) {
  const lines=[];
  const module=await createPiperPhonemize({
    noInitialRun:true,
    print:line=>{try{const ids=JSON.parse(line).phoneme_ids;if(Array.isArray(ids))lines.push(ids);}catch{}},
    printErr:()=>{},
    locateFile:name=>name.endsWith(".wasm")?assets+".wasm":name.endsWith(".data")?assets+".data":name
  });
  module.callMain(["-l",config.espeak.voice,"--input",JSON.stringify([{text}]),"--espeak_data","/espeak-ng-data"]);
  if(!lines.length)throw Error("Could not phonemize");
  return lines;
}
function buddyWav(chunks) {
  const rate=Math.round(config.audio.sample_rate*1.22), pause=Math.floor(rate*.09);
  const size=chunks.reduce((a,b)=>a+b.length+pause,0);
  const data=new Float32Array(size);let k=0;
  for(const part of chunks){data.set(part,k);k+=part.length+pause;}
  let peak=0;for(let i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));
  const delay=Math.max(1,Math.round(rate*.018)), gain=.82/Math.max(.15,peak);
  const wav=new ArrayBuffer(44+size*2), v=new DataView(wav);
  const str=(off,s)=>{for(let i=0;i<s.length;i++)v.setUint8(off+i,s.charCodeAt(i));};
  str(0,"RIFF");v.setUint32(4,wav.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);
  v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,size*2,true);
  // Light shimmer and a short metallic reflection, without sacrificing clarity.
  for(let i=0;i<size;i++){const value=(data[i]*(.935+.065*Math.cos(2*Math.PI*38*i/rate))+.12*(data[i-delay]||0))*gain;
    v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,value))*32767),true);}
  return wav;
}
self.onmessage=async({data})=>{
  const {id,type,text}=data??{};
  try{
    if(type==="prepare"){await prepare();self.postMessage({id,ok:true});return;}
    if(type!=="speak"||!session||busy||typeof text!=="string"||text.length>450||!text.trim())throw Error("Voice unavailable");
    busy=true;
    try{
      const chunks=[];
      for(const ids of await phonemes(text)){
        const input=new ort.Tensor("int64",BigInt64Array.from(ids,BigInt),[1,ids.length]);
        const input_lengths=new ort.Tensor("int64",BigInt64Array.of(BigInt(ids.length)),[1]);
        const scales=new ort.Tensor("float32",Float32Array.of(.62,1.04,.80),[3]);
        const result=await session.run({input,input_lengths,scales});
        chunks.push(result.output.data);
      }
      const wav=buddyWav(chunks);
      self.postMessage({id,ok:true,wav},[wav]);
    }finally{busy=false;}
  }catch(error){self.postMessage({id,ok:false,error:"Local voice unavailable"});}
};
