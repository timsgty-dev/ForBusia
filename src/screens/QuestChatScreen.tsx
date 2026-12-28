import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ChatAway } from "../components/quest/ChatAway";
import { coup } from "../config/questCoup";
import { isUnderground } from "../lib/questCoup";
import { CaseSheet, DossierSheet, ForwardSheet } from "../components/quest/chat/ChatSheets";
import { Figure, Head } from "../components/quest/chat/Figure";
import { Stage } from "../components/quest/chat/Stage";
import { ClueTray, NewsTray, WordTray } from "../components/quest/chat/Trays";
import { ChatHelp } from "../components/quest/chat/ChatHelp";
import { chatCourse } from "../components/quest/chat/ChatLessons";
import { SchoolStrip, type HelpState } from "../components/quest/school/School";
import { schoolTexts } from "../config/questSchool";
import { nextLesson } from "../lib/chatSchool";
import { MagpieBird } from "../components/quest/chat/Magpie";
import { visitMagpie } from "../lib/questMagpie";
import { StaffChat } from "../components/quest/chat/StaffChat";
import { EvidenceFace } from "../components/quest/Evidence";
import { DELETED, dialogTexts, STAFF_ID } from "../config/questDialog";
import {
  caseAsk,
  caseNext,
  catchSlip,
  clueReply,
  canCatch,
  forwardReply,
  heardSuspect,
  isFiller,
  moreReply,
  kindOf,
  knownWords,
  openerAnswer,
  openerOf,
  ownReply,
  readContact,
  shownClues,
  statusOf,
  wordQuestion,
} from "../lib/questDialog";
import type { WordId } from "../config/questVoices";
import { useKeptAtBottom } from "../hooks/useKeptAtBottom";
import { useTicker } from "../hooks/useTicker";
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
import { canMakeUp, finishErrand, hasNews, makeUp, wantsErrand } from "../lib/gnomeTrust";
import { moodNote } from "../lib/gnomeMood";
import { PocketSheet, TakeNews } from "../components/quest/chat/RadioSheet";
import { news, radioTexts, type RadioPerson } from "../config/questRadio";
import { cannotTell, cardOfText, isRadio, openQuestion, tell } from "../lib/questRadio";
import { HeartScene, TrustChip } from "../components/quest/chat/TrustFlash";
import { PotionBottle, PotionScene } from "../components/quest/chat/Potion";
import { luckTexts, luckyWords } from "../config/questLuck";
import { drinkLuck, luckIn, sayLucky } from "../lib/questLuck";
import { sfxRustle } from "../lib/sfx";
import { asPupil, isSulking, pupilReply } from "../lib/questPupils";
import { readPupil, writePupil } from "../storage/questPupils";
import { timReply, timSuggestions } from "../lib/timChat";
import { forgetLookedUp, takeLookedUp } from "../lib/chatHouse";
import { formatClock, formatDay } from "../lib/chatTime";
import { readGnome, writeGnome } from "../storage/questGnomes";
import { readChat, saveChat, writeChat, type ChatMessage } from "../storage/questChat";
import { preloadTramFilm } from "../lib/tramFilm/sounds";
import { preloadYadvigaFilm } from "../lib/yadvigaFilm/sounds";

type Props = { id: string };

const MAX_HEARTS = 5;

/** What lies on her desk; the open tab tapped again puts it away. */
const tabs = { say: "Фразы", clue: "Улика", words: "Слова", news: "Новость" } as const;
type Tab = keyof typeof tabs;

