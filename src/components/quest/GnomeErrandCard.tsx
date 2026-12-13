import { useRef, useState } from "react";
import { gnomeTexts as t, type GnomeContact } from "../../config/questGnomes";
import { GNOME_PHOTO_SIDE, shrinkPhoto } from "../../lib/shrinkPhoto";
import { writeGnome } from "../../storage/questGnomes";
import "../../styles/quest-gnomes.css";

type Props = { gnome: GnomeContact; busy: boolean; onSent: () => void };

/** What the gnome wants: a photo brings his trust to four hearts. */
export function GnomeErrandCard({ gnome, busy, onSent }: Props) {
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const take = async (picked: File) => {
    try {
      const errand = await shrinkPhoto(picked, GNOME_PHOTO_SIDE);
      if (writeGnome(gnome.id, { errand })) onSent();
      else setError(t.storageError);
    } catch {
      setError(t.photoError);
    }
  };

  return (
    <div className="gm-errand">
      <span>
        <strong>{t.errandTitle}</strong>
        {gnome.errand.ask}
      </span>
      <button type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
        {t.errandSend}
      </button>
      {error ? <p role="alert">{error}</p> : null}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = "";
          if (picked) void take(picked);
        }}
      />
    </div>
  );
}
