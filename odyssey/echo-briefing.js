// Only fictional game telemetry is allowed to leave the browser; no identity,
// free-text prompts, addresses, wallet data, message history or API keys.
export const topics = ["mission","academy","status"];
export const destinations = ["Haven","Amethyst","Caldera","Echo","Frostline","Ember","Emerald Wake"];
const bounded = (v,max) => Number.isInteger(v) && v >= 0 && v <= max;
export function snapshot(ship, destination, topic) {
  return {topic, mission:ship?.pursuit ? "comet" : "extraction", destination,
    hull:Math.max(0,Math.min(5,Math.round(ship?.hp ?? 5))),
    cargo:Math.max(0,Math.min(100,Math.round((ship?.ore ?? 0)*100))),
    seconds:Math.max(0,Math.min(400,Math.ceil((ship?.limit??330)-(ship?.age??0))))};
}
export function validSnapshot(data) {
  return !!data && typeof data === "object" && Object.keys(data).sort().join(",")==="cargo,destination,hull,mission,seconds,topic" && topics.includes(data.topic) &&
    ["comet","extraction"].includes(data.mission) && destinations.includes(data.destination) &&
    bounded(data.hull,5) && bounded(data.cargo,100) && bounded(data.seconds,400);
}
export function offlineBriefing(data) {
  if (!validSnapshot(data)) return "ECHO · Status unavailable. Please try again on the flight deck.";
  if(data.topic==="academy") return data.mission==="comet" ?
    "ECHO · A comet's ion tail points away from the Sun; its dust tail curves along its path. Our signal chase is fictional." :
    "ECHO · Proof of work uses computation to help secure a blockchain. Pool shares demonstrate contributed work. Our flight extraction is simulated, not a real mining payout.";
  if(data.topic==="mission") return data.mission==="comet" ?
    "ECHO · Recover three signals: face the beacon, slow below 52 m/s, and scan. Then return to Haven. Yes, I also find that timestamp suspicious." :
    "ECHO · Cut four crystal samples, cool your cutter between bursts, then return to Haven. No medals for scorching the cargo hold.";
  return `ECHO · Course: ${data.destination}. Hull: ${data.hull}. Cargo: ${data.cargo}%. Time: ${data.seconds} seconds. ${data.hull<2?"Caldera repairs are strongly recommended.":"My optimism remains statistically defensible."}`;
}
export async function requestBriefing(data,{enabled=false,fetcher=globalThis.fetch}={}) {
  const fallback=offlineBriefing(data);
  if(!enabled || !validSnapshot(data)) return {text:fallback,source:"offline"};
  try {
    const response=await fetcher("/api/echo",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
    if(!response.ok) return {text:fallback,source:"offline"};
    const result=await response.json();
    if(typeof result.text!=="string" || !result.text.trim() || result.text.length>450) return {text:fallback,source:"offline"};
    return {text:"ECHO · "+result.text.trim(),source:"AI"};
  } catch {return {text:fallback,source:"offline"};}
}