/** Answers to one new message; an empty list means it is only read. */
function repliesTo(contact: ChatContact, history: ChatMessage[], text: string): string[] {
  const answer = openerAnswer(contact.id, history, text);
  if (answer) return answer;
  const more = moreReply(contact.id, history, text);
  if (more) return more;
  if (contact.id === "tim") return timReply(history, text);
  const ad = asAdContact(contact.id);
  if (ad) {
    const ready = adReply(ad.talk, history, text);
    if (ready?.last) ad.mark({ given: true });
    return ready?.reply ?? [ownReply(contact.id, text, history)];
  }
  const pupil = asPupil(contact.id);
  // not from the notebook: words of her own
  if (pupil) return pupilReply(pupil, text) ?? [ownReply(contact.id, text, history)];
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

/** The buttons under the last message would open below the edge. */
const intoView = (el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest" });

/** So many last messages are drawn at once; the older ones come by a button. */
const PAGE = 60;

const isWaiting = (m: ChatMessage) => m.seen === false || Boolean(m.owed?.length);

export function QuestChatScreen({ id }: Props) {
  return id === STAFF_ID ? <StaffChat /> : <Conversation id={id} />;
}

/** One conversation with everything she can do in it. */
function Conversation({ id }: Props) {
  // somebody may come back or stop sulking while she waits here
  useTicker(20_000);
  const [contacts] = useState(openContacts);
  const contact = contacts.find((c) => c.id === id) ?? null;
  /** With three scraps the magpie sits on the right tab, till she has tried it. */
  const [perch, setPerch] = useState(() => {
    const { level, hint } = visitMagpie(contacts, contact !== null);
    return level >= 3 && hint?.who === id ? hint.tab : undefined;
  });
  const [sheet, setSheet] = useState<"dossier" | "pocket" | "case" | null>(null);
  const [tab, setTab] = useState<Tab | null>("say");
  /** Who else has written; one tap goes there. */
  const [next] = useState(() => contacts.find((c) => c.id !== id && hasNews(c.id)));
  /** The message whose buttons are open, and the one being forwarded. */
  const [menu, setMenu] = useState<string | null>(null);
  const [forwarding, setForwarding] = useState<ChatMessage | null>(null);
  const [stamp, setStamp] = useState<{ at: number; text: string } | null>(null);
  const [help, setHelp] = useState<HelpState>(null);
  /** The first time there is something on a tab, it calls; one tab at a time. */
  const [tried, setTried] = useState(() => readDialog().tried ?? {});
  const [enough] = useState(() => ({ clue: shownClues().length > 0, words: knownWords(contacts).length > 1 }));
  const fresh = (["clue", "words"] as const).find((t) => enough[t] && !tried[t]);
  const markTried = (t: "clue" | "words") => {
    if (!tried[t]) setTried(changeDialog((d) => void (d.tried = { ...d.tried, [t]: true })).tried!);
  };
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
  /** The phone has no room: what she writes now will be gone with the screen. */
  const [unsaved, setUnsaved] = useState(false);

  /** Every change of the talk goes to the screen and to the storage together. */
  const keep = (next: ChatMessage[]) => {
    const { list, saved } = saveChat(id, messages, next);
    setMessages(list);
    setUnsaved(!saved);
    return list;
  };

  // back from another tab: the talk may have gone on there
  useEffect(() => {
    const look = () => {
      if (contact && !document.hidden && !unsaved) setMessages(readChat(id));
    };
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [contact, id, unsaved]);
  const [typing, setTyping] = useState(false);
  /** The film that plays before a clue goes to the board: the id of its contact. */
  const [filmFor, setFilmFor] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useKeptAtBottom(listRef);
  /** The message she has found by its words and wants to see. */
  const [found, setFound] = useState(() => takeLookedUp(id));
  /** Where the drawn part of the talk begins. */
  const [from, setFrom] = useState(() => {
    const sought = messages.findIndex((m) => m.id === found);
    return Math.max(0, Math.min(messages.length - PAGE, sought < 0 ? Infinity : sought - 10));
  });
  /** How far from the end the talk stood before the older messages came in above. */
  const below = useRef(0);
  /** What is on its way now, for those who would rather not wait. */
  const hurry = useRef<(() => void) | null>(null);
  /** Friendship earned since she last saw it, and a new heart to celebrate. */
  const [chip, setChip] = useState(0);
  const [newHeart, setNewHeart] = useState(0);
  /** The flask is in her hand. */
  const [sipping, setSipping] = useState(false);

  // also shows what a lantern, a treat or a job brought while she was away
  useEffect(() => {
    if (!gnome || gnome.fixedHearts !== undefined || messages.some(isWaiting)) return;
    const { hearts, points = 0, shown } = readGnome(id);
    const total = hearts * 100 + points;
    if (shown === total) return;
    writeGnome(id, { shown: total });
    if (shown === undefined) return;
    setChip(total - shown);
    if (hearts > Math.floor(shown / 100)) setNewHeart(hearts);
  }, [progress]);

  // the older messages push the talk down: put it back where she was reading
  useLayoutEffect(() => {
    const el = listRef.current;
    if (el && below.current) el.scrollTop = el.scrollHeight - below.current;
    below.current = 0;
  }, [from]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const target = found && el.querySelector(`[data-id="${CSS.escape(found)}"]`);
    if (target) target.scrollIntoView({ block: "center" });
    else el.scrollTop = el.scrollHeight;
  }, [messages, typing, tab, found]);

  useEffect(() => {
    forgetLookedUp();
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
    /** The other tab has already read or answered it: take the talk from there. */
    const overtaken = () => {
      const stored = readChat(contact.id);
      const same = stored.find((m) => m.id === waiting.id);
      if (!same || (same.seen === waiting.seen && (same.owed?.length ?? 0) >= (waiting.owed?.length ?? 0))) return false;
      setMessages(stored);
      return true;
    };
    const save = (changed: ChatMessage[]) => {
      const next = keep(changed);
      if (next.some(isWaiting)) return;
      setProgress(readGnome(contact.id));
      setPupilState(readPupil(contact.id));
      setAway(awayUntil(next));
    };
    const patch = (change: Partial<ChatMessage>) =>
      messages.map((m) => (m === waiting ? { ...m, ...change } : m));

    if (waiting.seen === false) {
      const read = () => void (overtaken() || save(patch({ seen: true })));
      hurry.current = read;
      const timer = window.setTimeout(read, 600);
      return () => {
        window.clearTimeout(timer);
        hurry.current = null;
      };
    }

    const [text, ...rest] = waiting.owed!;
    const typingTimer = window.setTimeout(() => setTyping(true), 300);
    const answerNow = () => {
      const at = Date.now();
      setTyping(false);
      if (overtaken()) return;
      const answer: ChatMessage = { id: `t-${at}`, from: "them", text, at };
      if (waiting.leaving && rest.length === 0) answer.bye = true;
      if (waiting.match && rest.length === 0) setStamp({ at, text: dialogTexts.match });
      save([...patch({ owed: rest }), answer]);
    };
    hurry.current = answerNow;
    const replyTimer = window.setTimeout(answerNow, 300 + Math.min(Math.max(text.length * 32, 600), 1900));
    return () => {
      hurry.current = null;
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
    setTab("say");
    setPerch(undefined);
    setFound(null);
    const at = Date.now();
    keep([...messages, { id: `m-${at}`, from: "me", at, seen: false, owed: reply, deed: true, ...mine }]);
  };

  const showClue = (clueId: string) => {
    const clue = clues.find((c) => c.id === clueId);
    if (!clue) return;
    markTried("clue");
    post({ text: `📎 ${clue.title}`, clue: clue.id, check: `${contact.id}|${clue.id}` }, clueReply(contact.id, clue, messages));
  };

  const askWords = (a: WordId, b: WordId) => {
    markTried("words");
    const { ask, reply } = wordQuestion(contact.id, a, b, messages);
    post({ text: ask }, reply);
  };

  const tellNews = (card: string) => {
    post({ text: `📻 ${news[card].text}` }, tell(contact.id as RadioPerson, card));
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
    keep([...messages, ...found.reply.map((text, i): ChatMessage => ({ id: `x-${at}-${i}`, from: "them", text, at }))]);
  };

  const forwardTo = (target: ChatContact) => {
    if (!forwarding) return;
    const at = Date.now();
    const history = readChat(target.id);
    // news passed on counts as told, whichever way she brings it
    const card = cardOfText(forwarding.text);
    if (card && isRadio(target.id) && target.id !== news[card].from && !cannotTell(target.id, card)) {
      writeChat(target.id, [...history, { id: `f-${at}`, from: "me", at, seen: false, deed: true, text: `📻 ${forwarding.text}`, owed: tell(target.id, card) }]);
      setForwarding(null);
      navigate({ name: "questChat", id: target.id });
      return;
    }
    const { reply, match } = forwardReply(contact.id, contact.name, target.id, forwarding.text, history);
    const saved = writeChat(target.id, [
      ...history,
      { id: `f-${at}`, from: "me", at, seen: false, deed: true, forwarded: contact.name, text: forwarding.text, owed: reply, match },
    ]);
    setForwarding(null);
    setUnsaved(!saved);
    if (!saved) return;
    navigate({ name: "questChat", id: target.id });
  };

  // she can write on only to somebody who would read it
  const targets = contacts.filter((c) => {
    if (c.id === contact.id) return false;
    if (kindOf(c.id) === "pupil") return readPupil(c.id).played;
    return kindOf(c.id) !== "gnome" || readGnome(c.id).hearts > 0;
  });
  const suspectAsk = caseAsk(contacts, contact.id);
  const caseStep = caseNext(contacts, contact.id);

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
      // he does not say that he has not understood and then goodbye on top of it
      owed: goodbye ? [...reply.filter((line) => !isFiller(id, line)), goodbye] : reply,
      leaving: Boolean(goodbye),
    };
    setFound(null);
    keep([...messages, mine]);
    setDraft("");
  };

  /** Off to the pupil's lesson; her consent stays in the chat. */
  const startLesson = () => {
    if (!pupil) return;
    if (pupilState.step === undefined) {
      const at = Date.now();
      keep([...messages, { id: `m-${at}`, from: "me", text: pupil.game.start, at, seen: true }]);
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
    keep([...messages, mine]);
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

  const wish = openQuestion(contact.id);
  const mood = gnome && gnome.fixedHearts === undefined && hearts > 0 ? moodNote(gnome.id) : null;

  const luck = gnome ? luckIn(id) : null;
  const sayGolden = () => {
    const reply = sayLucky(id);
    if (reply) post({ text: luckyWords[id].say, luck: true }, reply);
  };

  /** The ready phrases, whatever kind they are now. */
  const phrases = pupil ? (
    <PupilNotebook pupil={pupil} state={pupilState} busy={busy} onAsk={send} />
  ) : opener ? (
    <div className="ct-phrases is-answer" aria-label="Ответить">
      {opener.answers.map(({ say }) => (
        <button key={say} type="button" onClick={() => send(say)}>{say}</button>
      ))}
    </div>
  ) : suggestions.length || suspectAsk || caseStep ? (
    <div className="ct-phrases" aria-label="Подсказки">
      {suspectAsk ? (
        <button type="button" className="is-case" disabled={busy} onClick={() => { heardSuspect(contact.id); post({ text: suspectAsk.text }, suspectAsk.reply); }}>
          {suspectAsk.text}
        </button>
      ) : null}
      {caseStep && !busy ? (
        <button type="button" className="is-case" onClick={() => (caseStep.id ? navigate({ name: "questChat", id: caseStep.id }) : setSheet("case"))}>
          {caseStep.text}
        </button>
      ) : null}
      {suggestions.map((text) => (
        <button key={text} type="button" disabled={busy} onClick={() => send(text)}>{text}</button>
      ))}
    </div>
  ) : (
    <p className="qc-empty">Готовых фраз нет. Напиши своими словами.</p>
  );

  // on a short phone what he asks for lies among the phrases, or the talk itself has no room
  const cramped = window.innerHeight <= 640 && away <= Date.now();
  const favours = (
    <>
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
    </>
  );

  return (
    <section className="quest-page tg-chat qc" style={{ "--c": contact.color } as CSSProperties} aria-label={`Чат: ${contact.name}`}>
      <Stage
        name={contact.name}
        figure={<Figure who={contact} talk={typing} />}
        onDossier={() => setSheet("dossier")}
        dossierLabel={dialogTexts.dossier}
        next={next}
        onHelp={() => setHelp({ memo: true })}
      >
        <span className="tg-hearts" role="img" aria-label={`${hearts} из ${MAX_HEARTS} сердечек`}>
          {Array.from({ length: MAX_HEARTS }, (_, i) => (
            <span key={i} className={i < hearts ? "is-full" : undefined}>♥</span>
          ))}
          {gnome && gnome.fixedHearts === undefined && hearts > 0 && hearts < MAX_HEARTS ? (
            <i className="tg-points"><b style={{ width: `${progress.points ?? 0}%` }} /></i>
          ) : null}
        </span>
        <small>{typing ? questChatConfig.typing : (mood ?? statusOf(contact))}</small>
        {wish ? <p className="cs-wish"><b>{radioTexts.wants}</b> {wish.ask}</p> : null}
      </Stage>

      <SchoolStrip course={chatCourse} key={String(help)} onStart={() => setHelp({ lesson: nextLesson() ?? "talk" })} />

      <div className="tg-messages" ref={listRef} onClick={() => hurry.current?.()}>
        <div className="tg-messages-inner" role="log" aria-label="Переписка">
          {from ? (
            <button
              type="button"
              className="qc-older"
              onClick={() => {
                below.current = listRef.current!.scrollHeight - listRef.current!.scrollTop;
                setFrom(Math.max(0, from - PAGE));
              }}
            >
              {dialogTexts.older}
            </button>
          ) : null}
          {messages.map((message, index) => {
            if (index < from) return null;
            const prev = messages[index - 1];
            const next = messages[index + 1];
            const newDay = !prev || index === from || formatDay(prev.at) !== formatDay(message.at);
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
                  data-id={message.id}
                  className={`tg-msg ${mine ? "is-me" : "is-them"}${lastOfGroup ? " is-last" : ""}${found === message.id ? " is-found" : ""}`}
                >
                  {!mine ? (
                    lastOfGroup ? (
                      <Head who={contact} size={36} />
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
                          {mine ? null : <i aria-hidden="true">⋯</i>}
                          {formatClock(message.at)}
                          {mine ? (
                            <span className="tg-ticks" role="img" aria-label={message.seen === false ? "Отправлено" : "Прочитано"}>
                              {message.seen === false ? "✓" : "✓✓"}
                            </span>
                          ) : null}
                        </span>
                      </>
                    );
                    const look = `tg-bubble${gone ? " is-gone" : ""}${clue ? " has-clue" : ""}${message.luck ? " is-luck" : ""}`;
                    return mine ? (
                      <div className={look}>{body}</div>
                    ) : (
                      <button type="button" className={look} aria-expanded={menu === message.id} onClick={busy ? undefined : () => setMenu(menu === message.id ? null : message.id)}>
                        {body}
                      </button>
                    );
                  })()}
                </div>
                {!mine ? <TakeNews text={message.text} /> : null}
                {menu === message.id && !busy ? (
                  <div className="qc-menu" ref={intoView}>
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
              <Head who={contact} size={36} />
              <div className="tg-bubble tg-typing" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="tg-compose">
        {unsaved ? <p className="tg-note is-alert" role="alert">{questChatConfig.storageError}</p> : null}
        {cramped && tab === "say" ? null : favours}
        {pupil && !busy && isSulking(pupilState) ? (
          <p className="tg-note" role="status">
            {pupil.offendedNote}
          </p>
        ) : isUnderground(id) ? (
          <p className="tg-note" role="status">
            {coup.wanted}
          </p>
        ) : gnome && hearts <= 0 ? (
          <p className="tg-note" role="status">
            {canMakeUp(progress) ? gnomeTexts.sorryNote : gnomeTexts.blockedNote}
            {canMakeUp(progress) ? (
              <button type="button" disabled={busy} onClick={() => post({ text: gnomeTexts.sorryText }, makeUp(gnome.id))}>{gnomeTexts.sorry}</button>
            ) : null}
          </p>
        ) : pupil && !pupilState.played ? (
          <PupilLessonStart pupil={pupil} state={pupilState} busy={busy} onStart={startLesson} />
        ) : away > Date.now() ? (
          <ChatAway name={contact.name} until={away} onBack={() => setAway(0)} />
        ) : (
          <>
            <div className="ct-tabs" role="group" aria-label="Что сделать">
              {(Object.keys(tabs) as Tab[])
                .filter((t) => t !== "news" || isRadio(contact.id))
                .map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-expanded={tab === t}
                    className={(t === "say" && opener) || t === fresh || (t === "news" && wish && !cannotTell(contact.id, "")) ? "is-calling" : undefined}
                    onClick={() => setTab(tab === t ? null : t)}
                  >
                    {perch === t ? <MagpieBird /> : null}
                    {tabs[t]}
                  </button>
                ))}
            </div>
            {tab ? (
              <div className="ct-tray" key={tab}>
                {cramped && tab === "say" ? favours : null}
                {tab === "say" && luck ? (
                  <div className="ct-phrases">
                    {luck === "words" ? (
                      <button type="button" className="is-luck" disabled={busy} onClick={sayGolden}>{luckyWords[id].say}</button>
                    ) : (
                      <button type="button" className="is-potion" disabled={busy} onClick={() => setSipping(true)}><PotionBottle />{luckTexts.drink}</button>
                    )}
                  </div>
                ) : null}
                {tab === "say" ? phrases : null}
                {tab === fresh ? <p className="ct-tip">{tab === "clue" ? schoolTexts.tipClue : schoolTexts.tipWords}</p> : null}
                {tab === "clue" ? <ClueTray who={contact.id} busy={busy} onPick={showClue} /> : null}
                {tab === "words" ? <WordTray contacts={contacts} busy={busy} onAsk={askWords} /> : null}
                {tab === "news" && isRadio(contact.id) ? (
                  <NewsTray who={contact.id} contacts={contacts} busy={busy} onTell={tellNews} onPocket={() => setSheet("pocket")} />
                ) : null}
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
      {stamp ? (
        <div key={stamp.at} className="qc-stamp" onAnimationEnd={(e) => e.target === e.currentTarget && setStamp(null)}>
          <b>{stamp.text}</b>
        </div>
      ) : null}
      {chip ? <TrustChip key={progress.points} change={chip} onDone={() => setChip(0)} /> : null}
      {newHeart && gnome ? (
        <HeartScene id={gnome.id} name={gnome.name} color={gnome.color} emoji={gnome.emoji} hearts={newHeart} onClose={() => setNewHeart(0)} />
      ) : null}
      {sipping ? <PotionScene name={contact.name} onDone={() => { drinkLuck(id); setTab("say"); setSipping(false); }} onClose={() => setSipping(false)} /> : null}
      <ChatHelp state={help} onChange={setHelp} />
      {sheet === "pocket" ? <PocketSheet contacts={contacts} title={radioTexts.title} onClose={() => setSheet(null)} /> : null}
      {sheet === "dossier" ? <DossierSheet contact={contact} hearts={hearts} onClose={() => setSheet(null)} /> : null}
      {sheet === "case" ? <CaseSheet contacts={contacts} onDone={() => setMessages(readChat(contact.id))} onClose={() => setSheet(null)} /> : null}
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
