// Compatibility wrapper. Buddy synthesis uses Piper locally, not the old flite voice.
import {execFileSync} from "node:child_process";
if(!process.argv[2]){console.error("Usage: node build-voice-bank.mjs /path/to/en_US-ljspeech-medium.onnx");process.exit(2);}
execFileSync("python",[new URL("./build-voice-bank.py",import.meta.url).pathname,process.argv[2]],{stdio:"inherit"});
