import { DurableObject } from "cloudflare:workers";
import {handle} from "./handler.js";
import {initBudget,reserveBudget} from "./budget.js";
// The global counter limits the number of provider attempts. A second
// day-scoped HMAC identifier limits repeated requests per edge client.
// Only anonymised counters, never IP addresses or prompts, are persisted.
export class EchoBudget extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    initBudget(ctx.storage.sql);
  }
  reserve(limit,source){
    return reserveBudget(this.ctx.storage,limit,source,new Date().toISOString().slice(0,10));
  }
}
async function sourceHash(request,env){
  // CF-Connecting-IP is set by the Cloudflare edge. Do not accept a custom proxy header.
  const ip=request.headers.get("CF-Connecting-IP");
  if(!ip||!env.ECHO_RATE_SALT||env.ECHO_RATE_SALT.length<24)return null;
  const encoder=new TextEncoder();
  const key=await crypto.subtle.importKey("raw",encoder.encode(env.ECHO_RATE_SALT),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const signature=await crypto.subtle.sign("HMAC",key,encoder.encode(new Date().toISOString().slice(0,10)+"|"+ip));
  return Array.from(new Uint8Array(signature),x=>x.toString(16).padStart(2,"0")).join("");
}
export default {async fetch(request,env){
  if(env.ECHO_ENABLED!=="1")return handle(request,env);
  const source=await sourceHash(request,env);
  return handle(request,env,{source,reserve:(limit,source)=>env.ECHO_BUDGET.getByName("echo-budget").reserve(limit,source)});
}};
