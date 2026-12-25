import { Component, type ReactNode } from "react";
import { hrefFor } from "../hooks/useRoute";
import "../styles/load-guard.css";

type Props = {
  children: ReactNode;
  /** A small part of a screen: without it the rest still works, nothing is said. */
  quiet?: boolean;
};
type State = { failed: boolean; checking: boolean; offline: boolean };

const RELOADED_KEY = "kotik.reloaded.v1";
const RELOAD_PAUSE_MS = 60_000;

/** A screen that could not be downloaded: no connection, or the site has just been updated. */
const isLoadError = (error: unknown) =>
  error instanceof Error &&
  /dynamically imported module|importing a module|module script|preload css|failed to fetch|load failed/i.test(
    error.message,
  );

async function isSiteThere(): Promise<boolean> {
  try {
    return (await fetch(window.location.pathname, { cache: "no-store" })).ok;
  } catch {
    return false;
  }
}

/** Not more than once a minute, or a broken screen would reload forever. */
function mayReload(): boolean {
  const last = Number(window.sessionStorage.getItem(RELOADED_KEY) ?? 0);
  if (Math.abs(Date.now() - last) < RELOAD_PAUSE_MS) return false;
  window.sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
  return true;
}

/** While a screen is still downloading; it shows itself only if that takes a moment. */
export function Loading() {
  return (
    <div className="load-guard load-wait" role="status">
      <span aria-hidden="true">🐾</span>
      <p>Открываю…</p>
    </div>
  );
}

/** Instead of an empty page: says what is wrong and tries again. */
export class LoadGuard extends Component<Props, State> {
  state: State = { failed: false, checking: false, offline: false };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    if (this.props.quiet) return;
    window.addEventListener("online", this.retry);
    // the old files are gone after an update: a fresh page has the new ones
    if (isLoadError(error)) {
      void isSiteThere().then((there) => {
        if (!there) this.setState({ offline: true });
        else if (mayReload()) window.location.reload();
      });
    }
  }

  componentWillUnmount() {
    window.removeEventListener("online", this.retry);
  }

  // a reload without a connection would leave her with the page of the browser
  retry = async () => {
    this.setState({ checking: true });
    if (await isSiteThere()) window.location.reload();
    else this.setState({ checking: false, offline: true });
  };

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.quiet) return null;
    const { checking, offline } = this.state;
    return (
      <section className="load-guard" role="alert">
        <span aria-hidden="true">🐾</span>
        <h1>{offline ? "Пропал интернет" : "Страница не открылась"}</h1>
        <p>
          {offline
            ? "Как только он вернётся, всё откроется само. Ничего не потерялось."
            : "Попробуй ещё раз. Ничего не потерялось."}
        </p>
        <button type="button" disabled={checking} onClick={() => void this.retry()}>
          {checking ? "Проверяю…" : "Повторить"}
        </button>
        <a href={hrefFor({ name: "home" })}>На главный экран</a>
      </section>
    );
  }
}
