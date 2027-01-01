// Only fictional game telemetry leaves the browser, and only after explicit opt-in.
export const topics = ["mission","academy","status","reaction"];
export const destinations = ["Haven","Amethyst","Caldera","Echo","Frostline","Ember","Emerald Wake"];
export const events = ["ignition","launch","chase","orbit","reversal","returning","resume","collision","pull","dock","hit","repaired","relay","success","cometSuccess","failure","lowTime","reroute","sample","signal","heat"];
const phases = ["launch","outbound","extraction","scanning","returning","repair","docking"];
const bounded = (v,max) => Number.isInteger(v) && v >= 0 && v <= max;
const percent = x => Math.max(0,Math.min(100,Math.round((Number(x)||0)*100)));
export function recordEvent(ship,event) {
  if(!ship || !events.includes(event))return;
  const history=ship.echoHistory??=[];
  if(["collision","pull","dock"].includes(event)&&history.at(-1)?.event===event&&(ship.age??0)-history.at(-1).at<8)return;
  history.push({event,at:ship.age??0});
  if(history.length>4)history.shift();
}
export function snapshot(ship, destination, topic) {
  const mission=ship?.pursuit?"comet":"extraction", cargo=percent(ship?.ore),signals=Math.min(3,Math.max(0,Math.round(ship?.fragments??0)));
  const returning=mission==="comet"?signals===3:cargo===100;
  const phase=destination==="Caldera"?"repair": returning?(ship?.near==="Haven"?"docking":"returning"):
    ship?.scanning?"scanning":ship?.tool?.firing?"extraction":(ship?.age??0)<3?"launch":"outbound";
  return {topic,mission,destination,hull:Math.max(0,Math.min(5,Math.round(ship?.hp??5))),cargo,
    seconds:Math.max(0,Math.min(400,Math.ceil((ship?.limit??330)-(ship?.age??0)))),
    hullMax:ship?.hullMax===3?3:5,signals,heat:percent(ship?.tool?.heat),boost:percent(ship?.fuel??1),
    speed:Math.max(0,Math.min(300,Math.round(ship?.v?.length?.()??0))),phase,
    hazard:!!ship?.warning, recent:(ship?.echoHistory??[]).map(x=>x.event).filter(x=>events.includes(x)).slice(-4)};
}
export function validSnapshot(data) {
  if(!data || typeof data!=="object" || Array.isArray(data))return false;
  const keys=Object.keys(data).sort().join(",");
  const legacy=keys==="cargo,destination,hull,mission,seconds,topic";
  const extended=keys==="boost,cargo,destination,hazard,heat,hull,hullMax,mission,phase,recent,seconds,signals,speed,topic";
  if(!legacy&&!extended)return false;
  if(!topics.includes(data.topic)||!["comet","extraction"].includes(data.mission)||!destinations.includes(data.destination)||
    !bounded(data.hull,5)||!bounded(data.cargo,100)||!bounded(data.seconds,400))return false;
  return legacy?data.topic!=="reaction":
    [3,5].includes(data.hullMax)&&data.hull<=data.hullMax&&bounded(data.signals,3)&&bounded(data.heat,100)&&bounded(data.boost,100)&&
    bounded(data.speed,300)&&phases.includes(data.phase)&&typeof data.hazard==="boolean"&&Array.isArray(data.recent)&&data.recent.length<=4&&data.recent.every(x=>events.includes(x));
}
export function offlineBriefing(data) {
  if(!validSnapshot(data))return "ECHO · Hmm. I've lost our flight data. Try again from the flight deck.";
  const prefix="ECHO · ";
  if(data.topic==="academy")return prefix+(data.mission==="comet"?
    "See that straight tail? A comet's ion tail points away from the Sun. The dust tail curves along its path. Our mystery signals, though? That's science fiction.":
    "Proof of work uses computation to help secure a blockchain. A mining pool share shows contributed work. These crystals are just game resources, not a real mining payout.");
  if(data.hazard)return prefix+"Heads up, debris ahead! Give it some room. We can admire the view later.";
  if(data.hull<=1)return prefix+"Whoa. One hull point left. Let's get to Caldera for repairs. I'd quite like to keep flying with you.";
  if(data.seconds<=30)return prefix+"We're running out of time! Let's focus on a safe return to Haven.";
  if(data.heat>=90)return prefix+"Ooh, the cutter's almost too hot. Let it cool before another burst. Patience, Commander.";
  const signals=data.signals??0, samples=Math.floor(data.cargo/25);
  if(data.phase==="returning"||data.phase==="docking"||data.cargo===100||(data.mission==="comet"&&signals===3))
    return prefix+(data.mission==="comet"?"Three signals, one very strange recording! Time to head home.":"Look at that, four samples! Let's get our precious cargo back to Haven.");
  const last=data.recent?.at(-1);
  if(data.topic==="reaction"||data.topic==="status"){
    if(last==="repaired")return prefix+"Ahh, much better! Hull repaired and boost refilled. Let's try to keep the ship in one piece.";
    if(last==="hit")return prefix+`Oof! Hull is at ${data.hull} out of ${data.hullMax??5}. Let's give those rocks a little more personal space.`;
    if(last==="relay")return prefix+"Nice find! That relay gave us extra time. See? Curiosity pays off.";
    if(last==="sample")return prefix+`Nice! ${samples} of four samples in the hold. We're getting there!`;
    if(last==="signal")return prefix+`We've recovered ${signals} of three signals. Why do I feel like this comet is hiding something?`;
  }
  if(data.topic==="mission"||data.topic==="reaction"){
    if(data.mission==="comet")return prefix+`We've got ${signals} of three signals. Face the next beacon and slow down below fifty-two metres per second, then scan. Curious, isn't it?`;
    return prefix+`${samples===0?"Ooh, let's go treasure hunting!":`We've got ${samples} of four samples.`} Cut the crystals in short bursts, then we'll head back to Haven.`;
  }
  return prefix+`All right, Commander. We're headed for ${data.destination}, with ${data.hull} of ${data.hullMax??5} hull points and ${data.seconds} seconds left. ${data.boost!==undefined&&data.boost<20?"We're low on boost. Let's save what we've got.":"Let's keep it that way, shall we?"}`;
}
export async function requestBriefing(data,{enabled=false,fetcher=globalThis.fetch}={}) {
  const fallback=offlineBriefing(data);
  if(!enabled || !validSnapshot(data))return {text:fallback,source:"offline"};
  try {
    const response=await fetcher("/api/echo",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
    if(!response.ok)return {text:fallback,source:"offline"};
    const result=await response.json();
    if(typeof result.text!=="string"||!result.text.trim()||result.text.length>450)return {text:fallback,source:"offline"};
    return {text:"ECHO · "+result.text.trim(),source:"AI"};
  }catch{return {text:fallback,source:"offline"};}
}
