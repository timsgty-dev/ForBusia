import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { coup } from "../../config/questCoup";
import { gnomeFriends } from "../../config/questGnomes";
import { pirate as t } from "../../config/questPirate";
import { makeRadioSounds } from "../../lib/radioSounds";
import { sfxChime, sfxRustle, sfxTap, sfxTouchWood } from "../../lib/sfx";
import { Go } from "./CafeSteps";
import { StepDots, useStage } from "./StepDots";
import "../../styles/quest-pirate.css";

type Sounds = ReturnType<typeof makeRadioSounds>;
type Stage = "wave" | "voice" | "record" | "tape" | "air";

/** A knob of the receiver: drag it right or up, or use the arrows. */
function Knob({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const last = useRef<[number, number] | null>(null);
  const turn = (by: number) => onChange(Math.max(0, Math.min(100, value + by)));
  return (
    <div
      className="pr-knob"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = [e.clientX, e.clientY];
      }}
      onPointerMove={(e) => {
        if (!last.current) return;
        const [x, y] = last.current;
        last.current = [e.clientX, e.clientY];
        turn((e.clientX - x - (e.clientY - y)) * 0.35);
      }}
      onPointerUp={() => (last.current = null)}
      onPointerCancel={() => (last.current = null)}
      onKeyDown={(e: KeyboardEvent) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (by) {
          e.preventDefault();
          turn(by * 2);
        }
      }}
    >
      <i style={{ rotate: `${value * 2.8 - 140}deg` }} />
      <span>{label}</span>
    </div>
  );
}

const wavePath = (cycles: number, high: number, phase: number) =>
  Array.from({ length: 61 }, (_, i) => `${i ? "L" : "M"}${10 + i * 3} ${40 - Math.sin((i / 60) * cycles * Math.PI * 2 + phase) * high}`).join("");

/** The receiver itself: the green eye closes as the station comes near. */
function Receiver({ wave, voice }: { wave: number; voice: number | null }) {
  const gap = Math.min(1, Math.abs(wave - t.waveAt) / 30) * 80 + 3;
  const eye = (deg: number) => `${50 + Math.sin((deg * Math.PI) / 180) * 17} ${34 - Math.cos((deg * Math.PI) / 180) * 17}`;
  const off = voice === null ? 1 : Math.min(1, Math.abs(voice - t.voiceAt) / 35);
  return (
    <svg className="pr-box" viewBox="0 0 200 190" aria-hidden="true">
      <path d="M6 186V62Q6 4 100 4Q194 4 194 62V186Z" fill="#6b3b1d" />
      <path d="M14 180V64Q14 14 100 14Q186 14 186 64V180Z" fill="#8a4f27" />
      <g transform="translate(50 6)">
        <circle cx="50" cy="34" r="21" fill="#2a1a10" />
        <circle cx="50" cy="34" r="17" fill="#4be08a" />
        <path d={`M50 34L${eye(-gap)}A17 17 0 0 1 ${eye(gap)}Z`} fill="#0f3a22" />
        <circle cx="50" cy="34" r="5" fill="#0f3a22" />
      </g>
      <rect x="26" y="70" width="148" height="34" rx="6" fill="#ffdf9c" />
      {Array.from({ length: 15 }, (_, i) => (
        <path key={i} d={`M${34 + i * 9.5} 88v${i % 2 ? 6 : 10}`} stroke="#6b3b1d" />
      ))}
      <path d={`M${34 + wave * 1.33} 73v28`} stroke="#c4202b" strokeWidth="2.5" />
      <g transform="translate(0 110)">
        <rect x="26" y="4" width="148" height="62" rx="6" fill="#10241a" />
        <g transform="translate(20 3) scale(.8)" fill="none">
          {voice === null ? (
            <path d={wavePath(11, 3 + (1 - Math.min(1, gap / 80)) * 18, wave)} stroke="#4be08a" strokeWidth="2" />
          ) : (
            <>
              <path d={wavePath(3, 20, 0)} stroke="#4be08a" strokeWidth="3" />
              <path d={wavePath(3 + off * 6, 20 - off * 6, off * 4)} stroke="#ff6a5c" strokeWidth="1.6" />
            </>
          )}
        </g>
      </g>
    </svg>
  );
}

const backwards = (text: string) => [...text.toLowerCase()].reverse().join("");
/** The tape in order: two lines, the insert that runs the wrong way, the last line. */
const tape = [t.tape[0], t.tape[1], backwards(t.hidden), t.tape[2]];

