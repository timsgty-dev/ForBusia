import { useEffect, useRef, useState } from "react";
import { dialogTexts, STAFF_ID } from "../../../config/questDialog";
import { hrefFor } from "../../../hooks/useRoute";
import { formatClock } from "../../../lib/chatTime";
import { answerStaff, deliverStaffTalk, readContact, speaker, staffOptions } from "../../../lib/questDialog";
import { readChat } from "../../../storage/questChat";
import { ChatAvatar } from "../ChatAvatar";

/** The gnomes of the staff quarrel; her one word takes a side. */
export function StaffChat() {
  const [, setTurn] = useState(() => {
    deliverStaffTalk();
    return 0;
  });
  const listRef = useRef<HTMLDivElement>(null);
  const messages = readChat(STAFF_ID);
  const options = staffOptions();

  useEffect(() => {
    readContact(STAFF_ID);
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  });

  return (
    <section className="quest-page tg-chat qc" aria-label={dialogTexts.staffName}>
      <header className="tg-header tg-chat-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "questChats" })} aria-label="К чатам">←</a>
        <div className="tg-chat-head">
          <strong>{dialogTexts.staffName}</strong>
          <small>{dialogTexts.staffStatus}</small>
        </div>
        <span className="qc-badge" aria-hidden="true">🏛️</span>
      </header>
      <div className="tg-messages" ref={listRef}>
        <div className="tg-messages-inner">
          {messages.length ? null : <p className="qc-empty">Пока тихо. Найми гнома, и тишина кончится.</p>}
          {messages.map((m) => {
            const who = m.who ? speaker(m.who) : null;
            return (
              <div key={m.id} className={`tg-msg is-last ${m.from === "me" ? "is-me" : "is-them"}`}>
                {who ? <ChatAvatar contact={{ name: who.name, emoji: who.emoji, color: who.color, photo: null }} size={34} /> : null}
                <div className="tg-bubble">
                  {who ? <b className="qc-who" style={{ color: who.color }}>{who.name}</b> : null}
                  <span className="tg-text">{m.text}</span>
                  <span className="tg-meta">{formatClock(m.at)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="tg-compose">
        {options.length ? (
          <div className="tg-suggestions">
            {options.map((option, i) => (
              <button key={option.say} type="button" onClick={() => { answerStaff(i); setTurn((n) => n + 1); }}>
                {option.say}
              </button>
            ))}
          </div>
        ) : (
          <p className="tg-note">На сегодня наспорились.</p>
        )}
      </div>
    </section>
  );
}
