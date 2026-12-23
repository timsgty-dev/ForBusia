import { Fragment, useEffect, useRef, useState } from "react";
import { ChatAvatar } from "../components/quest/ChatAvatar";
import { ChatAway } from "../components/quest/ChatAway";
import { ClipSheet, DossierSheet, ForwardSheet, WordSheet } from "../components/quest/chat/ChatSheets";
import { StaffChat } from "../components/quest/chat/StaffChat";
import { EvidenceFace } from "../components/quest/Evidence";
import { DELETED, dialogTexts, STAFF_ID } from "../config/questDialog";
import {
  caseAsk,
  catchSlip,
  clueReply,
  canCatch,
  forwardReply,
  heardSuspect,
  kindOf,
  openerAnswer,
  openerOf,
  ownReply,
  readContact,
  statusOf,
  wordQuestion,
} from "../lib/questDialog";
import type { WordId } from "../config/questVoices";
import { allClues } from "../lib/questHQ";
import { changeDialog, readDialog } from "../storage/questDialog";
import "../styles/quest-chat.css";
import { GnomeErrandCard } from "../components/quest/GnomeErrandCard";
import { NoteIcon } from "../components/quest/NoteIcon";
import { PupilLessonStart, PupilNotebook } from "../components/quest/PupilChat";
import { preloadTramFilmCode, preloadYadvigaFilmCode, TramFilm, YadvigaFilm } from "../components/quest/lazyFilms";
import { questChatConfig, type ChatContact } from "../config/questChat";
import { gnomeTexts } from "../config/questGnomes";
import { DRIVER_ID } from "../config/questTram";
import { YADVIGA_ID } from "../config/questYadviga";
import { hrefFor, navigate } from "../hooks/useRoute";
import { asAdContact } from "../lib/adContacts";
import { adHearts, adReply, adSuggestions } from "../lib/adTalk";
import { awayUntil, goodbyeTo } from "../lib/chatPause";
import { asGnome, gnomeReply, gnomeSuggestions, openContacts } from "../lib/gnomeChat";
import { finishErrand, wantsErrand } from "../lib/gnomeTrust";
import { sfxRustle } from "../lib/sfx";
import { asPupil, isSulking, pupilReply } from "../lib/questPupils";
import { readPupil, writePupil } from "../storage/questPupils";
import { timReply, timSuggestions } from "../lib/timChat";
import { formatClock, formatDay } from "../lib/chatTime";
import { readGnome, writeGnome } from "../storage/questGnomes";
import { readChat, writeChat, type ChatMessage } from "../storage/questChat";
import { preloadTramFilm } from "../lib/tramFilm/sounds";
import { preloadYadvigaFilm } from "../lib/yadvigaFilm/sounds";

type Props = { id: string };

const MAX_HEARTS = 5;

/** Answers to one new message; an empty list means it is only read. */
function repliesTo(contact: ChatContact, history: ChatMessage[], text: string): string[] {
  const answer = openerAnswer(contact.id, history, text);
  if (answer) return answer;
  if (contact.id === "tim") return timReply(history, text);
  const ad = asAdContact(contact.id);
  if (ad) {
    const { reply, last, known } = adReply(ad.talk, history, text);
    if (last) ad.mark({ given: true });
    const own = known ? null : ownReply(contact.id, text, history);
    return own ? [own] : reply;
  }
  const pupil = asPupil(contact.id);
  if (pupil) {
    // not from the notebook: the words may still mean something to him
    const own = pupil.questions.some((q) => q.ask === text) ? null : ownReply(contact.id, text, history);
    return own ? [own] : pupilReply(pupil, history, text);
  }
  const gnome = asGnome(contact);
  if (gnome) return gnomeReply(gnome, history, text);
  if (contact.replies.length === 0) return [];
  // seed messages are the prologue, they don't use up replies
  const sent = history.filter((m) => m.from === "me" && !m.id.startsWith("seed-")).length;
  const reply =
    contact.replies[contact.suggestions.indexOf(text)] ??
    contact.replies[sent % contact.replies.length];
  return [reply];
}

const isWaiting = (m: ChatMessage) => m.seen === false || Boolean(m.owed?.length);

export function QuestChatScreen({ id }: Props) {
  return id === STAFF_ID ? <StaffChat /> : <Conversation id={id} />;
}

