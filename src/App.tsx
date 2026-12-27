import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ComplimentPopup } from "./components/ComplimentPopup";
import { Loading, LoadGuard } from "./components/LoadGuard";
import { PreviewBar } from "./components/PreviewBar";
import { appConfig } from "./config/app";
import { busiSection } from "./config/busi";
import { dishes } from "./config/dishes";
import { useNow } from "./hooks/useNow";
import { hrefFor, navigate, useRoute } from "./hooks/useRoute";
import { readPreviewFromLocation, resolveNowMs } from "./preview/preview";
import { BusiDaysScreen } from "./screens/BusiDaysScreen";
import { BusiScreen } from "./screens/BusiScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { MenuScreen } from "./screens/MenuScreen";
import { RecipeScreen } from "./screens/RecipeScreen";
import { SurveyAnswersScreen } from "./screens/SurveyAnswersScreen";
import { SurveyDayScreen } from "./screens/SurveyDayScreen";
import { readCase } from "./storage/questCase";
import { isClockMoved, takeAuthorJump } from "./lib/authorClock";
import { isMysteryOpen } from "./lib/upcomingEvents";
import { isRescueWaiting, isSiegeLocking, isSiegeOpen, isWakeWaiting, isEndWaiting } from "./lib/questSiege";
import { thawSiege } from "./lib/siegeThaw";
import { siege } from "./config/questSiege";
import { getBusiDays } from "./time/busiDays";
import {
  formatHms,
  isMomentReached,
  remainingMs,
} from "./time/unlock";
import { wallStringToUtcMs } from "./time/warsaw";

// on this computer everything is open before its day, unless the author
// has chosen another day in the menu: then it is as on her phone
const openAlways = import.meta.env.DEV && !isClockMoved();

function readPreview() {
  return readPreviewFromLocation(window.location.search);
}

// Quest is a secret: until the «mystery» banner appears its screens stay shut,
// and shared screens must not mention it.
const loadQuest = () => import("./screens/QuestRoutes");
const QuestRoutes = lazy(() =>
  loadQuest().then((m) => ({
    default: m.QuestRoutes,
  })),
);

/** A jump of the author's menu reloads the page: the compliment would only cover it. */
const afterAuthorJump = import.meta.env.DEV && takeAuthorJump();

// The author's menu, local only: it never gets into the site build.
const AuthorMenu = import.meta.env.DEV
  ? lazy(() =>
      import("./components/quest/AuthorMenu").then((m) => ({
        default: m.AuthorMenu,
      })),
    )
  : null;

const PassNotice = lazy(() => import("./components/quest/QuestPass"));

const EventsScreen = lazy(() =>
  import("./screens/EventsScreen").then((m) => ({ default: m.EventsScreen })),
);

const MysteryScreen = lazy(() =>
  import("./screens/MysteryScreen").then((m) => ({ default: m.MysteryScreen })),
);

const HomeEventCard = lazy(() =>
  import("./components/home/HomeEventCard").then((m) => ({
    default: m.HomeEventCard,
  })),
);

