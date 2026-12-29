import { wishes } from "../../config/questWishes";
import { WishNote } from "./hq/WishNote";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useEscape } from "../../hooks/useEscape";
import { chapterBanners } from "../../config/chapterBanners";
import { plannedEvents, type PlannedEvent } from "../../config/events";
import { surveyQuestions } from "../../config/survey";
import type { AuthorAnimation } from "../../lib/authorAnimations";
import { drawLine } from "../../lib/questTram";
import { FilmsInRow } from "../../lib/film/inRow";
import { chapterEvent } from "../../lib/upcomingEvents";
import { tramLines } from "../../config/questTram";
import type { VersionId } from "../../config/questTalk";
import type { TraceId } from "../../config/questYadviga";
import { sampleMarket, samplePaper } from "../../lib/questMoments";
import { silenceQuestMusic } from "../../lib/questMusic";
import { sfxWhoosh } from "../../lib/sfx";
import { playSnowmen } from "../../lib/snowmenSounds";
import { readCafe } from "../../storage/questCafe";
import { EventsScreen } from "../../screens/EventsScreen";
import { HomeScreen } from "../../screens/HomeScreen";
import { MysteryScreen } from "../../screens/MysteryScreen";
import { QuestIntroScreen } from "../../screens/QuestIntroScreen";
import { HomeEventCard } from "../home/HomeEventCard";
import { SnowmenRun } from "../home/SnowmenRun";
import { SurveyFinale } from "../SurveyFinale";
import { Decoding } from "./Decoding";
import { DeskAssembly } from "./hq/DeskAssembly";
import { Embankment } from "./hq/Embankment";
import "../../styles/quest-lanterns.css";
import { Meeting } from "./hq/Meeting";
import { BureauFilm, BureauFinalFilm, CinemaFilm, FlashFilm, GnomesFilm, RiotFilm, ScenaristFilm, SiegeFilm, StrikeFilm, TramFilm, YadvigaFilm } from "./lazyFilms";
import {
  preloadBureauFilm,
  preloadBureauFinal,
  preloadCinemaFilmCode,
  preloadFlashFilmCode,
  preloadGnomesFilmCode,
  preloadRiotFilm,
  preloadScenaristFilmCode,
  preloadSiegeFilm,
  preloadStrikeFilm,
  preloadTramFilmCode,
  preloadYadvigaFilmCode,
} from "./lazyFilms";
import { FactionMove } from "./FactionMove";
import { PotionScene } from "./chat/Potion";
import { PapaTalkShow } from "./PapaTalk";
import { WantedWallShow } from "./WantedWall";
import { OrderSceneShow } from "./OrderScene";
import { CoupEndShow } from "./CoupEnd";
import { HeartScene } from "./chat/TrustFlash";
import { Interrogation } from "./Interrogation";
import { NightKitchen } from "./NightKitchen";
import { ShadowPlay } from "./ShadowPlay";
import { PaperEditing } from "./PaperEditing";
import { TicketMachine } from "./TicketMachine";
import "../../styles/quest.css";
import "../../styles/quest-noir.css";
import "../../styles/quest-market.css";
import "../../styles/quest-paper.css";
import "../../styles/quest-tram.css";
import "../../styles/quest-yadviga.css";
import "../../styles/quest-talk.css";

const AHEAD_MS = 8000;
/** In a row the next film is fetched while this one plays. */
const aheadOf: Record<string, () => void> = {
  flash: preloadFlashFilmCode,
  tramFilm: preloadTramFilmCode,
  yadvigaFilm: preloadYadvigaFilmCode,
  cinemaFilm: preloadCinemaFilmCode,
  scenarist: preloadScenaristFilmCode,
  bureauFilm: preloadBureauFilm,
  gnomesFilm: preloadGnomesFilmCode,
  siegeFilm: preloadSiegeFilm,
  riotFilm: preloadRiotFilm,
  strikeFilm: preloadStrikeFilm,
  bureauStorm: preloadBureauFinal,
};

