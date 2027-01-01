// Reproduce the bundled fallback clips with FFmpeg + libflite, no account or network.
// The short, filtered synthetic speech is original to this project.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { flightRadio, radioCases } from "./flight-radio.js";
import { spokenText } from "./voice-radio.js";
const cases = radioCases;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),"echo-radio-"));
const bank = {};
try {
  for (const [event, context] of cases) {
    const text = spokenText(flightRadio(event,context));
    fs.writeFileSync(path.join(tmp,"line.txt"),text);
    execFileSync("ffmpeg",["-hide_banner","-loglevel","error","-y","-f","lavfi","-i", "flite=textfile="+path.join(tmp,"line.txt")+":voice=rms", "-af","asetrate=15040,aresample=22050,highpass=f=170,lowpass=f=4100,tremolo=f=48:d=0.26,aecho=0.85:0.82:17:0.19,acompressor=threshold=0.09:ratio=2,volume=1.45","-ar","22050","-ac","1","-codec:a","libmp3lame","-b:a","24k",path.join(tmp,"line.mp3")]);
    bank[text] = "data:audio/mpeg;base64,"+fs.readFileSync(path.join(tmp,"line.mp3")).toString("base64");
  }
  fs.writeFileSync("voice-bank.json",JSON.stringify(bank,null,2)+"\n");
  console.log(Object.keys(bank).length+" bundled radio lines");
} finally { fs.rmSync(tmp,{recursive:true,force:true}); }
