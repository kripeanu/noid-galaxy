// A single-channel, event-driven ECHO radio. No remote synthesis or API.
export const priorities = {
  arkDeparture:4, arkArrival:5, arkRegistry:3, arkThermal:3, arkRecorder:4, arkReturn:5, arkSuccess:6, nacreDeparture: 4, nacreArrival: 5, nacreSpectrum: 3, nacreSample: 4, nacreReturn: 5, nacreDock: 5, nacreSuccess: 6, ignition: 2, launch: 3, chase: 3, orbit: 2, reversal: 5, returning: 3, resume: 2,
  collision: 4, pull: 3, dock: 3, hit: 4, repaired: 2, relay: 2,
  success: 6, cometSuccess: 6, failure: 6, lowTime: 3, reroute: 2, test: 6, sample: 2, signal: 3, heat: 4, briefing: 2, ai: 2,
};
export function spokenText(caption) {
  return caption.replace(/^ECHO · /, "").replace(/75 m\b/g, "75 metres")
    .replace(/51 m\/s/g, "51 metres per second");
}
export function localEnglishVoice(voices) {
  const english = voices.filter(v => v.localService === true && /^en(?:-|$)/i.test(v.lang));
  return english.find(v=>/zira|samantha|hazel|female|victoria|karen|moira|tessa|ava|allison|aria|jenny/i.test(v.name??"")) || english.find(v => v.default) || english.find(v => /^en-GB$/i.test(v.lang)) || english[0];
}
export class VoiceRadio {
  constructor({ synth, Utterance, player, now = () => performance.now() / 1000, bank = {}, preferBank = true, dynamic }) {
    Object.assign(this, { synth, Utterance, player, now, bank, preferBank, dynamic });
    this.enabled = true;
    this.active = null;
    this.last = new Map();
    this.ready = false;
    try { synth?.getVoices(); } catch {}
  }
  arm() { this.ready = true; }
  stop() {
    this.active = null;
    if(this.dynamicURL){URL.revokeObjectURL(this.dynamicURL);this.dynamicURL=null;}
    try { this.synth?.cancel(); } catch {}
    try { this.player?.pause(); } catch {}
  }
  reset() { this.stop(); this.last.clear(); }
  setEnabled(enabled) { this.enabled = enabled; if (!enabled) this.stop(); }
  say(event, caption) {
    if (!this.enabled || !this.ready || !caption) return false;
    const now = this.now(), priority = priorities[event] || 1;
    const cooldown = ["collision", "pull", "dock"].includes(event) ? 14 : event === "hit" ? 3 : 1;
    if (now - (this.last.get(event) ?? -Infinity) < cooldown) return false;
    if (this.active && now < this.active.until && priority <= this.active.priority) return false;
    this.stop();
    const text = spokenText(caption);
    const token = { priority, until: now + Math.max(5, text.length / 10 + 2) };
    this.active = token;
    this.last.set(event, now);
    const done = () => { if (this.active === token) {this.active=null;if(this.dynamicURL){URL.revokeObjectURL(this.dynamicURL);this.dynamicURL=null;}} };
    const fallback = () => {
      if (this.active !== token) return;
      const clip = this.bank[text];
      if (!clip || !this.player) return done();
      try {
        this.player.src = clip;
        this.player.onended = done;
        this.player.onerror = done;
        this.player.volume = 0.92;
        Promise.resolve(this.player.play()).catch(done);
      } catch { done(); }
    };
    if (this.preferBank && this.bank[text]) { fallback(); return true; }
    const native = () => { if(this.active!==token)return;
    try {
      const voice = this.synth && this.Utterance && localEnglishVoice(this.synth.getVoices());
      if(!voice){fallback();return;}
      const utterance = new this.Utterance(text);
      token.utterance = utterance;
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 1.02;
      utterance.pitch = 1.18;
      utterance.volume = 1;
      utterance.onend = done;
      utterance.onerror = fallback;
      this.synth.speak(utterance);
    }catch{fallback();}
    };
    if(this.dynamic?.ready && this.player){
      this.dynamic.speak(text).then(blob=>{
        if(this.active!==token)return;
        this.dynamicURL=URL.createObjectURL(blob);
        this.player.src=this.dynamicURL;this.player.onended=done;this.player.onerror=native;
        this.player.volume=.92;return this.player.play();
      }).catch(native);
    }else native();
    return true;
  }
}
