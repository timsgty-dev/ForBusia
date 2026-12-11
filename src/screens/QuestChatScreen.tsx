import { Fragment, useEffect, useRef, useState } from "react";
import { ChatAvatar } from "../components/quest/ChatAvatar";
import { chatContacts, questChatConfig, type ChatContact } from "../config/questChat";
import { hrefFor } from "../hooks/useRoute";
import { formatClock, formatDay } from "../lib/chatTime";
import { readChat, writeChat, type ChatMessage } from "../storage/questChat";

type Props = { id: string };

const MAX_HEARTS = 5;

/** Replies to every message of mine after the contact's last one. */
function pendingReplies(contact: ChatContact, messages: ChatMessage[]): string[] {
  if (contact.replies.length === 0) return [];
  const answeredUpTo = messages.map((m) => m.from).lastIndexOf("them");
  let sent = 0;
  const texts: string[] = [];
  messages.forEach((message, index) => {
    // seed messages are the prologue, they don't use up replies
    if (message.from !== "me" || message.id.startsWith("seed-")) return;
    const suggestion = contact.suggestions.indexOf(message.text);
    const reply =
      contact.replies[suggestion] ?? contact.replies[sent % contact.replies.length];
    sent += 1;
    if (index > answeredUpTo) texts.push(reply);
  });
  return texts;
}

/** One conversation, Telegram-style. */
export function QuestChatScreen({ id }: Props) {
  const contact = chatContacts.find((c) => c.id === id) ?? null;
  const [messages, setMessages] = useState<ChatMessage[]>(() => readChat(id));
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  // Answers unanswered messages, also ones left when the chat was closed early.
  useEffect(() => {
    if (!contact) return;
    const replies = pendingReplies(contact, messages);
    if (replies.length === 0) return;
    const typingTimer = window.setTimeout(() => setTyping(true), 500);
    const replyTimer = window.setTimeout(() => {
      const at = Date.now();
      const next = [
        ...messages,
        ...replies.map((text, i) => ({ id: `t-${at}-${i}`, from: "them" as const, text, at })),
      ];
      setTyping(false);
      setMessages(next);
      writeChat(contact.id, next);
    }, 1600 + Math.min(replies.join("").length * 25, 1600));
    return () => {
      window.clearTimeout(typingTimer);
      window.clearTimeout(replyTimer);
    };
  }, [contact, messages]);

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
    const mine: ChatMessage = {
      id: `m-${Date.now()}`,
      from: "me",
      text,
      at: Date.now(),
    };
    const next = [...messages, mine];
    setMessages(next);
    writeChat(contact.id, next);
    setDraft("");
  };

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
            aria-label={`${contact.hearts} из ${MAX_HEARTS} сердечек`}
          >
            {Array.from({ length: MAX_HEARTS }, (_, i) => (
              <span key={i} className={i < contact.hearts ? "is-full" : undefined}>
                {i < contact.hearts ? "♥" : "♡"}
              </span>
            ))}
          </span>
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
                    <span className="tg-text">{message.text}</span>
                    <span className="tg-meta">
                      {formatClock(message.at)}
                      {mine ? <span className="tg-ticks">✓✓</span> : null}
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
        {contact.suggestions.length ? (
          <div className="tg-suggestions" aria-label="Подсказки">
            {contact.suggestions.map((text) => (
              <button key={text} type="button" onClick={() => send(text)}>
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
      </div>
    </section>
  );
}
