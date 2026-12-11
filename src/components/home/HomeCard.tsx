import type { CSSProperties, MouseEvent, ReactNode } from "react";

type Props = {
  href: string;
  /** Picture in the top corner: an emoji or a small drawing. */
  badge: ReactNode;
  title: string;
  text?: string;
  /** Colour scheme, e.g. "events" or "upgrade" (see home.css). */
  tone?: string;
  style?: CSSProperties;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export function HomeCard({
  href,
  badge,
  title,
  text,
  tone,
  style,
  onClick,
}: Props) {
  return (
    <a
      className={`hm-card${tone ? ` is-${tone}` : ""}`}
      href={href}
      style={style}
      onClick={onClick}
    >
      <span className="hm-card-badge" aria-hidden="true">
        {badge}
      </span>
      <strong>{title}</strong>
      {text ? <span className="hm-card-text">{text}</span> : null}
    </a>
  );
}
