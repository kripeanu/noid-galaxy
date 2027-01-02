// Concatenated after Galaxy Lab's scalar reference, GPU kernel and GPU helper.
// Only the explicitly built loopback edition includes this worker.
let gpu=null, activeJob=null, prepared=null;
const offsets=new Map();
self.onmessage=async({data:m})=>{
  try{
    if(m.op==="qualify"){
      if(gpu)throw Error("Already qualified");
      gpu=await openGPU();
      if(gpu.soft)throw Error("Software GPU");
      const j=prepare(K.tests[3]),buf=await gpu.batch(j,j.start,1);
      if(!check(j,digest(buf,0)))throw Error("GPU reference mismatch");
      self.postMessage({id:m.id,ok:true});return;
    }
    if(m.op!=="batch"||!gpu)throw Error("Not qualified");
    const j=m.job,key=j.id+"-"+j.domain;
    if(key!==activeJob){
      prepared=prepare(["Pool job",j.raw,"0000000000000000"+j.prefix,""]);
      activeJob=key;
      if(!offsets.has(key)){if(offsets.size>=64)throw Error("Too many job changes");offsets.set(key,0);}
    }
    const offset=offsets.get(key),count=m.count;
    if(!Number.isInteger(count)||count<1||count>512)throw Error("Batch limit");
    const bytes=await gpu.batch(prepared,nonce(prepared,offset),count);
    offsets.set(key,offset+count);
    const threshold=Uint8Array.from(j.target.match(/../g),x=>parseInt(x,16));
    let candidate=null;
    for(let i=0;i<count;i++)if(below(bytes,i,threshold)){
      const n=nonce(prepared,offset+i);
      if(hash(prepared,n)!==digest(bytes,i))throw Error("CPU reference mismatch");
      candidate=hex(n);break;
    }
    self.postMessage({id:m.id,ok:true,count,candidate});
  }catch{self.postMessage({id:m.id,ok:false});}
};
