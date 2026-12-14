import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { questPaper as t } from "../../config/questPaper";
import { keepPhoto, usePaperPhoto } from "../../lib/paperPhotos";
import { sfxRustle } from "../../lib/sfx";
import { shrinkPhoto } from "../../lib/shrinkPhoto";
import type { PaperItem } from "../../storage/questPaper";

const PHOTO_SIDE = 900;
const SAVE_AFTER_MS = 500;

type SheetProps = { label: string; onClose: () => void; children: ReactNode };

export function Sheet({ label, onClose, children }: SheetProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="quest-sheet-backdrop" onClick={onClose}>
      <div
        className="quest-sheet market-sheet np-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(event) => event.stopPropagation()}
      >
        <h2>{label}</h2>
        {children}
      </div>
    </div>
  );
}

/** A question that has just appeared cannot be answered by the same double tap. */
const READ_MS = 700;

/** True a moment after `asked` becomes true. */
function useHadTimeToRead(asked: boolean) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!asked) return;
    const timer = window.setTimeout(() => setReady(true), READ_MS);
    return () => window.clearTimeout(timer);
  }, [asked]);
  return ready;
}

/** Deleting takes a second tap. */
function RemoveButton({ onRemove }: { onRemove: () => void }) {
  const [sure, setSure] = useState(false);
  const ready = useHadTimeToRead(sure);
  const onClick = () => {
    if (!sure) setSure(true);
    else if (ready) onRemove();
  };
  return (
    <button type="button" className="is-danger" onClick={onClick}>
      {sure ? t.removeSure : t.remove}
    </button>
  );
}

/** Nothing can be changed afterwards, so she is asked. */
export function SendSheet({ onSend, onClose }: { onSend: () => void; onClose: () => void }) {
  const ready = useHadTimeToRead(true);
  return (
    <Sheet label={t.sendSure} onClose={() => ready && onClose()}>
      <p>{t.sendNote}</p>
      <button type="button" className="market-button" disabled={!ready} onClick={onSend}>
        {t.sendYes}
      </button>
      <button type="button" className="quest-sheet-close" onClick={() => ready && onClose()}>
        {t.sendNo}
      </button>
    </Sheet>
  );
}

type StoryProps = {
  title: string;
  ask: string;
  item: PaperItem;
  textPlaceholder?: string;
  headlinePlaceholder: string;
  withDate?: boolean;
  withPhoto: boolean;
  /** False when there was no room to keep it. */
  onSave: (change: PaperItem) => boolean;
  onClose: () => void;
  /** Only for her own events: they can be moved and deleted. */
  onMove?: (dir: -1 | 1) => void;
  onRemove?: () => void;
};

/** One article of the newspaper: a photo from the phone and their words. */
export function StorySheet(props: StoryProps) {
  const { title, ask, item, onSave, onClose, onMove, onRemove } = props;
  const [headline, setHeadline] = useState(item.headline ?? "");
  const [date, setDate] = useState(item.date ?? "");
  const [text, setText] = useState(item.text ?? "");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const photo = usePaperPhoto(item.photo);
  const changed =
    headline !== (item.headline ?? "") || date !== (item.date ?? "") || text !== (item.text ?? "");

  const save = useCallback(
    (change: PaperItem) => {
      const saved = onSave(change);
      setError(saved ? null : t.storageError);
      return saved;
    },
    [onSave],
  );

  // the words are kept while she types, a closed app loses nothing
  useEffect(() => {
    if (!changed) return;
    const timer = window.setTimeout(() => save({ headline, date, text }), SAVE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [changed, headline, date, text, save]);

  const close = useCallback(() => {
    if (!changed || save({ headline, date, text })) onClose();
  }, [changed, headline, date, text, save, onClose]);

  const takePhoto = async (picked: File) => {
    try {
      const ref = await keepPhoto(await shrinkPhoto(picked, PHOTO_SIDE));
      if (save({ photo: ref })) sfxRustle();
    } catch {
      setError(t.photoError);
    }
  };

  return (
    <Sheet label={title} onClose={close}>
      <p>{ask}</p>
      {props.withPhoto ? (
        <button type="button" className="np-pick" onClick={() => inputRef.current?.click()}>
          {photo ? <img src={photo} alt="Ваша фотография" /> : null}
          <span>{item.photo ? t.changePhoto : t.addPhoto}</span>
        </button>
      ) : null}
      {props.withDate ? (
        <label>
          {t.dateLabel}
          <input
            value={date}
            maxLength={30}
            placeholder={t.datePlaceholder}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
      ) : null}
      <label>
        {t.headlineLabel}
        <input
          value={headline}
          maxLength={80}
          placeholder={props.headlinePlaceholder}
          onChange={(event) => setHeadline(event.target.value)}
        />
      </label>
      <label>
        {t.textLabel}
        <textarea
          value={text}
          rows={6}
          maxLength={2000}
          placeholder={props.textPlaceholder}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      {error ? <p role="alert">{error}</p> : null}
      <button type="button" className="market-button" onClick={close}>
        {t.done}
      </button>
      {onMove && onRemove ? (
        <div className="np-tools">
          <button type="button" onClick={() => onMove(-1)}>
            ↑ {t.moveUp}
          </button>
          <button type="button" onClick={() => onMove(1)}>
            ↓ {t.moveDown}
          </button>
          <RemoveButton onRemove={onRemove} />
        </div>
      ) : null}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = "";
          if (picked) void takePhoto(picked);
        }}
      />
    </Sheet>
  );
}

type PageProps = {
  /** Undefined for a new page. */
  name?: string;
  onDone: (name: string) => void;
  onClose: () => void;
  onRemove?: () => void;
};

/** The name of her own page. */
export function PageSheet({ name, onDone, onClose, onRemove }: PageProps) {
  const [value, setValue] = useState(name ?? "");
  return (
    <Sheet label={name === undefined ? t.newPage : t.editPage} onClose={onClose}>
      <label>
        {t.pageName}
        <input
          value={value}
          maxLength={24}
          placeholder={t.pageNamePlaceholder}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>
      <div className="np-ideas">
        {t.pageIdeas.map((idea) => (
          <button key={idea} type="button" onClick={() => setValue(idea)}>
            {idea}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="market-button"
        disabled={!value.trim()}
        onClick={() => onDone(value.trim())}
      >
        {name === undefined ? t.createPage : t.done}
      </button>
      {onRemove ? (
        <div className="np-tools">
          <RemoveButton onRemove={onRemove} />
        </div>
      ) : null}
    </Sheet>
  );
}
