import { useEffect, useRef, useState, type PointerEvent } from "react";
import { questBureau, type Department } from "../../config/questBureau";
import { makeRoom, things, type Room, type Thing } from "../../lib/bureauFinal/room";
import { finalSounds } from "../../lib/bureauFinal/sounds";
import { silenceQuestMusic } from "../../lib/questMusic";
import { sfxChime, sfxCrackle, sfxLampOn, sfxLampOut, sfxRustle, soundOutput } from "../../lib/sfx";
import { Said } from "./BureauEmpty";
import { BureauPaper } from "./BureauSign";
import "../../styles/quest-market.css";
import "../../styles/quest-paper.css";
import "../../styles/quest-bureau-film.css";
import "../../styles/quest-bureau-look.css";

const t = questBureau.ui;
const FONTS = ["400 20px Oswald", "600 20px Oswald", "700 20px Oswald"];
/** The cat purrs from here to there in the sounds of part 1. */
const PURR = [32, 60] as const;

const fit = (canvas: HTMLCanvasElement) => {
  const sharpness = Math.min(window.devicePixelRatio || 1, 2);
  const [w, h] = [Math.round(canvas.clientWidth * sharpness), Math.round(canvas.clientHeight * sharpness)];
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
};

type Props = { empty: NonNullable<Department["empty"]>; onSign: (sign: string) => void; onClose: () => void };

/** After part 1 of the last film: the light has gone out, and she goes over the room with a sparkler. */
export function BureauLookRound({ empty, onSign, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const room = useRef<Room | null>(null);
  const [found, setFound] = useState<Thing[]>([]);
  const [stage, setStage] = useState<"dark" | "talk" | "paper">("dark");
  const last = found[found.length - 1];
  const isAll = found.length === things.length;

  useEffect(() => silenceQuestMusic(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const c = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !c) return;
    const own = (room.current = makeRoom());
    let frame = 0;
    let alive = true;
    let crackleAt = 0;
    let purr: { source: AudioBufferSourceNode; gain: GainNode; ctx: AudioContext } | null = null;
    sfxLampOut();
    void Promise.allSettled(FONTS.map((font) => document.fonts.load(font, "АКТ 365"))).then(() => own.repaint());
    finalSounds[1].prepare().then((buffer) => {
      const sound = soundOutput();
      if (!alive || !sound) return;
      const source = sound.ctx.createBufferSource();
      const gain = sound.ctx.createGain();
      gain.gain.value = 0;
      Object.assign(source, { buffer, loop: true, loopStart: PURR[0], loopEnd: PURR[1] });
      source.connect(gain).connect(sound.out);
      source.start(0, PURR[0]);
      purr = { source, gain, ctx: sound.ctx };
    }, () => null);

    const began = performance.now();
    const tick = () => {
      const now = (performance.now() - began) / 1000;
      fit(canvas);
      const thing = own.step(now);
      if (thing) {
        sfxChime();
        setFound((all) => [...all, thing]);
      }
      if (now > crackleAt && stageNow.current === "dark") {
        crackleAt = now + 2.6;
        sfxCrackle(3);
      }
      purr?.gain.gain.setTargetAtTime(document.hidden ? 0 : 0.06 + 1.1 * own.warmth() ** 2, purr.ctx.currentTime, 0.15);
      own.draw(c, now, canvas.width, canvas.height);
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      purr?.source.stop();
    };
  }, []);

  const stageNow = useRef(stage);
  useEffect(() => {
    stageNow.current = stage;
  }, [stage]);

  const lead = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const k = Math.min(box.width / 360, box.height / 640);
    // a finger must not cover the light
    const over = event.pointerType === "touch" ? 46 : 0;
    room.current?.lead((event.clientX - box.left - (box.width - 360 * k) / 2) / k, 320 + (event.clientY - box.top - box.height / 2) / k - over);
  };

  return (
    <div className="bureau-film pe-screen bl-screen" role="dialog" aria-modal="true" aria-label={t.look.label}>
      <canvas ref={canvasRef} className="pe-film" aria-hidden="true" onPointerDown={lead} onPointerMove={lead} />
      {stage === "dark" ? (
        <>
          <div className="bl-things">
            {things.map((thing) => (
              <button key={thing} type="button" onClick={() => room.current?.leadTo(thing)}>
                {t.look.things[thing]}
              </button>
            ))}
          </div>
          <div className="bl-words" aria-live="polite">
            <Said key={last ?? "start"} lines={last ? empty.looks[last] : empty.dark} />
          </div>
          <div className="bl-foot">
            <p className="bl-count">
              {things.map((thing, i) => (
                <i key={thing} className={i < found.length ? "is-on" : undefined} />
              ))}
              <span>{(isAll ? t.look.all : t.look.count).replace("{n}", String(found.length)).replace("{all}", String(things.length))}</span>
            </p>
            <button
              type="button"
              className={`market-button bl-go${isAll ? "" : " is-quiet"}`}
              onClick={() => {
                sfxLampOn();
                room.current?.lightUp();
                setStage("talk");
              }}
            >
              {t.look.go}
            </button>
          </div>
        </>
      ) : (
        <div className="bl-sheet" key={stage}>
          {stage === "talk" ? (
            <>
              <Said lines={empty.call} />
              <button
                type="button"
                className="market-button bl-go"
                onClick={() => {
                  sfxRustle();
                  setStage("paper");
                }}
              >
                {t.look.act}
              </button>
            </>
          ) : (
            <BureauPaper absent={empty.stamp} paper={empty.paper} signed={false} onSign={onSign} />
          )}
        </div>
      )}
      <button type="button" className="in-close" aria-label={t.look.close} onClick={onClose}>
        ✕
      </button>
    </div>
  );
}

/** The room as it stays: grey, with nobody in it. */
export function BureauHall() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    void Promise.allSettled(FONTS.map((font) => document.fonts.load(font, "АКТ 365"))).then(() => {
      const c = ref.current?.getContext("2d", { alpha: false });
      if (!alive || !ref.current || !c) return;
      fit(ref.current);
      makeRoom().drawAfter(c, ref.current.width, ref.current.height);
    });
    return () => {
      alive = false;
    };
  }, []);
  return <canvas ref={ref} className="bl-after" aria-hidden="true" />;
}
