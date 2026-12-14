import { dialSprite, drawDial, drawTower } from "../editorFilm/art";
import { snapshotSprite } from "./art";

let url: string | null = null;

/** The last picture of the film «Вспышка» as an image for the board. */
export function snapshotUrl(): string {
  url ??= snapshotSprite((c) => {
    drawTower(c);
    drawDial(c, dialSprite(), 0, 0, 50, 13);
  }).toDataURL("image/jpeg", 0.9);
  return url;
}
