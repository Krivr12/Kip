import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";

interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Bottom sheet for confirmations (DESIGN.md section 9). Closes with the button, Escape, or a tap on the scrim. */
export function Sheet({ title, onClose, children }: SheetProps) {
  const [closing, setClosing] = useState(false);
  // Play the slide-down first; the parent unmounts the sheet when the animation ends.
  const requestClose = useCallback(() => setClosing(true), []);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [requestClose]);

  return (
    <div
      className={`sheet-scrim fixed inset-0 z-50 flex items-end bg-text-primary/30 ${closing ? "sheet-out" : ""}`}
      onClick={requestClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onAnimationEnd={(e) => {
          if (closing && e.target === e.currentTarget) onClose();
        }}
        className="sheet-panel pb-safe max-h-dvh w-full overflow-y-auto rounded-t-feature bg-surface px-inset pt-6 shadow-floating outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-h3 font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close"
            className="-mt-2 -mr-3 flex size-11 shrink-0 items-center justify-center rounded-pill text-icon-secondary"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="space-y-3 pt-2 pb-5">{children}</div>
      </div>
    </div>
  );
}
