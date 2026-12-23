import { useMemo, useState } from "react";
import { ChatAvatar } from "../components/quest/ChatAvatar";
import { CaseSheet } from "../components/quest/chat/ChatSheets";
import { MusicToggle } from "../components/quest/MusicToggle";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { questChatConfig } from "../config/questChat";
import { caseTexts, DELETED, dialogTexts, STAFF_ID } from "../config/questDialog";
import { hrefFor } from "../hooks/useRoute";
import { formatListTime } from "../lib/chatTime";
import { openContacts } from "../lib/gnomeChat";
import { hasNews } from "../lib/gnomeTrust";
import { isOnline, kindOf, staffMembers, staffPreview, statusOf, weekCase } from "../lib/questDialog";
import { pupilByCode } from "../lib/questPupils";
import { readPupil, writePupil } from "../storage/questPupils";
import { readChat, type ChatMessage } from "../storage/questChat";
import "../styles/quest-chat.css";

const filters = ["Все", "Люди", "Гномы"] as const;

const preview = (m: ChatMessage) => {
  const text = m.text.startsWith(DELETED) ? dialogTexts.deleted : m.forwarded ? `↪ ${m.text}` : m.text;
  return `${m.from === "me" ? "Вы: " : ""}${text}`;
};

/** The list of people: who is around now, the pinned things, then the talks. */
export function QuestChatsScreen() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("Все");
  const [caseOpen, setCaseOpen] = useState(false);
  const [, setTurn] = useState(0);

  const contacts = useMemo(openContacts, []);
  const rows = contacts
    .map((contact) => ({ contact, isNew: hasNews(contact.id), last: readChat(contact.id).at(-1) ?? null }))
    // news first, then the newest conversation
    .sort((a, b) => Number(b.isNew) - Number(a.isNew) || (b.last?.at ?? 0) - (a.last?.at ?? 0));
  const online = contacts.filter(isOnline);
  const staff = staffMembers().length > 0;
  const weekly = weekCase(contacts);

  const q = query.trim().toLocaleLowerCase("ru");
  // the code from his card: a new contact appears
  const coded = pupilByCode(query);
  const newPupil = coded && !readPupil(coded.id).found ? coded : null;
  const visible = rows.filter(({ contact }) => {
    if (q) return contact.name.toLocaleLowerCase("ru").includes(q) || contact.id === coded?.id;
    return filter === "Все" || (kindOf(contact.id) === "gnome") === (filter === "Гномы");
  });

  return (
    <section className="quest-page qc" aria-labelledby="chats-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "home" })} aria-label="На главный экран">←</a>
        <h1 id="chats-title" className="tg-header-title">{questChatConfig.title}</h1>
        <MusicToggle />
      </header>

      <div className="tg-search">
        <span aria-hidden="true">🔍</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={questChatConfig.searchPlaceholder}
          aria-label={questChatConfig.searchPlaceholder}
        />
      </div>

      <div className="qc-scroll">
        {!q && online.length ? (
          <div className="qc-online" aria-label="Сейчас в сети">
            {online.map((c) => (
              <a key={c.id} href={hrefFor({ name: "questChat", id: c.id })}>
                <span><ChatAvatar contact={c} size={50} /></span>
                <small>{c.name}</small>
              </a>
            ))}
          </div>
        ) : null}

        {!q ? (
          <div className="qc-pinned">
            {staff ? (
              <a href={hrefFor({ name: "questChat", id: STAFF_ID })}>
                <i aria-hidden="true">🏛️</i>
                <b>{dialogTexts.staffName}</b>
                <small>{staffPreview()}</small>
                {hasNews(STAFF_ID) ? <em role="img" aria-label="Новое" /> : null}
              </a>
            ) : null}
            <button type="button" onClick={() => setCaseOpen(true)}>
              <i aria-hidden="true">🗂️</i>
              <b>{dialogTexts.caseTitle}</b>
              <small>{!weekly ? caseTexts.need : weekly.verdict ? "Закрыто до следующей недели" : weekly.file.title}</small>
              {weekly && !weekly.verdict ? <em role="img" aria-label="Открыто" /> : null}
            </button>
          </div>
        ) : null}

        <div className="qc-filters">
          {filters.map((f) => (
            <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>

        <ul className="tg-list">
          {visible.map(({ contact, isNew, last }) => (
            <li key={contact.id}>
              <a className={`tg-row${isNew ? " is-new" : ""}`} href={hrefFor({ name: "questChat", id: contact.id })}>
                <span className={`qc-face${isOnline(contact) ? " is-on" : ""}`}>
                  <ChatAvatar contact={contact} size={54} />
                </span>
                <span className="tg-row-main">
                  <span className="tg-row-top">
                    <strong>{contact.name}</strong>
                    {last ? <time>{formatListTime(last.at)}</time> : null}
                  </span>
                  <span className="tg-row-preview">{last ? preview(last) : statusOf(contact)}</span>
                  {isNew ? <i className="tg-new" role="img" aria-label="Новое сообщение" /> : null}
                </span>
              </a>
            </li>
          ))}
          {newPupil ? (
            <li>
              <a className="tg-row is-new" href={hrefFor({ name: "questChat", id: newPupil.id })} onClick={() => writePupil(newPupil.id, { found: true })}>
                <ChatAvatar contact={{ name: newPupil.name, emoji: newPupil.emoji, color: newPupil.color, photo: null }} size={54} />
                <span className="tg-row-main">
                  <span className="tg-row-top"><strong>{newPupil.found.title}</strong></span>
                  <span className="tg-row-preview">{newPupil.found.text}</span>
                  <i className="tg-new" role="img" aria-label="Новый контакт" />
                </span>
              </a>
            </li>
          ) : null}
          {visible.length === 0 && !newPupil ? <li className="tg-empty">{questChatConfig.emptySearch}</li> : null}
        </ul>
      </div>

      {caseOpen ? <CaseSheet contacts={contacts} onDone={() => setTurn((n) => n + 1)} onClose={() => setCaseOpen(false)} /> : null}
      <QuestBottomBar active="questChats" />
    </section>
  );
}
