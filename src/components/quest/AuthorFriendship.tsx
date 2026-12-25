import { byCharacter, formula, quirks, type SourceId } from "../../config/questFriendship";
import { gnomeFriends } from "../../config/questGnomes";
import { DAY_CAP, drift, fatigue, FIFTH_RESERVE, MEMORY_DAYS, moods, REAL_FLOOR, SPREAD } from "../../lib/gnomeMood";
import { POINTS } from "../../lib/gnomeTrust";

/** What each source is worth before mood and fatigue. */
const base: Record<SourceId, string> = {
  theme: `+${POINTS.theme} за каждый из трёх вопросов`,
  errand: `+${POINTS.errand}`,
  day: `по вкусу +${POINTS.love}, так себе +${POINTS.fine}, мимо ${POINTS.hate}`,
  treat: "любимое +25 и всегда в плюс, так себе +8, нелюбимое −20",
  lantern: `+${POINTS.lantern}`,
  job: `+${POINTS.work}`,
  staff: "+8",
  news: `+${POINTS.news}`,
  rude: `первая за день прощается, дальше ${POINTS.rude}`,
  paper: "−15",
  accused: "−20",
  secret: "−40",
};

const times = (n: number) => `×${String(n).replace("-", "−")}`;

/** The exact rules, for the author only: in the app she sees none of this. */
export function AuthorFriendship() {
  return (
    <details className="author-formula">
      <summary>Формула дружбы (она этого не видит)</summary>
      <p className="author-hint">
        Очки = база × настроение × «надоело» × разброс {times(SPREAD[0])}–{SPREAD[1]}. 100 очков — сердечко.
        Если настроение или «надоело» ниже нуля, выходит минус. За день от одного гнома не больше +{DAY_CAP} (фонарь,
        знакомство и любимое угощение сверх этого). На пятом сердечке есть запас {FIFTH_RESERVE} очков.
      </p>
      <ul>
        {formula.flatMap(({ rows }) => rows).map(([id, label]) => (
          <li key={id}>{label}: {base[id]}</li>
        ))}
      </ul>
      <p className="author-hint">
        Настроение на день, поровну: {moods.map(times).join(", ")}. «Надоело», если то же действие уже было за
        последние {MEMORY_DAYS} дня: {fatigue.map(times).join(", ")}. Фонарь и любимое угощение в минус не уходят никогда (не меньше{" "}
        {times(REAL_FLOOR)}). На кого угощения не действуют, тому любимое всё равно даёт {times(REAL_FLOOR)}. Знакомство, поручение и обиды настроению не
        подчиняются, только разбросу. Блокирует гном только после прямого предупреждения.
      </p>
      <p className="author-hint">
        С {drift.fromHearts} сердечек, без неё дольше {drift.awayDays} дней: минус {drift.miss.join("–")} в день. Каприз: шанс{" "}
        {Math.round(drift.whimChance * 100)}% в день, {drift.whim.join("–")} очков, в плюс в{" "}
        {Math.round(drift.upShare * 100)}% случаев. Сами по себе ниже одного сердечка не уронят.
      </p>
      <ul>
        {gnomeFriends.filter((g) => quirks[g.id]).map((g) => {
          const { double, off } = quirks[g.id];
          const name = (id: SourceId) => formula.flatMap(({ rows }) => rows).find(([s]) => s === id)?.[1];
          return (
            <li key={g.id}>
              {g.emoji} {g.title}: {double === "paper" ? "газета радует, +15" : `${name(double)} ×${byCharacter(g.id, double, 1)}`}; не действует: {name(off)}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
