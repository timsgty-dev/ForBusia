import { lazy, Suspense, type ComponentProps } from "react";

/*
 * The films are drawn by big pieces of code that are needed only while a film plays.
 * They come in their own files: the quest opens lighter, and each film is fetched
 * ahead of time, when its sounds are (preloadFilm*), so it starts without a wait.
 */

const loadTram = () => import("./TramFilm");
const loadYadviga = () => import("./YadvigaFilm");
const loadFlash = () => import("./FlashFilm");

/** Fetches the code of a film before it is shown. A failure is retried by lazy() later. */
const ahead = (load: () => Promise<unknown>) => () => {
  load().catch(() => {});
};

export const preloadTramFilmCode = ahead(loadTram);
export const preloadYadvigaFilmCode = ahead(loadYadviga);
export const preloadFlashFilmCode = ahead(loadFlash);

const Tram = lazy(() => loadTram().then((m) => ({ default: m.TramFilm })));
const Yadviga = lazy(() => loadYadviga().then((m) => ({ default: m.YadvigaFilm })));
const Flash = lazy(() => loadFlash().then((m) => ({ default: m.FlashFilm })));

/** The dark film screen, while the film itself is still on its way. */
const waiting = <div className="pe-screen" aria-hidden="true" />;

export function TramFilm(props: ComponentProps<typeof Tram>) {
  return (
    <Suspense fallback={waiting}>
      <Tram {...props} />
    </Suspense>
  );
}

export function YadvigaFilm(props: ComponentProps<typeof Yadviga>) {
  return (
    <Suspense fallback={waiting}>
      <Yadviga {...props} />
    </Suspense>
  );
}

export function FlashFilm(props: ComponentProps<typeof Flash>) {
  return (
    <Suspense fallback={waiting}>
      <Flash {...props} />
    </Suspense>
  );
}

const loadCinema = () => import("./CinemaFilm");
export const preloadCinemaFilmCode = ahead(loadCinema);
const Cinema = lazy(() => loadCinema().then((m) => ({ default: m.CinemaFilm })));

export function CinemaFilm(props: ComponentProps<typeof Cinema>) {
  return (
    <Suspense fallback={waiting}>
      <Cinema {...props} />
    </Suspense>
  );
}

const loadScenarist = () => import("./ScenaristFilm");
export const preloadScenaristFilmCode = ahead(loadScenarist);
const Scenarist = lazy(() => loadScenarist().then((m) => ({ default: m.ScenaristFilm })));

export function ScenaristFilm(props: ComponentProps<typeof Scenarist>) {
  return (
    <Suspense fallback={waiting}>
      <Scenarist {...props} />
    </Suspense>
  );
}

const loadBureauFinal = () => import("./BureauFinalFilm");
const loadLookRound = () => import("./BureauLookRound");
export const preloadBureauFinal = ahead(() => Promise.all([loadBureauFinal().then((m) => m.prepareBureauFinal()), loadLookRound()]));
const LookRound = lazy(() => loadLookRound().then((m) => ({ default: m.BureauLookRound })));
const Hall = lazy(() => loadLookRound().then((m) => ({ default: m.BureauHall })));

export function BureauLookRound(props: ComponentProps<typeof LookRound>) {
  return (
    <Suspense fallback={waiting}>
      <LookRound {...props} />
    </Suspense>
  );
}

export const BureauHall = () => (
  <Suspense fallback={null}>
    <Hall />
  </Suspense>
);

const BureauFinal = lazy(() => loadBureauFinal().then((m) => ({ default: m.BureauFinalFilm })));

export function BureauFinalFilm(props: ComponentProps<typeof BureauFinal>) {
  return (
    <Suspense fallback={waiting}>
      <BureauFinal {...props} />
    </Suspense>
  );
}

const loadGnomes = () => import("./GnomesFilm");
export const preloadGnomesFilmCode = ahead(loadGnomes);
const Gnomes = lazy(() => loadGnomes().then((m) => ({ default: m.GnomesFilm })));

export function GnomesFilm(props: ComponentProps<typeof Gnomes>) {
  return (
    <Suspense fallback={waiting}>
      <Gnomes {...props} />
    </Suspense>
  );
}

const loadSiege = () => import("./SiegeFilm");
/** The code, the song and the things, while the film still waits for a touch. */
export const preloadSiegeFilm = ahead(() => loadSiege().then((m) => m.prepareSiegeFilm()));
const Siege = lazy(() => loadSiege().then((m) => ({ default: m.SiegeFilm })));

export function SiegeFilm(props: ComponentProps<typeof Siege>) {
  return (
    <Suspense fallback={waiting}>
      <Siege {...props} />
    </Suspense>
  );
}

const loadBureau = () => import("./BureauFilm");
/** The code, the song and the voice, while she is still on the home screen. */
export const preloadBureauFilm = ahead(() =>
  Promise.all([loadBureau(), import("../../lib/bureauFilm/sounds").then((m) => m.prepareBureauFilm())]),
);
const Bureau = lazy(() => loadBureau().then((m) => ({ default: m.BureauFilm })));

export function BureauFilm(props: ComponentProps<typeof Bureau>) {
  return (
    <Suspense fallback={waiting}>
      <Bureau {...props} />
    </Suspense>
  );
}

const loadRiot = () => import("./RiotFilm");
/** The code, the song and the things, while the film still waits for a touch. */
export const preloadRiotFilm = ahead(() => loadRiot().then((m) => m.prepareRiotFilm()));
const Riot = lazy(() => loadRiot().then((m) => ({ default: m.RiotFilm })));

export function RiotFilm(props: ComponentProps<typeof Riot>) {
  return (
    <Suspense fallback={waiting}>
      <Riot {...props} />
    </Suspense>
  );
}

const loadStrike = () => import("./StrikeFilm");
/** The code, the song and the things, while she still looks at the map. */
export const preloadStrikeFilm = ahead(() => loadStrike().then((m) => m.prepareStrikeFilm()));
const Strike = lazy(() => loadStrike().then((m) => ({ default: m.StrikeFilm })));

export function StrikeFilm(props: ComponentProps<typeof Strike>) {
  return (
    <Suspense fallback={waiting}>
      <Strike {...props} />
    </Suspense>
  );
}
