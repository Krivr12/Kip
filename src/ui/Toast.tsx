import { useCallback, useEffect, useRef, useState } from "react";

/** Small bottom toast. `show(message)` replaces any visible one; it hides itself after 2.5 s. */
export function useToast() {
  const [message, setMessage] = useState("");
  const timer = useRef<number>(undefined);

  const show = useCallback((text: string) => {
    window.clearTimeout(timer.current);
    setMessage(text);
    timer.current = window.setTimeout(() => setMessage(""), 2500);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const toast = message ? (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-inset"
    >
      <p className="rounded-pill bg-action-primary px-5 py-3 text-body-sm font-medium text-action-primary-text shadow-floating">
        {message}
      </p>
    </div>
  ) : null;

  return { show, toast };
}
