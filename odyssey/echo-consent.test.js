import {test} from "node:test";
import assert from "node:assert/strict";
import {readCompanionConsent,writeCompanionConsent,liveAvailable} from "./echo-consent.js";
test("AI stays local by default, explicit device preference is remembered and can be withdrawn",()=>{
  const map=new Map(),s={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  assert.equal(readCompanionConsent(s),false);
  writeCompanionConsent(s,true);assert.equal(readCompanionConsent(s),true);
  writeCompanionConsent(s,false);assert.equal(readCompanionConsent(s),false);
});
test("pilot opt-in cannot outlive expiry or be enabled on standalone/preview",()=>{
  const origin={protocol:"https:",hostname:"noidgalaxy.app",meta:"enabled",until:"2027-01-02T08:00:00Z",now:Date.parse("2027-01-02T07:59:59Z")};
  assert.equal(liveAvailable(origin),true);
  assert.equal(liveAvailable({...origin,now:Date.parse(origin.until)}),false);
  assert.equal(liveAvailable({...origin,until:null}),false);
  assert.equal(liveAvailable({...origin,hostname:"preview.pages.dev"}),false);
  assert.equal(liveAvailable({...origin,protocol:"file:"}),false);
});
