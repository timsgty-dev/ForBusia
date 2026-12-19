import type { RefObject } from "react";

type Props = {
  inputRef: RefObject<HTMLInputElement | null>;
  onPick: (photo: File) => void;
  /** Opens the camera at once, not the gallery. */
  camera?: boolean;
};

/** The hidden file input behind a photo button; the same photo can be picked twice in a row. */
export function PhotoInput({ inputRef, onPick, camera }: Props) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      capture={camera ? "environment" : undefined}
      hidden
      onChange={(event) => {
        const picked = event.target.files?.[0];
        event.target.value = "";
        if (picked) onPick(picked);
      }}
    />
  );
}
