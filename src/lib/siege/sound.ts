import { soundOutput } from "../sfx";

/* The sounds of the siege, made on the spot. Silent until she has touched the screen. */

function voice(type: OscillatorType, from: number, to: number, volume: number, length: number, delay = 0) {
  const sound = soundOutput();
  if (!sound) return;
  const { ctx, out } = sound;
  const at = ctx.currentTime + delay;
  const source = ctx.createOscillator();
  const gain = ctx.createGain();
  source.type = type;
  source.frequency.setValueAtTime(from, at);
  source.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  source.connect(gain).connect(out);
  source.start(at);
  source.stop(at + length);
}

/** Water: noise through a filter that swells and dies. */
function wash(volume: number, length: number, from: number, to: number, swell: number) {
  const sound = soundOutput();
  if (!sound) return;
  const { ctx, out } = sound;
  const at = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + swell);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(at);
}

/** Two thumps of a heart. */
export function heartbeat(volume = 0.3) {
  voice("sine", 90, 34, volume, 0.22);
  voice("sine", 80, 32, volume * 0.65, 0.22, 0.28);
}

/** It lunges: a low blow and two voices grating against each other. */
export function lunge(volume: number) {
  voice("sine", 90, 30, volume, 1.2);
  voice("sawtooth", 620, 90, volume * 0.22, 0.7);
  voice("sawtooth", 657, 83, volume * 0.22, 0.8);
}

export const splash = () => wash(0.16, 0.5, 2400, 300, 0.04);
export const gurgle = () => [0, 0.16, 0.34].forEach((delay) => voice("sine", 180, 420, 0.1, 0.12, delay));
export function thunder() {
  wash(0.3, 1.8, 900, 60, 0.05);
}
export function greatWave() {
  wash(0.7, 4, 200, 1800, 1.5);
  voice("sine", 60, 28, 0.6, 3.5, 1);
}

/** He screams: high, breaking, twice. */
export function scream() {
  voice("sawtooth", 900, 1500, 0.09, 0.3);
  voice("square", 1350, 700, 0.05, 0.5, 0.24);
}

/** Something is torn off. */
export function rip() {
  wash(0.3, 0.45, 5000, 600, 0.02);
  voice("sawtooth", 300, 50, 0.2, 0.5);
}

/** The lanterns flare up. */
export function flare() {
  [262, 330, 392, 523].forEach((note, i) => voice("sine", note, note * 2, 0.12, 6 - i * 0.6, i * 0.6));
  wash(0.5, 8, 300, 6000, 6);
}

/** The screen breaks like a window. */
export function glass() {
  wash(0.6, 0.5, 9000, 2500, 0.01);
  [2100, 2900, 3700, 4600, 5300].forEach((note, i) => voice("triangle", note, note * 0.7, 0.07, 0.7, i * 0.06));
  voice("sine", 90, 40, 0.3, 0.6);
}

/** A burst of a broken signal. */
export function staticBurst() {
  wash(0.22, 0.16, 6000, 1200, 0.01);
  voice("square", 140 + Math.random() * 900, 60, 0.04, 0.12);
}

export function tick() {
  voice("square", 1400, 1400, 0.025, 0.05);
}