/** One conversation with everything she can do in it. */
function Conversation({ id }: Props) {
  const [contacts] = useState(openContacts);
  const contact = contacts.find((c) => c.id === id) ?? null;
  const [sheet, setSheet] = useState<"clip" | "words" | "dossier" | null>(null);
  /** The message whose buttons are open, and the one being forwarded. */
  const [menu, setMenu] = useState<string | null>(null);
  const [forwarding, setForwarding] = useState<ChatMessage | null>(null);
  const [stamp, setStamp] = useState<{ at: number; text: string } | null>(null);
  const [hinted, setHinted] = useState(() => Boolean(readDialog().hinted));
  const [clues] = useState(allClues);
  const gnome = asGnome(contact);
  const [messages, setMessages] = useState<ChatMessage[]>(() => (contact ? readChat(id) : []));
  // what the screen shows of his trust: it changes only after his answer
  const [progress, setProgress] = useState(() => readGnome(id));
  const pupil = asPupil(contact?.id);
  const [pupilState, setPupilState] = useState(() => readPupil(id));
  /** His screenshot, opened big. */
  const [away, setAway] = useState(() => awayUntil(messages));
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  /** The film that plays before a clue goes to the board: the id of its contact. */
  const [filmFor, setFilmFor] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  useEffect(() => {
    if (readGnome(id).checkIn === "new") writeGnome(id, { checkIn: "read" });
    if (readGnome(id).news) writeGnome(id, { news: false });
    asAdContact(id)?.mark({ read: true });
    readContact(id);
    if (asPupil(id) && readPupil(id).news) writePupil(id, { news: false });
  }, [id]);

  // One step at a time: read the message, then type and send each answer.
  // The steps are saved, so a chat closed early goes on from the same place.
  useEffect(() => {
    if (!contact) return;
    const waiting = messages.find(isWaiting);
    if (!waiting) return;
    const save = (next: ChatMessage[]) => {
      setMessages(next);
      writeChat(contact.id, next);
      if (next.some(isWaiting)) return;
      setProgress(readGnome(contact.id));
      setPupilState(readPupil(contact.id));
      setAway(awayUntil(next));
    };
    const patch = (change: Partial<ChatMessage>) =>
      messages.map((m) => (m === waiting ? { ...m, ...change } : m));

    if (waiting.seen === false) {
      const timer = window.setTimeout(() => save(patch({ seen: true })), 900);
      return () => window.clearTimeout(timer);
    }

    const [text, ...rest] = waiting.owed!;
    const typingTimer = window.setTimeout(() => setTyping(true), 500);
    const replyTimer = window.setTimeout(
      () => {
        const at = Date.now();
        setTyping(false);
        const answer: ChatMessage = { id: `t-${at}`, from: "them", text, at };
        if (waiting.leaving && rest.length === 0) answer.bye = true;
        if (waiting.match && rest.length === 0) setStamp({ at, text: dialogTexts.match });
        save([...patch({ owed: rest }), answer]);
      },
      500 + Math.min(Math.max(text.length * 45, 800), 2600),
    );
    return () => {
      window.clearTimeout(typingTimer);
      window.clearTimeout(replyTimer);
      setTyping(false);
    };
  }, [contact, messages]);

  useEffect(() => {
    if (id === DRIVER_ID) {
      preloadTramFilm();
      preloadTramFilmCode();
    }
    if (id === YADVIGA_ID) {
      preloadYadvigaFilm();
      preloadYadvigaFilmCode();
    }
  }, [id]);

  if (!contact) {
    return (
      <section className="quest-page">
        <p className="tg-empty">
          Такого чата нет. <a href={hrefFor({ name: "questChats" })}>К чатам</a>
        </p>
      </section>
    );
  }

  /** A message of hers with the answers that are on their way. */
  const post = (mine: Partial<ChatMessage> & { text: string }, reply: string[]) => {
    const at = Date.now();
    const next: ChatMessage[] = [...messages, { id: `m-${at}`, from: "me", at, seen: false, owed: reply, ...mine }];
    setMessages(next);
    writeChat(contact.id, next);
  };

  const showClue = (clueId: string) => {
    const clue = clues.find((c) => c.id === clueId);
    setSheet(null);
    if (!clue) return;
    post({ text: `📎 ${clue.title}`, clue: clue.id, check: `${contact.id}|${clue.id}` }, clueReply(contact.id, clue, messages));
  };

  const askWords = (a: WordId, b: WordId) => {
    const { ask, reply } = wordQuestion(contact.id, a, b, messages);
    setSheet(null);
    post({ text: ask }, reply);
  };

  /** The clue his answer at this place was about. */
  const checkOf = (index: number) => [...messages.slice(0, index)].reverse().find((m) => m.from === "me")?.check;

  const tryCatch = (check: string, line: string) => {
    setMenu(null);
    const found = catchSlip(check, line);
    if (!found) return;
    if (found.ask) {
      setStamp({ at: Date.now(), text: dialogTexts.caught });
      post({ text: found.ask }, found.reply);
      return;
    }
    const at = Date.now();
    const next: ChatMessage[] = [...messages, ...found.reply.map((text, i): ChatMessage => ({ id: `x-${at}-${i}`, from: "them", text, at }))];
    setMessages(next);
    writeChat(contact.id, next);
  };

  const forwardTo = (target: ChatContact) => {
    if (!forwarding) return;
    const at = Date.now();
    const history = readChat(target.id);
    const { reply, match } = forwardReply(contact.id, contact.name, target.id, forwarding.text, history);
    writeChat(target.id, [
      ...history,
      { id: `f-${at}`, from: "me", at, seen: false, forwarded: contact.name, text: forwarding.text, owed: reply, match },
    ]);
    setForwarding(null);
    navigate({ name: "questChat", id: target.id });
  };

  // she can write on only to somebody who would read it
  const targets = contacts.filter((c) => {
    if (c.id === contact.id) return false;
    if (kindOf(c.id) === "pupil") return readPupil(c.id).played;
    return kindOf(c.id) !== "gnome" || readGnome(c.id).hearts > 0;
  });
  const suspectAsk = caseAsk(contacts, contact.id);

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    const reply = repliesTo(contact, messages, text);
    // nobody says goodbye after having blocked her
    const blocked = gnome && readGnome(id).hearts <= 0;
    const goodbye = blocked ? null : goodbyeTo(id, messages, text);
    const mine: ChatMessage = {
      id: `m-${Date.now()}`,
      from: "me",
      text,
      at: Date.now(),
      seen: false,
      owed: goodbye ? [...reply, goodbye] : reply,
      leaving: Boolean(goodbye),
    };
    const next = [...messages, mine];
    setMessages(next);
    writeChat(contact.id, next);
    setDraft("");
  };

  /** Off to the pupil's lesson; her consent stays in the chat. */
  const startLesson = () => {
    if (!pupil) return;
    if (pupilState.step === undefined) {
      const at = Date.now();
      writeChat(id, [...messages, { id: `m-${at}`, from: "me", text: pupil.game.start, at, seen: true }]);
      writePupil(id, { step: 0 });
    }
    navigate({ name: "questPupil", id });
  };

  const errandPhoto = gnome ? readGnome(gnome.id).errand : undefined;
  const sendErrand = () => {
    if (!gnome) return;
    finishErrand(gnome.id);
    const at = Date.now();
    const mine: ChatMessage = {
      id: `m-${at}`,
      from: "me",
      text: "📷 Фото",
      errand: true,
      at,
      seen: false,
      owed: [gnome.errand.thanks],
    };
    const next = [...messages, mine];
    setMessages(next);
    writeChat(gnome.id, next);
  };

  // new phrases come only after the answer, or they would give it away
  const firstWaiting = messages.findIndex(isWaiting);
  const busy = firstWaiting >= 0;
  const answered = busy ? messages.slice(0, firstWaiting) : messages;
  const ad = asAdContact(contact.id);
  const opener = busy ? null : openerOf(contact.id, answered);
  const hearts = pupil
    ? pupilState.hearts
    : gnome
    ? progress.hearts
    : ad
      ? adHearts(ad.talk, answered)
      : contact.hearts;
  const suggestions = ad
    ? adSuggestions(ad.talk, answered)
    : gnome
    ? gnomeSuggestions(gnome, progress)
    : contact.id === "tim"
      ? timSuggestions(answered)
      : contact.suggestions;

  return (
    <section className="quest-page tg-chat qc" aria-label={`Чат: ${contact.name}`}>
      <header className="tg-header tg-chat-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "questChats" })} aria-label="К чатам">
          ←
        </a>
        <div className="tg-chat-head">
          <strong>{contact.name}</strong>
          <span
            className="tg-hearts"
            aria-label={`${hearts} из ${MAX_HEARTS} сердечек`}
          >
            {Array.from({ length: MAX_HEARTS }, (_, i) => (
              <span key={i} className={i < hearts ? "is-full" : undefined}>
                {i < hearts ? "♥" : "♡"}
              </span>
            ))}
          </span>
          {gnome && gnome.fixedHearts === undefined && hearts > 0 && hearts < MAX_HEARTS ? (
            <i
              className="tg-points"
              role="img"
              aria-label={`До следующего сердечка: ${progress.points ?? 0} из 100`}
            >
              <b style={{ width: `${progress.points ?? 0}%` }} />
            </i>
          ) : null}
          {typing ? <small className="tg-typing-status">{questChatConfig.typing}</small> : <small>{statusOf(contact)}</small>}
        </div>
        <button type="button" className="qc-head-btn" aria-label={dialogTexts.dossier} onClick={() => setSheet("dossier")}>
          <ChatAvatar contact={contact} size={42} />
        </button>
      </header>

      {hinted ? null : (
        <p className="qc-hint">
          {dialogTexts.hint}
          <button type="button" onClick={() => { changeDialog((d) => void (d.hinted = true)); setHinted(true); }}>
            {dialogTexts.hintOk}
          </button>
        </p>
      )}

      <div className="tg-messages" ref={listRef}>
        <div className="tg-messages-inner">
          {messages.map((message, index) => {
            const prev = messages[index - 1];
            const next = messages[index + 1];
            const newDay = !prev || formatDay(prev.at) !== formatDay(message.at);
            const lastOfGroup = !next || next.from !== message.from;
            const mine = message.from === "me";
            return (
              <Fragment key={message.id}>
                {newDay ? (
                  <div className="tg-day">
                    <span>{formatDay(message.at)}</span>
                  </div>
                ) : null}
                <div
                  className={`tg-msg ${mine ? "is-me" : "is-them"}${lastOfGroup ? " is-last" : ""}`}
                >
                  {!mine ? (
                    lastOfGroup ? (
                      <ChatAvatar contact={contact} size={34} />
                    ) : (
                      <span className="tg-avatar-gap" aria-hidden="true" />
                    )
                  ) : null}
                  {(() => {
                    const matched = message.match && message.seen !== false && !message.owed?.length;
                    const gone = message.text.startsWith(DELETED);
                    const clue = message.clue ? clues.find((c) => c.id === message.clue) : undefined;
                    const body = (
                      <>
                        {message.forwarded ? <span className="qc-from">{dialogTexts.forwarded}: {message.forwarded}</span> : null}
                        {message.errand && errandPhoto ? (
                          <img className="tg-photo" src={errandPhoto} alt="Твоё фото" />
                        ) : clue ? (
                          <>
                            <span className="qc-evidence"><EvidenceFace item={clue} /></span>
                            <span className="tg-text">{message.text}</span>
                          </>
                        ) : (
                          <span className="tg-text">{gone ? `🚫 ${dialogTexts.deleted}` : message.text}</span>
                        )}
                        {matched ? <span className="qc-match">🧩 {dialogTexts.match}: {message.match}</span> : null}
                        <span className="tg-meta">
                          {formatClock(message.at)}
                          {mine ? (
                            <span className="tg-ticks" role="img" aria-label={message.seen === false ? "Отправлено" : "Прочитано"}>
                              {message.seen === false ? "✓" : "✓✓"}
                            </span>
                          ) : null}
                        </span>
                      </>
                    );
                    const look = `tg-bubble${gone ? " is-gone" : ""}${clue ? " has-clue" : ""}`;
                    return mine ? (
                      <div className={look}>{body}</div>
                    ) : (
                      <button type="button" className={look} aria-expanded={menu === message.id} onClick={() => setMenu(menu === message.id ? null : message.id)}>
                        {body}
                      </button>
                    );
                  })()}
                </div>
                {menu === message.id && !busy ? (
                  <div className="qc-menu">
                    <button type="button" onClick={() => { setMenu(null); setForwarding(message); }}>{dialogTexts.forward}</button>
                    {checkOf(index) && canCatch(checkOf(index)!) && !message.text.startsWith(DELETED) ? (
                      <button type="button" onClick={() => tryCatch(checkOf(index)!, message.text)}>{dialogTexts.catch}</button>
                    ) : null}
                    {message.text.startsWith(DELETED) ? <small>{dialogTexts.deletedHint}</small> : null}
                  </div>
                ) : null}
              </Fragment>
            );
          })}
          {typing ? (
            <div className="tg-msg is-them is-last">
              <ChatAvatar contact={contact} size={34} />
              <div className="tg-bubble tg-typing" aria-label={questChatConfig.typing}>
                <i />
                <i />
                <i />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="tg-compose">
        {gnome && wantsErrand(progress) && !errandPhoto ? (
          <GnomeErrandCard gnome={gnome} busy={busy} onSent={sendErrand} />
        ) : null}
        {ad?.clue.given && !ad.clue.pinned && !busy ? (
          <div className="gm-errand">
            <span>
              <strong>{ad.clue.title}</strong>
              {ad.clue.text}
            </span>
            <button
              type="button"
              onClick={() => {
                if (hasFilm(contact.id)) {
                  setFilmFor(contact.id);
                  return;
                }
                sfxRustle();
                if (ad.mark({ pinned: true })) navigate({ name: "quest" });
              }}
            >
              {hasFilm(contact.id) ? (
                <span className="has-note">
                  {ad.clue.pin} <NoteIcon />
                </span>
              ) : (
                ad.clue.pin
              )}
            </button>
          </div>
        ) : null}
        {pupil && !busy && isSulking(pupilState) ? (
          <p className="tg-note" role="status">
            {pupil.offendedNote}
          </p>
        ) : gnome && hearts <= 0 ? (
          <p className="tg-note" role="status">
            {gnome.name} {gnomeTexts.blockedNote}
          </p>
        ) : pupil && !pupilState.played ? (
          <PupilLessonStart pupil={pupil} state={pupilState} busy={busy} onStart={startLesson} />
        ) : away > Date.now() ? (
          <ChatAway name={contact.name} until={away} onBack={() => setAway(0)} />
        ) : (
          <>
        {opener ? (
          <div className="tg-suggestions qc-answers" aria-label="Ответить">
            {opener.answers.map(({ say }) => (
              <button key={say} type="button" onClick={() => send(say)}>
                {say}
              </button>
            ))}
          </div>
        ) : null}
        {pupil ? (
          <PupilNotebook pupil={pupil} state={pupilState} busy={busy} onAsk={send} />
        ) : !opener && (suggestions.length || suspectAsk) ? (
          <div className="tg-suggestions" aria-label="Подсказки">
            {suspectAsk ? (
              <button type="button" disabled={busy} onClick={() => { heardSuspect(contact.id); post({ text: suspectAsk.text }, suspectAsk.reply); }}>
                {suspectAsk.text}
              </button>
            ) : null}
            {suggestions.map((text) => (
              <button key={text} type="button" disabled={busy} onClick={() => send(text)}>
                {text}
              </button>
            ))}
          </div>
        ) : null}
        <form
          className="tg-input-row"
          onSubmit={(event) => {
            event.preventDefault();
            send(draft);
          }}
        >
          <button type="button" className="qc-tool" aria-label={dialogTexts.clip} disabled={busy} onClick={() => setSheet("clip")}>📎</button>
          <button type="button" className="qc-tool" aria-label={dialogTexts.words} disabled={busy} onClick={() => setSheet("words")}>🔤</button>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={questChatConfig.inputPlaceholder}
            aria-label={questChatConfig.inputPlaceholder}
            enterKeyHint="send"
          />
          <button type="submit" className="tg-send" aria-label="Отправить" disabled={!draft.trim()}>
            ➤
          </button>
        </form>
          </>
        )}
      </div>
      {stamp ? (
        <div key={stamp.at} className="qc-stamp" onAnimationEnd={(e) => e.target === e.currentTarget && setStamp(null)}>
          <b>{stamp.text}</b>
        </div>
      ) : null}
      {sheet === "clip" ? <ClipSheet who={contact.id} onPick={showClue} onClose={() => setSheet(null)} /> : null}
      {sheet === "words" ? <WordSheet contacts={contacts} onAsk={askWords} onClose={() => setSheet(null)} /> : null}
      {sheet === "dossier" ? <DossierSheet contact={contact} hearts={hearts} onClose={() => setSheet(null)} /> : null}
      {forwarding ? (
        <ForwardSheet
          text={forwarding.text.startsWith(DELETED) ? dialogTexts.deleted : forwarding.text}
          contacts={targets}
          onPick={forwardTo}
          onClose={() => setForwarding(null)}
        />
      ) : null}
      {filmFor && ad ? (
        <ClueFilm
          id={filmFor}
          onFinish={() => {
            // left earlier, it starts again: only its last button counts
            setFilmFor(null);
            sfxRustle();
            if (ad.mark({ pinned: true })) navigate({ name: "quest" });
          }}
          onClose={() => setFilmFor(null)}
        />
      ) : null}
    </section>
  );
}

/** Contacts whose clue is shown by a short film before it goes to the board. */
const hasFilm = (id: string) => id === DRIVER_ID || id === YADVIGA_ID;

function ClueFilm({ id, onFinish, onClose }: { id: string; onFinish: () => void; onClose: () => void }) {
  switch (id) {
    case DRIVER_ID:
      return <TramFilm onFinish={onFinish} onClose={onClose} />;
    case YADVIGA_ID:
      return <YadvigaFilm onFinish={onFinish} onClose={onClose} />;
    default:
      return null;
  }
}
