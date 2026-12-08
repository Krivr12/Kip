/**
 * How cards are graded in review. "drag" is the default gesture (hold the card, drop it in a quadrant).
 * "buttons" shows four visible grade buttons for people who cannot drag (WCAG 2.5.7).
 */
export type GradeMode = "drag" | "buttons";

const STORAGE_KEY = "kip-grade-mode";

export function getGradeMode(): GradeMode {
  try {
    return localStorage.getItem(STORAGE_KEY) === "buttons" ? "buttons" : "drag";
  } catch {
    return "drag";
  }
}

export function setGradeMode(mode: GradeMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Storage blocked: the choice still applies for this session.
  }
}
