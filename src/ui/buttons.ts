/** Shared button classes (DESIGN.md section 9). */
export const primaryButton =
  "flex min-h-12 w-full items-center justify-center rounded-pill bg-action-primary px-5 text-body font-semibold text-action-primary-text disabled:opacity-50";

export const secondaryButton =
  "flex min-h-11 w-full items-center justify-center rounded-row bg-surface-secondary px-5 text-body font-semibold text-text-primary disabled:opacity-50";

/** One-pixel edge for text fields so their boundary reaches 3:1 against the surface behind them (WCAG 1.4.11). */
export const fieldEdge = "ring-1 ring-inset ring-field-edge";
