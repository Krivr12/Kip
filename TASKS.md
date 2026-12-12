# Kip — MVP Tasks

**Goal:** A student can paste a deck, study it with FSRS, and never lose their data. Ship to real students in ~6 weeks.
**Stack:** Vite + React + TypeScript + Tailwind + Dexie + `ts-fsrs` + `vite-plugin-pwa`
**Out of MVP (later):** PDF smart parser, practice tests, exam countdown, cloze, image occlusion, mascot states beyond 3, Capacitor wrap, sync.

Legend: `[ ]` todo · `[x]` done · **P0** = launch blocker · **P1** = should ship · **P2** = nice to have

---

## Milestone 0 — Setup (Days 1–2)
- [x] **P0** Init Vite + React + TS + Tailwind; set `base: "./"` in Vite config
- [x] **P0** Add `viewport-fit=cover`; apply `env(safe-area-inset-*)` to header and tab bar; use `dvh` units
- [x] **P0** Add Dexie schema: `decks`, `cards`, `reviewLogs`, `settings`
- [x] **P0** Add `vite-plugin-pwa` (manifest, icons, service worker, offline caching)
- [x] **P0** Create `platform.ts` abstraction (haptics, share, file save) with web implementations
- [x] **P1** Deploy to Cloudflare Pages / Vercel; install on iPhone via Add to Home Screen (https://kip-ecru.vercel.app)
- [x] **P1** Set up design tokens (grays, radii, type scale; light theme only per DESIGN.md; dark mode later)

**Done when:** Blank app installs on iPhone, works offline, respects notch and home indicator.

---

## Milestone 1 — Data & Safety (Days 3–5)
- [x] **P0** Request persistent storage with `navigator.storage.persist()` on first deck creation
- [x] **P0** Export full library to `.json` (one tap, native share sheet where available)
- [x] **P0** Import library from `.json` (merge or replace, with confirmation)
- [x] **P0** Backup nudge: banner after N new reviews or 7 days since last export
- [x] **P1** Export a single deck to CSV
- [x] **P1** "Clear all data" with double confirmation

**Done when:** Export, wipe data, import restores everything including FSRS state and review history.

---

## Milestone 2 — Import / Create Deck (Days 6–10)
- [x] **P0** Paste area with auto-detected delimiter (tab, comma, dash, custom override)
- [x] **P0** Live preview of parsed cards (count + first few)
- [x] **P0** Deck name field + Create Deck button; navigate straight into review
- [x] **P0** Handle Quizlet export format (tab between term/definition, newline between cards)
- [x] **P1** CSV/TSV file picker
- [x] **P1** Parse error states (empty lines, missing back, duplicate cards) with clear messages
- [x] **P1** Manual "Add card" and edit/delete card
- [x] **P2** Markdown and JSON import

**Done when:** A 200-card Quizlet export becomes a deck in under 10 seconds with no errors.

---

## Milestone 3 — Review Session (Days 11–18)
- [x] **P0** Integrate `ts-fsrs`; build daily queue (due + new limit)
- [x] **P0** Card view: tap or `Space` to flip
- [x] **P0** Drag-to-grade quadrants (Again / Hard / Good / Easy) **available only after flip**, with interval previews; hold to pick up, quick move scrolls
- [x] **P0** Persist card state and write a review log on every grade
- [x] **P0** Progress bar, remaining count, exit
- [x] **P0** Session complete screen (count, time, accuracy, sleeping Kip)
- [x] **P1** Undo last review (left chevron)
- [x] **P1** Cram mode (lightning button, session-only ordering, no FSRS changes) and skip/back chevrons
- [x] **P1** Keyboard shortcuts (`Space`, `1–4`) and drag-to-grade gesture
- [x] **P1** Edit card and suspend card from review
- [x] **P1** Retention presets (Chill 85 / Standard 90 / Exam 95) in settings
- [x] **P1** Daily new-card and review limits
- [ ] **P2** Type-the-answer mode with typo-tolerant matching
- [ ] **P2** Progressive hint

**Done when:** Review 50 cards, close the app, reopen, and due dates and intervals are correct.

---

## Milestone 4 — Home, Decks, Stats (Days 19–25)
- [x] **P0** Home: due count, **Start Review**, one state at a time (due vs. all done), deck preview
- [x] **P0** Decks list: name, card count, due count, last studied; search; create/rename/delete
- [x] **P0** Deck detail: stats (new / learning / review), Study button, card list
- [x] **P0** Bottom tab bar: Home · Decks · (+) · Stats; Settings via gear icon
- [x] **P0** Empty states (no decks, no due cards)
- [x] **P1** Stats: retention rate, total reviews, cards by state, 7d / 30d / All filter
- [x] **P1** Streak (simple, non-punishing)
- [x] **P1** Settings: theme (light / dark / system), limits, retention, backup, about/privacy
- [x] **P2** Upcoming reviews forecast

**Done when:** A first-time user can go from empty Home to a completed review without help.

---

## Milestone 5 — AI Bridge (Days 26–28)
- [ ] **P1** "Copy Kip Prompt" button with a prompt that outputs `Term - Definition` lines
- [ ] **P1** Paste-back area reuses the existing import preview
- [ ] **P2** Paste-text input for notes to include with the prompt

**Done when:** A student can turn lecture notes into a deck using any free chatbot in under 2 minutes.

---

## Milestone 6 — Polish & Validation (Days 29–42)
- [ ] **P0** Test on real iPhone (installed PWA) and a small-screen device; verify safe areas and keyboard behavior
- [ ] **P0** Test with large decks (2,000+ cards) for speed
- [ ] **P0** Accessibility pass: contrast on gray text and buttons, tap targets ≥ 44 pt, screen-reader labels
- ~~**P1** Kip mascot in 3 states (idle, correct/celebrate, sleeping); toggle to hide~~ Dropped: the mascot is retired in the Liquid Glass redesign.
- [ ] **P1** Landing page with "Quizlet alternative" and "Quizlet import" SEO copy
- [ ] **P1** Recruit 10 students; track day-3 and day-7 return
- [ ] **P2** Product Hunt / Show HN / Reddit launch plan

**Done when:** 10 students used it for a week and at least 5 came back on day 7.

---

## Milestone 7 — Liquid Glass Redesign (branch `feature/liquid-glass`)
Rules: [agent-docs/DESIGN.md](./agent-docs/DESIGN.md). Code reference: [assets/kip_liquid_glass_flashcards.html](./assets/kip_liquid_glass_flashcards.html).
- [x] **P0** Docs: new DESIGN.md in `agent-docs/`, AGENT.md points to it and the HTML reference
- [ ] **P0** Foundation: self-hosted fonts, light/dark/reduce-transparency tokens, glass utilities, ambient mesh, 12px text floor
- [ ] **P0** Remove the mascot from every screen and delete `public/kip-*.png`
- [ ] **P0** Shared components: floating glass dock with fade scrim, glass sheets, 44px glass icon buttons
- [ ] **P0** Restyle Home, Decks, Deck Detail, Review, Stats, Settings, Create Deck
- [ ] **P1** Exams: stored exams (name, date, linked deck), Exams tab, Add/edit exam sheet, Home exam rows, week-strip exam and activity dots; included in backups
- [ ] **P1** Study modes: Spaced review, One pass, Endless, with a mode picker sheet on Deck Detail and Home
- [ ] **P1** Deck actions sheet: Export, Duplicate, Rename, Reset progress, Delete
- [ ] **P1** Settings: Reduce motion and Reduce transparency toggles, Backup reminder toggle
- [ ] **P0** Verify: typecheck, build, light/dark/reduce-transparency screenshots, contrast and tap-target checks

---

## After MVP (ranked)
1. Practice Tests (MCQ, True/False, Written, Matching)
2. Exam Countdown + Cram mode
3. Shareable deck links (deck compressed in the URL)
4. Cloze cards
5. Capacitor wrap for Android, then local notifications
6. Optional encrypted sync (first paid feature)
7. PDF smart parser, Image Occlusion, Anki `.apkg` import

## Risks to watch
- Safari storage eviction → persistent storage + backup nudges
- Scope creep → anything not listed above waits until after validation
- Import quality → test with real Quizlet exports early and often