/** The reel: turned by a finger, the tape goes both ways. */
function Tape({ sounds, onAir }: { sounds: Sounds; onAir: () => void }) {
  const [at, setAt] = useState(0);
  const [back, setBack] = useState(false);
  const [mute, setMute] = useState(false);
  const angle = useRef<number | null>(null);
  const spoken = useRef("");
  const part = Math.min(3, Math.floor(at * 4));
  const hidden = part === 2;
  const move = (by: number) => {
    const next = Math.max(0, Math.min(0.999, at + by));
    setAt(next);
    setBack(by < 0);
    // every eighth of the tape is heard once as the head passes it
    const key = `${Math.floor(next * 12)}${by < 0}`;
    if (key === spoken.current || mute) return;
    spoken.current = key;
    if (next > 0.93) sounds.beep();
    else sounds.speak(3, Math.floor(next * 4) === 2 && by > 0 ? 0.6 : 0, by < 0);
  };
  const angleOf = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.atan2(e.clientY - box.y - box.height / 2, e.clientX - box.x - box.width / 2);
  };
  const shown = mute ? t.behind[part] : hidden && back ? `«${t.hidden}»` : `«${tape[part]}»`;
  return (
    <>
      <div
        className="pr-reel"
        role="slider"
        tabIndex={0}
        aria-label={t.tapeHint}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(at * 100)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          angle.current = angleOf(e);
        }}
        onPointerMove={(e) => {
          if (angle.current === null) return;
          const now = angleOf(e);
          let by = now - angle.current;
          if (by > Math.PI) by -= Math.PI * 2;
          if (by < -Math.PI) by += Math.PI * 2;
          angle.current = now;
          if (by) move(by / (Math.PI * 2 * 4));
        }}
        onPointerUp={() => (angle.current = null)}
        onPointerCancel={() => (angle.current = null)}
        onKeyDown={(e) => {
          const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
          if (by) {
            e.preventDefault();
            move(by * 0.06);
          }
        }}
      >
        <svg viewBox="-60 -60 120 120" aria-hidden="true">
          <circle r="58" fill="#c9ccd1" />
          <circle r={48 - at * 18} fill="#4a2a16" />
          <g style={{ rotate: `${at * 1440}deg` }}>
            {[0, 120, 240].map((deg) => (
              <path key={deg} d="M-7 -12L-15 -44A46 46 0 0 1 15 -44L7 -12Z" fill="#c9ccd1" transform={`rotate(${deg})`} />
            ))}
            <circle r="13" fill="#c9ccd1" />
            <circle r="5" fill="#2a1a10" />
          </g>
        </svg>
      </div>
      <div className="pr-strip" aria-hidden="true">
        {Array.from({ length: 48 }, (_, i) => (
          <i key={i} className={i >= 24 && i < 36 ? "is-odd" : ""} style={{ height: `${25 + ((i * 37) % 70)}%` }} />
        ))}
        <b style={{ left: `${at * 100}%` }} />
      </div>
      <p className={`pr-says${mute ? " is-behind" : ""}`} aria-live="polite">{shown}</p>
      <p className="cf-note">{t.tapeHint}</p>
      <button type="button" className="pr-lever" aria-pressed={mute} onClick={() => { sfxTouchWood(); setMute(!mute); }}>
        {mute ? t.voiceOn : t.voiceOff}
      </button>
      <Go onClick={onAir}>{t.toAir}</Go>
    </>
  );
}

