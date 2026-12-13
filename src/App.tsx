import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ComplimentPopup } from "./components/ComplimentPopup";
import { PreviewBar } from "./components/PreviewBar";
import { appConfig } from "./config/app";
import { busiSection } from "./config/busi";
import { dishes } from "./config/dishes";
import { useNow } from "./hooks/useNow";
import { navigate, useRoute } from "./hooks/useRoute";
import { readPreviewFromLocation, resolveNowMs } from "./preview/preview";
import { BusiDaysScreen } from "./screens/BusiDaysScreen";
import { BusiScreen } from "./screens/BusiScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { MenuScreen } from "./screens/MenuScreen";
import { RecipeScreen } from "./screens/RecipeScreen";
import { SurveyAnswersScreen } from "./screens/SurveyAnswersScreen";
import { SurveyDayScreen } from "./screens/SurveyDayScreen";
import { readCase, writeCase } from "./storage/questCase";
import { isMysteryOpen } from "./lib/upcomingEvents";
import { getBusiDays } from "./time/busiDays";
import {
  formatHms,
  isMomentReached,
  remainingMs,
} from "./time/unlock";
import { wallStringToUtcMs } from "./time/warsaw";

function readPreview() {
  return readPreviewFromLocation(window.location.search);
}

// Quest is a secret: until the «mystery» banner appears its screens stay shut,
// and shared screens must not mention it.
const QuestRoutes = lazy(() =>
  import("./screens/QuestRoutes").then((m) => ({
    default: m.QuestRoutes,
  })),
);

// The author's menu, local only: it never gets into the site build.
const AuthorMenu = import.meta.env.DEV
  ? lazy(() =>
      import("./components/quest/AuthorMenu").then((m) => ({
        default: m.AuthorMenu,
      })),
    )
  : null;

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
    (import.meta.env.DEV ||
      isMomentReached(nowMs, busiSection.unlockAt, appConfig.timeZone));
  const surveyDays = useMemo(
    () => getBusiDays(nowMs, appConfig.timeZone),
    [nowMs],
  );
  const surveyDayUnlocked =
    route.name === "survey" &&
    (import.meta.env.DEV || surveyDays[route.day - 1]?.unlocked === true);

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

  // always open on this computer, so the author can play it before its day
  const questOpen = import.meta.env.DEV || isMysteryOpen(nowMs);
  const isQuest = questOpen && route.name.startsWith("quest");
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
              // the prologue plays once, after the very first tap
              const saved = readCase();
              if (!saved.opened) writeCase({ ...saved, opened: true });
              navigate({ name: saved.opened ? "quest" : "questIntro" });
            }
          : undefined
      }
      eventCard={<HomeEventCard nowMs={nowMs} />}
    />
  );

  if (isQuest) {
    screen = (
      <Suspense fallback={null}>
        <QuestRoutes route={route} />
      </Suspense>
    );
  } else if (route.name === "events") {
    screen = (
      <Suspense fallback={null}>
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
      {screen}
      <ComplimentPopup />
      {AuthorMenu && (isQuest || route.name === "home") ? (
        <Suspense fallback={null}>
          <AuthorMenu inPrologue={route.name === "questIntro"} />
        </Suspense>
      ) : null}
    </div>
  );
}
