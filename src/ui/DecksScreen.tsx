import { useEffect, useMemo, useState } from "react";
import { loadDeckRows, type DeckRow } from "../data/deckRows";
import { primaryButton, screenTitle } from "./buttons";
import { DeckList } from "./DeckList";
import { ChevronDownIcon, LayersIcon, PlusIcon, SearchIcon } from "./icons";
import { useMenu } from "./useMenu";

interface Props {
  onImport: () => void;
  onOpenDeck: (deckId: string) => void;
}

type SortKey = "date" | "name" | "cards";
const SORT_LABELS: Record<SortKey, string> = { date: "Date created", name: "Name", cards: "Card count" };

/** Decks tab: search by deck name, sort by date created (newest first), name, or card count. */
export function DecksScreen({ onImport, onOpenDeck }: Props) {
  const [decks, setDecks] = useState<DeckRow[] | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("date");
  const [sortOpen, setSortOpen] = useState(false);
  const { triggerRef, menuRef, onKeyDown } = useMenu(sortOpen, () => setSortOpen(false));

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    const list = (decks ?? []).filter((d) => d.name.toLocaleLowerCase().includes(q));
    return list.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
      if (sort === "cards") return b.cardCount - a.cardCount;
      return b.createdAt - a.createdAt;
    });
  }, [decks, query, sort]);

  useEffect(() => {
    void loadDeckRows().then(setDecks);
  }, []);

  return (
    <div className="screen-enter flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <div className="flex items-center justify-between py-1">
          <h1 className={screenTitle}>Decks</h1>
          <button
            type="button"
            onClick={onImport}
            aria-label="Create a deck"
            className="tactile flex size-11 items-center justify-center rounded-pill bg-action-primary text-action-primary-text shadow-card"
          >
            <PlusIcon className="size-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-4 px-inset pt-3 pb-dock">
        {decks !== null && decks.length > 0 && (
          <>
            <label className="glass flex min-h-12 items-center gap-2.5 rounded-pill px-4">
              <SearchIcon className="size-[18px] shrink-0 text-icon-secondary" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search decks..."
                aria-label="Search deck names"
                className="min-w-0 flex-1 bg-transparent outline-none"
              />
            </label>
            <div className="flex items-center justify-between">
              <div className="relative" onKeyDown={onKeyDown}>
                <button
                  ref={triggerRef}
                  type="button"
                  onClick={() => setSortOpen((o) => !o)}
                  aria-label={`Sort decks, currently by ${SORT_LABELS[sort].toLowerCase()}`}
                  aria-expanded={sortOpen}
                  className="tactile glass flex min-h-11 items-center gap-1.5 rounded-pill px-4 text-body-sm text-text-secondary"
                >
                  Sort by: <span className="font-semibold text-text-primary">{SORT_LABELS[sort]}</span>
                  <ChevronDownIcon className="size-4" />
                </button>
                {sortOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setSortOpen(false)} />
                    <div
                      ref={menuRef}
                      role="menu"
                      aria-label="Sort by"
                      className="glass-strong popover-in-left absolute top-full left-0 z-50 mt-2 w-52 overflow-hidden rounded-row py-1"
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
              <span className="num text-label text-text-secondary">
                {visible.length.toLocaleString()} {visible.length === 1 ? "deck" : "decks"}
              </span>
            </div>
          </>
        )}

        {decks === null ? null : decks.length === 0 ? (
          <div className="glass flex flex-col items-center rounded-feature p-6 text-center">
            <span className="flex size-12 items-center justify-center rounded-pill bg-pill">
              <LayersIcon className="size-5 text-icon-secondary" />
            </span>
            <h2 className="mt-3 font-serif text-section">Paste your first deck</h2>
            <p className="mt-1 text-body-sm text-text-secondary">Import from Quizlet, CSV, or just paste your notes.</p>
            <button type="button" onClick={onImport} className={`${primaryButton} mt-5 max-w-56`}>
              Create a deck
            </button>
          </div>
        ) : visible.length === 0 ? (
          <p className="glass rounded-card p-8 text-center text-body-sm text-text-secondary">
            No decks match “{query.trim()}”.
          </p>
        ) : (
          <DeckList decks={visible} onOpenDeck={onOpenDeck} />
        )}
      </main>
    </div>
  );
}
