import { appConfig } from "../config/app";
import { busiSection } from "../config/busi";
import { UpgradeButton } from "../components/UpgradeButton";
import { hrefFor, navigate } from "../hooks/useRoute";

type Props = {
  isOpen: boolean;
  countdown: string;
};

export function HomeScreen({ isOpen, countdown }: Props) {
  return (
    <section className="screen" aria-labelledby="home-lead">
      <p className="muted" style={{ marginTop: 48, letterSpacing: "0.18em" }}>
        {appConfig.homeEyebrow}
      </p>
      <div className="home-main">
        <h1 id="home-lead" className="lead">
          {appConfig.homeLead}
        </h1>
        <div className="home-magnifier" aria-hidden="true">
          🔍
        </div>
        <button
          className={`countdown-btn${isOpen ? " is-open" : ""}`}
          type="button"
          disabled
        >
          {isOpen ? (
            <span className="open-status">{appConfig.startLabel}</span>
          ) : (
            <>
              <small>
                {countdown === "00:00:00" ? "Ещё закрыто" : "Откроется через"}
              </small>
              <strong aria-live="polite">
                {countdown === "00:00:00" ? "—" : countdown}
              </strong>
            </>
          )}
        </button>
        {busiSection.enabled ? (
          <UpgradeButton
            label={busiSection.upgradeLabel}
            disabled={!import.meta.env.DEV}
            onClick={() => navigate({ name: "busiDays" })}
          />
        ) : null}
      </div>
      <div className="peek-row">
        <a
          className="peek-btn"
          href={hrefFor({ name: "now" })}
          aria-label={appConfig.actionsPeekAria}
        >
          {appConfig.actionsPeekLabel}
        </a>
      </div>
    </section>
  );
}
