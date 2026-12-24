import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { dialogTexts, caseTexts } from "../../../config/questDialog";
import { lessons, memo, quiz, school as S, schoolTexts as T } from "../../../config/questSchool";
import { gnomeTexts } from "../../../config/questGnomes";
import { radioTexts } from "../../../config/questRadio";
import { chatSchool } from "../../../lib/chatSchool";
import { sfxOops, sfxTick } from "../../../lib/sfx";
import { Guide, type Course } from "../school/School";
import { Figure, Head } from "./Figure";

/*
 * The lessons of the chat. The desk, the bubbles and the sheets look exactly like the real ones, but the
 * talk is written beforehand and nothing is saved, so she can press anything.
 * Every button here carries data-do; a step waits for one of them, the others are explained.
 */

type Room = "dove" | "crow";
type Line = { key: string; me?: boolean; text: string; clue?: boolean; from?: string; match?: string; card?: boolean };
type Scene = {
  room: Room;
  chats: Record<Room, Line[]>;
  tab: "say" | "clue" | "words" | "news";
  menu: string | null;
  sheet: "dossier" | "forward" | "case" | null;
  words: string[];
  blamed: boolean;
  solved: boolean;
  taken: boolean;
  /** What stands in place of the desk. */
  off: "away" | "hurt" | null;
  wish: boolean;
};

const them = (key: string, text: string, more: Partial<Line> = {}): Line => ({ key, text, ...more });
const mine = (key: string, text: string, more: Partial<Line> = {}): Line => ({ key, text, me: true, ...more });

const hello = them("hello", S.hello);
const confessed = [mine("m-clue", `📎 ${S.clue}`, { clue: true }), them("deny", S.deny), them("slip", S.slip), mine("m-caught", S.caughtAsk), them("oops", S.oops), them("confess", S.confess)];
const matched = [mine("m-fwd", S.confess, { from: S.dove.name, match: S.matchTitle }), them("match", S.match)];

/** Every lesson starts from its own place, so any of them can be taken alone. */
function sceneOf(id: string): Scene {
  const plain: Scene = { room: "dove", chats: { dove: [hello], crow: [] }, tab: "say", menu: null, sheet: null, words: [], blamed: false, solved: false, taken: false, off: null, wish: false };
  switch (id) {
    case "forward":
      return { ...plain, chats: { dove: [hello, ...confessed], crow: [] } };
    case "words":
      return { ...plain, room: "crow", chats: { dove: confessed, crow: matched } };
    case "news":
      return { ...plain, room: "crow", wish: true, chats: { dove: [...confessed, them("hungry", S.hungry)], crow: [...matched, them("news", S.news, { card: true })] } };
    case "case":
      return { ...plain, sheet: "case" };
    case "calm":
      return { ...plain, off: "away" };
    default:
      return plain;
  }
}

const tabNames = { say: "Фразы", clue: "Улика", words: "Слова", news: "Новость" } as const;

/** Crumbs on a napkin. */
const Crumbs = () => (
  <svg className="sc-crumbs" viewBox="0 0 110 84" aria-hidden="true">
    <path d="M8 12L100 6L104 74L12 80Z" fill="#fffdf6" stroke="#d9c49c" strokeWidth="2" />
    <path d="M30 34Q38 24 48 32Q54 42 44 46Q32 46 30 34ZM60 44Q70 36 78 46Q78 58 68 58Q58 54 60 44Z" fill="#d79a4e" stroke="#9c6429" strokeWidth="2" />
    <g fill="#d79a4e"><circle cx="28" cy="60" r="4" /><circle cx="50" cy="62" r="3" /><circle cx="84" cy="30" r="4" /><circle cx="66" cy="24" r="3" /></g>
  </svg>
);

