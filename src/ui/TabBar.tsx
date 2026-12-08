import type { ReactNode } from "react";
import { BarChartIcon, CalendarIcon, HomeIcon, LayersIcon, PlusIcon } from "./icons";

/** Settings has no tab; it opens from the gear icon on Home. */
export type Tab = "home" | "decks" | "exams" | "stats" | "settings";

interface Props {
  active: Tab;
  onSelect: (tab: Tab) => void;
  onImport: () => void;
}

const ITEMS: { tab: Tab; label: string; icon: ReactNode }[] = [
  { tab: "home", label: "Home", icon: <HomeIcon className="size-[22px]" /> },
  { tab: "decks", label: "Decks", icon: <LayersIcon className="size-[22px]" /> },
  { tab: "stats", label: "Stats", icon: <BarChartIcon className="size-[22px]" /> },
  { tab: "exams", label: "Exams", icon: <CalendarIcon className="size-[22px]" /> },
];

/** Floating pill navigation (DESIGN.md section 12.0), shaped like the Study Deck button. The centre button starts a deck import. */
export function TabBar({ active, onSelect, onImport }: Props) {
  const item = ({ tab, label, icon }: (typeof ITEMS)[number]) => {
    const selected = active === tab;
    return (
      <li key={tab} className="flex-1">
        <button
          type="button"
          onClick={() => onSelect(tab)}
          aria-current={selected ? "page" : undefined}
          className={`flex min-h-16 w-full flex-col items-center justify-center gap-1 text-caption ${
            selected ? "font-bold text-text-primary" : "font-medium text-nav-inactive"
          }`}
        >
          {icon}
          {label}
        </button>
      </li>
    );
  };

  return (
    <nav
      aria-label="Main"
      className="pointer-events-none sticky bottom-0 z-10 px-inset pb-[max(1rem,env(safe-area-inset-bottom))] pt-2"
    >
      <ul className="pointer-events-auto flex items-center rounded-pill bg-surface px-2 shadow-floating">
        {ITEMS.slice(0, 2).map(item)}
        <li className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={onImport}
            aria-label="Import a deck"
            className="flex size-12 items-center justify-center rounded-pill bg-action-primary text-action-primary-text"
          >
            <PlusIcon className="size-6" />
          </button>
        </li>
        {ITEMS.slice(2).map(item)}
      </ul>
    </nav>
  );
}
