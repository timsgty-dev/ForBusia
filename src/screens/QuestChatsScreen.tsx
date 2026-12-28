import { RebelMark } from "../components/quest/RebelMark";
import { useMemo, useState } from "react";
import { CaseSheet } from "../components/quest/chat/ChatSheets";
import { Head } from "../components/quest/chat/Figure";
import { ChatHelp } from "../components/quest/chat/ChatHelp";
import { chatCourse } from "../components/quest/chat/ChatLessons";
import { SchoolStrip, type HelpState } from "../components/quest/school/School";
import { Tour } from "../components/quest/hq/Tour";
import { houseTour, schoolTexts } from "../config/questSchool";
import { chatSchool, nextLesson, setHouseShown, tourDue } from "../lib/chatSchool";
import { MagpieBird, MagpieSheet, MagpieSign } from "../components/quest/chat/Magpie";
import { visitMagpie } from "../lib/questMagpie";
import { FriendshipSheet } from "../components/quest/chat/FriendshipSheet";
import { House, Marks } from "../components/quest/chat/House";
import { PocketSheet } from "../components/quest/chat/RadioSheet";
import { MusicToggle } from "../components/quest/MusicToggle";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { PotionBottle, PotionScene } from "../components/quest/chat/Potion";
import { luckTexts } from "../config/questLuck";
import { hasLuck, luckyWith } from "../lib/questLuck";
import { readLuck, writeLuck } from "../storage/questLuck";
import { questChatConfig } from "../config/questChat";
import { dialogTexts, STAFF_ID } from "../config/questDialog";
import { radioTexts } from "../config/questRadio";
import { hrefFor } from "../hooks/useRoute";
import { lookUp, neighbour, preview, prefersList, search, setPrefersList, type Match, type Neighbour } from "../lib/chatHouse";
import { formatListTime } from "../lib/chatTime";
import { openContacts } from "../lib/gnomeChat";
import { hasNews } from "../lib/gnomeTrust";
import { kindOf, speaker, staffPreview, weekCase } from "../lib/questDialog";
import { pupilByCode } from "../lib/questPupils";
import { readRadio } from "../lib/questRadio";
import { readChat } from "../storage/questChat";
import { readPupil, writePupil } from "../storage/questPupils";
import "../styles/quest-chat.css";

type SheetName = "pocket" | "case" | "friends" | "magpie";

/** New messages hang on the line like washing: the first words are read without opening. */
function Line({ news }: { news: Neighbour[] }) {
  const staffLast = hasNews(STAFF_ID) ? readChat(STAFF_ID).at(-1) : undefined;
  const staffWho = staffLast?.who ? speaker(staffLast.who) : undefined;
  if (!news.length && !staffLast) {
    return (
      <div className="ch-line is-quiet">
        <svg viewBox="0 0 34 26" aria-hidden="true">
          <path d="M3 15Q8 3 18 7Q22 1 28 5L33 8L28 10Q28 20 17 20Q10 20 3 15Z" fill="#2b2530" />
          <circle cx="25.5" cy="7" r="1.3" fill="#fff" />
          <path d="M15 20V25M20 20V25" stroke="#c98b3c" strokeWidth="1.6" />
        </svg>
        <p>Всё прочитано</p>
      </div>
    );
  }
  return (
    <ul className="ch-line" aria-label="Новые сообщения">
      {news.map(({ contact, last }) => (
        <li key={contact.id}>
          <a href={hrefFor({ name: "questChat", id: contact.id })}>
            <span><Head who={contact} size={30} /><b>{contact.name}</b></span>
            <p>{last ? preview(last) : "Новое сообщение"}</p>
          </a>
        </li>
      ))}
      {staffLast ? (
        <li>
          <a href={hrefFor({ name: "questChat", id: STAFF_ID })}>
            <span>{staffWho ? <Head who={staffWho} size={30} /> : null}<b>{dialogTexts.staffName}</b></span>
            <p>{staffPreview()}</p>
          </a>
        </li>
      ) : null}
    </ul>
  );
}

