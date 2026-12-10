import type { MouseEvent } from "react";

type Props = {
  href: string;
  emoji: string;
  title: string;
  text?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export function HomeCard({ href, emoji, title, text, onClick }: Props) {
  return (
    <a className="hm-card" href={href} onClick={onClick}>
      <span className="hm-card-emoji" aria-hidden="true">
        {emoji}
      </span>
      <strong>{title}</strong>
      {text ? <span>{text}</span> : null}
    </a>
  );
}
