import { useRef, useState } from "react";
import { restoring as t } from "../../config/questPaper";
import { hrefFor } from "../../hooks/useRoute";
import { restoreQuest } from "../../lib/paperCopy";
import { sfxLocked } from "../../lib/sfx";

/** The phone has lost everything, but the file from the safe is still there. */
export function RestoreQuest() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const take = async (text: string) => {
    if (!text.trim()) return;
    setBusy(true);
    setMessage(null);
    const result = await restoreQuest(text);
    if (result === "ok") {
      // a reload also clears what the screens remember in memory
      window.location.hash = hrefFor({ name: "quest" }).slice(1);
      window.location.reload();
      return;
    }
    sfxLocked();
    setMessage(result === "bad" ? t.wrongCopy : t.noRoom);
    setBusy(false);
  };

  if (!open) {
    return (
      <button type="button" className="quest-restore-open" onClick={() => setOpen(true)}>
        {t.open}
      </button>
    );
  }
  return (
    <div className="quest-restore">
      <p>{t.note}</p>
      <button type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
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
      {message ? <p role="alert">{message}</p> : null}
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
    </div>
  );
}
