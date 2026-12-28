import { useEffect, useRef } from "react";
import type { Art } from "../../config/questFactions";
import * as film from "../../lib/bureauFilm/art";
import { drawStranger } from "../../lib/film/stranger";
import { drawImpostor } from "../../lib/riotFilm/portrait";
import { drawGnome } from "../../lib/gnomesFilm/figures";
import { ParagraphHead } from "./BureauScenes";
import { FigureArt } from "./chat/Figure";
import { NedHead } from "./NedFigure";
import { OreshekSprite } from "./OreshekSprite";
import "../../styles/quest-hq.css";

/* The faces of «Фракции»: every one is the drawing she already knows from the quest. */

/** The one of the films, drawn on a canvas. */
function FilmFace({ who }: { who: "papa" | "reporter" | "stranger" | "impostor" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, 300, 360);
    c.save();
    if (who === "impostor") drawImpostor(c, 300, 360);
    else if (who === "stranger") {
      c.translate(150, 440);
      c.scale(1.35, 1.35);
      drawStranger(c, true, { rim: 0.9, wind: 0.35 });
    } else {
      c.translate(150, who === "papa" ? 120 : 140);
      c.scale(0.7, 0.7);
      drawGnome(c, who, { t: 0.6, arm: who === "reporter" ? "notebook" : "down" });
    }
    c.restore();
  }, [who]);
  return <canvas ref={ref} width={300} height={360} aria-hidden="true" />;
}

/** The heads of the departments come from the film «Лифт»: the frame of each, head and shoulders. */
const heads = {
  friday: { view: "-95 -442 190 228", art: () => film.fridayBack() + film.fridayFront() + film.fridayArm() },
  monday: { view: "-100 -495 200 240", art: film.monday },
  wednesday: { view: "-90 -475 180 216", art: film.wednesday },
  thursday: { view: "-105 -385 210 252", art: film.thursday },
  tuesday: { view: "-90 -395 180 216", art: film.tuesday },
};

function BureauFace({ who }: { who: Extract<Art, { kind: "bureau" }>["who"] }) {
  if (who === "paragraf") {
    return (
      <svg viewBox="-27 -30 54 66" aria-hidden="true">
        <path d="M-24 36Q-24 15-9 13H9Q24 15 24 36Z" fill="#5b616c" />
        <path d="M-6 13L0 24L6 13Z" fill="#f4f3ee" />
        <ParagraphHead face="dull" />
      </svg>
    );
  }
  if (who === "ned") {
    return (
      <svg viewBox="4 0 64 78" aria-hidden="true">
        <path d="M8 78Q8 56 28 54H44Q64 56 64 78Z" fill="#5d7268" />
        <NedHead mood="glad" />
      </svg>
    );
  }
  const head = heads[who];
  return <svg viewBox={head.view} aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<defs>${film.defs}</defs>${head.art()}` }} />;
}

export function Portrait({ art }: { art: Art }) {
  if (art.kind === "oreshek") return <OreshekSprite mood="idle" pokes={0} />;
  if (art.kind === "film") return <FilmFace who={art.who} />;
  if (art.kind === "bureau") return <BureauFace who={art.who} />;
  return (
    <svg viewBox="-29 -76 58 76" aria-hidden="true">
      <FigureArt who={art} />
    </svg>
  );
}
