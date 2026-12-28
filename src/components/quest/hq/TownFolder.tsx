import { isUnderground } from "../../../lib/questCoup";
import { coins, staffTalk } from "../../../config/questHQ";
import { cannotWork, gnomeById, hoursFor } from "../../../lib/questHQ";
import { closeTown, judgeTown, rewardNow, takeTown, TOWN, townCase, townStage } from "../../../lib/questTown";
import { sfxRustle, sfxSuccess } from "../../../lib/sfx";
import type { HQState } from "../../../storage/questHQ";
import { Portrait, Progress, timeLeft } from "./Sheet";

/** The town folder of the day: give it away, decide, hear what came of it. */
export function TownFolder({ hq, onChange }: { hq: HQState; onChange: (hq: HQState) => void }) {
  const story = townCase(hq);
  const stage = townStage(hq);
  const job = hq.jobs.find((j) => j.clue === TOWN);
  const talk = hq.town.by ? staffTalk[hq.town.by] : undefined;
  const who = hq.town.by ? gnomeById(hq.town.by)?.name : "";
  const choice = hq.town.choice !== undefined ? story.choices[hq.town.choice] : undefined;

  return (
    <article className={`hq-town is-${stage}`}>
      <p className="hq-town-head">
        <b>{story.title}</b>
        <small>просит {story.from}</small>
      </p>

      {stage === "new" || stage === "working" ? <p>«{story.ask}»</p> : null}

      {stage === "new" ? (
        hq.staff.some((w) => !isUnderground(w.id)) ? (
          hq.staff.filter((w) => !isUnderground(w.id)).map((w) => {
            const no = cannotWork(hq, w.id);
            const gnome = gnomeById(w.id)!;
            return (
              <div key={w.id} className="hq-card">
                <Portrait color={gnome.color} emoji={gnome.emoji} />
                <div>
                  <b>{gnome.name}</b>
                  <small>{no ?? `разберётся за ${hoursFor(w.id)} ч`}</small>
                </div>
                <button
                  type="button"
                  className="hq-buy"
                  disabled={Boolean(no)}
                  onClick={() => {
                    sfxRustle();
                    onChange(takeTown(w.id));
                  }}
                >
                  Поручить
                </button>
              </div>
            );
          })
        ) : (
          <p className="hq-note is-small">Разбирать пока некому: посади гнома за стол.</p>
        )
      ) : null}

      {stage === "working" && job ? (
        <>
          <p className="hq-note">
            {who} разбирается. Ещё {timeLeft(job.until)}.
          </p>
          <Progress from={job.from} until={job.until} />
        </>
      ) : null}

      {stage === "report" ? (
        <>
          <p className="hq-report-by">Доклад: {who}</p>
          <p>
            <i>{talk?.intro}</i>
          </p>
          <p>{story.found}</p>
          <p>
            <b>Что решаем?</b>
          </p>
          {story.choices.map(([option], i) => (
            <button
              key={option}
              type="button"
              className="hq-row"
              onClick={() => {
                sfxRustle();
                onChange(judgeTown(i));
              }}
            >
              <b>{option}</b>
            </button>
          ))}
        </>
      ) : null}

      {stage === "waiting" && choice ? (
        <p className="hq-note">
          <span className="hq-stamp">решено</span>
          {choice[0]}. Чем это обернулось, узнаешь завтра.
        </p>
      ) : null}

      {stage === "outcome" && choice ? (
        <>
          <p className="hq-note is-small">Ты решила: {choice[0].toLowerCase()}.</p>
          <p className="hq-town-outcome">{choice[1]}</p>
          <button
            type="button"
            className="hq-main"
            onClick={() => {
              sfxSuccess();
              onChange(closeTown());
            }}
          >
            {rewardNow(hq) ? `Забрать ${coins(rewardNow(hq))}` : "Дальше · вчера было темно, город не платит"}
          </button>
        </>
      ) : null}
    </article>
  );
}
