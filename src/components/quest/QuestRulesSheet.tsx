import { questBureau } from "../../config/questBureau";
import { isBureauOpen } from "../../lib/questBureau";
import { markerMeta, markerOrder, questRulesConfig } from "../../config/questMarkers";
import { cityTexts } from "../../config/questCity";
import { balloons, cloud, hiddenGnome, looks, noEntry } from "./city/art";
import "../../styles/quest-city.css";
import { PassSection } from "./QuestPass";
import { QuestPinIcon } from "./QuestPin";
import { RestoreQuest } from "./RestoreQuest";

/** Sample faces for the legend pins. */
const sampleEmoji: Record<string, string> = {
  urgent: "⛲",
  main: "🏛️",
  duo: "🧺",
  side: "🚂",
  character: "🐧",
  secret: "🗝️",
  locked: "🏙️",
  archive: "⛪",
};

/** What a place on the map can be. */
/** How the map shows where a gnome can be sent. */
const bureauLegend = {
  art: '<path d="M-24-18L4-26 26-8 12 16-20 12z" fill="#ffaa3c" fill-opacity=".25" stroke="#e98a2b" stroke-width="3.5" stroke-dasharray="7 6" stroke-linejoin="round"/>',
  box: "-32 -34 64 58",
  text: questBureau.map.legend,
};
const legend = [
  { art: looks.townhall.art, box: "-32 -74 64 80", text: cityTexts.legendGround },
  { art: looks.bakery.art + noEntry, box: "-32 -50 64 60", text: cityTexts.legendMade },
  { art: balloons(looks.screen.top) + looks.screen.art, box: "-32 -80 64 96", text: cityTexts.legendFloat },
  { art: `${cloud}<g transform="translate(0 9)">${hiddenGnome(markerMeta.gnome.color)}</g>`, box: "-32 -30 64 48", text: cityTexts.legendFog },
];

type Props = { onClose: () => void };

/** Bottom sheet with the quest rules; first section — marker priority. */
export function QuestRulesSheet({ onClose }: Props) {
  return (
    <div className="quest-sheet-backdrop" onClick={onClose}>
      <div
        className="quest-sheet quest-rules"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quest-rules-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="quest-rules-title">{questRulesConfig.title}</h2>

        <h3>{cityTexts.legendTitle}</h3>
        <ul className="ct-legend">
          {(isBureauOpen() ? [...legend, bureauLegend] : legend).map(({ art, box, text }) => (
            <li key={text[0]}>
              <svg viewBox={box} aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />
              <div>
                <strong>{text[0]}</strong>
                <span>{text[1]}</span>
              </div>
            </li>
          ))}
        </ul>

        <h3>{questRulesConfig.markersTitle}</h3>
        <p className="quest-rules-intro">{questRulesConfig.markersIntro}</p>
        <ol className="quest-rules-markers">
          {markerOrder.map((kind) => {
            const meta = markerMeta[kind];
            return (
              <li key={kind}>
                {kind === "gnome" ? (
                  <svg viewBox="-16 -34 32 40" width="40" height="50" aria-hidden="true" dangerouslySetInnerHTML={{ __html: hiddenGnome(meta.color) }} />
                ) : (
                  <QuestPinIcon kind={kind} emoji={sampleEmoji[kind]} size={40} />
                )}
                <div>
                  <strong>{meta.label}</strong>
                  <span>{meta.description}</span>
                  <em>Знак: {meta.sign.toLowerCase()}</em>
                </div>
              </li>
            );
          })}
        </ol>

        <PassSection />
        <RestoreQuest />

        <button type="button" className="quest-sheet-close" onClick={onClose}>
          Понятно
        </button>
      </div>
    </div>
  );
}
