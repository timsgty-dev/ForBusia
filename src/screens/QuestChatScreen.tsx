import { Fragment, useEffect, useRef, useState } from "react";
import { ChatAvatar } from "../components/quest/ChatAvatar";
import { ChatAway } from "../components/quest/ChatAway";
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
  if (contact.id === "tim") return timReply(history, text);
  const ad = asAdContact(contact.id);
  if (ad) {
    const { reply, last } = adReply(ad.talk, history, text);
    if (last) ad.mark({ given: true });
    return reply;
  }
  const pupil = asPupil(contact.id);
  if (pupil) return pupilReply(pupil, history, text);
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

/** One conversation, Telegram-style. */
export function QuestChatScreen({ id }: Props) {
  const [contact] = useState(() => openContacts().find((c) => c.id === id) ?? null);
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
    <section className="quest-page tg-chat" aria-label={`Чат: ${contact.name}`}>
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
          {typing ? <small className="tg-typing-status">{questChatConfig.typing}</small> : null}
        </div>
        <ChatAvatar contact={contact} size={42} />
      </header>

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
                  <div className="tg-bubble">
                    {message.errand && errandPhoto ? (
                      <img className="tg-photo" src={errandPhoto} alt="Твоё фото" />
                    ) : (
                      <span className="tg-text">{message.text}</span>
                    )}
                    <span className="tg-meta">
                      {formatClock(message.at)}
                      {mine ? (
                        <span
                          className="tg-ticks"
                          role="img"
                          aria-label={message.seen === false ? "Отправлено" : "Прочитано"}
                        >
                          {message.seen === false ? "✓" : "✓✓"}
                        </span>
                      ) : null}
                    </span>
                  </div>
                </div>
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
        {pupil ? (
          <PupilNotebook pupil={pupil} state={pupilState} busy={busy} onAsk={send} />
        ) : suggestions.length ? (
          <div className="tg-suggestions" aria-label="Подсказки">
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
