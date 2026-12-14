import { useState } from "react";
import { editing as t, questPaper } from "../../config/questPaper";
import { FILM_END, filmTimes, makeFilm } from "../../lib/editorFilm/film";
import { editorSounds, prepareEditorVoice } from "../../lib/editorFilm/sounds";
import { loadImages } from "../../lib/film/images";
import { isPhotoRef, readPhoto } from "../../lib/paperPhotos";
import { playStrangerTheme } from "../../lib/strangerTheme";
import type { PaperState } from "../../storage/questPaper";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";

type Props = { paper: PaperState; onFinish: () => void; onClose: () => void };

const MAX_PHOTOS = 6;
/** His theme leaves room for the sounds of things. */
const THEME_VOLUME = 0.62;
/** It steps back for his breath and for the pen, and is loudest at the great moments. */
const themeLevels = [
  [filmTimes.FACE, 0.6],
  // the drop lands: he is seen in front of the clock, the presses start
  [filmTimes.FULL - 0.15, 1.5],
  [filmTimes.FREEZE, 0.35],
  // he turns round, then midnight
  [filmTimes.TURN, 1.15],
  [filmTimes.TURN + 1.3, 1.3],
  [filmTimes.MIDNIGHT - 0.15, 1.42],
] as const;

async function loadPhotos(paper: PaperState) {
  const refs = [...Object.values(paper.items), ...paper.stories]
    .map((item) => item?.photo)
    .filter((photo) => photo !== undefined)
    .slice(0, MAX_PHOTOS);
  const photos = await loadImages(
    refs.map((ref) => (isPhotoRef(ref) ? readPhoto(ref).catch(() => null) : ref)),
  );
  return photos.filter((photo) => photo !== null);
}

const loadFonts = () =>
  Promise.all(
    ['700 60px "Old Standard TT"', "700 60px Caveat"].map((font) =>
      document.fonts.load(font, "Газета XII"),
    ),
  );

const filmOf = (paper: PaperState): FilmSpec => ({
  label: "Редакция",
  closeLabel: "Выйти из редакции",
  end: FILM_END,
  lines: t.lines,
  finishAt: t.finishAt,
  // seen only the next day: there is nothing to wait for any more
  finish: paper.received ? questPaper.backAnswer : t.finish,
  endsOnPaper: true,
  picture: async () => {
    const [photos] = await Promise.all([inTime(loadPhotos(paper)), inTime(loadFonts())]);
    const headline = paper.items.main?.headline ?? "";
    return makeFilm({ name: questPaper.name, headline, sign: questPaper.letter.sign }, photos ?? []);
  },
  voices: prepareEditorVoice,
  sounds: editorSounds,
  playMusic: (from, isWanted, under) =>
    playStrangerTheme(from, isWanted, THEME_VOLUME, under(themeLevels)),
});

/** «За циферблатом»: a short film about the editor, cut to his theme. */
export function PaperEditing({ paper, onFinish, onClose }: Props) {
  const [film] = useState(() => filmOf(paper));
  return <FilmScreen film={film} onFinish={onFinish} onClose={onClose} />;
}
