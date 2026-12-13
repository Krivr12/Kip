import { useCallback, useEffect, useState } from "react";
import { getBackupStatus, type BackupStatus } from "../data/backup";
import {
  DEFAULT_NEW_PER_DAY,
  DEFAULT_RETENTION,
  DEFAULT_REVIEWS_PER_DAY,
  getReviewLimits,
  REVIEW_SETTING_KEYS,
  type ReviewLimits,
} from "../data/review";
import { setSetting } from "../data/settings";
import { BackButton } from "./BackButton";
import { DataPanel } from "./DataPanel";
import { getGradeMode, setGradeMode, type GradeMode } from "./gradeMode";
import {
  getReduceMotion,
  getReduceTransparency,
  getTheme,
  setReduceMotion,
  setReduceTransparency,
  setTheme,
  type Theme,
} from "./theme";
import { SettingsGroup } from "./SettingsGroup";
import { Toggle } from "./Toggle";

interface Props {
  onBack: () => void;
}

const THEMES: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

const GRADE_MODES: { value: GradeMode; label: string }[] = [
  { value: "drag", label: "Drag the card" },
  { value: "buttons", label: "Buttons" },
];

const PRESETS = [
  { value: 0.85, label: "Chill", hint: "Fewer reviews, more forgetting." },
  { value: 0.9, label: "Standard", hint: "A good balance for most decks." },
  { value: 0.95, label: "Exam", hint: "More reviews, best recall." },
];

/** Segmented control. The selected option uses the solid CTA fill. */
function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; sub?: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid gap-1 rounded-row bg-surface-secondary p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => {
        const selected = value === o.value;
        return (
          <button
            key={String(o.value)}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={selected}
            className={`tactile flex min-h-11 flex-col items-center justify-center rounded-[12px] px-1 text-body-sm font-semibold ${
              selected ? "bg-action-primary text-action-primary-text shadow-card" : "text-text-primary"
            }`}
          >
            {o.label}
            {o.sub && <span className={`num text-label font-normal ${selected ? "" : "text-text-secondary"}`}>{o.sub}</span>}
          </button>
        );
      })}
    </div>
  );
}

function Stepper({
  label,
  value,
  step,
  max,
  onChange,
}: {
  label: string;
  value: number;
  step: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const btn =
    "tactile num flex size-11 items-center justify-center rounded-pill bg-pill text-h3 font-semibold disabled:opacity-40";
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
      <span className="text-body font-semibold">{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={value <= 0}
          onClick={() => onChange(Math.max(0, value - step))}
          className={btn}
        >
          −
        </button>
        <output aria-label={label} className="num min-w-11 text-center text-body font-semibold">
          {value}
        </output>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + step))}
          className={btn}
        >
          +
        </button>
      </div>
    </div>
  );
}

/** Settings: appearance, review, daily limits, backup & data. Opened from the gear on Home. */
export function SettingsScreen({ onBack }: Props) {
  const [backup, setBackup] = useState<BackupStatus>({});
  const [theme, setThemeState] = useState<Theme>(getTheme);
  const [reduceMotion, setReduceMotionState] = useState(getReduceMotion);
  const [reduceTransparency, setReduceTransparencyState] = useState(getReduceTransparency);
  const [gradeMode, setGradeModeState] = useState<GradeMode>(getGradeMode);
  const [limits, setLimits] = useState<ReviewLimits>({
    retention: DEFAULT_RETENTION,
    newPerDay: DEFAULT_NEW_PER_DAY,
    reviewsPerDay: DEFAULT_REVIEWS_PER_DAY,
  });

  const refresh = useCallback(async () => {
    setBackup(await getBackupStatus());
    setLimits(await getReviewLimits());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const update = (key: keyof ReviewLimits, value: number) => {
    setLimits((l) => ({ ...l, [key]: value }));
    void setSetting(REVIEW_SETTING_KEYS[key], value);
  };

  const preset = PRESETS.find((p) => Math.abs(p.value - limits.retention) < 0.001);

  return (
    <div className="screen-enter flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <div className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center py-1">
          <BackButton onClick={onBack} label="Back to Home" />
          <h1 className="text-center font-serif text-h1">Settings</h1>
        </div>
      </header>
      <main className="flex-1 space-y-6 px-inset pt-4 pb-12">
        <SettingsGroup title="Appearance">
          <div className="px-4 py-3">
            <p className="mb-2 text-body font-semibold">Theme</p>
            <Segmented
              label="Theme"
              options={THEMES}
              value={theme}
              onChange={(t) => {
                setThemeState(t);
                setTheme(t);
              }}
            />
          </div>
          <Toggle
            label="Reduce motion"
            description="Minimize card and screen transitions"
            checked={reduceMotion}
            onChange={(on) => {
              setReduceMotionState(on);
              setReduceMotion(on);
            }}
          />
          <Toggle
            label="Reduce transparency"
            description="Solid surfaces instead of frosted glass"
            checked={reduceTransparency}
            onChange={(on) => {
              setReduceTransparencyState(on);
              setReduceTransparency(on);
            }}
          />
        </SettingsGroup>

        <SettingsGroup title="Review">
          <div className="px-4 py-3">
            <p className="mb-2 text-body font-semibold">Target retention</p>
            <Segmented
              label="Target retention"
              options={PRESETS.map((p) => ({ value: p.value, label: p.label, sub: `${Math.round(p.value * 100)}%` }))}
              value={preset?.value ?? limits.retention}
              onChange={(v) => update("retention", v)}
            />
            <p className="mt-2 text-label text-text-secondary">
              {preset?.hint ?? `${Math.round(limits.retention * 100)}% (custom)`}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="mb-2 text-body font-semibold">Grading</p>
            <Segmented
              label="Grading"
              options={GRADE_MODES}
              value={gradeMode}
              onChange={(m) => {
                setGradeModeState(m);
                setGradeMode(m);
              }}
            />
            <p className="mt-2 text-label text-text-secondary">
              {gradeMode === "drag"
                ? "Hold a card and drag it to a corner to grade it."
                : "Four buttons appear under the card once you show the answer."}
            </p>
          </div>
        </SettingsGroup>

        <SettingsGroup title="Daily limits">
          <Stepper
            label="New cards / day"
            value={limits.newPerDay}
            step={5}
            max={200}
            onChange={(v) => update("newPerDay", v)}
          />
          <Stepper
            label="Max reviews / day"
            value={limits.reviewsPerDay}
            step={25}
            max={2000}
            onChange={(v) => update("reviewsPerDay", v)}
          />
        </SettingsGroup>

        <DataPanel lastExportAt={backup.lastExportAt} onChanged={refresh} />

        <SettingsGroup title="About">
          <p className="px-4 py-3 text-body-sm text-text-secondary">
            Kip stores your decks, cards and review history only on this device. There are no accounts, no tracking and
            no servers holding your data. Scheduling uses the open-source FSRS algorithm.
          </p>
        </SettingsGroup>

        <p className="pt-1 text-center text-body-sm font-medium text-text-secondary">Everything stays on your device.</p>
      </main>
    </div>
  );
}
