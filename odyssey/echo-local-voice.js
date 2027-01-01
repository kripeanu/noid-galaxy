// Optional hosted neural voice. No remote speech synthesis, no automatic model download.
export class LocalCompanionVoice {
  constructor({makeWorker=()=>new Worker("/echo-voice/worker.js"),timeout=90000}={}) {
    this.makeWorker=makeWorker;this.timeout=timeout;this.next=0;this.pending=new Map();this.ready=false;
  }
  request(type,text,timeout) {
    if(!this.worker){
      this.worker=this.makeWorker();
      this.worker.onmessage=({data})=>{
        const task=this.pending.get(data.id);if(!task)return;
        this.pending.delete(data.id);clearTimeout(task.timer);
        if(data.ok)task.resolve(data.wav);else task.reject(new Error("Local voice unavailable"));
      };
      this.worker.onerror=()=>this.close();
    }
    const id=++this.next;
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{this.pending.delete(id);reject(new Error("Local voice timed out"));this.close();},timeout);
      this.pending.set(id,{resolve,reject,timer});
      this.worker.postMessage({id,type,text});
    });
  }
  async prepare() {
    if(this.ready)return;
    if(!this.preparing)this.preparing=this.request("prepare",undefined,this.timeout).then(()=>{this.ready=true;}).finally(()=>{this.preparing=null;});
    await this.preparing;
  }
  async speak(text) {
    if(!this.ready)throw Error("Voice not prepared");
    const wav=await this.request("speak",text,18000);
    return new Blob([wav],{type:"audio/wav"});
  }
  close() {
    this.worker?.terminate();this.worker=null;this.ready=false;
    for(const task of this.pending.values()){clearTimeout(task.timer);task.reject(new Error("Voice stopped"));}
    this.pending.clear();
  }
}
