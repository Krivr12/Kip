import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** How many sheets are open. The app behind is inert while any is. */
let openSheets = 0;

function setAppInert(inert: boolean) {
  const root = document.getElementById("root");
  if (root) root.inert = inert;
}

/**
 * Frosted bottom sheet for forms, pickers and confirmations (agent-docs/DESIGN.md §7). Closes with the button, Escape, or a tap on the scrim.
 * It renders outside the app root so the app can be made inert: focus stays inside the sheet, and returns to the
 * control that opened it when the sheet closes.
 */
export function Sheet({ title, onClose, children }: SheetProps) {
  const [closing, setClosing] = useState(false);
  // Play the slide-down first; the parent unmounts the sheet when the animation ends.
  const requestClose = useCallback(() => setClosing(true), []);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  // Read while rendering: a child with autoFocus takes focus during commit, before any effect runs.
  const [opener] = useState(() => document.activeElement as HTMLElement | null);

  useEffect(() => {
    openSheets += 1;
    setAppInert(true);
    if (!panelRef.current?.contains(document.activeElement)) panelRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      openSheets -= 1;
      if (openSheets === 0) setAppInert(false);
      // Back in the page, so the opener can take focus again. A removed opener (deleted card) is skipped.
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [requestClose, opener]);

  /** Keep Tab and Shift+Tab inside the panel. */
  function trapTab(e: KeyboardEvent) {
    if (e.key !== "Tab") return;
    const items = [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    if (items.length === 0) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return createPortal(
    <div
      className={`sheet-scrim fixed inset-0 z-50 flex items-end justify-center bg-overlay ${closing ? "sheet-out" : ""}`}
      onClick={requestClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={trapTab}
        onAnimationEnd={(e) => {
          if (closing && e.target === e.currentTarget) onClose();
        }}
        className="sheet-panel glass-strong pb-safe max-h-[92dvh] w-full max-w-120 overflow-y-auto rounded-t-feature border-b-0 px-inset pt-5 outline-none"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="min-w-0 break-words font-serif text-h1">
            {title}
          </h2>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close"
            className="tactile flex size-11 shrink-0 items-center justify-center rounded-pill bg-pill text-icon-primary"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="space-y-3 pt-3 pb-6">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
