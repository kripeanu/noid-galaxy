// Reproduce the bundled fallback clips with FFmpeg + libflite, no account or network.
// The short, filtered synthetic speech is original to this project.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { flightRadio } from "./flight-radio.js";
import { spokenText } from "./voice-radio.js";
const cases = ["orbit","reversal","returning","resume","collision","dock","repaired","relay","success","lowTime","test"].map(event => [event,{}]);
for (const destination of ["Haven","Amethyst","Caldera","Echo"]) {
  cases.push(["launch",{destination}],["reroute",{destination}]);
}
for (const touch of [false,true]) cases.push(["pull",{touch}]);
for (const reason of ["Rock strike","Core impact"])
  for (let hull=0;hull<=4;hull++) cases.push(["hit",{reason,hull}]);
for (const reason of ["Hull breached","Flight time expired","Lost beyond the horizon"]) cases.push(["failure",{reason}]);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),"echo-radio-"));
const bank = {};
try {
  for (const [event, context] of cases) {
    const text = spokenText(flightRadio(event,context));
    fs.writeFileSync(path.join(tmp,"line.txt"),text);
    execFileSync("ffmpeg",["-hide_banner","-loglevel","error","-y","-f","lavfi","-i", "flite=textfile="+path.join(tmp,"line.txt")+":voice=slt", "-af","highpass=f=150,lowpass=f=3400,acompressor=threshold=0.1:ratio=2,volume=1.35","-ar","22050","-ac","1","-codec:a","libmp3lame","-b:a","32k",path.join(tmp,"line.mp3")]);
    bank[text] = "data:audio/mpeg;base64,"+fs.readFileSync(path.join(tmp,"line.mp3")).toString("base64");
  }
  fs.writeFileSync("voice-bank.json",JSON.stringify(bank,null,2)+"\n");
  console.log(Object.keys(bank).length+" bundled radio lines");
} finally { fs.rmSync(tmp,{recursive:true,force:true}); }
