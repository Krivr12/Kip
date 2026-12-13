import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BarChartIcon, CalendarIcon, HomeIcon, LayersIcon, PlusIcon } from "./icons";

/** Settings has no tab; it opens from the gear icon on Home. */
export type Tab = "home" | "decks" | "exams" | "stats" | "settings";

interface Props {
  active: Tab;
  onSelect: (tab: Tab) => void;
  onImport: () => void;
}

const ITEMS: { tab: Tab; label: string; icon: ReactNode }[] = [
  { tab: "home", label: "Home", icon: <HomeIcon className="size-5" /> },
  { tab: "decks", label: "Decks", icon: <LayersIcon className="size-5" /> },
  { tab: "stats", label: "Stats", icon: <BarChartIcon className="size-5" /> },
  { tab: "exams", label: "Exams", icon: <CalendarIcon className="size-5" /> },
];

/**
 * Floating frosted dock (agent-docs/DESIGN.md §5): Home, Decks, +, Stats, Exams.
 * A translucent pill slides behind the active tab. A soft fade sits behind the dock so content never collides with it.
 */
export function TabBar({ active, onSelect, onImport }: Props) {
  const listRef = useRef<HTMLUListElement>(null);
  const buttons = useRef(new Map<Tab, HTMLLIElement>());
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = buttons.current.get(active);
      setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    };
    measure();
    const list = listRef.current;
    if (!list) return undefined;
    // Tab widths shift when the web fonts finish loading, so watch every tab, not just the list.
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    for (const el of buttons.current.values()) observer.observe(el);
    let live = true;
    void document.fonts?.ready.then(() => live && measure());
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [active]);

  const item = ({ tab, label, icon }: (typeof ITEMS)[number]) => {
    const selected = active === tab;
    return (
      <li
        key={tab}
        ref={(el) => {
          if (el) buttons.current.set(tab, el);
          else buttons.current.delete(tab);
        }}
        className="relative z-10 flex-1"
      >
        <button
          type="button"
          onClick={() => onSelect(tab)}
          aria-current={selected ? "page" : undefined}
          className={`tactile flex min-h-13 w-full flex-col items-center justify-center gap-0.5 rounded-[22px] text-caption leading-none ${
            selected ? "font-semibold text-text-primary" : "font-medium text-nav-inactive"
          }`}
        >
          {icon}
          {label}
        </button>
      </li>
    );
  };

  return (
    <>
      <div aria-hidden="true" className="bottom-scrim fixed inset-x-0 bottom-0 z-20 mx-auto h-27 max-w-120" />
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-120 px-inset pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <ul ref={listRef} className="glass-dock relative flex items-center rounded-[30px] px-1.5 py-1.5">
          <li
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 bottom-1.5 rounded-[22px] bg-pill transition-[left,width,opacity] duration-300 ease-spring"
            style={pill ? { left: pill.left, width: pill.width } : { opacity: 0 }}
          />
          {ITEMS.slice(0, 2).map(item)}
          <li className="relative z-10 flex justify-center px-1">
            <button
              type="button"
              onClick={onImport}
              aria-label="Create a deck"
              className="tactile flex size-12 items-center justify-center rounded-pill bg-action-primary text-action-primary-text shadow-floating"
            >
              <PlusIcon className="size-[22px]" />
            </button>
          </li>
          {ITEMS.slice(2).map(item)}
        </ul>
      </nav>
    </>
  );
}