export default function App() {
  const route = useRoute();
  const [preview, setPreview] = useState(readPreview);

  useEffect(() => {
    const sync = () => setPreview(readPreview());
    window.addEventListener("previewchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("previewchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  const getNowMs = useCallback(
    () =>
      resolveNowMs(
        preview,
        appConfig.timeZone,
        wallStringToUtcMs,
        Date.now(),
      ),
    [preview],
  );

  const nowMs = useNow(getNowMs);

  const mainOpen = useMemo(() => {
    if (preview.enabled && preview.main === "open") return true;
    if (preview.enabled && preview.main === "closed") return false;
    return isMomentReached(nowMs, appConfig.mainUnlockAt, appConfig.timeZone);
  }, [nowMs, preview]);

  const busiUnlocked =
    busiSection.enabled &&
    (openAlways ||
      isMomentReached(nowMs, busiSection.unlockAt, appConfig.timeZone));
  const surveyDays = useMemo(
    () => getBusiDays(nowMs, appConfig.timeZone),
    [nowMs],
  );
  const surveyDayUnlocked =
    route.name === "survey" &&
    (openAlways || surveyDays[route.day - 1]?.unlocked === true);

  const countdown = formatHms(
    remainingMs(nowMs, appConfig.mainUnlockAt, appConfig.timeZone),
  );

  const dishStates = useMemo(
    () =>
      dishes.map((dish) => {
        let unlocked = isMomentReached(
          nowMs,
          dish.unlockAt,
          appConfig.timeZone,
        );
        if (preview.enabled && preview.dishes === "all") unlocked = true;
        if (preview.enabled && preview.dishes === "none") unlocked = false;
        return { dish, unlocked };
      }),
    [nowMs, preview],
  );

  const questOpen = openAlways || isMysteryOpen(nowMs);
  // chapter 4, part 2: while the seal holds, there is nothing but its screen
  const locked = questOpen && isSiegeLocking();
  // before any screen reads the saves: nothing runs out until Oreshek is back
  if (questOpen && isSiegeOpen()) thawSiege();
  const isQuest = locked || (questOpen && route.name.startsWith("quest"));

  // ready before she taps, so that a weak connection does not stop her there
  useEffect(() => {
    if (questOpen) loadQuest().catch(() => {});
  }, [questOpen]);

  // these screens paint the whole viewport themselves
  const isWide = route.name === "home" || isQuest;

  useEffect(() => {
    if (route.name.startsWith("quest") && !questOpen) {
      navigate({ name: "home" });
    }
    if (route.name === "menu" && !mainOpen) {
      navigate({ name: "home" });
    }
    if (route.name === "dish") {
      const found = dishStates.find((item) => item.dish.id === route.id);
      if (!mainOpen || !found) {
        navigate({ name: "home" });
      }
    }
    if (
      (route.name === "busi" ||
        route.name === "busiDays" ||
        route.name === "survey" ||
        route.name === "answers") &&
      !busiUnlocked
    ) {
      navigate({ name: mainOpen ? "menu" : "home" });
    }
    if (route.name === "survey" && busiUnlocked && !surveyDayUnlocked) {
      navigate({ name: "busiDays" });
    }
  }, [route, mainOpen, dishStates, busiUnlocked, surveyDayUnlocked, questOpen]);

  let screen = (
    <HomeScreen
      isOpen={mainOpen}
      countdown={countdown}
      nowMs={nowMs}
      onStart={
        questOpen
          ? () => {
              // the prologue plays until it has been watched to its last button
              navigate({ name: readCase().opened ? "quest" : "questIntro" });
            }
          : undefined
      }
      eventCard={
        <LoadGuard quiet>
          <HomeEventCard nowMs={nowMs} />
        </LoadGuard>
      }
    />
  );

  if (isQuest) {
    screen = (
      <Suspense fallback={<Loading />}>
        <QuestRoutes route={locked ? { name: "questSiege" } : route} />
      </Suspense>
    );
  } else if (route.name === "events") {
    screen = (
      <Suspense fallback={<Loading />}>
        <EventsScreen />
      </Suspense>
    );
  } else if (route.name === "mystery") {
    screen = (
      <Suspense fallback={<div className="my-screen" />}>
        <MysteryScreen />
      </Suspense>
    );
  } else if (route.name === "menu" && mainOpen) {
    screen = <MenuScreen dishes={dishStates} busiUnlocked={busiUnlocked} />;
  } else if (route.name === "busi" && busiUnlocked) {
    screen = <BusiScreen />;
  } else if (route.name === "busiDays" && busiUnlocked) {
    screen = <BusiDaysScreen nowMs={nowMs} />;
  } else if (route.name === "survey" && busiUnlocked && surveyDayUnlocked) {
    screen = <SurveyDayScreen day={route.day} />;
  } else if (route.name === "answers" && busiUnlocked) {
    screen = <SurveyAnswersScreen />;
  } else if (route.name === "dish") {
    const found = dishStates.find((item) => item.dish.id === route.id);
    if (found && mainOpen) {
      screen = <RecipeScreen dish={found.dish} unlocked={found.unlocked} />;
    }
  }

  return (
    <div
      className={`app-shell${isWide ? " app-shell-wide" : ""}`}
    >
      <span className="decor decor-cloud" aria-hidden="true">
        ☁️
      </span>
      <span className="decor decor-heart" aria-hidden="true">
        💙
      </span>
      <PreviewBar preview={preview} />
      <LoadGuard key={isQuest ? "quest" : route.name}>{screen}</LoadGuard>
      {/* nor over Орешек lying in ink in the headquarters */}
      {afterAuthorJump || locked || (route.name === "questIdeas" && (isWakeWaiting() || isEndWaiting())) ? null : <ComplimentPopup />}
      {questOpen && !locked && route.name !== "questSiege" && isRescueWaiting() ? (
        <a className="sg-corner" href={hrefFor({ name: "questSiege" })}>
          {siege.corner}
        </a>
      ) : null}
      {/* never over a film or a talk */}
      {questOpen && !locked && ["quest", "questMap", "questTasks"].includes(route.name) ? (
        <LoadGuard quiet>
          <Suspense fallback={null}>
            <PassNotice />
          </Suspense>
        </LoadGuard>
      ) : null}
      {AuthorMenu && (isQuest || route.name === "home" || isClockMoved()) ? (
        <Suspense fallback={null}>
          <AuthorMenu inPrologue={route.name === "questIntro"} />
        </Suspense>
      ) : null}
    </div>
  );
}
