/** Two notes. On a button: an animation with music starts after it. */
export function NoteIcon({ crossed = false }: { crossed?: boolean }) {
  return (
    <svg className="note-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
      <circle cx="16.5" cy="16" r="2.5" fill="currentColor" />
      {crossed ? <path d="M4 3l17 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /> : null}
    </svg>
  );
}
