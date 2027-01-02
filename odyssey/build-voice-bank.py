"""Render the Buddy voice locally. No paid TTS or online call.
Usage: python -m pip install piper-tts; python -m piper.download_voices en_US-ljspeech-medium
       python build-voice-bank.py /path/to/en_US-ljspeech-medium.onnx
Piper model: rhasspy/piper-voices (MIT), LJSpeech public-domain dataset.
The character treatment matches the user's preferred Buddy sample.
"""
import base64,json,subprocess,sys,tempfile,wave
from pathlib import Path
from piper_tts import PiperVoice,SynthesisConfig

here=Path(__file__).resolve().parent
cases=json.loads(subprocess.check_output(["node","--input-type=module","-e",'''
import {flightRadio,radioCases} from "./flight-radio.js";
import {spokenText} from "./voice-radio.js";
import {snapshot,offlineBriefing} from "./echo-briefing.js";
const lines=radioCases.map(([event,context])=>[event,spokenText(flightRadio(event,context))]);
for(const pursuit of [false,true]){
  const base={hp:5,ore:0,pursuit,fragments:0,age:50,limit:330,tool:{heat:0}};
  for(const topic of ["academy","mission","reaction"]){
    for(const variant of [{},{hp:1},{warning:true},{tool:{heat:.98}},{age:310},{ore:1,fragments:3},{echoHistory:[{event:"repaired"}]},{echoHistory:[{event:"relay"}]},{ore:.25,fragments:1,echoHistory:[{event:pursuit?"signal":"sample"}]},{ore:.5,fragments:2,echoHistory:[{event:pursuit?"signal":"sample"}]},{ore:.75,fragments:2,echoHistory:[{event:pursuit?"signal":"sample"}]}]){
      lines.push(["briefing",spokenText(offlineBriefing(snapshot({...base,...variant},"Amethyst",topic)))]);
    }
  }
}
console.log(JSON.stringify([...new Map(lines.map(([event,text])=>[text,[event,text]])).values()]));
'''],cwd=here,text=True))
voice=PiperVoice.load(Path(sys.argv[1]))
bank=json.loads((here/"voice-bank.json").read_text()) if "--incremental" in sys.argv else {}
# Mild character pitch, light metallic shimmer; urgent lines a little faster.
with tempfile.TemporaryDirectory() as td:
    raw=Path(td)/"raw.wav"; mp3=Path(td)/"clip.mp3"
    for event,text in cases:
        if text in bank: continue
        urgent=event in {"hit","collision","pull","heat","lowTime","failure","reversal"}
        with wave.open(str(raw),"wb") as w:
            voice.synthesize_wav(text,w,SynthesisConfig(length_scale=.86 if urgent else .90,noise_scale=.62,noise_w_scale=.80,sentence_silence=.09))
        fx="asetrate=26901,aresample=24000,atempo=0.86,highpass=f=150,lowpass=f=9300,tremolo=f=38:d=0.13,aecho=0.9:0.88:18:0.14,acompressor=threshold=0.1:ratio=2.5,loudnorm=I=-16:TP=-1.5:LRA=7"
        subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(raw),"-af",fx,"-ar","24000","-ac","1","-codec:a","libmp3lame","-b:a","32k",str(mp3)],check=True)
        bank[text]="data:audio/mpeg;base64,"+base64.b64encode(mp3.read_bytes()).decode()
(here/"voice-bank.json").write_text(json.dumps(bank,ensure_ascii=False,indent=2)+"\n")
print(len(bank),"Buddy clips rendered")