export function PirateRadio({ answer, habit, onCaught }: { answer: string; habit: (id: string) => string; onCaught: () => void }) {
  const [stage, setStage] = useStage<Stage>("radio", ["wave", "voice", "record", "tape", "air"]);
  const [wave, setWave] = useState(stage === "wave" ? 30 : t.waveAt);
  const [voice, setVoice] = useState(stage === "wave" || stage === "voice" ? 10 : t.voiceAt);
  const [line, setLine] = useState(0);
  const [reply, setReply] = useState<{ who: string; text: string }>();
  const [live, setLive] = useState(false);
  const [sounds] = useState(makeRadioSounds);
  const tuned = Math.abs(wave - t.waveAt) <= 3;
  const clear = Math.abs(voice - t.voiceAt) <= 3;
  const station = t.stations.find((s) => Math.abs(wave - s.at) <= 5);

  useEffect(() => () => sounds.stop(), [sounds]);
  useEffect(() => {
    if (stage === "tape" || stage === "air") sounds.air(0.08);
    if (stage === "record") sounds.air(0.1);
  }, [stage, sounds]);

  // the broadcast goes once, line by line, onto the tape
  useEffect(() => {
    if (stage !== "record") return;
    if (line === 3) sounds.beep();
    else if (line < 3) sounds.speak(12, line === 2 ? 0.6 : 0, line === 2);
    const timer = window.setTimeout(() => (line < tape.length - 1 ? setLine(line + 1) : setStage("tape")), 2600);
    return () => window.clearTimeout(timer);
  }, [stage, line, sounds]);

  // the name is right: he hears it and the air is cut
  useEffect(() => {
    if (!live) return;
    const timer = window.setTimeout(onCaught, 2600);
    return () => window.clearTimeout(timer);
  }, [live, onCaught]);

  const tune = (next: number) => {
    setWave(next);
    const far = Math.min(1, Math.abs(next - t.waveAt) / 25);
    const near = t.stations.some((s) => Math.abs(next - s.at) <= 5);
    sounds.air(near ? 0.25 : 0.2 + far * 0.8, Math.abs(next - t.waveAt) <= 3 ? 0 : 300 + far * 1500);
    if (near || Math.abs(next - t.waveAt) <= 3) if (Math.round(next) % 2 === 0) sounds.speak(2);
  };
  const clean = (next: number) => {
    setVoice(next);
    const off = Math.min(1, Math.abs(next - t.voiceAt) / 35);
    sounds.air(off * 0.3, off > 0.1 ? 200 + off * 500 : 0);
    if (Math.round(next) % 3 === 0) sounds.speak(2, off);
  };
  const name = (id: string) => {
    if (id !== answer) {
      sfxTap();
      sounds.speak(10, 0.15);
      setReply({ who: gnomeFriends.find((g) => g.id === id)!.title, text: t.wrong[id] });
      return;
    }
    sfxChime();
    sounds.air(1, 1900);
    setLive(true);
  };

  if (live) {
    return (
      <div className="pr is-cut">
        <p className="pr-shout" role="status">{t.caughtLive}</p>
      </div>
    );
  }
  return (
    <div className="pr">
      <StepDots at={{ wave: 0, voice: 1, record: 2, tape: 2, air: 3 }[stage]} />
      {stage === "wave" || stage === "voice" ? (
        <>
          <Receiver wave={wave} voice={stage === "voice" ? voice : null} />
          <p className="pr-says" aria-live="polite">
            {stage === "wave"
              ? tuned ? t.near : station ? `${station.name}: ${station.text}` : t.noise
              : clear ? `«${t.tape[0]}»` : t.garbled}
          </p>
          <p className="cf-note">{stage === "wave" ? t.tuneHint : clear ? t.clear : t.voiceHint}</p>
          <div className="pr-knobs">
            <Knob label={t.knobWave} value={wave} onChange={stage === "wave" ? tune : () => {}} />
            <Knob label={t.knobVoice} value={voice} onChange={stage === "voice" ? clean : () => {}} />
          </div>
          {stage === "wave" && tuned ? <Go onClick={() => { sfxChime(); sounds.air(0.3); setStage("voice"); }}>{t.lock}</Go> : null}
          {stage === "voice" && clear ? <Go onClick={() => { sfxRustle(); setStage("record"); }}>{t.record}</Go> : null}
        </>
      ) : null}
      {stage === "record" ? (
        <div className="pr-live">
          <i aria-hidden="true" />
          <p className="cf-note">{t.recording}</p>
          <p className="pr-says" aria-live="polite">«{tape[line]}»</p>
        </div>
      ) : null}
      {stage === "tape" ? <Tape sounds={sounds} onAir={() => { sfxTap(); setStage("air"); }} /> : null}
      {stage === "air" ? (
        <>
          <h3>{t.air}</h3>
          {reply ? <p className="pr-says" role="status"><b>{reply.who}:</b> {reply.text}</p> : null}
          <div className="cp-deck">
            {gnomeFriends.map((g) => (
              <button key={g.id} type="button" onClick={() => name(g.id)}>
                <b>{g.emoji} {g.title}</b>
                <small>{habit(g.id) || coup.orders.unknown}</small>
              </button>
            ))}
          </div>
          <button type="button" className="cf-link" onClick={() => setStage("tape")}>{t.backToTape}</button>
        </>
      ) : null}
    </div>
  );
}
