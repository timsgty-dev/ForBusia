import { useSyncExternalStore } from "react";
import { isQuestMusicOn, subscribeQuestMusic, toggleQuestMusic } from "../../lib/questMusic";
import { NoteIcon } from "./NoteIcon";

/** Switches the background music of all quest screens. */
export function MusicToggle() {
  const on = useSyncExternalStore(subscribeQuestMusic, isQuestMusicOn);
  return (
    <button
      type="button"
      className="tg-icon-btn tg-music"
      aria-label="Музыка"
      aria-pressed={on}
      onClick={toggleQuestMusic}
    >
      <NoteIcon crossed={!on} />
    </button>
  );
}
