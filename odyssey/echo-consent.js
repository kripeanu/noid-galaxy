// Explicit, local-device preference for the optional cloud companion.
// The normal local companion does not require any consent or network.
const key="noid-echo-companion-v1";
export function liveAvailable({protocol,hostname,meta,until,now=Date.now()}){
  const expiry=Date.parse(until??"");
  return protocol==="https:"&&hostname==="noidgalaxy.app"&&meta==="enabled"&&Number.isFinite(expiry)&&now<expiry;
}
export function readCompanionConsent(storage){
  try{return storage.getItem(key)==="yes";}catch{return false;}
}
export function writeCompanionConsent(storage,enabled){
  try{if(enabled)storage.setItem(key,"yes");else storage.removeItem(key);}catch{}
}
