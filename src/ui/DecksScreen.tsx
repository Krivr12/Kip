import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { loadDeckRows, type DeckRow } from "../data/deckRows";
import { fieldEdge, primaryButton } from "./buttons";
import { DeckList } from "./DeckList";
import { ChevronDownIcon, PlusIcon, SearchIcon } from "./icons";
import { useMenu } from "./useMenu";

interface Props {
  onImport: () => void;
  onOpenDeck: (deckId: string) => void;
}

const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

type SortKey = "date" | "name";
const SORT_LABELS: Record<SortKey, string> = { date: "Date created", name: "Name" };

/**
 * Decks tab: search by deck name, sort by date created (newest first) or name.
 * The title, search, and sort row stay pinned at the top while the deck list scrolls under them.
 */
export function DecksScreen({ onImport, onOpenDeck }: Props) {
  const [decks, setDecks] = useState<DeckRow[] | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("date");
  const [sortOpen, setSortOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const headerRef = useRef<HTMLDivElement>(null);
  const { triggerRef, menuRef, onKeyDown } = useMenu(sortOpen, () => setSortOpen(false));

  // The pile fans out just below the sticky header. Re-measure when the header changes size.
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return undefined;
    const measure = () => setHeaderHeight(el.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    const list = (decks ?? []).filter((d) => d.name.toLocaleLowerCase().includes(q));
    return list.sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) : b.createdAt - a.createdAt,
    );
  }, [decks, query, sort]);

  useEffect(() => {
    void loadDeckRows().then(setDecks);
  }, []);

  return (
    <div className="flex flex-1 flex-col">
      <div ref={headerRef} className="sticky top-0 z-30 bg-background/60 px-inset pt-safe pb-2 backdrop-blur-xl backdrop-saturate-150">
        <header>
          <div className="flex items-center justify-between py-2">
            <h1 className="text-h1 font-bold">Your decks</h1>
            <button
              type="button"
              onClick={onImport}
              aria-label="Add a deck"
              className="flex size-11 items-center justify-center rounded-pill bg-action-primary text-action-primary-text"
            >
              <PlusIcon className="size-5" />
            </button>
          </div>
        </header>
        {decks !== null && decks.length > 0 && (
          <div className="mt-1 mb-1">
            <label className={`flex min-h-11 items-center gap-2 rounded-pill bg-surface px-4 shadow-card ${fieldEdge}`}>
              <SearchIcon className="size-5 shrink-0 text-icon-secondary" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search decks..."
                aria-label="Search deck names"
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-text-tertiary"
              />
            </label>
            <div className="relative mt-3 w-fit" onKeyDown={onKeyDown}>
              <button
                ref={triggerRef}
                type="button"
                onClick={() => setSortOpen((o) => !o)}
                aria-label={`Sort decks, currently by ${SORT_LABELS[sort].toLowerCase()}`}
                aria-expanded={sortOpen}
                className="flex min-h-11 items-center gap-1 rounded-pill bg-surface px-4 text-body-sm font-medium shadow-card"
              >
                Sort by
                <ChevronDownIcon className="size-4" />
              </button>
              {sortOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setSortOpen(false)} />
                  <div
                    ref={menuRef}
                    role="menu"
                    aria-label="Sort by"
                    className="absolute top-full left-0 z-50 mt-2 w-48 overflow-hidden rounded-card bg-surface py-1 shadow-floating"
                  >
                    {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        role="menuitemradio"
                        aria-checked={sort === key}
                        onClick={() => {
                          setSort(key);
                          setSortOpen(false);
                        }}
                        className={`flex min-h-11 w-full items-center px-4 text-left text-body ${
                          sort === key ? "font-semibold" : "text-text-secondary"
                        }`}
                      >
                        {SORT_LABELS[key]}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      <main className="flex-1 overflow-x-clip px-inset pt-1 pb-6">
        {decks === null ? null : decks.length === 0 ? (
          <div className="flex flex-col items-center rounded-feature bg-surface p-6 text-center shadow-card">
            <img src={assetUrl("kip-waving.png")} alt="" width={416} height={515} decoding="async" className="h-28 w-auto" />
            <h2 className="mt-3 text-h3 font-semibold">Paste your first deck</h2>
            <p className="mt-1 text-body-sm text-text-secondary">Import from Quizlet, CSV, or just paste your notes.</p>
            <button type="button" onClick={onImport} className={`${primaryButton} mt-4 max-w-56`}>
              Import Deck
            </button>
          </div>
        ) : visible.length === 0 ? (
          <p className="py-8 text-center text-body-sm text-text-secondary">No decks match “{query.trim()}”.</p>
        ) : (
          <DeckList decks={visible} onOpenDeck={onOpenDeck} stack stackTop={headerHeight + 12} />
        )}
      </main>
    </div>
  );
}
