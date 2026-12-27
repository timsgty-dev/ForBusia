import { useCallback, useRef, useState } from "react";
import { coins } from "../config/questHQ";
import { PhotoInput } from "../components/quest/PhotoInput";
import { CaseFile } from "../components/quest/CaseFile";
import { Dossier } from "../components/quest/Dossier";
import { Archive } from "../components/quest/hq/Archive";
import { Board } from "../components/quest/hq/Board";
import { Lanterns } from "../components/quest/hq/Lanterns";
import { Meeting } from "../components/quest/hq/Meeting";
import { Office } from "../components/quest/hq/Office";
import { Room, type Spot } from "../components/quest/hq/Room";
import { SiegeEnd } from "../components/quest/SiegeEnd";
import { SiegeShelf } from "../components/quest/SiegeShelf";
import { SiegeWake } from "../components/quest/SiegeWake";
import { isEndWaiting, isWakeWaiting } from "../lib/questSiege";
import { writeSiege } from "../storage/questSiege";
import "../styles/quest-siege.css";
import { BossSheet, DeskSheet } from "../components/quest/hq/Staff";
import { Tour } from "../components/quest/hq/Tour";
import { hqTour } from "../config/questHQTour";
import { hqSchoolTexts } from "../config/questHQSchool";
import { hqCourse } from "../components/quest/hq/HQLessons";
import { Sheet } from "../components/quest/hq/Sheet";
import { Memo, School, SchoolStrip, type HelpState } from "../components/quest/school/School";
import { hqSchool } from "../lib/hqSchool";
import { Grumble } from "../components/quest/hq/Grumble";
import { Wishes } from "../components/quest/hq/Wishes";
import { OreshekTutorial } from "../components/quest/OreshekTutorial";
import { MusicToggle } from "../components/quest/MusicToggle";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { questCase, type ShotId } from "../config/questCase";
import type { Evidence } from "../config/questIdeas";
import { hrefFor } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import { closeMeeting, dueMeeting, pin, pinnedClues, setToured, syncHQ } from "../lib/questHQ";
import { billFace, daysLeft } from "../lib/questBills";
import { lanternsCalling, readLanterns } from "../lib/questLanterns";
import { deliverCheckIns } from "../lib/gnomeTrust";
import { boardItems } from "../lib/questMarket";
import { shrinkPhoto } from "../lib/shrinkPhoto";
import { sfxRustle } from "../lib/sfx";
import { readCase, writeCase, type CaseState } from "../storage/questCase";
import type { HQState } from "../storage/questHQ";
import "../styles/quest-ideas.css";
import "../styles/quest-market.css";
import "../styles/quest-hq.css";
import "../styles/quest-lanterns.css";
import "../styles/quest-wishes.css";

type Opened = { item: Evidence; from: { x: number; y: number } };

