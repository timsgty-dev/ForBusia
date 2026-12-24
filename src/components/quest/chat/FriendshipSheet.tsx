import { money } from "../../../config/questHQ";
import { perkOf, perkSize, perkText } from "../../../config/questPerks";
import { foundGnomes } from "../../../lib/gnomeTrust";
import { readGnome } from "../../../storage/questGnomes";
import { Sheet } from "./ChatSheets";
import "../../../styles/quest-trust.css";

const rewards = [
  [2, "Личная история"],
  [money.hireHearts, "Можно нанять в штаб"],
  [4, "Его бонус"],
  [5, "Вещь на память, бонус вдвое"],
] as const;

/** What the hearts bring; how they are earned is for her to never work out. */
export function FriendshipSheet({ onClose }: { onClose: () => void }) {
  const known = foundGnomes().filter((g) => perkOf[g.id]);
  return (
    <Sheet title="Как растёт дружба" onClose={onClose}>
      <div className="qc-dossier">
        <p className="qt-formula">Точной формулы нет</p>
        <p className="qc-sub">Гнома не просчитаешь.</p>
        <section>
          <h3>Что дают сердечки</h3>
          <ul className="qt-list">
            {rewards.map(([heart, label]) => (
              <li key={heart}><span>{label}</span><span>{heart} ♥</span></li>
            ))}
          </ul>
        </section>
        <section>
          <h3>Бонусы гномов</h3>
          <ul className="qt-list">
            {known.map((g) => (
              <li key={g.id} className="qt-own">
                <b>{g.emoji} {g.name} · {readGnome(g.id).hearts} ♥</b>
                <small>Бонус: {perkText[perkOf[g.id]](perkSize[perkOf[g.id]])}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Sheet>
  );
}
