import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {initBudget,reserveBudget} from "../echo-api/budget.js";
test("actual SQLite transactions enforce both global and source caps and UTC reset",()=>{
 const db=new DatabaseSync(":memory:");
 const sql={exec:(query,...params)=>({toArray:()=>db.prepare(query).all(...params)})};
 // Cloudflare sql.exec runs immediately, unlike Node prepare; emulate that contract.
 sql.exec=(query,...params)=>{
  const stmt=db.prepare(query);
  if(query.startsWith("SELECT"))return {toArray:()=>stmt.all(...params)};
  stmt.run(...params);return {toArray:()=>[]};
 };
 const storage={sql,transactionSync(fn){db.exec("BEGIN");try{const out=fn();db.exec("COMMIT");return out;}catch(e){db.exec("ROLLBACK");throw e;}}};
 try{
  initBudget(sql);
  const a="a".repeat(64),b="b".repeat(64),c="c".repeat(64),day="2027-01-01";
  for(let i=0;i<3;i++)assert.equal(reserveBudget(storage,4,a,day),true);
  assert.equal(reserveBudget(storage,4,a,day),false);
  assert.equal(reserveBudget(storage,4,b,day),true);
  assert.equal(reserveBudget(storage,4,c,day),false);
  assert.equal(reserveBudget(storage,26,c,day),false);
  assert.equal(reserveBudget(storage,4,"invalid",day),false);
  assert.equal(reserveBudget(storage,4,a,"2027-01-02"),true);
  assert.deepEqual(db.prepare("SELECT day,used FROM daily").all().map(x=>[x.day,x.used]),[["2027-01-02",1]]);
 }finally{db.close();}
});