/** The headquarters: the room, and behind each thing in it its own screen. */
export function QuestIdeasScreen() {
  const [stranger] = useState(() => boardItems().stranger);
  const [hq, setHQ] = useState<HQState>(() => {
    deliverCheckIns();
    return syncHQ();
  });
  const [file, setFile] = useState<CaseState>(readCase);
  const [boardOpen, setBoardOpen] = useState(false);
  const [spot, setSpot] = useState<Exclude<Spot, "board"> | null>(null);
  const [meeting, setMeeting] = useState<number | null>(null);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [fileOpen, setFileOpen] = useState(false);
  const [lanternsOpen, setLanternsOpen] = useState(false);
  const [help, setHelp] = useState<HelpState>(null);
  const [replay, setReplay] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const shotRef = useRef<ShotId>("envelope");
  // after the hack he lies on the floor of the room until she wakes him
  const [waking, setWaking] = useState(isWakeWaiting);
  const [ending, setEnding] = useState(isEndWaiting);
  const close = useCallback(() => setOpened(null), []);
  const closeFile = useCallback(() => setFileOpen(false), []);
  const closeSpot = useCallback(() => setSpot(null), []);
  const closeSheets = useCallback(() => setMeeting(null), []);

  // decodings end and wages fall due while she looks at the room
  const now = useTicker(15_000);
  const [seen, setSeen] = useState(now);
  if (now !== seen) {
    setSeen(now);
    setHQ(syncHQ());
  }

  const pinned = pinnedClues(hq);
  const lanterns = readLanterns();

  const save = (next: CaseState) => {
    if (!writeCase(next)) return false;
    setFile(next);
    return true;
  };

  const shoot = (shot: ShotId) => {
    shotRef.current = shot;
    inputRef.current?.click();
  };

  const takePhoto = async (picked: File) => {
    const shot = shotRef.current;
    let photo: string;
    try {
      photo = await shrinkPhoto(picked);
    } catch {
      setError(questCase.photoError);
      return;
    }
    const current = readCase();
    const step = current.step === shot ? "useful" : current.step;
    const saved = save({ ...current, step, photos: { ...current.photos, [shot]: photo } });
    setError(saved ? null : questCase.storageError);
    if (saved) sfxRustle();
  };

  const openCard = (item: Evidence, card: HTMLElement) => {
    const box = card.getBoundingClientRect();
    setOpened({
      item,
      from: {
        x: box.left + box.width / 2 - window.innerWidth / 2,
        y: box.top + box.height / 2 - window.innerHeight / 2,
      },
    });
  };

  // the first visit after the prologue: nothing else is open yet
  const touring = (!hq.toured || replay) && file.step === "done" && hqSchool.open() && !boardOpen && spot === null && !lanternsOpen;
  const nut = opened || touring || waking || ending ? null : (
    <OreshekTutorial step={file.step} error={error} onStep={(step) => save({ ...readCase(), step })} onShoot={shoot} />
  );
  const endTour = () => {
    // shown again from the memo it changes nothing
    if (!hq.toured) hqSchool.begin();
    setReplay(false);
    setHQ(setToured(true));
  };
  const toArchive = () => setSpot("archive");

  return (
    <section className="quest-page" aria-labelledby="ideas-title">
      <header className="tg-header">
        {boardOpen ? (
          <button type="button" className="tg-icon-btn" aria-label="Назад в штаб" onClick={() => setBoardOpen(false)}>
            ←
          </button>
        ) : (
          <a className="tg-icon-btn" href={hrefFor({ name: "home" })} aria-label="На главный экран">
            ←
          </a>
        )}
        <h1 id="ideas-title" className="tg-header-title">
          {boardOpen ? "Доска" : "Штаб"}
        </h1>
        {boardOpen || file.step !== "done" || !hqSchool.open() ? null : (
          <button type="button" className="tg-icon-btn" aria-label={hqSchoolTexts.memoTitle} onClick={() => setHelp({ memo: true })}>
            ?
          </button>
        )}
        <MusicToggle />
      </header>

      {boardOpen || touring || file.step !== "done" ? null : (
        <div className="qc">
          <SchoolStrip course={hqCourse} key={String(help)} onStart={() => setHelp({ lesson: hqSchool.next() ?? "lanterns" })} />
        </div>
      )}

      {boardOpen ? (
        <Board hq={hq} pinned={pinned} stranger={stranger} onChange={setHQ} onOpen={openCard}>
          {nut}
        </Board>
      ) : (
        <div className="hq-stage">
          <Room
            hq={hq}
            pinned={pinned}
            stranger={stranger}
            meeting={Boolean(hq.boss && dueMeeting(hq))}
            onOpen={(next) => (next === "board" ? setBoardOpen(true) : setSpot(next))}
          />
          <span className="hq-cash">{coins(hq.money)}</span>
          <button
            type="button"
            className={`hq-lanterns${lanternsCalling(lanterns) ? " is-calling" : ""}`}
            aria-label={`Фонари: горят ${lanterns.lit.length} из ${lanterns.ids.length}`}
            onClick={() => setLanternsOpen(true)}
          >
            Фонари
            {lanterns.ids.map((id, i) => (
              <i key={id} className={i < lanterns.lit.length ? "is-on" : undefined} />
            ))}
          </button>
          {hq.bills.length && !touring ? (
            <button type="button" className={`hq-due${daysLeft(hq.bills[0].due) < 0 ? " is-late" : ""}`} onClick={() => setSpot("office")}>
              {billFace(hq.bills[0]).emoji}{" "}
              {daysLeft(hq.bills[0].due) < 0 ? "Нет света: есть неоплаченный счёт" : `Счёт на ${coins(hq.bills.reduce((n, b) => n + b.amount, 0))}`}
            </button>
          ) : null}
          {touring || spot || lanternsOpen || help || file.step !== "done" || ending ? null : <Grumble lanterns={lanterns} />}
          {waking ? null : <SiegeShelf />}
          {nut}
        </div>
      )}
      <PhotoInput inputRef={inputRef} onPick={takePhoto} camera />
      {touring ? (
        <Tour
          steps={hqTour}
          finish="К фонарям"
          skip={hqSchoolTexts.later}
          onSkip={endTour}
          onDone={() => {
            endTour();
            setHelp({ lesson: hqSchool.next() ?? "lanterns" });
          }}
        />
      ) : null}
      {help?.lesson ? <School course={hqCourse} start={help.lesson} single={help.single} onClose={() => setHelp(null)} /> : null}
      {help?.memo ? (
        <Sheet title={hqSchoolTexts.memoTitle} onClose={() => setHelp(null)}>
          <Memo
            course={hqCourse}
            onChange={setHelp}
            onTour={() => {
              setHelp(null);
              setReplay(true);
            }}
          />
        </Sheet>
      ) : null}

      <QuestBottomBar
        active="questIdeas"
        onReselect={() => {
          setBoardOpen(false);
          setSpot(null);
          setLanternsOpen(false);
        }}
      />

      {lanternsOpen ? <Lanterns onChange={() => setHQ(syncHQ())} onClose={() => setLanternsOpen(false)} /> : null}

      {waking ? (
        <SiegeWake
          onDone={() => {
            writeSiege({ woke: true });
            setWaking(false);
            setEnding(isEndWaiting());
            setHQ(syncHQ());
          }}
        />
      ) : null}

      {ending ? (
        <SiegeEnd
          onDone={() => {
            writeSiege({ ended: true });
            setEnding(false);
          }}
        />
      ) : null}

      {spot === "archive" ? (
        <Archive
          hq={hq}
          onChange={setHQ}
          onPin={(clue) => {
            setHQ(pin(clue));
            setSpot(null);
            setBoardOpen(true);
            sfxRustle();
          }}
          onCaseFile={() => setFileOpen(true)}
          onClose={closeSpot}
        />
      ) : null}
      {spot === "wishes" ? <Wishes hq={hq} onChange={setHQ} onClose={closeSpot} /> : null}
      {spot === "office" ? <Office hq={hq} onChange={setHQ} onClose={closeSpot} /> : null}
      {spot === "boss" ? (
        <BossSheet
          hq={hq}
          onChange={setHQ}
          onArchive={toArchive}
          onClose={closeSpot}
          onMeeting={() => {
            setSpot(null);
            setMeeting(dueMeeting(hq)?.chapter ?? null);
          }}
        />
      ) : null}
      {spot && typeof spot === "object" ? (
        <DeskSheet desk={spot.desk} hq={hq} onChange={setHQ} onArchive={toArchive} onClose={closeSpot} />
      ) : null}
      {meeting !== null ? (
        <Meeting
          chapter={meeting}
          staff={hq.staff.map((w) => w.id)}
          onDone={() => {
            setHQ(closeMeeting(meeting));
            setMeeting(null);
          }}
          onClose={closeSheets}
        />
      ) : null}

      {fileOpen ? (
        <CaseFile photos={file.photos} error={error} onRetake={shoot} onClose={closeFile} />
      ) : null}

      {opened ? (
        <Dossier
          key={opened.item.id}
          item={opened.item}
          evidence={pinned}
          from={opened.from}
          onOpen={(item) => setOpened({ item, from: { x: 0, y: 0 } })}
          onClose={close}
        />
      ) : null}
    </section>
  );
}
