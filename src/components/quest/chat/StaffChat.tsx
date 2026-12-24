import { useEffect, useRef, useState, type CSSProperties } from "react";
import { dialogTexts, STAFF_ID } from "../../../config/questDialog";
import { useKeptAtBottom } from "../../../hooks/useKeptAtBottom";
import { formatClock, formatDay } from "../../../lib/chatTime";
import { answerStaff, deliverStaffTalk, readContact, speaker, staffMembers, staffOptions } from "../../../lib/questDialog";
import { hasNews } from "../../../lib/gnomeTrust";
import { readChat } from "../../../storage/questChat";
import { Figure, Head } from "./Figure";
import { Stage } from "./Stage";

/** The gnomes of the staff quarrel; her one word takes a side. */
export function StaffChat() {
  // everything is saved at once, but heard one line after another
  const [shown, setShown] = useState(() => {
    deliverStaffTalk();
    const all = readChat(STAFF_ID);
    if (!hasNews(STAFF_ID)) return all.length;
    // today's quarrel is the news
    const day = formatDay(all.at(-1)?.at ?? 0);
    return all.length - [...all].reverse().findIndex((m, i, back) => m.from === "me" || formatDay(m.at) !== day || i === back.length - 1);
  });
  const listRef = useRef<HTMLDivElement>(null);
  useKeptAtBottom(listRef);
  const all = readChat(STAFF_ID);
  // the talks of the last days are enough: nobody rereads who snored in October
  const messages = all.slice(Math.max(0, shown - 60), shown);
  const coming = all[shown];
  const speaks = coming?.who ? speaker(coming.who) : null;
  const options = coming ? [] : staffOptions();
  const hear = () => setShown((n) => Math.min(n + 1, readChat(STAFF_ID).length));

  useEffect(() => {
    if (!coming) return;
    const timer = window.setTimeout(hear, 300 + Math.min(Math.max(coming.text.length * 32, 600), 1900));
    return () => window.clearTimeout(timer);
  }, [shown, coming?.id]);

  useEffect(() => {
    readContact(STAFF_ID);
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  });

  return (
    <section className="quest-page tg-chat qc" style={{ "--c": "#9a86bd" } as CSSProperties} aria-label={dialogTexts.staffName}>
      <Stage
        name={dialogTexts.staffName}
        figure={staffMembers().slice(0, 3).map((id) => {
          const who = speaker(id);
          return who ? <Figure key={id} who={who} talk={id === coming?.who} /> : null;
        })}
      >
        <small>{dialogTexts.staffStatus}</small>
      </Stage>
      <div className="tg-messages" ref={listRef} onClick={hear}>
        <div className="tg-messages-inner" role="log" aria-label="Переписка">
          {all.length ? null : <p className="qc-empty">Пока тихо. Найми гнома, и тишина кончится.</p>}
          {messages.map((m) => {
            const who = m.who ? speaker(m.who) : null;
            return (
              <div key={m.id} className={`tg-msg is-last ${m.from === "me" ? "is-me" : "is-them"}`}>
                {who ? <Head who={who} size={36} /> : null}
                <div className="tg-bubble">
                  {who ? <b className="qc-who">{who.name}</b> : null}
                  <span className="tg-text">{m.text}</span>
                  <span className="tg-meta">{formatClock(m.at)}</span>
                </div>
              </div>
            );
          })}
          {speaks ? (
            <div className="tg-msg is-last is-them" aria-hidden="true">
              <Head who={speaks} size={36} />
              <div className="tg-bubble tg-typing"><i /><i /><i /></div>
            </div>
          ) : null}
        </div>
      </div>
      <div className="tg-compose">
        {options.length ? (
          <div className="ct-tray is-alone">
            <div className="ct-phrases is-answer">
              {options.map((option, i) => (
                <button key={option.say} type="button" onClick={() => { answerStaff(i); hear(); }}>
                  {option.say}
                </button>
              ))}
            </div>
          </div>
        ) : coming ? null : (
          <p className="tg-note">На сегодня наспорились.</p>
        )}
      </div>
    </section>
  );
}
