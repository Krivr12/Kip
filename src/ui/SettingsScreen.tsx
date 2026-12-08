import { useCallback, useEffect, useState, type ReactNode } from "react";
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
import { DataPanel } from "./DataPanel";
import { getGradeMode, setGradeMode, type GradeMode } from "./gradeMode";
import { getTheme, setTheme, type Theme } from "./theme";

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
  { value: 0.85, label: "Chill", hint: "85%. Fewer reviews, more forgetting." },
  { value: 0.9, label: "Standard", hint: "90%. A good balance for most decks." },
  { value: 0.95, label: "Exam", hint: "95%. More reviews, best recall." },
];

function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-pill bg-surface-secondary p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`min-h-11 flex-1 rounded-pill text-body-sm font-semibold ${
            value === o.value ? "bg-surface shadow-card" : "text-text-secondary"
          }`}
        >
          {o.label}
        </button>
      ))}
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
  const btn = "flex size-11 items-center justify-center rounded-pill bg-surface-secondary text-h3 font-semibold disabled:opacity-40";
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-body">{label}</span>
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
        <output aria-label={label} className="min-w-12 text-center text-body font-semibold tabular-nums">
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

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-card bg-surface p-4 shadow-card">
      <h2 className="text-h3 font-semibold">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

/** Settings tab: appearance, review preferences, backup & data, about. */
export function SettingsScreen() {
  const [backup, setBackup] = useState<BackupStatus>({});
  const [theme, setThemeState] = useState<Theme>(getTheme);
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
    <div className="flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <h1 className="py-3 text-h1 font-bold">Settings</h1>
      </header>
      <main className="flex-1 space-y-4 px-inset pb-6">
        <Card title="Appearance">
          <Segmented
            label="Theme"
            options={THEMES}
            value={theme}
            onChange={(t) => {
              setThemeState(t);
              setTheme(t);
            }}
          />
        </Card>

        <Card title="Review">
          <div>
            <p className="mb-2 text-label font-semibold text-text-secondary">Target retention</p>
            <Segmented
              label="Target retention"
              options={PRESETS.map((p) => ({ value: p.value, label: p.label }))}
              value={preset?.value ?? limits.retention}
              onChange={(v) => update("retention", v)}
            />
            <p className="mt-2 text-body-sm text-text-secondary">
              {preset?.hint ?? `${Math.round(limits.retention * 100)}% (custom)`}
            </p>
          </div>
          <div>
            <p className="mb-2 text-label font-semibold text-text-secondary">Grading</p>
            <Segmented
              label="Grading"
              options={GRADE_MODES}
              value={gradeMode}
              onChange={(m) => {
                setGradeModeState(m);
                setGradeMode(m);
              }}
            />
            <p className="mt-2 text-body-sm text-text-secondary">
              {gradeMode === "drag"
                ? "Hold a card and drag it to a corner to grade it."
                : "Four buttons appear under the card once you show the answer."}
            </p>
          </div>
          <Stepper
            label="New cards per day"
            value={limits.newPerDay}
            step={5}
            max={200}
            onChange={(v) => update("newPerDay", v)}
          />
          <Stepper
            label="Reviews per day"
            value={limits.reviewsPerDay}
            step={25}
            max={2000}
            onChange={(v) => update("reviewsPerDay", v)}
          />
        </Card>

        <DataPanel lastExportAt={backup.lastExportAt} onChanged={refresh} />

        <Card title="About & privacy">
          <p className="text-body-sm text-text-secondary">
            Kip stores your decks, cards and review history only on this device. There are no accounts, no tracking and
            no servers holding your data. Use Export backup to keep a copy.
          </p>
          <p className="text-body-sm text-text-secondary">Scheduling uses the open-source FSRS algorithm.</p>
        </Card>
      </main>
    </div>
  );
}