type Props = {
  animation: AuthorAnimation;
  before?: AuthorAnimation;
  after?: AuthorAnimation;
  /** The films one after another: when this one is over, `after` begins by itself. */
  inRow?: boolean;
  onPlay: (animation: AuthorAnimation) => void;
  onClose: () => void;
};

/**
 * For the author only: one animation over the app, with the real components.
 * The progress stays as it is: nothing here is saved, and links only close the show.
 */
export function AnimationShow({ animation, before, after, inRow = false, onPlay, onClose }: Props) {
  useEffect(() => silenceQuestMusic(), []);

  useEscape(onClose);

  const next = useCallback(() => (inRow && after ? onPlay(after) : onClose()), [inRow, after, onPlay, onClose]);

  // a while after the start, so that this film does not stumble
  useEffect(() => {
    if (!inRow || !after) return;
    const id = window.setTimeout(() => aheadOf[after.id]?.(), AHEAD_MS);
    return () => window.clearTimeout(id);
  }, [inRow, after]);

  // the cross of a film closes the whole row, not only this film
  const stay = (event: MouseEvent) => {
    if (!(event.target as Element).closest(inRow ? "a, .in-close" : "a")) return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  };

  return createPortal(
    <>
      <div className="author-show" onClickCapture={stay}>
        <FilmsInRow.Provider value={inRow}>{pictureOf(animation, next)}</FilmsInRow.Provider>
      </div>
      <nav className="author-day author-player" aria-label={`Анимация: ${animation.title}`}>
        <button
          type="button"
          className="is-arrow"
          disabled={!before}
          aria-label={before ? `Предыдущая: ${before.title}` : "Предыдущей нет"}
          onClick={() => before && onPlay(before)}
        >
          ‹
        </button>
        <button type="button" className="is-arrow" aria-label="Ещё раз" onClick={() => onPlay(animation)}>
          ↻
        </button>
        <button
          type="button"
          className="is-arrow"
          disabled={!after}
          aria-label={after ? `Следующая: ${after.title}` : "Следующей нет"}
          onClick={() => after && onPlay(after)}
        >
          ›
        </button>
        <button type="button" aria-label="Закрыть и вернуться в меню" onClick={onClose}>
          Меню
        </button>
      </nav>
    </>,
    document.body,
  );
}

