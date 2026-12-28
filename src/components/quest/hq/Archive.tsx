import { isUnderground } from "../../../lib/questCoup";
import { useState } from "react";
import { boss, money, readingFallback, readings, staffTalk } from "../../../config/questHQ";
import { questCase } from "../../../config/questCase";
import type { Evidence } from "../../../config/questIdeas";
import {
  archiveClues,
  assign,
  BOSS,
  cannotMission,
  cannotWork,
  gnomeById,
  hoursFor,
  mission,
  readReport,
} from "../../../lib/questHQ";
import type { HQState, Report } from "../../../storage/questHQ";
import { EvidenceFace } from "../Evidence";
import { Portrait, Sheet, timeLeft } from "./Sheet";
import { TownFolder } from "./TownFolder";

type Props = {
  hq: HQState;
  onChange: (hq: HQState) => void;
  onPin: (clue: string) => void;
  onCaseFile: () => void;
  onClose: () => void;
};

/** What the gnome found, in his own manner. */
function ReportText({ clue, report }: { clue: Evidence; report: Report }) {
  const found = readings[clue.id] ?? readingFallback;
  const talk = staffTalk[report.by];
  const who = report.by === BOSS ? boss.name : gnomeById(report.by)?.name;
  return (
    <div className="hq-report">
      <p className="hq-report-by">Доклад: {who}</p>
      <p>
        <i>{talk?.intro ?? "Изучил лично. Под лупой и под печатью."}</i>
      </p>
      <p>{clue.text}</p>
      <ul>
        {found.seen.map((line) => (
          <li key={line}>{line}</li>
        ))}
        {report.detailed ? <li className="is-deep">{found.deep}</li> : null}
      </ul>
      <dl>
        {clue.facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p>
        <i>{talk?.outro ?? "Печать поставлена."}</i>
      </p>
    </div>
  );
}

/** The cabinet: clues nobody has decoded, reports, and what never goes on the board. */
export function Archive({ hq, onChange, onPin, onCaseFile, onClose }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const clues = archiveClues(hq);
  const clue = clues.find((c) => c.id === openId);
  const report = clue ? hq.reports[clue.id] : undefined;
  const job = clue ? hq.jobs.find((j) => j.clue === clue.id) : undefined;
  const state = (id: string) => {
    const running = hq.jobs.find((j) => j.clue === id);
    if (running) return `расшифровывают · ещё ${timeLeft(running.until)}`;
    if (hq.reports[id]) return hq.reports[id].read ? "доклад готов" : "новый доклад!";
    return "не расшифрована";
  };

  if (clue) {
    const worker = job ? (job.by === BOSS ? boss.name : gnomeById(job.by)?.name) : "";
    return (
      <Sheet title={clue.title} sub={state(clue.id)} tone="cabinet" onClose={() => setOpenId(null)}>
        <div className="hq-clue">
          <EvidenceFace item={clue} />
        </div>
        {report ? (
          <>
            <ReportText clue={clue} report={report} />
            <button type="button" className="hq-main" onClick={() => onPin(clue.id)}>
              📌 Прицепить на доску
            </button>
          </>
        ) : job ? (
          <p className="hq-note">
            {worker} работает. Ещё {timeLeft(job.until)}.
          </p>
        ) : (
          <>
            <p className="hq-note">Кому поручить?</p>
            {hq.staff.filter((w) => !isUnderground(w.id)).map((w) => {
              const no = cannotWork(hq, w.id);
              const gnome = gnomeById(w.id)!;
              return (
                <article key={w.id} className="hq-card">
                  <Portrait color={gnome.color} emoji={gnome.emoji} />
                  <div>
                    <b>{gnome.name}</b>
                    <small>{no ?? `справится за ${hoursFor(w.id)} ч`}</small>
                  </div>
                  <button type="button" className="hq-buy" disabled={Boolean(no)} onClick={() => onChange(assign(clue.id, w.id))}>
                    Поручить
                  </button>
                </article>
              );
            })}
            {!hq.staff.some((w) => !isUnderground(w.id)) ? (
              <p className="hq-note">
                В штабе пока никого. Нажми на свободный стол. Нанять можно гнома с {money.hireHearts} сердечками.
              </p>
            ) : null}
            {hq.boss ? (
              <button type="button" className="hq-row is-mission" disabled={Boolean(cannotMission(hq))} onClick={() => onChange(mission(clue.id))}>
                <b>📮 Важная миссия начальнику</b>
                <small>{cannotMission(hq) ?? "бесплатно · подробно, к утру"}</small>
              </button>
            ) : null}
          </>
        )}
      </Sheet>
    );
  }

  return (
    <Sheet title="Архив дел" sub={`Улик ждут разбора: ${clues.length}`} tone="cabinet" onClose={onClose}>
      {hq.staff.length || hq.town.by ? (
        <>
          <h3>Дело горожан · одно в день</h3>
          <TownFolder hq={hq} onChange={onChange} />
        </>
      ) : null}
      <h3>Улики</h3>
      {clues.length ? null : (
        <p className="hq-empty">
          <span aria-hidden="true">🗄️</span>
          Нерасшифрованных улик нет. Новые появятся здесь.
        </p>
      )}
      {clues.map((item) => (
        <button
          key={item.id}
          type="button"
          className="hq-folder"
          onClick={() => {
            if (hq.reports[item.id]) onChange(readReport(item.id));
            setOpenId(item.id);
          }}
        >
          <b>{item.title}</b>
          <small className={hq.reports[item.id] ? "is-ready" : undefined}>{state(item.id)}</small>
        </button>
      ))}
      <h3>Не для доски</h3>
      <button type="button" className="hq-row" onClick={onCaseFile}>
        <b>🗂️ {questCase.fileLabel}</b>
        <small>снимок и вещи на память</small>
      </button>
    </Sheet>
  );
}
