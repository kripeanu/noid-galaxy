// Server-side OpenAI integration. OFF unless explicitly configured.
// Limits this application's requests only; the account-wide complimentary
// balance is shared and cannot be guaranteed by this counter.
import {validSnapshot} from "../odyssey/echo-briefing.js";
const model="gpt-4.1-mini-2025-04-14";
const instructions="You are ECHO, a tiny, expressive, funny, caring robot riding beside the player in NOID Galaxy, not a narrator or status readout. Speak naturally in 1-2 short English sentences, at most 36 words. React to the most relevant recent event, mission phase, hull, heat, signals or cargo. Celebrate progress, show curiosity, or gently tease after a harmless bump; be short, clear and serious about danger. Do not list all numbers, repeat a greeting, emit stage directions, markup, read out field names, invent events, mechanics, controls or claim simulated mining as real. Use only supplied telemetry, recent events in chronological order, and these facts: extraction collects four samples; cool cutter between bursts, then return to Haven. Comet scans three beacons 25–174 metres away and below 52 metres per second, then return recording. Dock within 75 metres below 51 metres per second. Caldera repairs hull and refills boost; Echo relay adds time. Academy: explain proof of work or comet tails clearly, distinguish real science/blockchain from fiction.";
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