function pictureOf({ id, from }: AuthorAnimation, onDone: () => void): ReactNode {
  if (from) return <QuestIntroScreen from={from} onDone={onDone} />;
  switch (id) {
    case "factionMove":
      return <FactionMove onDone={onDone} />;
    case "gift":
      return <Home card={<Unwrapping />} />;
    case "snowmen":
      return <Home card={<Snowmen />} />;
    case "oreshekRun":
      return <Home visit="run" />;
    case "oreshekPrank":
      return <Home visit="prank" />;
    case "finale":
      return <SurveyFinale days={surveyQuestions.length} onDone={onDone} />;
    case "newYear":
    case "rink":
    case "yarn":
      return <Banner look={id} />;
    case "banner-2":
    case "banner-3":
    case "banner-4":
    case "banner-5":
      return <NewChapter chapter={Number(id.slice("banner-".length))} />;
    case "chocolates":
      return <Banner look="gift" />;
    case "mystery":
      return <Mystery />;
    case "prologue":
      return <QuestIntroScreen from="rink" onDone={onDone} />;
    case "interrogation":
      return <Asking onDone={onDone} />;
    case "decoding":
      return <Lab onDone={onDone} />;
    case "flash":
      return <Flash onDone={onDone} />;
    case "editor":
      return <Editor onDone={onDone} />;
    case "kitchen":
      return <Kitchen onDone={onDone} />;
    case "tram":
      return <Tickets onDone={onDone} />;
    case "cinemaFilm":
      return <CinemaFilm onFinish={onDone} onClose={onDone} />;
    case "scenarist":
      return <ScenaristFilm onFinish={onDone} onClose={onDone} />;
    case "bureauFilm":
      return <BureauFilm onFinish={onDone} onClose={onDone} />;
    case "bureauStorm":
      return <BureauFinalFilm part={1} onFinish={onDone} onClose={onDone} />;
    case "bureauFreedom":
      return <BureauFinalFilm part={2} onFinish={onDone} onClose={onDone} />;
    case "siegeFilm":
      return <SiegeFilm ready onDone={onDone} />;
    case "riotFilm":
      return <RiotFilm ready onDone={onDone} />;
    case "strikeFilm":
      return <StrikeFilm onDone={onDone} />;
    case "coupEnd":
      return <CoupEndShow onDone={onDone} />;
    case "orderCellar":
      return <OrderSceneShow onDone={onDone} />;
    case "wantedWall":
      return <WantedWallShow onDone={onDone} />;
    case "papaTalk":
      return <PapaTalkShow onDone={onDone} />;
    case "gnomesFilm":
      return <Gnomes onDone={onDone} />;
    case "tramFilm":
      return <TramFilm onFinish={onDone} onClose={onDone} />;
    case "yadvigaFilm":
      return <YadvigaFilm onFinish={onDone} onClose={onDone} />;
    case "hqDesk":
      return <DeskAssembly desk={3} worker={{ color: "#3f7ac9", emoji: "✈️" }} onClose={onDone} />;
    case "hqWish":
      return <WishNote wish={wishes.find((w) => w.id === "tale")!} bought={Date.now()} onKept={onDone} onClose={onDone} />;
    case "hqLanterns":
      return (
        <div className="ln" onClick={onDone}>
          <div className="ln-body">
            <Embankment
              full
              posts={["🎸", "✈️", "🗺️", "🍲", "📖"].map((emoji) => ({ color: "#3f7ac9", emoji, lit: true }))}
            />
          </div>
        </div>
      );
    case "hqMeeting":
      return (
        <Meeting
          chapter={1}
          staff={["friend-szczepin", "friend-borek", "friend-biskupin", "friend-zalesie"]}
          onDone={onDone}
          onClose={onDone}
        />
      );
    case "luck":
      return <PotionScene onDone={onDone} onClose={onDone} />;
    case "luckSip":
      return <PotionScene name="Бард" onDone={onDone} onClose={onDone} />;
    case "trustHeart":
      return <HeartScene id="friend-szczepin" name="Бард" color="#3f7ac9" emoji="🎸" hearts={4} onClose={onDone} />;
    case "shadow-scared":
    case "shadow-lost":
    case "shadow-hurt":
    case "shadow-busy":
      return <Shadow id={id.slice("shadow-".length) as VersionId} onDone={onDone} />;
    default:
      return null;
  }
}

function Home({ card, visit }: { card?: ReactNode; visit?: "run" | "prank" }) {
  return <HomeScreen isOpen countdown="" nowMs={Date.now()} eventCard={card} visit={visit} />;
}

/** The paper tears by itself a moment later. */
function Unwrapping() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = window.setTimeout(
      () => ref.current?.querySelector<HTMLElement>(".gift-paper")?.click(),
      1000,
    );
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div ref={ref}>
      <HomeEventCard nowMs={Date.now()} />
    </div>
  );
}

const RUN_MS = 3000;

function Snowmen() {
  const ref = useRef<HTMLSpanElement>(null);
  const [snow, setSnow] = useState<Element | null>(null);
  useEffect(() => {
    let hush = () => {};
    const id = window.setTimeout(() => {
      hush = playSnowmen(RUN_MS);
      setSnow(ref.current?.closest(".hm-surface") ?? null);
    }, 500);
    return () => {
      window.clearTimeout(id);
      hush();
    };
  }, []);
  return (
    <>
      <span ref={ref} hidden />
      {snow ? createPortal(<SnowmenRun durationMs={RUN_MS} />, snow) : null}
    </>
  );
}

