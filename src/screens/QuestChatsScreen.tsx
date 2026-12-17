import { useMemo, useState } from "react";
import { ChatAvatar } from "../components/quest/ChatAvatar";
import { MusicToggle } from "../components/quest/MusicToggle";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { questChatConfig } from "../config/questChat";
import { hrefFor } from "../hooks/useRoute";
import { formatListTime } from "../lib/chatTime";
import { openContacts } from "../lib/gnomeChat";
import { hasNews } from "../lib/gnomeTrust";
import { pupilByCode } from "../lib/questPupils";
import { readPupil, writePupil } from "../storage/questPupils";
import { readChat } from "../storage/questChat";

/** Telegram-like list of people: search on top, rows with round photo. */
export function QuestChatsScreen() {
  const [query, setQuery] = useState("");

  const rows = useMemo(
    () =>
      openContacts()
        .map((contact) => {
          const messages = readChat(contact.id);
          return { contact, isNew: hasNews(contact.id), last: messages[messages.length - 1] ?? null };
        })
        // newest conversation first, like Telegram
        .sort((a, b) => (b.last?.at ?? 0) - (a.last?.at ?? 0)),
    [],
  );

  const q = query.trim().toLocaleLowerCase("ru");
  // the code from his card: a new contact appears, the game comes first
  const coded = pupilByCode(query);
  const newPupil = coded && !readPupil(coded.id).played ? coded : null;
  const visible = q
    ? rows.filter(
        ({ contact }) => contact.name.toLocaleLowerCase("ru").includes(q) || contact.id === coded?.id,
      )
    : rows;

  return (
    <section className="quest-page" aria-labelledby="chats-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "home" })} aria-label="На главный экран">
          ←
        </a>
        <h1 id="chats-title" className="tg-header-title">
          {questChatConfig.title}
        </h1>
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

      <ul className="tg-list">
        {visible.map(({ contact, isNew, last }) => (
          <li key={contact.id}>
            <a className="tg-row" href={hrefFor({ name: "questChat", id: contact.id })}>
              <ChatAvatar contact={contact} size={54} />
              <span className="tg-row-main">
                <span className="tg-row-top">
                  <strong>{contact.name}</strong>
                  {last ? <time>{formatListTime(last.at)}</time> : null}
                </span>
                <span className="tg-row-preview">
                  {last
                    ? `${last.from === "me" ? "Вы: " : ""}${last.text}`
                    : contact.status}
                </span>
                {isNew ? <i className="tg-new" role="img" aria-label="Новое сообщение" /> : null}
              </span>
            </a>
          </li>
        ))}
        {newPupil ? (
          <li>
            <a
              className="tg-row"
              href={hrefFor({ name: "questPupil", id: newPupil.id })}
              onClick={() => writePupil(newPupil.id, { found: true })}
            >
              <ChatAvatar
                contact={{ name: newPupil.name, emoji: newPupil.emoji, color: newPupil.color, photo: null }}
                size={54}
              />
              <span className="tg-row-main">
                <span className="tg-row-top">
                  <strong>{newPupil.found.title}</strong>
                </span>
                <span className="tg-row-preview">{newPupil.found.text}</span>
                <i className="tg-new" role="img" aria-label="Новый контакт" />
              </span>
            </a>
          </li>
        ) : null}
        {visible.length === 0 && !newPupil ? (
          <li className="tg-empty">{questChatConfig.emptySearch}</li>
        ) : null}
      </ul>

      <QuestBottomBar active="questChats" />
    </section>
  );
}
