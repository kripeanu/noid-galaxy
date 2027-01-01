import { DurableObject } from "cloudflare:workers";
import {handle} from "./handler.js";
// The dedicated single budget object deliberately coordinates only this
// small feature's daily cap. Persist reservations before upstream requests.
export class EchoBudget extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, used INTEGER NOT NULL)");
  }
  reserve(limit){
    const day=new Date().toISOString().slice(0,10);
    const rows=this.ctx.storage.sql.exec("INSERT INTO daily(day,used) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET used=used+1 WHERE used < ? RETURNING used",day,limit).toArray();
    return rows.length===1;
  }
}
export default {fetch(request,env){
  return handle(request,env,{reserve:limit=>env.ECHO_BUDGET.getByName("echo-budget").reserve(limit)});
}};