function Practice({ id, onDone }: { id: string; onDone: () => void }) {
  const lesson = lessons.find((l) => l.id === id)!;
  const [at, setAt] = useState(0);
  const [scene, setScene] = useState(() => sceneOf(id));
  const [draft, setDraft] = useState("");
  /** Lines on their way; the step is over when the last one has come. */
  const [coming, setComing] = useState<Line[] | null>(null);
  const [stamp, setStamp] = useState<string | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [slow, setSlow] = useState(false);
  const phone = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const step = lesson.steps[at];
  const wanted = useMemo(() => [step.do ?? []].flat(), [step]);
  const waiting = coming !== null;
  const fits = (key: string, one: string) => key === one || key.startsWith(`${one}:`);
  /** The first of the wanted things is lit; a riddle is lit only after a mistake or a long silence. */
  const lit = (key: string) => (!waiting && wanted[0] && fits(key, wanted[0]) && (!step.blind || misses > 1) ? "" : undefined);
  const act = (key: string) => ({ "data-do": key, "data-lit": lit(key) });

  const next = () => {
    setAlert(null);
    setMisses(0);
    setSlow(false);
    if (at === lesson.steps.length - 1) return onDone();
    setAt(at + 1);
    if (id === "calm" && at === 0) setScene((s) => ({ ...s, off: "hurt" }));
  };

  // she has been looking for long: the way out gets offered by itself
  useEffect(() => {
    if (!step.do || waiting) return;
    const timer = window.setTimeout(() => setSlow(true), 14_000);
    return () => window.clearTimeout(timer);
  }, [step, waiting]);

  /** The next line of the answer comes, or all of them have. */
  const deliver = () => {
    if (!coming) return;
    const [line, ...rest] = coming;
    setScene((s) => ({ ...s, chats: { ...s.chats, [s.room]: [...s.chats[s.room], line] } }));
    if (rest.length) return setComing(rest);
    setComing(null);
    if (line.key === "match") setStamp(dialogTexts.match);
    next();
  };
  useEffect(() => {
    if (!coming) return;
    const timer = window.setTimeout(deliver, 900 + coming[0].text.length * 18);
    return () => window.clearTimeout(timer);
  }, [coming]);

  useEffect(() => {
    if (!stamp) return;
    const timer = window.setTimeout(() => setStamp(null), 2200);
    return () => window.clearTimeout(timer);
  }, [stamp]);

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
    phone.current?.querySelector("[data-lit]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [scene, coming, at, alert]);

  /** Her line goes to the talk, and the answer sets off. */
  const post = (line: Line, answer: Line[], change: Partial<Scene> = {}) => {
    setScene((s) => {
      const room = change.room ?? s.room;
      return { ...s, tab: "say", menu: null, sheet: null, ...change, chats: { ...s.chats, [room]: [...s.chats[room], line] } };
    });
    setAlert(null);
    setComing(answer);
  };

  /** What each button does when its time has come. */
  const run = (key: string) => {
    const [what, arg] = key.split(":");
    const change = (part: Partial<Scene>) => setScene((s) => ({ ...s, ...part }));
    switch (what) {
      case "phrase": {
        const [say, reply] = S.phrases[Number(arg)];
        return post(mine("m-phrase", say), [them("a-phrase", reply)]);
      }
      case "send": {
        const text = draft.trim() || S.sample;
        setDraft("");
        return post(mine("m-own", text), [them("a-own", S.own)]);
      }
      case "dossier":
        change({ sheet: "dossier" });
        break;
      case "close":
        change({ sheet: null });
        break;
      case "tab":
        change({ tab: arg as Scene["tab"], menu: null });
        break;
      case "clue":
        return post(confessed[0], confessed.slice(1, 3));
      case "msg":
        change({ menu: arg });
        break;
      case "catch":
        setStamp(dialogTexts.caught);
        return post(confessed[3], confessed.slice(4));
      case "forward":
        change({ sheet: "forward", menu: null });
        break;
      case "to":
        return post(matched[0], [matched[1]], { room: "crow" });
      case "word": {
        const words = scene.words.includes(arg) ? scene.words.filter((w) => w !== arg) : [...scene.words, arg].slice(-2);
        change({ words });
        // two are enough; in the next step they can still be changed
        if (wanted[0] === "word" && words.length < 2) return;
        if (wanted[0] === "ask") return;
        break;
      }
      case "ask": {
        const [ask, reply] = S.pairs[S.words.filter((w) => scene.words.includes(w)).join("+")];
        return post(mine("m-words", ask), [them("a-words", reply)]);
      }
      case "take":
        change({ taken: true });
        break;
      case "room":
        change({ room: "dove", tab: "say", menu: null });
        break;
      case "news":
        return post(mine("m-news", `📻 ${S.news}`), [them("a-news", S.glad)], { wish: false });
      case "liar":
        change({ blamed: true });
        break;
      case "proof":
        change({ solved: true });
        break;
      case "sorry":
        return post(mine("m-sorry", gnomeTexts.sorryText), [them("a-sorry", S.forgiven)], { off: null });
    }
    next();
  };

  const miss = (key: string) => {
    setMisses((n) => n + 1);
    sfxOops();
    const special = step.miss?.[key];
    const tab = key.startsWith("tab:") && !wanted.includes(key) ? T.otherTab.replace("{tab}", tabNames[key.slice(4) as Scene["tab"]]) : T.notHere;
    setAlert(special ?? (step.do ? `${tab} ${step.point ?? ""}` : `${tab} Нажми «${T.next}» наверху.`));
  };

  const press = (event: MouseEvent) => {
    const el = (event.target as HTMLElement).closest<HTMLElement>("[data-do]");
    if (waiting) {
      event.preventDefault();
      // the same as in a real talk: a tap brings the answer at once
      if (list.current?.contains(event.target as Node)) deliver();
      return;
    }
    if (!el) return;
    event.preventDefault();
    const key = el.dataset.do!;
    if (!wanted.some((one) => fits(key, one))) return miss(key);
    if (key === "send" && !draft.trim()) return miss(key);
    if (key === "ask" && scene.words.length < 2) return miss("");
    sfxTick();
    run(key);
  };

  /** Not found: he presses it himself, and she sees where it was. */
  const help = () => {
    const el = [...(phone.current?.querySelectorAll<HTMLElement>("[data-do]") ?? [])].find((e) => fits(e.dataset.do!, wanted[0]) && e.getAttribute("aria-pressed") !== "true" );
    if (wanted[0] === "ask" && scene.words.length < 2) return setScene((s) => ({ ...s, words: S.words.slice(0, 2) as string[] }));
    if (el) run(el.dataset.do!);
  };

  const { room, tab } = scene;
  const who = S[room];
  const other = S[room === "dove" ? "crow" : "dove"];
  const canCatchHere = (key: string) => id === "clue" && (key === "slip" || key === "deny");
  const head = `${lesson.icon} ${lesson.title}`;

  return (
    <>
      <Guide head={head} text={waiting ? [T.waiting] : wanted[0] === "word" && scene.words.length ? [T.second] : step.say} alert={waiting ? null : alert}>
        {waiting ? null : !step.do ? (
          <button type="button" className="sc-next" onClick={() => { sfxTick(); next(); }}>{T.next}</button>
        ) : misses > 1 || slow ? (
          <button type="button" className="sc-help" onClick={help}>{T.help}</button>
        ) : null}
        <button type="button" className="sc-skip" onClick={onDone}>{T.skip}</button>
      </Guide>

      <div ref={phone} className={`sc-phone${step.do || waiting ? "" : " is-told"}`} style={{ "--c": who.color } as CSSProperties} onClickCapture={press}>
        <header className="cs-stage">
          <span className="cs-window" aria-hidden="true" />
          <span className="cs-lamp" aria-hidden="true" />
          <span className="cs-figure"><Figure who={who} talk={waiting} /></span>
          <span className="cs-table" aria-hidden="true" />
          <button type="button" className="cs-back" aria-label="К чатам" {...act("back")}>←</button>
          <div className="cs-about">
            <h2>{who.name}</h2>
            <span className="tg-hearts" role="img" aria-label="2 из 5 сердечек">
              {[0, 1, 2, 3, 4].map((i) => <span key={i} className={i < 2 ? "is-full" : undefined}>♥</span>)}
            </span>
            <small>{who.status}</small>
            {scene.wish && room === "dove" ? <p className="cs-wish"><b>{radioTexts.wants}</b> {S.wish}</p> : null}
          </div>
          <div className="cs-side">
            <button type="button" {...act("dossier")}>{dialogTexts.dossier}</button>
            {id === "news" && room === "crow" ? (
              <button type="button" className="sc-other" aria-label={`Ещё написал: ${other.name}`} {...act("room")}><Head who={other} size={28} />→</button>
            ) : null}
          </div>
        </header>

        <div className="tg-messages" ref={list}>
          <div className="tg-messages-inner">
            {scene.chats[room].map((m) => (
              <div key={m.key}>
                <div className={`tg-msg is-last ${m.me ? "is-me" : "is-them"}`}>
                  {m.me ? (
                    <div className={`tg-bubble${m.clue ? " has-clue" : ""}`}>
                      {m.from ? <span className="qc-from">{dialogTexts.forwarded}: {m.from}</span> : null}
                      {m.clue ? <Crumbs /> : null}
                      <span className="tg-text">{m.text}</span>
                      {m.match && !waiting ? <span className="qc-match">🧩 {dialogTexts.match}: {m.match}</span> : null}
                    </div>
                  ) : (
                    <>
                      <Head who={who} size={36} />
                      <button type="button" className="tg-bubble" aria-expanded={scene.menu === m.key} {...act(`msg:${m.key}`)}><span className="tg-text">{m.text}</span></button>
                    </>
                  )}
                </div>
                {m.card ? <button type="button" className="qr-take" {...act("take")}>{scene.taken ? radioTexts.taken : radioTexts.take}</button> : null}
                {scene.menu === m.key ? (
                  <div className="qc-menu">
                    <button type="button" {...act("forward")}>{dialogTexts.forward}</button>
                    {canCatchHere(m.key) ? <button type="button" {...act("catch")}>{dialogTexts.catch}</button> : null}
                  </div>
                ) : null}
              </div>
            ))}
            {waiting ? (
              <div className="tg-msg is-them is-last">
                <Head who={who} size={36} />
                <div className="tg-bubble tg-typing" aria-hidden="true"><i /><i /><i /></div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="tg-compose">
          {scene.off ? (
            <p className="tg-note">
              {scene.off === "away" ? S.away : S.offended}
              {scene.off === "hurt" ? <button type="button" {...act("sorry")}>{gnomeTexts.sorry}</button> : null}
            </p>
          ) : (
            <>
              <div className="ct-tabs">
                {(Object.keys(tabNames) as Scene["tab"][]).map((t) => (
                  <button key={t} type="button" aria-expanded={tab === t} {...act(`tab:${t}`)}>{tabNames[t]}</button>
                ))}
              </div>
              <div className="ct-tray" key={tab}>
                {tab === "say" ? (
                  <div className="ct-phrases">
                    {S.phrases.map(([say], i) => <button key={say} type="button" {...act(`phrase:${i}`)}>{say}</button>)}
                  </div>
                ) : null}
                {tab === "clue" ? (
                  <div className="ct-clues">
                    <button type="button" {...act("clue")}><Crumbs /><b>{S.clue}</b></button>
                  </div>
                ) : null}
                {tab === "words" ? (
                  <div className="ct-words">
                    <div className="ct-pair">
                      {[0, 1].map((i) => <span key={i} className={scene.words[i] ? "is-full" : undefined}>{scene.words[i] ?? "слово"}</span>)}
                      <button type="button" className="qc-main" {...act("ask")}>{dialogTexts.ask}</button>
                    </div>
                    <div className="ct-tiles">
                      {S.words.map((w) => <button key={w} type="button" aria-pressed={scene.words.includes(w)} {...act(`word:${w}`)} data-lit={scene.words.includes(w) ? undefined : lit(`word:${w}`)}>{w}</button>)}
                    </div>
                  </div>
                ) : null}
                {tab === "news" ? (
                  scene.taken ? (
                    <ul className="qr-cards">
                      <li><button type="button" {...act("news")}><Head who={S.crow} size={34} /><span>{S.news}</span></button></li>
                    </ul>
                  ) : <p className="qc-empty">{radioTexts.empty}</p>
                ) : null}
              </div>
              <div className="tg-input-row">
                <input
                  value={draft}
                  readOnly={wanted[0] !== "send" || waiting}
                  // the way she finds the line is the lesson: tapping it is never a mistake
                  data-lit={lit("send")}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && draft.trim() && wanted[0] === "send") { e.preventDefault(); run("send"); } }}
                  placeholder="Сообщение"
                  aria-label="Сообщение"
                  enterKeyHint="send"
                  maxLength={200}
                />
                <button type="button" className="tg-send" aria-label="Отправить" data-do="send" data-lit={draft.trim() ? lit("send") : undefined}>➤</button>
              </div>
            </>
          )}
        </div>

        {scene.sheet ? (
          <div className="qc-veil">
            <div className="qc-sheet" role="group" aria-label={scene.sheet === "dossier" ? dialogTexts.dossier : scene.sheet === "case" ? dialogTexts.caseTitle : dialogTexts.forwardTo}>
              <header>
                <strong>{scene.sheet === "dossier" ? dialogTexts.dossier : scene.sheet === "case" ? dialogTexts.caseTitle : dialogTexts.forwardTo}</strong>
                <button type="button" aria-label="Закрыть" {...act("close")}>✕</button>
              </header>
              {scene.sheet === "dossier" ? (
                <div className="qc-dossier">
                  <Figure who={S.dove} />
                  <h2>{S.dove.name}</h2>
                  <dl>
                    <div><dt>Любит</dt><dd>{S.dossier.likes}</dd></div>
                    <div><dt>Не терпит</dt><dd>{S.dossier.hates}</dd></div>
                  </dl>
                  <h3>Что удалось узнать</h3>
                  <ul><li>{S.dossier.found}</li></ul>
                </div>
              ) : null}
              {scene.sheet === "forward" ? (
                <>
                  <blockquote className="qc-quote">{S.confess}</blockquote>
                  <div className="qc-people">
                    {(["janitor", "crow"] as const).map((p) => (
                      <button key={p} type="button" {...act(`to:${p}`)}><Head who={S[p]} size={54} /><b>{S[p].name}</b></button>
                    ))}
                  </div>
                </>
              ) : null}
              {scene.sheet === "case" ? (
                <div className="qc-case">
                  <h2>{S.caseTitle}</h2>
                  {(["dove", "crow", "janitor"] as const).map((p) => (
                    <article key={p}>
                      <Head who={S[p]} size={50} />
                      <div>
                        <b>{S[p].name}</b>
                        <p>«{S.says[p]}»</p>
                        {scene.solved || scene.blamed ? null : <button type="button" {...act(`liar:${p}`)}>{caseTexts.choose}</button>}
                      </div>
                    </article>
                  ))}
                  {scene.blamed && !scene.solved ? (
                    <div className="ct-phrases">
                      <b>{caseTexts.proof.replace("{name}", S.dove.name)}</b>
                      {(["wrong", "right"] as const).map((p) => <button key={p} type="button" {...act(`proof:${p}`)}>{S.proofs[p]}</button>)}
                    </div>
                  ) : null}
                  {scene.solved ? <p className="qc-verdict">Дело раскрыто. {S.solved}</p> : null}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
        {stamp ? <div className="qc-stamp"><b>{stamp}</b></div> : null}
      </div>
    </>
  );
}

export const chatCourse: Course = {
  lessons,
  quiz,
  memo,
  texts: T,
  color: S.dove.color,
  progress: chatSchool,
  Practice,
  mascot: <Figure who={S.dove} talk />,
};
