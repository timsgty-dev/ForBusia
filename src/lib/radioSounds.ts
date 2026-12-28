import { soundOutput } from "./sfx";

/* The pirate radio, all made in the browser: static, the whistle of tuning and a gnome's mumble. */

export function makeRadioSounds() {
  let kept: { ctx: AudioContext; hiss: GainNode; whistle: OscillatorNode; whistleGain: GainNode; out: GainNode } | null = null;
  const live = () => {
    if (kept) return kept;
    const sound = soundOutput();
    if (!sound) return null;
    const { ctx } = sound;
    const out = ctx.createGain();
    out.connect(sound.out);
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (Math.random() > 0.995 ? 1 : 0.35);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const hiss = ctx.createGain();
    hiss.gain.value = 0;
    source.connect(hiss).connect(out);
    source.start();
    const whistle = ctx.createOscillator();
    const whistleGain = ctx.createGain();
    whistleGain.gain.value = 0;
    whistle.connect(whistleGain).connect(out);
    whistle.start();
    kept = { ctx, hiss, whistle, whistleGain, out };
    return kept;
  };
  /** One syllable of a small stern voice. */
  const note = (at: number, pitch: number, long: number, loud: number, type: OscillatorType) => {
    const s = live();
    if (!s) return;
    const osc = s.ctx.createOscillator();
    const mouth = s.ctx.createBiquadFilter();
    const gain = s.ctx.createGain();
    const start = s.ctx.currentTime + at;
    osc.type = type;
    osc.frequency.setValueAtTime(pitch, start);
    osc.frequency.linearRampToValueAtTime(pitch * 0.85, start + long);
    mouth.type = "bandpass";
    mouth.frequency.value = 500 + Math.random() * 900;
    mouth.Q.value = 2;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(loud, start + 0.02);
    gain.gain.linearRampToValueAtTime(0, start + long);
    osc.connect(mouth).connect(gain).connect(s.out);
    osc.start(start);
    osc.stop(start + long);
  };
  return {
    /** hiss 0…1; whistle: its pitch, 0 is silent. */
    air(hiss: number, whistle = 0) {
      const s = live();
      if (!s) return;
      s.hiss.gain.setTargetAtTime(hiss * 0.22, s.ctx.currentTime, 0.08);
      s.whistleGain.gain.setTargetAtTime(whistle ? 0.035 : 0, s.ctx.currentTime, 0.08);
      if (whistle) s.whistle.frequency.setTargetAtTime(whistle, s.ctx.currentTime, 0.05);
    },
    /** A line of speech; wet 0…1 is how much it quacks. */
    speak(syllables: number, wet = 0, backwards = false) {
      for (let i = 0; i < syllables; i += 1) {
        const pitch = 150 + Math.random() * 90 + wet * (i % 2 ? 420 : -40);
        note(i * 0.13, pitch, backwards ? 0.16 : 0.11, 0.5, wet > 0.3 ? "square" : "sawtooth");
      }
    },
    beep() {
      note(0, 1000, 0.5, 0.25, "square");
    },
    stop() {
      if (!kept) return;
      kept.out.disconnect();
      kept = null;
    },
  };
}
