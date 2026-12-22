import { useState, useSyncExternalStore, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { questPass as t } from "../../config/questPass";
import { choosePass, getPass, isPassReady, signInWithPhrase, subscribePass } from "../../lib/questPass";
import { sfxLocked, sfxSuccess } from "../../lib/sfx";
import "../../styles/quest-pass.css";
import { Sheet } from "./StorySheet";

const usePass = () => useSyncExternalStore(subscribePass, getPass);

const when = (at: string) =>
  new Date(at).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

function PhraseForm() {
  const [phrase, setPhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const enter = async (event: FormEvent) => {
    event.preventDefault();
    if (!phrase.trim() || busy) return;
    setBusy(true);
    setMessage(null);
    const result = await signInWithPhrase(phrase);
    setBusy(false);
    if (result === "ok") {
      sfxSuccess();
      return;
    }
    sfxLocked();
    setMessage(t[result]);
  };

  return (
    <form className="qp-pass" onSubmit={(event) => void enter(event)}>
      <label>
        {t.label}
        <input
          value={phrase}
          onChange={(event) => setPhrase(event.target.value)}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          disabled={busy}
        />
      </label>
      {message ? <p role="alert">{message}</p> : null}
      <button type="submit" disabled={busy || !phrase.trim()}>
        {busy ? t.entering : t.enter}
      </button>
    </form>
  );
}

function PassBody() {
  const pass = usePass();
  if (pass.kind === "off" || pass.kind === "lost") {
    return (
      <>
        <p>{pass.kind === "off" ? t.note : t.lost}</p>
        <PhraseForm />
      </>
    );
  }
  if (pass.kind === "choice" && pass.isNew) {
    return (
      <div className="qp-pass">
        <p>{t.main}</p>
        <button type="button" className="is-main" onClick={() => void choosePass("cloud")}>
          {t.mainCloud} {when(pass.at)}
        </button>
        <button type="button" onClick={() => void choosePass("here")}>
          {t.mainHere}
        </button>
      </div>
    );
  }
  if (pass.kind === "choice") {
    return (
      <div className="qp-pass">
        <p>{t.choice}</p>
        <button type="button" onClick={() => void choosePass("here")}>
          {t.choiceHere}
        </button>
        <button type="button" onClick={() => void choosePass("cloud")}>
          {t.choiceCloud} {when(pass.at)}
        </button>
      </div>
    );
  }
  return (
    <p role="status">
      {pass.kind === "offline" && pass.why ? t.refused : t[pass.kind]}
      {pass.kind === "offline" && pass.why ? <small className="qp-pass-at">{pass.why}</small> : null}
      {pass.kind === "saved" && pass.at ? (
        <small className="qp-pass-at">
          {t.savedAt} {when(pass.at)}
        </small>
      ) : null}
    </p>
  );
}

/** In the rules on the map. */
export function PassSection() {
  if (!isPassReady) return null;
  return (
    <section className="qp-pass-section">
      <h3>{t.open}</h3>
      <PassBody />
    </section>
  );
}

/** In the prologue: a new device must not make her watch it all again. */
export function PassButton() {
  const [open, setOpen] = useState(false);
  if (!isPassReady) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        {t.openIntro}
      </button>
      {/* outside the prologue: its light text would not be seen on the white sheet */}
      {open
        ? createPortal(
            <Sheet label={t.open} onClose={() => setOpen(false)}>
              <PassBody />
            </Sheet>,
            document.body,
          )
        : null}
    </>
  );
}

/** Comes by itself when the copy cannot go on without her. */
export default function PassNotice() {
  const pass = usePass();
  const [closed, setClosed] = useState<string | null>(null);
  if ((pass.kind !== "choice" && pass.kind !== "lost") || closed === pass.kind) return null;
  const close = () => setClosed(pass.kind);
  const title = pass.kind !== "choice" ? t.open : pass.isNew ? t.mainTitle : t.choiceTitle;
  return (
    <Sheet label={title} onClose={close}>
      <PassBody />
      <button type="button" className="quest-sheet-close" onClick={close}>
        {t.later}
      </button>
    </Sheet>
  );
}
