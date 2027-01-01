// A single-channel, event-driven ECHO radio. No remote synthesis or API.
export const priorities = {
  launch: 2, orbit: 2, reversal: 5, returning: 3, resume: 2,
  collision: 4, pull: 3, dock: 3, hit: 4, repaired: 2, relay: 2,
  success: 6, failure: 6, lowTime: 3, reroute: 2, test: 6,
};
export function spokenText(caption) {
  return caption.replace(/^ECHO · /, "").replace(/75 m\b/g, "75 metres")
    .replace(/51 m\/s/g, "51 metres per second");
}
export function localEnglishVoice(voices) {
  const english = voices.filter(v => v.localService === true && /^en(?:-|$)/i.test(v.lang));
  return english.find(v => v.default) || english.find(v => /^en-GB$/i.test(v.lang)) || english[0];
}
export class VoiceRadio {
  constructor({ synth, Utterance, player, now = () => performance.now() / 1000, bank = {} }) {
    Object.assign(this, { synth, Utterance, player, now, bank });
    this.enabled = true;
    this.active = null;
    this.last = new Map();
    this.ready = false;
    try { synth?.getVoices(); } catch {}
  }
  arm() { this.ready = true; }
  stop() {
    this.active = null;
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
    const done = () => { if (this.active === token) this.active = null; };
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
    try {
      const voice = this.synth && this.Utterance && localEnglishVoice(this.synth.getVoices());
      if (!voice) { fallback(); return true; }
      const utterance = new this.Utterance(text);
      token.utterance = utterance;
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 1.03;
      utterance.pitch = 0.93;
      utterance.volume = 1;
      utterance.onend = done;
      utterance.onerror = fallback;
      this.synth.speak(utterance);
      return true;
    } catch { fallback(); return true; }
  }
}
