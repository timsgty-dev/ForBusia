type Props = {
  title: string;
  text: string;
  /** Without it there is nothing to do yet, only to wait. */
  go?: { text: string; href: string };
  chapter: string;
  done: number;
  total: number;
};

/** The main task of the moment, pinned above the list: it never scrolls away. */
export function MainTaskBanner({ title, text, go, chapter, done, total }: Props) {
  return (
    <section className="main-task" aria-labelledby="main-task-title">
      <span className="main-task-photo" aria-hidden="true">
        <svg viewBox="0 0 80 88">
          <defs>
            <radialGradient id="main-task-lamp" cx="76%" cy="14%" r="95%">
              <stop offset="0" stopColor="#ffe2a0" />
              <stop offset="0.35" stopColor="#b08a52" />
              <stop offset="1" stopColor="#232c45" />
            </radialGradient>
          </defs>
          <rect width="80" height="88" fill="url(#main-task-lamp)" />
          <path d="M0 74h80v14H0z" fill="#141b30" />
          {/* the stranger from behind: a hat and a long coat */}
          <path
            d="M20 30c5-3 9-3 11-4 1-9 4-12 9-11 5-1 8 2 9 11 2 1 6 1 11 4-3 4-9 5-12 5 0 5-2 8-4 10 9 3 14 8 16 20l3 23H17l3-23c2-12 7-17 16-20-2-2-4-5-4-10-3 0-9-1-12-5z"
            fill="#080c17"
          />
        </svg>
      </span>
      <div className="main-task-body">
        <p className="main-task-label">Главное задание</p>
        <h2 id="main-task-title">{title}</h2>
        <p className="main-task-text">{text}</p>
      </div>
      <div className="main-task-foot">
        <div className="main-task-progress">
          <span>
            {chapter}: {done} из {total}
          </span>
          <span className="main-task-steps" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <i key={i} className={i < done ? "is-done" : undefined} />
            ))}
          </span>
        </div>
        {go ? <a href={go.href}>{go.text}</a> : null}
      </div>
    </section>
  );
}
