// Flight-owned, opt-in pool session. No API calls until explicit consent and an active extraction arc.
export const MAX_HASHES=524288, MAX_MS=120000, BATCH=512;
export const validAddress=value=>typeof value==="string"&&/^o1[023456789acdefghjklmnpqrstuvwxyz]{25,500}$/.test(value);
export function createLiveFlight({rpc,worker,canRun=()=>false,now=()=>performance.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),id=()=>crypto.randomUUID().replaceAll("-",""),onChange=()=>{}}){
  let current=null,state="off",summary={hashes:0,candidates:0,submitted:0,accepted:0,rejected:0,pending:false};
  const snapshot=()=>({state,...summary});
  const change=()=>onChange(snapshot());
  function end(next="stopped"){
    const s=current;if(!s)return;
    current=null;s.address="";s.compute?.close();
    if(s.startSent)rpc("stop",s.id).catch(()=>{});
    state=next;change();
  }
  function reset(){end();state="off";summary={hashes:0,candidates:0,submitted:0,accepted:0,rejected:0,pending:false};change();}
  function arm(address){
    if(!validAddress(address))return false;
    reset();current={id:id(),address};state="armed";change();return true;
  }
  const safe=s=>current===s&&canRun()&&now()<s.deadline;
  const guard=s=>{if(!safe(s))throw Error("Stopped");};
  function update(a){
    for(const k of ["submitted","accepted","rejected"]){
      if(!Number.isSafeInteger(a[k])||a[k]<summary[k]||a[k]>3)throw Error("Invalid pool counter");
      summary[k]=a[k];
    }
    if(summary.accepted>1||summary.accepted+summary.rejected>summary.submitted)throw Error("Invalid pool receipt");
    summary.pending=!!a.pending;
    change();
  }
  async function run(s){
    try{
      s.deadline=now()+MAX_MS;guard(s);
      state="checking";change();
      s.compute=worker();await s.compute.call("qualify");guard(s);
      state="connecting";change();
      s.startSent=true;
      let a=await rpc("start",s.id,{address:s.address,route:"auto"});s.address="";
      guard(s);update(a);
      let nextPoll=0;
      while(safe(s)&&summary.hashes<MAX_HASHES){
        if(now()>=nextPoll){
          a=await rpc("poll",s.id);guard(s);update(a);nextPoll=now()+500;
        }
        if(a.done){end(summary.accepted?"accepted":"closed");return;}
        if(!a.job||a.pending||Date.now()>=a.job.expires){await sleep(120);continue;}
        const j=a.job,count=Math.min(BATCH,MAX_HASHES-summary.hashes);
        state="working";change();
        const result=await s.compute.call("batch",{job:j,count});guard(s);
        if(result.count!==count)throw Error("Bad batch receipt");
        summary.hashes+=count;
        if(result.candidate!==null){
          if(!/^[a-f0-9]{32}$/.test(result.candidate)||result.candidate.slice(16)!==j.prefix)throw Error("Bad candidate");
          summary.candidates++;change();
          if(Date.now()<j.expires){
            summary.pending=true;change();
            a=await rpc("submit",s.id,{job:j.id,domain:j.domain,nonce:result.candidate});
            guard(s);update(a);nextPoll=0;
            if(a.done){end(summary.accepted?"accepted":"closed");return;}
          }
        }
        change();await sleep(75);
      }
      if(current===s)end("closed");
    }catch{
      if(current===s)end("unavailable");
    }
  }
  function extraction(){
    if(state==="armed"&&current&&canRun()){void run(current);return true;}
    return false;
  }
  function leaveArc(){if(["checking","connecting","working"].includes(state))end();}
  return {arm,extraction,leaveArc,stop:()=>end(),reset,snapshot};
}
export function createCompute(source){
  const url=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));
  let w;
  try{w=new Worker(url);}finally{URL.revokeObjectURL(url);}
  let serial=0,pending=null,closed=false;
  function close(){
    if(closed)return;closed=true;w.terminate();
    if(pending){clearTimeout(pending.timer);pending.reject(Error("Closed"));pending=null;}
  }
  w.onmessage=({data})=>{
    if(!pending||data.id!==pending.id)return;
    const p=pending;pending=null;clearTimeout(p.timer);
    if(data.ok)p.resolve(data);else p.reject(Error("Worker check failed"));
  };
  w.onerror=close;
  function call(op,fields={}){
    if(closed||pending)return Promise.reject(Error("Unavailable"));
    return new Promise((resolve,reject)=>{
      const id=++serial,timer=setTimeout(close,op==="qualify"?15000:4000);
      pending={id,timer,resolve,reject};w.postMessage({id,op,...fields});
    });
  }
  return {call,close};
}
export function localToken(location,token){
  return location.protocol==="http:"&&location.hostname==="127.0.0.1"&&/^\d+$/.test(location.port)&&/^[a-f0-9]{48}$/.test(token||"")?token:null;
}
export function localRpc(token){
  return async(op,id,fields={})=>{
    const response=await fetch("/session",{method:"POST",headers:{"content-type":"application/json","x-galaxy":token},body:JSON.stringify({op,id,...fields}),keepalive:op==="stop",signal:AbortSignal.timeout(4000)});
    if(!response.ok)throw Error("Local bridge unavailable");
    return response.json();
  };
}
export const liveLabels={off:"Explorer",armed:"LIVE PoW armed",checking:"LIVE · GPU reference check",connecting:"LIVE · connecting to pool",working:"LIVE · bounded GPU work",accepted:"Pool acknowledged 1 share",closed:"Live session ended",stopped:"Live session stopped",unavailable:"Live session unavailable"};
