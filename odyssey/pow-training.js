// Bounded, offline educational verification only. No live jobs, mining or pool traffic.
export function createReplay({onChange=()=>{},makeWorker=()=>{throw Error("Worker unavailable");},setTimer=setTimeout,clearTimer=clearTimeout}={}){
  let state="off",worker=null,timer=null,result=null;
  const snapshot=()=>({state,result});
  const change=()=>onChange(snapshot());
  const cleanup=()=>{if(timer!==null)clearTimer(timer);timer=null;worker?.terminate();worker=null;};
  function stop(){if(state==="armed"||state==="running"){cleanup();state="stopped";change();}}
  function arm(){cleanup();state="armed";result=null;change();}
  function sample(){
    if(state!=="armed")return false;
    state="running";change();
    try{
      const own=worker=makeWorker();
      const settle=(ok,data)=>{
        if(worker!==own||state!=="running")return;
        cleanup();state=ok?"verified":"unavailable";result=ok?data:null;change();
      };
      own.onmessage=({data})=>settle(data?.verified===true&&data?.block==="48700"&&typeof data.digest==="string"&&/^[a-f0-9]{64}$/.test(data.digest),data);
      own.onerror=()=>settle(false);
      timer=setTimer(()=>settle(false),15000);
      own.postMessage("verify");
    }catch{cleanup();state="unavailable";change();}
    return true;
  }
  function reset(){cleanup();state="off";result=null;change();}
  return {arm,sample,stop,snapshot,reset};
}
export const labels={off:"OFF · Explorer",armed:"ARMED · Historical replay",running:"VERIFYING · Offline",verified:"VERIFIED · Historical replay",stopped:"STOPPED · No pool work",unavailable:"UNAVAILABLE · No pool work"};