function Row({ of: n, bird }: { of: Neighbour & { match?: Match }; bird: boolean }) {
  const { match } = n;
  return (
    <li>
      <a className={`ch-row${n.isNew ? " has-news" : ""}`} href={hrefFor({ name: "questChat", id: n.contact.id })} onClick={() => match && lookUp(n.contact.id, match.id)}>
        <Head who={n.contact} size={50} />
        <span>
          <b>{n.contact.name}</b>
          <small>{match ? <>{match.before}<mark>{match.hit}</mark>{match.after}</> : n.last ? preview(n.last) : n.status}</small>
        </span>
        <span className="ch-row-end">
          {n.last ? <time>{formatListTime(n.last.at)}</time> : null}
          {bird ? <i className="ch-perch"><MagpieBird /></i> : null}
          <Marks of={n} />
        </span>
      </a>
    </li>
  );
}

/** The evening house: a window for everyone, new notes on the line, her things at hand. */
export function QuestChatsScreen() {
  const [query, setQuery] = useState("");
  const [asList, setAsList] = useState(prefersList);
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [turn, setTurn] = useState(0);
  const [touring, setTouring] = useState(tourDue);
  const [help, setHelp] = useState<HelpState>(null);
  const luck = hasLuck();
  /** The first time it comes to her by itself, later the sign brings it back. */
  const [potion, setPotion] = useState(() => luck && !readLuck().taken);
  const endTour = (on: boolean) => {
    setHouseShown();
    document.querySelector(".ch-scroll")?.scrollTo(0, 0);
    setTouring(false);
    if (on) setHelp({ lesson: nextLesson() ?? "talk" });
  };

  const contacts = useMemo(openContacts, []);
  // after every sheet: what she has done there may send the bird away
  const magpie = useMemo(() => visitMagpie(contacts), [contacts, turn, touring]);
  const bird = magpie.level >= 2 ? magpie.hint?.who : undefined;
  const lucky = contacts.find((c) => c.id === luckyWith());
  const neighbours = useMemo(() => contacts.map((c) => neighbour(c, contacts)), [contacts, turn]);
  const byTime = [...neighbours].sort((a, b) => Number(b.isNew) - Number(a.isNew) || (b.last?.at ?? 0) - (a.last?.at ?? 0));
  const weekly = weekCase(contacts);
  const pocket = Object.keys(readRadio().pocket).length;
  const takeLuck = () => {
    writeLuck({ taken: true });
    setPotion(false);
  };
  const closeSheet = () => {
    setSheet(null);
    setTurn((n) => n + 1);
  };

  const q = query.trim().toLocaleLowerCase("ru");
  // the code from his card: a new contact appears
  const coded = pupilByCode(query);
  const newPupil = coded && !readPupil(coded.id).found ? coded : null;
  const rows = coded ? byTime.filter(({ contact }) => contact.id === coded.id) : q ? search(byTime, q) : byTime;

  return (
    <section className="quest-page qc ch-page" aria-labelledby="chats-title">
      <h1 id="chats-title" className="ch-hidden">{questChatConfig.title}</h1>
      <header className="ch-top">
        <a className="tg-icon-btn" href={hrefFor({ name: "home" })} aria-label="На главный экран">←</a>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={questChatConfig.searchPlaceholder}
          aria-label={questChatConfig.searchPlaceholder}
        />
        <button
          type="button"
          className="tg-icon-btn"
          aria-label={asList ? "Показать дом" : "Показать списком"}
          onClick={() => {
            setPrefersList(!asList);
            setAsList(!asList);
          }}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={asList ? "M4 11L12 4L20 11V20H4ZM10 20V14H14V20" : "M9 6H20M9 12H20M9 18H20M4 6H4.01M4 12H4.01M4 18H4.01"} />
          </svg>
        </button>
        {chatSchool.open() ? <button type="button" className="tg-icon-btn ch-help" aria-label={schoolTexts.memoTitle} onClick={() => setHelp({ memo: true })}><b>?</b></button> : null}
        <MusicToggle />
      </header>

      {touring ? null : <SchoolStrip course={chatCourse} key={String(help)} onStart={() => setHelp({ lesson: nextLesson() ?? "talk" })} />}

      <div className="ch-scroll">
        {q && !touring ? null : (
          <>
            <Line news={byTime.filter((n) => n.isNew)} />
            {touring ? null : <MagpieSign magpie={magpie} onOpen={() => setSheet("magpie")} />}
            {luck && !touring ? (
              <button type="button" className="ch-luck" onClick={() => setPotion(true)}>
                <PotionBottle />
                <span><b>{luckTexts.title}</b><small>{luckTexts.sign}</small></span>
              </button>
            ) : null}
            {lucky && !touring ? (
              <a className="ch-luck" href={hrefFor({ name: "questChat", id: lucky.id })}>
                <Head who={lucky} size={40} />
                <b>{luckTexts.waiting(lucky.name)}</b>
              </a>
            ) : null}
            <div className="ch-signs">
              <button type="button" onClick={() => setSheet("pocket")}>
                <b>Карман</b>
                <small>{pocket ? `Новостей: ${pocket}` : "Пусто"}</small>
              </button>
              <button type="button" className={weekly && !weekly.verdict ? "is-open" : undefined} onClick={() => setSheet("case")}>
                <b>{dialogTexts.caseTitle}</b>
                <small>{!weekly ? "Пока закрыто" : weekly.verdict ? "Закрыто" : `Опрошено ${weekly.heard.length} из 3`}</small>
              </button>
              {contacts.some((c) => kindOf(c.id) === "gnome") ? (
                <button type="button" onClick={() => setSheet("friends")}>
                  <b>Дружба</b>
                  <small>Что дают ♥</small>
                </button>
              ) : null}
            </div>
          </>
        )}

        {(asList || q) && !touring ? (
          <ul className="ch-rows">
            {rows.map((n) => <Row key={n.contact.id} of={n} bird={n.contact.id === bird} />)}
            {newPupil ? (
              <li>
                <a className="ch-row has-news" href={hrefFor({ name: "questChat", id: newPupil.id })} onClick={() => writePupil(newPupil.id, { found: true })}>
                  <Head who={newPupil} size={50} />
                  <span>
                    <b>{newPupil.found.title}</b>
                    <small>{newPupil.found.text}</small>
                  </span>
                </a>
              </li>
            ) : null}
            {rows.length === 0 && !newPupil ? <li className="ch-nobody">{questChatConfig.emptySearch}</li> : null}
          </ul>
        ) : (
          <House neighbours={neighbours} bird={touring ? undefined : bird} />
        )}
        {touring || q ? null : <RebelMark place="chats" />}
      </div>

      {sheet === "pocket" ? <PocketSheet contacts={contacts} title={radioTexts.title} onClose={closeSheet} /> : null}
      {sheet === "friends" ? <FriendshipSheet onClose={closeSheet} /> : null}
      {sheet === "magpie" && magpie.hint ? (
        <MagpieSheet magpie={{ ...magpie, hint: magpie.hint }} onPocket={() => setSheet("pocket")} onCase={() => setSheet("case")} onClose={closeSheet} />
      ) : null}
      {sheet === "case" ? <CaseSheet contacts={contacts} onDone={() => setTurn((n) => n + 1)} onClose={closeSheet} /> : null}
      {potion && !touring && !help ? <PotionScene onDone={takeLuck} onClose={takeLuck} /> : null}
      <ChatHelp state={help} onChange={setHelp} onTour={() => { setHelp(null); setQuery(""); setTouring(true); }} />
      {touring ? <Tour steps={houseTour} finish={schoolTexts.toSchool} skip={schoolTexts.later} onDone={() => endTour(true)} onSkip={() => endTour(false)} /> : null}
      <QuestBottomBar active="questChats" />
    </section>
  );
}
