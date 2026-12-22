import { markerMeta, markerOrder, questRulesConfig } from "../../config/questMarkers";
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

        <h3>{questRulesConfig.markersTitle}</h3>
        <p className="quest-rules-intro">{questRulesConfig.markersIntro}</p>
        <ol className="quest-rules-markers">
          {markerOrder.map((kind) => {
            const meta = markerMeta[kind];
            return (
              <li key={kind}>
                <QuestPinIcon kind={kind} emoji={sampleEmoji[kind]} size={40} />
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
