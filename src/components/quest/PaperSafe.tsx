import { useRef, useState } from "react";
import { safe as t } from "../../config/questPaper";
import { restoreCopy, saveCopy } from "../../lib/paperCopy";
import { sfxLocked, sfxRustle, sfxSuccess, sfxThud, sfxTick } from "../../lib/sfx";
import { Sheet } from "./StorySheet";

type Props = {
  /** Something is written already: there is what to hide and what to lose. */
  hasPaper: boolean;
  onRestored: () => void;
  onClose: () => void;
};

/** shut → open (the newspaper goes in or out) → shut again with a stamp. */
type Door = "shut" | "hiding" | "taking" | "stamped";

const pause = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

function SafeArt({ door }: { door: Door }) {
  return (
    <svg className={`sf-art is-${door}`} viewBox="0 0 240 170" aria-hidden="true">
      <path d="M0 158h240v12H0z" fill="#3a2415" />
      <path d="M58 150h16v12H58zM166 150h16v12h-16z" fill="#12161f" />
      <rect x="44" y="8" width="152" height="146" rx="8" fill="#26313f" stroke="#10151e" strokeWidth="3" />
      <rect x="60" y="22" width="120" height="118" rx="3" fill="#0b0f16" />
      <path d="M60 92h120" stroke="#2c3646" strokeWidth="3" />
      {/* what else he keeps there */}
      <path d="M70 92V66h9v26zM81 92V70h7v22zM90 92V63h10v29z" fill="#7a5a36" />
      <path d="M150 92V80h18v12zM153 80v-6h12v6z" fill="#8d7c5c" />
      <g className="sf-paper">
        <path d="M92 100h56v36H92z" fill="#efe6d0" stroke="#221d17" />
        <path d="M98 108h44M98 114h18v15H98zM121 115h21M121 120h21M121 125h21M121 130h14" fill="none" stroke="#221d17" strokeWidth="2" />
      </g>
      <g className="sf-door">
        <rect x="56" y="18" width="128" height="126" rx="4" fill="#34435a" stroke="#10151e" strokeWidth="3" />
        <rect x="66" y="28" width="108" height="106" rx="3" fill="none" stroke="#50627f" strokeWidth="2" />
        <g className="sf-wheel" stroke="#d9b25f" strokeWidth="5" strokeLinecap="round">
          <circle cx="120" cy="84" r="19" fill="none" />
          <path d="M120 58v52M94 84h52M102 66l36 36M138 66l-36 36" strokeWidth="3.500" />
          <circle cx="120" cy="84" r="6" fill="#d9b25f" />
        </g>
        <path d="M90 38h60v13H90z" fill="#d9b25f" />
        <text x="120" y="48" textAnchor="middle" fill="#221d17" fontSize="9" fontWeight="700" fontFamily="Georgia, serif">
          {t.plate}
        </text>
      </g>
      <g className="sf-stamp">
        <rect x="64" y="66" width="112" height="34" rx="3" fill="#f3ead6" stroke="#c8242b" strokeWidth="4" />
        <text x="120" y="89" textAnchor="middle" fill="#c8242b" fontSize="17" fontWeight="700" fontFamily="Georgia, serif">
          {t.stamp}
        </text>
      </g>
    </svg>
  );
}

/** The editor's safe: hides a second copy of the newspaper and gives it back. */
export function PaperSafe({ hasPaper, onRestored, onClose }: Props) {
  const [door, setDoor] = useState<Door>("shut");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [taking, setTaking] = useState(!hasPaper);
  const inputRef = useRef<HTMLInputElement>(null);

  const hide = async () => {
    setBusy(true);
    setMessage(null);
    setDoor("shut");
    try {
      const { saved, copied } = await saveCopy();
      if (!saved) {
        setMessage(copied ? t.onlyCopied : t.notSaved);
        return;
      }
      sfxRustle();
      setDoor("hiding");
      await pause(1500);
      sfxThud();
      sfxTick(true);
      setDoor("stamped");
      setMessage(copied ? t.savedAndCopied : t.saved);
    } catch {
      setMessage(t.notSaved);
    } finally {
      setBusy(false);
    }
  };

  const take = async (text: string) => {
    if (!text.trim()) return;
    setBusy(true);
    setMessage(null);
    const result = await restoreCopy(text);
    if (result === "ok") {
      sfxRustle();
      setDoor("taking");
      setMessage(t.restored);
      await pause(1800);
      sfxSuccess();
      onRestored();
      return;
    }
    sfxLocked();
    setMessage(result === "bad" ? t.wrongCopy : t.noRoom);
    setBusy(false);
  };

  return (
    <Sheet label={t.title} onClose={onClose}>
      <SafeArt door={door} />
      <p className="sf-note">
        {hasPaper ? t.note : t.noteEmpty}
        <b>{t.sign}</b>
      </p>
      {message ? (
        <p className="sf-message" role="status">
          {message}
        </p>
      ) : null}

      {hasPaper ? (
        <button type="button" className="market-button" disabled={busy} onClick={() => void hide()}>
          {door === "stamped" ? t.hideAgain : t.hide}
        </button>
      ) : null}

      {taking ? (
        <div className="sf-take">
          {hasPaper ? <p>{t.takeWarning}</p> : null}
          <button type="button" className="sf-file" disabled={busy} onClick={() => inputRef.current?.click()}>
            {t.takeFile}
          </button>
          <label>
            {t.takeText}
            <textarea
              rows={2}
              value=""
              disabled={busy}
              placeholder={t.takePlaceholder}
              onChange={(event) => void take(event.target.value)}
            />
          </label>
        </div>
      ) : (
        <button type="button" className="sf-more" disabled={busy} onClick={() => setTaking(true)}>
          {t.take}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".txt,text/plain"
        hidden
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = "";
          if (picked) void picked.text().then(take);
        }}
      />
    </Sheet>
  );
}
