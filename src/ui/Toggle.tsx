interface Props {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Settings row with a switch. The whole row is the 44px+ target. */
export function Toggle({ label, description, checked, onChange }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
    >
      <span className="min-w-0">
        <span className="block text-body font-semibold">{label}</span>
        {description && <span className="block text-label text-text-secondary">{description}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`flex h-7 w-12 shrink-0 items-center rounded-pill p-1 transition-colors duration-300 ${
          checked ? "bg-action-primary" : "bg-surface-tertiary"
        }`}
      >
        <span
          className={`size-5 rounded-pill shadow-card transition-transform duration-300 ease-spring ${
            checked ? "translate-x-5 bg-action-primary-text" : "bg-white"
          }`}
        />
      </span>
    </button>
  );
}
