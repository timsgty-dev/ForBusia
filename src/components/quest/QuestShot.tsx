import { usePaperPhoto } from "../../lib/paperPhotos";

/** One of their photos as a snapshot with a caption. */
export function QuestShot({ photo, label }: { photo?: string; label: string }) {
  const src = usePaperPhoto(photo);
  return (
    <figure className="tr-shot">
      {src ? <img src={src} alt="" /> : <span />}
      <figcaption>{label}</figcaption>
    </figure>
  );
}
