interface Props {
  onClick: () => void;
  label?: string;
  /** "back" is a chevron for secondary flows; "close" is an X for the focused review session. */
  icon?: "back" | "close";
}

export function BackButton({ onClick, label = "Back", icon = "back" }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-pill text-icon-primary"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {icon === "close" ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M15 5l-7 7 7 7" />}
      </svg>
    </button>
  );
}