function Banner({ look }: { look: PlannedEvent["banner"] }) {
  const event = plannedEvents.find(({ banner }) => banner === look);
  return (
    <div className="app-shell">
      <EventsScreen only={event} />
    </div>
  );
}

/** First as it looks three days before, then the chapter opens. */
function NewChapter({ chapter }: { chapter: number }) {
  const [opensAtMs, setOpensAtMs] = useState(() => Date.now() + 2.5 * 86_400_000);
  useEffect(() => {
    const id = window.setTimeout(() => setOpensAtMs(Date.now()), 10_000);
    return () => window.clearTimeout(id);
  }, []);
  const plan = chapterBanners.find((banner) => banner.chapter === chapter);
  const event = plan && chapterEvent(plan);
  if (!event?.newChapter) return null;
  return (
    <div className="app-shell">
      <EventsScreen only={{ ...event, newChapter: { ...event.newChapter, opensAtMs, preview: true } }} />
    </div>
  );
}

const PORTAL_MS = 1300;

/** The card grows over the screen, then the darkness opens. */
function Mystery() {
  const [inside, setInside] = useState(false);
  useEffect(() => {
    const sound = window.setTimeout(sfxWhoosh, 0);
    const id = window.setTimeout(() => setInside(true), PORTAL_MS);
    return () => {
      window.clearTimeout(sound);
      window.clearTimeout(id);
    };
  }, []);
  if (inside) return <MysteryScreen />;
  const from = {
    "--from-top": "30vh",
    "--from-left": "10vw",
    "--from-w": "80vw",
    "--from-h": "90px",
    "--portal-ms": `${PORTAL_MS}ms`,
  } as React.CSSProperties;
  return <div className="ev-portal" style={from} aria-hidden="true" />;
}

type Done = { onDone: () => void };

function Asking({ onDone }: Done) {
  const [market, setMarket] = useState(sampleMarket);
  return (
    <Interrogation
      market={market}
      onSave={(change) => setMarket((now) => ({ ...now, ...change }))}
      onClose={onDone}
    />
  );
}

function Lab({ onDone }: Done) {
  const [{ photos }] = useState(sampleMarket);
  return <Decoding photos={photos} onCompare={onDone} onClose={onDone} />;
}

function Flash({ onDone }: Done) {
  const [{ photos }] = useState(sampleMarket);
  return <FlashFilm photos={photos} onFinish={onDone} onClose={onDone} />;
}

/** With her own photos if there are any. */
function Gnomes({ onDone }: Done) {
  const [{ photos }] = useState(sampleMarket);
  const [{ chair }] = useState(readCafe);
  return <GnomesFilm chair={chair} square={Object.values(photos)} onFinish={onDone} onClose={onDone} />;
}

function Shadow({ id, onDone }: Done & { id: VersionId }) {
  return (
    <section className="quest-page is-tram is-talk">
      <div className="tr-body tk-body">
        <ShadowPlay id={id} onEnd={onDone} />
      </div>
    </section>
  );
}

function Kitchen({ onDone }: Done) {
  const [found, setFound] = useState<TraceId[]>([]);
  return (
    <section className="quest-page is-tram is-yadviga">
      <div className="tr-body">
        <NightKitchen found={found} onFind={(id) => setFound([...found, id])} onNext={onDone} />
      </div>
    </section>
  );
}

function Tickets({ onDone }: Done) {
  const [drawn, setDrawn] = useState<number[]>([]);
  const last = drawn[drawn.length - 1];
  return (
    <section className="quest-page is-tram">
      <div className="tr-body">
        <TicketMachine
          line={tramLines.find(({ n }) => n === last)}
          redrawn={drawn.length > 1}
          onDraw={() => setDrawn([...drawn, drawLine(last).line])}
          onAgree={onDone}
        />
      </div>
    </section>
  );
}

function Editor({ onDone }: Done) {
  const [paper] = useState(samplePaper);
  return <PaperEditing paper={paper} onFinish={onDone} onClose={onDone} />;
}
