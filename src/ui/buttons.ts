/** Shared control classes (agent-docs/DESIGN.md §4–§6). Every target is at least 44px. */
export const primaryButton =
  "tactile flex min-h-12 w-full items-center justify-center gap-2 rounded-pill bg-action-primary px-5 text-body font-semibold text-action-primary-text shadow-card disabled:opacity-45";

/** Frosted pill for secondary actions. */
export const secondaryButton =
  "tactile glass flex min-h-12 w-full items-center justify-center gap-2 rounded-pill px-5 text-body font-semibold text-text-primary disabled:opacity-45";

/** Tinted fill for actions inside a glass card (stat tiles, backup buttons, steppers). */
export const tintButton =
  "tactile flex min-h-11 items-center justify-center rounded-row bg-surface-secondary px-4 text-body-sm font-semibold text-text-primary disabled:opacity-45";

/** 44px frosted circle for header actions: back, close, more, settings. */
export const iconButton =
  "tactile glass flex size-11 shrink-0 items-center justify-center rounded-pill text-icon-primary disabled:opacity-45";

/** Destructive action, in the orange accent. */
export const dangerButton =
  "tactile flex min-h-12 w-full items-center justify-center rounded-pill bg-orange px-5 text-body font-semibold text-on-orange disabled:opacity-45";

/** One-pixel edge for text fields so their boundary reaches 3:1 against the surface behind them (WCAG 1.4.11). */
export const fieldEdge = "ring-1 ring-inset ring-field-edge";

/** Text field on glass. */
export const textField = `min-h-12 w-full rounded-input bg-surface-strong px-4 outline-none ${fieldEdge}`;

/** Section heading in Instrument Serif (24px). */
export const sectionTitle = "font-serif text-section text-text-primary";

/** Screen title in Instrument Serif (36px). */
export const screenTitle = "font-serif text-title text-text-primary";
