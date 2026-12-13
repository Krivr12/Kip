import { ChevronRightIcon } from "./icons";
import { Sheet } from "./Sheet";
import { DEFAULT_STUDY_MODE, STUDY_MODES, type StudyMode } from "./studyModes";

interface Props {
  onPick: (mode: StudyMode) => void;
  onClose: () => void;
}

/** "Choose study mode" sheet, opened from Deck Detail and from Home's "Study anyway". */
export function ModeSheet({ onPick, onClose }: Props) {
  return (
    <Sheet title="Choose study mode" onClose={onClose}>
      <ul className="space-y-2.5">
        {STUDY_MODES.map(({ mode, label, description }) => (
          <li key={mode}>
            <button
              type="button"
              onClick={() => onPick(mode)}
              className="tactile glass flex min-h-15 w-full items-center justify-between gap-3 rounded-row px-4 py-3 text-left"
            >
              <span className="min-w-0">
                <span className="block text-body font-semibold">
                  {label}
                  {mode === DEFAULT_STUDY_MODE && (
                    <span className="ml-1.5 text-label font-normal text-text-secondary">(Default)</span>
                  )}
                </span>
                <span className="mt-0.5 block text-label text-text-secondary">{description}</span>
              </span>
              <ChevronRightIcon className="size-4 shrink-0 text-icon-secondary" />
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
