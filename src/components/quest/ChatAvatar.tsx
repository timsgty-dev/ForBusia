import type { ChatContact } from "../../config/questChat";
import { assetUrl } from "../../lib/assets";

type Props = {
  contact: Pick<ChatContact, "name" | "photo" | "emoji" | "color">;
  size?: number;
};

/** Round photo, or the contact's emoji on a soft colored circle. */
export function ChatAvatar({ contact, size = 48 }: Props) {
  const url = assetUrl(contact.photo);
  return (
    <span
      className="chat-avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.5,
        background: url
          ? undefined
          : `linear-gradient(160deg, ${contact.color}99, ${contact.color})`,
      }}
      aria-hidden="true"
    >
      {url ? <img src={url} alt="" /> : contact.emoji}
    </span>
  );
}
