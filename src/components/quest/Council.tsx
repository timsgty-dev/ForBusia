import { useEffect, useRef, useState, type ReactNode } from "react";
import { coup } from "../../config/questCoup";
import { gnomeFriends } from "../../config/questGnomes";
import { makeCouncilScene, type CouncilLook } from "../../lib/coupCouncilScene";
import { isCouncilTime } from "../../lib/questCoup";
import { sfxChime, sfxRip, sfxRustle, sfxTap, sfxThud } from "../../lib/sfx";
import type { CoupState } from "../../storage/questCoup";
import "../../styles/quest-council.css";
import { preloadStrikeFilm, StrikeFilm } from "./lazyFilms";
import { RynekMap } from "./RynekMap";

const t = coup.council;
/** Those who stayed: the pieces of the board game. The wanted and the two of the stand are not among them. */
const LOYAL: { id: string; title: string; emoji: string; color: string }[] = [
  ...["friend-szczepin", "friend-nadodrze", "friend-grunwald", "friend-swidnickie", "friend-borek", "friend-gajowice", "friend-tarnogaj"]
    .map((id) => gnomeFriends.find((g) => g.id === id))
    .filter((g) => g !== undefined),
  // the banker has no district of his own: he is in the game, so he is here
  { id: "banker", title: "Банкир", emoji: "💼", color: "#a05ea8" },
];

type Save = (change: Partial<CoupState>) => void;

function Scene({ look, title, children }: { look: CouncilLook; title: string; children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const draw = makeCouncilScene();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let from = 0;
    const tick = (now: number) => {
      from ||= now;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      if (width && height) draw(c, still ? 2 : now / 1000, width, height, look, still ? 9 : (now - from) / 1000);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [look]);
  return (
    <div className="os">
      <canvas ref={canvasRef} aria-hidden="true" />
      <p className="os-title">{title}</p>
      <div className="os-panel">{children}</div>
    </div>
  );
}

/** The council is played at a table together: she is warned, then asked once more. */
function Meet({ onYes }: { onYes: () => void }) {
  const [step, setStep] = useState(0);
  if (!step) {
    return (
      <button type="button" className="os-btn" onClick={() => { sfxTap(); setStep(1); }}>
        {t.placed}
      </button>
    );
  }
  return (
    <div className="co-meet" role="alertdialog" aria-label={step === 1 ? t.meet : t.sure}>
      <p key={step}>{step === 1 ? t.meet : t.sure}</p>
      <button type="button" className="os-btn" onClick={() => { sfxTap(); if (step === 1) setStep(2); else onYes(); }}>
        {step === 1 ? t.meetGo : t.yes}
      </button>
      <button type="button" className="co-later" onClick={() => setStep(0)}>
        {t.later}
      </button>
    </div>
  );
}

/** Where everyone stood when the ring closed: four gates and the one behind the back. */
function Stand({ onDone }: { onDone: (stand: string[]) => void }) {
  const [stand, setStand] = useState<string[]>(() => t.posts.map(() => ""));
  const empty = stand.indexOf("");
  const name = (id: string) => LOYAL.find((g) => g.id === id);
  return (
    <div className="co-desk">
      <h2>{t.standTitle}</h2>
      <p>{empty < 0 ? t.standDone : `${t.standAsk} ${t.posts[empty]}?`}</p>
      <RynekMap
        look="evening"
        posts={t.posts}
        pieces={stand.map(name)}
        next={empty}
        onPost={(i) => { sfxTap(); setStand(stand.map((id, at) => (at === i ? "" : id))); }}
      />
      <div className="co-roster">
        {LOYAL.filter((g) => !stand.includes(g.id)).map((g) => (
          <button
            key={g.id}
            type="button"
            disabled={empty < 0}
            style={{ borderColor: g.color }}
            onClick={() => { sfxThud(); setStand(stand.map((id, at) => (at === empty ? g.id : id))); }}
          >
            {g.emoji} {g.title}
          </button>
        ))}
      </div>
      {empty < 0 ? (
        <button type="button" className="os-btn" onClick={() => { sfxChime(); onDone(stand); }}>
          {t.standGo}
        </button>
      ) : null}
    </div>
  );
}

/** From the chosen evening to the placed pieces. */
export function Council({ state, save }: { state: CoupState; save: Save }) {
  const step = state.councilStep ?? 0;
  const day = t.wait[state.councilDay ?? 6];
  if (step < 0 || !isCouncilTime()) {
    return (
      <Scene look="rolled" title={t.title}>
        <p>Совет будет {day}.</p>
        <p className="os-hint">{t.waitNote}</p>
      </Scene>
    );
  }
  if (step === 0) {
    return (
      <Scene look="map" title={t.title}>
        <p>{t.gather}</p>
        <p className="os-hint">{t.gatherNote}</p>
        <button type="button" className="os-btn" onClick={() => { sfxRustle(); save({ councilStep: 1 }); }}>
          {t.away}
        </button>
      </Scene>
    );
  }
  if (step === 1) {
    return (
      <Scene look="away" title={t.awayTitle}>
        <p>{t.awayText}</p>
        <p className="os-hint">{t.awayBack}</p>
        <Meet onYes={() => save({ councilStep: 2 })} />
      </Scene>
    );
  }
  return <Stand onDone={(stand) => save({ stand, placed: true })} />;
}

/** Back to the map: everyone stands where she put them, the coat is inside the ring. One button, the pieces close in, and the film. */
export function Strike({ stand, onEnd }: { stand: string[]; onEnd: () => void }) {
  const [look, setLook] = useState<"night" | "now">("night");
  const [close, setClose] = useState(false);
  useEffect(() => preloadStrikeFilm(), []);
  useEffect(() => {
    if (look !== "now") return;
    const timer = window.setTimeout(() => setClose(true), 1300);
    return () => window.clearTimeout(timer);
  }, [look]);
  if (close) return <StrikeFilm stand={stand} onDone={onEnd} />;
  return (
    <div className="co-desk">
      <h2>{coup.storm.heading}</h2>
      <RynekMap look={look} posts={t.posts} pieces={t.posts.map((_, i) => LOYAL.find((g) => g.id === stand[i]))} />
      {look === "night" ? (
        <>
          <p>{coup.storm.before}</p>
          <button type="button" className="co-now" onClick={() => { sfxThud(); sfxChime(0.3); setLook("now"); }}>
            {coup.storm.now}
          </button>
        </>
      ) : null}
    </div>
  );
}

/** The sheet that waited for the pieces: the seal is broken by her own finger. */
export function BossLetter({ ally, onGo }: { ally: boolean; onGo: () => void }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <Scene look="letter" title={t.letterTitle}>
        <p>{t.sealed}</p>
        <button type="button" className="os-btn" onClick={() => { sfxRip(); setOpen(true); }}>
          {t.open}
        </button>
      </Scene>
    );
  }
  return (
    <div className="co-desk">
      <div className="co-letter">
        <p>{coup.route.text}</p>
      </div>
      <p className="co-nut">Орешек: «{ally ? coup.route.after : coup.route.alone}»</p>
      <button type="button" className="os-btn" onClick={() => { sfxTap(); onGo(); }}>
        {coup.route.go}
      </button>
    </div>
  );
}
