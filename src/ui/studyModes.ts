/**
 * Study modes picked from the mode sheet (agent-docs/DESIGN.md §7). Rename a mode here and every screen follows.
 * Only Spaced review writes to the FSRS schedule. One pass and Endless are practice and never change it.
 */
export type StudyMode = "spaced" | "onepass" | "endless";

/** What the Study button on Deck Detail starts. Listed first in the mode sheet, marked "(Default)". */
export const DEFAULT_STUDY_MODE: StudyMode = "onepass";

export const STUDY_MODES: { mode: StudyMode; label: string; description: string }[] = [
  { mode: "onepass", label: "One pass", description: "Every card once, in order. Schedule unchanged." },
  { mode: "spaced", label: "Spaced review", description: "Cards that are due today. Saved to your schedule." },
  { mode: "endless", label: "Endless", description: "All cards on a shuffled loop until you stop. Schedule unchanged." },
];

export const modeLabel = (mode: StudyMode): string => STUDY_MODES.find((m) => m.mode === mode)?.label ?? "";
