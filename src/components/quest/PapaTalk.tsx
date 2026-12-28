import { useEffect, useRef, useState } from "react";
import { coup } from "../../config/questCoup";
import { papaTalk, type PapaReply } from "../../config/questPapaTalk";
import { hrefFor } from "../../hooks/useRoute";
import { makeTalkScene, type TalkView } from "../../lib/coupTalk";
import { sfxChime, sfxRustle, sfxTap, sfxTouchWood } from "../../lib/sfx";
import { freshCoup, type CoupState } from "../../storage/questCoup";
import "../../styles/quest-coup.css";

/** Letters a second. */
const SPEED = 34;

type Props = {
  state: CoupState;
  save: (change: Partial<CoupState>) => void;
  /** In the author menu the back arrow closes the show instead of leading to the tasks. */
  onClose?: () => void;
};

export function PapaTalk({ state, save, onClose }: Props) {
  const t = coup.candle;
  const node = papaTalk[state.talk] ? state.talk : "hello";
  const { text, mood, replies } = papaTalk[node];
  const [struck, setStruck] = useState(false);
  const [typed, setTyped] = useState({ node: "", count: 0 });
  const count = typed.node === node ? typed.count : 0;
  const done = count >= text.length;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const view = useRef<Omit<TalkView, "lit" | "since">>({ node, mood, talking: false, ally: state.ally });
  const times = useRef({ struck: -1, node: "", since: 0 });
  view.current = { node, mood, talking: struck && !done, ally: state.ally };

  // the picture lives on its own clock
  useEffect(() => {
    const canvas = canvasRef.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const draw = makeTalkScene();
    let frame = 0;
    const tick = (ms: number) => {
      const now = ms / 1000;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      const at = times.current;
      if (at.node !== view.current.node) Object.assign(at, { node: view.current.node, since: now });
      if (width && height) draw(c, now, width, height, { ...view.current, lit: at.struck < 0 ? -1 : now - at.struck, since: now - at.since });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  // his words come one letter after another, after the match has flared
  useEffect(() => {
    if (!struck || done) return;
    const wait = count === 0 ? (node === "hello" ? 1500 : 500) : 1000 / SPEED;
    const timer = window.setTimeout(() => {
      setTyped({ node, count: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? text.length : count + 1 });
    }, wait);
    return () => window.clearTimeout(timer);
  }, [struck, done, count, node, text]);

  const say = (reply: PapaReply) => {
    if (reply.ally === true) sfxChime();
    else if (reply.ally === false) sfxRustle();
    else if (reply.to === "button") sfxTouchWood();
    else sfxTap();
    save({
      talk: reply.to,
      ...(reply.once ? { asked: [...state.asked, reply.to] } : null),
      ...(reply.ally === undefined ? null : { ally: reply.ally }),
    });
  };

  const questions = state.asked.filter((id) => id !== "ifNo").length;
  const shown = replies.filter((r) => !(r.once && state.asked.includes(r.to)) && questions >= (r.after ?? 0));

  return (
    <div className="pt" role="dialog" aria-label={t.name}>
      <canvas ref={canvasRef} aria-hidden="true" onClick={() => setTyped({ node, count: text.length })} />
      {onClose ? (
        <button type="button" className="pt-back tg-icon-btn" aria-label="Закрыть" onClick={onClose}>✕</button>
      ) : (
        <a className="pt-back" href={hrefFor({ name: "questTasks" })} aria-label="К задачам">←</a>
      )}
      {!struck ? (
        <div className="pt-gate">
          <p>{t.gate}</p>
          <button
            type="button"
            className="pt-reply is-yes"
            onClick={() => {
              sfxRustle();
              times.current.struck = performance.now() / 1000;
              times.current.since = times.current.struck;
              setStruck(true);
            }}
          >
            {t.strike}
          </button>
        </div>
      ) : (
        <div className="pt-panel">
          <p className="pt-says" onClick={() => setTyped({ node, count: text.length })}>
            <b>{t.name}</b>
            {/* the rest of the line holds its place, so the box does not grow as he speaks */}
            {text.slice(0, count)}
            <span aria-hidden="true">{text.slice(count)}</span>
          </p>
          {!done ? (
            <button type="button" className="pt-reply is-go" onClick={() => setTyped({ node, count: text.length })}>
              {t.skip}
            </button>
          ) : shown.length ? (
            shown.map((reply) => (
              <button
                key={reply.text}
                type="button"
                className={`pt-reply${reply.ally === true ? " is-yes" : reply.ally === false ? " is-no" : ""}`}
                onClick={() => say(reply)}
              >
                {reply.text}
              </button>
            ))
          ) : (
            <>
              {state.ally ? (
                <p className="pt-nut">
                  <b>{t.nutName}:</b> {t.nut}
                </p>
              ) : null}
              <button type="button" className="pt-reply is-yes" onClick={() => (onClose ? onClose() : save({ met: true }))}>
                {t.go}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** For the author menu: the same talk from the start, nothing is saved. */
export function PapaTalkShow({ onDone }: { onDone: () => void }) {
  const [state, setState] = useState<CoupState>(freshCoup);
  return <PapaTalk state={state} save={(change) => setState((was) => ({ ...was, ...change }))} onClose={onDone} />;
}
