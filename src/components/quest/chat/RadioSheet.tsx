import { useState } from "react";
import type { ChatContact } from "../../../config/questChat";
import { news, radioNames, radioTexts, stories, type RadioPerson, type Story } from "../../../config/questRadio";
import { hrefFor } from "../../../hooks/useRoute";
import { clockShift, setClockShift } from "../../../lib/authorClock";
import { cannotTell, cardOfText, checkStory, choose, openQuestion, readRadio, storyOf, takeNews } from "../../../lib/questRadio";
import type { RadioState } from "../../../storage/questRadio";
import { Sheet } from "./ChatSheets";
import { Head } from "./Figure";
import "../../../styles/quest-radio.css";

/** For the trial only: tomorrow, saved the way the author's menu does it, so «Сегодня» brings her progress back. */
async function nextDay() {
  const { saveMoment } = await import("../../../lib/questMoments");
  if (!clockShift()) await saveMoment("today");
  setClockShift(clockShift() + 86_400_000);
  window.location.reload();
}

/** Under a line that is news: she keeps it. */
export function TakeNews({ text }: { text: string }) {
  const card = cardOfText(text);
  const [taken, setTaken] = useState(() => Boolean(card && readRadio().pocket[card]));
  if (!card) return null;
  return (
    <button type="button" className="qr-take" disabled={taken} onClick={() => { takeNews(card); setTaken(true); }}>
      {taken ? radioTexts.taken : radioTexts.take}
    </button>
  );
}

type PocketProps = { contacts: ChatContact[]; title: string; onClose: () => void };

/** One story: who is waiting, her version of what happened, and then her decision. */
function StoryPage({ story, state, contacts, onClose, onChange }: { story: Story; state: RadioState; contacts: ChatContact[]; onClose: () => void; onChange: () => void }) {
  const [picks, setPicks] = useState(() => story.blanks.map(() => ""));
  const [who, setWho] = useState("");
  const [slot, setSlot] = useState(0);
  const cards = Object.keys(state.pocket).filter((c) => news[c]?.story === story.id);
  const waiting = contacts.flatMap((contact) => {
    const question = (story.people as string[]).includes(contact.id) ? openQuestion(contact.id, state) : null;
    return question ? [{ contact, question, later: cannotTell(contact.id, "", state) }] : [];
  });
  const check = state.checks[story.id];
  const choice = state.choices[story.id];
  const solved = check?.solved;
  const checked = check?.day === new Date().toDateString();
  const filling = !solved && !checked;

  /** The card goes into the chosen blank, and the next empty one is chosen. */
  const put = (card: string) => {
    const next = picks.map((p, i) => (i === slot ? card : p === card ? "" : p));
    setPicks(next);
    const empty = next.indexOf("");
    if (empty >= 0) setSlot(empty);
  };

  return (
    <>
      <p className="qr-intro">{story.intro}</p>
      {waiting.length ? (
        <section>
          <h3>Кто ждёт новостей</h3>
          <ul className="qr-waiting">
            {waiting.map(({ contact, question, later }) => (
              <li key={contact.id}>
                <a href={hrefFor({ name: "questChat", id: contact.id })} onClick={onClose}>
                  <Head who={contact} size={44} />
                  <span>
                    <b>{contact.name}</b>
                    {question.ask}
                    {(state.misses[contact.id] ?? 0) >= 2 ? <em>{question.nudge}</em> : null}
                    {later ? <small>{later}</small> : null}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="qr-main">
        <h3>{radioTexts.yours}</h3>
        {solved ? (
          <>
            <p className="qc-verdict">{radioTexts.done}</p>
            {choice ? (
              <p>
                <b>{radioTexts.chosen}:</b> {story.choice.options[choice.pick].pick}
              </p>
            ) : (
              <>
                <b>{story.choice.ask}</b>
                {story.choice.options.map((option, i) => (
                  <button key={option.pick} type="button" className="qr-choice" onClick={() => { choose(story.id, i); onChange(); }}>
                    {option.pick}
                  </button>
                ))}
              </>
            )}
          </>
        ) : cards.length ? (
          <>
            {story.who ? (
              <div className="qr-who">
                <b>{radioTexts.who}</b>
                {story.who.options.map((name) => (
                  <button key={name} type="button" aria-pressed={who === name} disabled={checked} onClick={() => setWho(name)}>
                    {name}
                  </button>
                ))}
              </div>
            ) : null}
            {story.blanks.map((blank, i) => (
              <button key={blank.before} type="button" className="qr-slot" aria-pressed={filling && slot === i} disabled={checked} onClick={() => setSlot(i)}>
                <b>{blank.before}</b>
                <span>{picks[i] ? news[picks[i]].text : "…"}</span>
              </button>
            ))}
            {checked ? <p>{radioTexts.wrong.replace("{n}", String(check!.wrong))} Завтра можно ещё раз.</p> : null}
            {filling ? (
              <button type="button" className="qc-main" disabled={picks.some((p) => !p) || Boolean(story.who && !who)} onClick={() => { checkStory(story.id, picks, who); onChange(); }}>
                {radioTexts.check}
              </button>
            ) : null}
          </>
        ) : null}
      </section>

      <section>
        <h3>{filling && cards.length ? "Нажми новость, она встанет в пропуск" : radioTexts.have}</h3>
        {cards.length ? (
          <ul className="qr-cards">
            {cards.map((c) => {
              const from = contacts.find((p) => p.id === news[c].from);
              return (
                <li key={c}>
                  <button type="button" className={picks.includes(c) ? "is-used" : undefined} disabled={!filling} onClick={() => put(c)}>
                    {from ? <Head who={from} size={34} /> : null}
                    <span>
                      {news[c].text}
                      <small>{[radioNames[news[c].from], news[c].secret && radioTexts.secret, state.pocket[c] === "rumor" && radioTexts.rumor].filter(Boolean).join(" · ")}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="qc-empty">{radioTexts.empty}</p>
        )}
      </section>
    </>
  );
}

/** Her pocket: every story that has begun, one on screen at a time. */
export function PocketSheet({ contacts, title, onClose }: PocketProps) {
  const [state, setState] = useState(readRadio);
  const open = stories.filter((s) => state.opened[s.id]);
  // from a chat: his story; from the list: the first one still undecided
  const here = storyOf(window.location.hash.split("/").pop() as RadioPerson);
  const [id, setId] = useState(() => (here && state.opened[here.id] ? here : open.find((s) => !state.choices[s.id]) ?? open[0])?.id);
  const story = open.find((s) => s.id === id);
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="qr-intro">{radioTexts.how}</p>
      {open.length > 1 ? (
        <nav className="qr-tabs">
          {open.map((s) => (
            <button key={s.id} type="button" aria-pressed={s.id === id} onClick={() => setId(s.id)}>
              {state.choices[s.id] ? "✓ " : ""}
              {s.title}
            </button>
          ))}
        </nav>
      ) : null}
      {story ? (
        <>
          {open.length > 1 ? null : <h3 className="qr-title">{story.title}</h3>}
          <StoryPage key={story.id} story={story} state={state} contacts={contacts} onClose={onClose} onChange={() => setState(readRadio())} />
        </>
      ) : (
        <p className="qc-empty">{radioTexts.empty}</p>
      )}
      {import.meta.env.DEV ? (
        <button type="button" className="qr-next" onClick={() => void nextDay()}>
          {radioTexts.next}
        </button>
      ) : null}
    </Sheet>
  );
}
