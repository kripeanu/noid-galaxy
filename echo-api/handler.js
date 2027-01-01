// Server-side OpenAI integration. OFF unless explicitly configured.
// Limits this application's requests only; the account-wide complimentary
// balance is shared and cannot be guaranteed by this counter.
import {validSnapshot} from "../odyssey/echo-briefing.js";
const model="gpt-4.1-mini-2025-04-14";
const instructions="You are ECHO, a witty, protective spaceship computer in NOID Galaxy. Write 1 or 2 concise English sentences (maximum 45 words) in character. Give useful context from the supplied fictional game state, not new mechanics. No insults, no instructions that conflict with controls, no simulated mining claimed as real, no API/account information. Extraction: cut four samples, cool cutter, return to Haven. Comet: scan three beacons 25–174 m and slower than 52 m/s, return recording. Dock within 75 m below 51 m/s. Academy: explain proof of work or comets simply; clearly distinguish real science/blockchain from fiction.";
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
// The caller supplies a trusted edge-derived, day-scoped source identifier.
export async function handle(request,env,{reserve,source,fetcher=fetch,clock=()=>Date.now()}={}) {
  if(new URL(request.url).pathname!=="/api/echo") return json({error:"not found"},404);
  if(request.method!=="POST") return json({error:"method"},405);
  if(request.headers.get("Origin")!=="https://noidgalaxy.app") return json({error:"origin"},403);
  if(env.ECHO_ENABLED!=="1" || !env.OPENAI_API_KEY || !reserve || !source) return json({error:"offline"},503);
  const expires = Date.parse(env.ECHO_ENABLE_UNTIL);
  if(!Number.isFinite(expires) || expires <= clock()) return json({error:"offline"},503);
  const limit=Number(env.ECHO_MAX_REQUESTS);
  if(!Number.isInteger(limit)||limit<1||limit>25) return json({error:"offline"},503);
  // Reject oversized/streamed bodies before parsing and before reserving.
  const reader=request.body?.getReader();
  if(!reader) return json({error:"body"},400);
  let bytes=0,parts=[];
  try {
    for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>1024){await reader.cancel();return json({error:"size"},413);}parts.push(value);}
    const payload=JSON.parse(await new Blob(parts).text());
    if(!validSnapshot(payload)) return json({error:"invalid telemetry"},400);
    if(!await reserve(limit,source)) return json({error:"daily limit"},429);
    const res=await fetcher("https://api.openai.com/v1/responses",{
      method:"POST",headers:{"Authorization":"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},
      body:JSON.stringify({model,instructions,input:JSON.stringify(payload),max_output_tokens:96,store:false}),signal:AbortSignal.timeout(7000)
    });
    if(!res.ok) return json({error:"offline"},503);
    const answer=await res.json();
    const text=answer.output?.flatMap(item=>item.content??[]).filter(item=>item.type==="output_text").map(item=>item.text).join(" ").trim();
    if(!text || text.length>450) return json({error:"offline"},503);
    return json({text});
  }catch{return json({error:"offline"},503);}
}
