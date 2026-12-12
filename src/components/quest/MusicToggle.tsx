import { useSyncExternalStore } from "react";
import { isQuestMusicOn, subscribeQuestMusic, toggleQuestMusic } from "../../lib/questMusic";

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
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="6.500" cy="18" r="2.500" fill="currentColor" />
        <circle cx="16.500" cy="16" r="2.500" fill="currentColor" />
        {on ? null : (
          <path d="M4 3l17 18" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" />
        )}
      </svg>
    </button>
  );
}
