import { useRef, useState } from "react";
import { questConfig } from "../../../config/quest";
import { questBureau } from "../../../config/questBureau";
import { raidTexts } from "../../../config/questRaids";
import { cityTexts } from "../../../config/questCity";
import { gnomeTexts } from "../../../config/questGnomes";
import { hrefFor } from "../../../hooks/useRoute";
import { rideHref } from "../../../lib/rideHref";
import { districtStatus, holderOf } from "../../../lib/questBureau";
import { sfxRustle } from "../../../lib/sfx";
import { shrinkPhoto } from "../../../lib/shrinkPhoto";
import { writeLand } from "../../../storage/questLands";
import { PhotoInput } from "../PhotoInput";

/** There are dozens of districts, and all the photos share one small storage. */
const PHOTO_SIDE = 320;

type Props = {
  land: { id: string; name: string; polish: string; lat: number; lon: number };
  /** Open from the start, nothing to do. */
  old: boolean;
  photo?: string;
  /** Under the Bureau: grey, or given back. */
  bureau?: "held" | "free";
  onOpened: () => void;
  onClose: () => void;
};

/** The card of a district without a gnome: a photo from there drives the fog away. */
export function LandSheet({ land, old, photo, bureau, onOpened, onClose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const t = cityTexts.land;
  const visited = old || Boolean(photo);
  const b = questBureau.map;
  const held = bureau === "held";
  const status = held ? districtStatus(land.id) : undefined;
  const lit = bureau ? !held : visited;
  /** She can do something about it right now. */
  const active = status !== undefined && ["open", "far", "raid"].includes(status);
  const text = held ? b.heldText : visited || !bureau ? (old ? t.old : photo ? t.visited : t.task) : b.freeText;

  const take = async (picked: File) => {
    let next: string;
    try {
      next = await shrinkPhoto(picked, PHOTO_SIDE);
    } catch {
      setError(gnomeTexts.photoError);
      return;
    }
    if (!writeLand(land.id, next)) {
      setError(gnomeTexts.storageError);
      return;
    }
    sfxRustle();
    onOpened();
  };

  return (
    <div className="quest-sheet-backdrop" onClick={onClose}>
      <div className="quest-sheet ct-sheet" role="dialog" aria-modal="true" aria-labelledby="land-title" onClick={(event) => event.stopPropagation()}>
        {photo ? <img className="ct-land-photo" src={photo} alt={t.photo} /> : null}
        <span className={`ct-land-state${lit ? " is-lit" : ""}`}>{bureau ? (held ? b.held : b.free) : lit ? t.lit : t.fog}</span>
        <h2 id="land-title">{land.name}</h2>
        <p className="ct-land-polish">{land.polish}</p>
        <p>{text}</p>
        {status ? <p>{raidTexts.status[status]}</p> : null}
        {error ? <p role="alert">{error}</p> : null}
        {active ? (
          <a className="quest-task-go quest-sheet-go" href={hrefFor({ name: "questBureau", id: land.id })}>
            {b.toDistrict}
          </a>
        ) : status === "office" ? (
          <a className="quest-task-go quest-sheet-go" href={hrefFor({ name: "questBureau", id: holderOf(land.id)?.id })}>
            {b.toOffice}
          </a>
        ) : null}
        {visited || held ? null : (
          <>
            <button type="button" className="quest-sheet-done" onClick={() => inputRef.current?.click()}>
              {t.shoot}
            </button>
            <div className="ct-sheet-way">
              <a href={rideHref(land)} target="_blank" rel="noreferrer">
                {cityTexts.ride}
              </a>
            </div>
            <PhotoInput inputRef={inputRef} onPick={take} camera />
          </>
        )}
        <button type="button" className="quest-sheet-close" onClick={onClose}>
          {questConfig.closeLabel}
        </button>
      </div>
    </div>
  );
}
