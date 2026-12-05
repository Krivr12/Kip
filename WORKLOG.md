# WORKLOG

Single backtrack file for all tasks and conversations. Newest entries at the bottom. See [AGENT.md](./AGENT.md) for the entry format.

---

## 2026-12-05 — Project documentation setup
- **Request:** Summarize functions and pages from the Tech Stack and Architecture Plan into `Kip.md` for mockup work.
- **Done:** Created `Kip.md` (screens, functions, navigation, data entities, release scope).
- **Decisions / Assumptions confirmed:** Stats and Settings details were added by the agent. The user has not confirmed them.
- **Open questions / Next:** None.

## 2026-12-05 — Agent rules and docs
- **Request:** Create `AGENT.md` with rules for all agents (suggest best fix, don't assume, git branching, worklog), plus `agent-docs/DESIGN.md` and `agent-docs/SECURITY.md`, pointing to the blueprint and `Kip.md`.
- **Done:** Created `AGENT.md`, `WORKLOG.md`, `agent-docs/DESIGN.md`, `agent-docs/SECURITY.md`.
- **Decisions / Assumptions confirmed:** The design tokens in `DESIGN.md` are proposed defaults and need user approval.
- **Open questions / Next:** Confirm brand colors, fonts, and Kip mascot style. Confirm whether a git repo with `main` and `dev` exists yet.

## 2026-12-05 — Merge design docs, link TASKS.md
- **Request:** Combine `DESIGN.md` (CSS/styling) and `DESIGNN.md` (theme design) into one file. Update `AGENT.md` to look at `TASKS.md`.
- **Done:** Merged both into `agent-docs/DESIGN.md` and deleted `agent-docs/DESIGNN.md`. Added a "Tasks" section to `AGENT.md` pointing to `TASKS.md`.
- **Decisions / Assumptions confirmed:** Where the two files conflicted, `DESIGNN.md` won (grayscale palette, Inter, 20 pt inset, pill buttons, neutral grading, light theme first). Kept from the old `DESIGN.md`: Tailwind-only rule, `dvh`, 16 px input minimum, `Space`/`1–4` shortcuts, copy tone, text scaling to 200%.
- **Open questions / Next:** `TASKS.md` Milestone 0 still says "one accent, correct/wrong colors, light/dark theme" for design tokens, which conflicts with the merged `DESIGN.md` (grayscale, light only). Confirm which should change.

## 2026-12-05 — Milestone 0 setup
- **Request:** Plan and execute Milestone 0; asked what to install; GitHub repo `https://github.com/Krivr12/Kip.git`, deploy on Vercel.
- **Done:** `git init`, `dev` baseline commit (docs), branch `chore/m0-setup`. Added Vite 8 + React 19 + TS + Tailwind 4 app in repo root (`base: "./"`), `viewport-fit=cover`, safe-area utilities (`pt-safe`, `pb-safe`), `dvh`, bundled Inter, grayscale design tokens in `src/index.css` `@theme`, Dexie schema (`src/db/db.ts`: decks, cards, reviewLogs, settings), `vite-plugin-pwa` (manifest, icons cropped from `assets/KIP-poses.png`, prompt-to-update service worker), `src/platform/platform.ts` (haptic, shareFile, saveFile), `vercel.json` (SPA rewrite, CSP and security headers). `npm run build` passes.
- **Decisions / Assumptions confirmed:** The user only supplied the repo URL. Agent assumed defaults, all open to change: app in repo root, npm, DESIGN.md tokens (grayscale, light only) override the TASKS.md "accent / correct-wrong / dark" wording. Tailwind v4 has no `tailwind.config`; tokens live in CSS `@theme` (same role). Added dependencies beyond the stack list: `@fontsource-variable/inter`, `workbox-window`, `workbox-build` (needed by the PWA plugin). `ts-fsrs` installed now for Milestone 3. Icons are a first draft crop and should be replaced by a proper icon.
- **Open questions / Next:** `npm audit` reports 4 moderate issues in build-time `workbox-build` → `glob`/`minimatch` (not shipped to users); recheck when workbox updates. Remaining M0 item: connect repo to Vercel and install on iPhone (user step). `main` does not exist yet; Vercel will deploy `dev` as a preview until the user asks for `main`.

## 2026-12-05 — Replace app icon
- **Request:** Replace the placeholder icon with `assets/app-icon.png`.
- **Done:** Branch `chore/app-icon`. Regenerated `public/pwa-192.png`, `pwa-512.png`, `pwa-maskable-512.png`, `apple-touch-icon.png` and new `public/favicon.png` from the new icon. Removed `public/favicon.svg`; updated `index.html` and `vite.config.ts` to use `favicon.png`. Build passes.
- **Decisions / Assumptions confirmed:** Used the full image, including its black border, for all sizes (the artwork sits inside the maskable safe zone). `theme_color` and `background_color` are still `#F2F2F2`.
- **Open questions / Next:** The black border may look heavy on the iPhone home screen. A version without the border, or with the rounded square filling the canvas, would be a one-line regenerate. After merging, redeploy and remove/re-add the home-screen app, because iOS caches the old icon.

## 2026-12-05 — Updated icon, Milestone 0 verification
- **Request:** Regenerate icons from the re-edited `assets/app-icon.png`; verify Milestone 0.
- **Done:** Branch `chore/app-icon-v2`. New icon is 1254×1166 on white with no border. Cropped to a 1166 square for 192/512/180/favicon; maskable is the fox at 72% centered on white. `npm run build` and `tsc` pass. Checked: `base: "./"`, `viewport-fit=cover`, `pt-safe`/`pb-safe` on header and tab bar, `dvh`, Dexie v1 schema (4 tables), PWA manifest + service worker (22 precached files), `platform.ts`, tokens.
- **Decisions / Assumptions confirmed:** Not verified on a device: iPhone install, offline behavior, notch/home indicator, and the Vercel deploy. Those are the "Done when" checks for Milestone 0.
- **Open questions / Next:** Tick the deploy task in TASKS.md after the iPhone test passes. `theme_color`/`background_color` are still `#F2F2F2`.

## 2026-12-05 — Milestone 0 complete
- **Request:** Reported the iPhone test passed; deployed at https://kip-ecru.vercel.app/.
- **Done:** Branch `chore/m0-complete`. Confirmed the live site returns 200 with the CSP headers, manifest, and `sw.js` (`no-cache`). Ticked the deploy task in `TASKS.md`; all Milestone 0 items are now done.
- **Decisions / Assumptions confirmed:** User confirmed install on iPhone, offline, and safe areas work.
- **Open questions / Next:** Milestone 1 (Data & Safety) is next. `main` still does not exist; Vercel is deploying `dev`.

## 2026-12-05 — Milestone 1: Data & Safety
- **Request:** Execute Milestone 1 from `TASKS.md`.
- **Done:** Branch `feature/data-safety` (from `dev`). Added `src/data/backup.ts` (full-library JSON export with version and timestamp, strict hand-written validation of imported files, merge or replace import in one transaction, per-deck CSV export with formula-injection guard, clear-all, backup nudge logic), `src/data/storage.ts` (`navigator.storage.persist()`), `src/data/decks.ts` (`createDeck`, which requests persistent storage), `src/data/settings.ts`, and UI in `src/ui/` (`DataPanel`, `BackupBanner`, `Sheet`, shared button classes). `App.tsx` now shows the backup banner and a "Backup & data" panel. Export goes through `platform.shareFile`. All six Milestone 1 tasks ticked.
- **Verified:** `npm run build` passes. A throwaway Node script (fake-indexeddb, deleted afterwards, nothing added to `package.json`) confirmed export → clear all → import (replace) restores decks, cards with FSRS fields, review logs and settings exactly; merge is idempotent and keeps newer local edits; malformed files are rejected; CSV escaping; nudge thresholds.
- **Decisions / Assumptions confirmed:** None confirmed by the user yet. Agent assumptions: nudge after 100 reviews or 7 days since the last export (or since the oldest deck if never exported), snoozed for 1 day with "Later"; merge keeps the newer `updatedAt` for decks and cards, never overwrites existing review logs or settings; backup limits 50 MB, 200k cards, 1M logs, 20k characters per card side; CSV has no header row and prefixes `=`, `+`, `-`, `@` cells with `'` (per SECURITY.md), which changes cards that start with `-`; "Backup & data" panel sits on the temporary home screen until Settings exists in Milestone 4; used no `zod` (SECURITY.md suggests it) to avoid a new dependency without asking.
- **Open questions / Next:** (1) Persistent storage is requested inside `createDeck`, but no screen calls it until Milestone 2 deck creation, so that item can't be exercised in the app yet. Milestone 2 and later must create decks through `createDeck` and bump a card's `updatedAt` on every review so merge picks the right version. (2) Real-device check of the "Done when" flow (export, wipe, import on iPhone, including the share sheet) is still needed. (3) Confirm the nudge thresholds.

## 2026-12-05 — Milestone 2: Import / Create Deck
- **Request:** Proceed on Milestone 2.
- **Done:** Branch `feature/import-deck` (from `dev`). Added `src/import/parseCards.ts` (auto-detect tab / dash / comma / colon, custom separator, quoted and multi-line CSV cells, Quizlet export, bullet and Markdown lists, JSON card lists, error and warning messages with line numbers, duplicate and empty-line handling, size caps of 2 MB, 10,000 cards and 20,000 characters per side). Added `src/data/cards.ts` (new-card FSRS state via `ts-fsrs`, add, edit text, delete) and extended `createDeck` to write the deck and all cards in one transaction (still requests persistent storage). New screens in `src/ui/`: `ImportScreen` (paste area, file picker for CSV/TSV/TXT/MD/JSON, separator chips, live preview, deck name, Create button), `DeckScreen` + `CardSheet` (list, add, edit, delete), `HomeScreen` (extracted from `App.tsx`, adds "Paste a deck" and a deck list). `App.tsx` now has simple in-memory navigation. All Milestone 2 tasks ticked.
- **Verified:** `npm run build` passes. Throwaway Node scripts (deleted, nothing added to `package.json`) confirmed: a 200-card Quizlet export parses with zero issues and is saved as a deck in about 50 ms; 10,000 lines parse in about 20 ms; all separators, quoted cells, unterminated quotes, CRLF, duplicates, missing answers, JSON and the card limit behave as expected; created cards pass the backup schema. The screens were not opened in a browser or on a device.
- **Decisions / Assumptions confirmed:** None confirmed by the user. Agent assumptions: (1) "Navigate straight into review" lands on a placeholder Review screen with "Open deck" and "Home" buttons, because the review session is Milestone 3. (2) Deleting a card is one tap inside the edit sheet with no extra dialog, and keeps its review history. (3) Duplicates mean the same front and back (case-insensitive); the later copy is dropped with a warning. (4) Lines with no separator are skipped and listed as errors; the rest still import. (5) Comma, tab and dash split at the first separator, so extra separators stay in the answer. (6) Markdown support is limited to bullet lists (`- Term: Definition`, `**bold**` removed). (7) Blank lines and duplicates are warnings, not errors.
- **Open questions / Next:** Hardware Back on Android leaves the app because navigation is not in browser history; revisit with the Milestone 4 router. Needs a real-device check of the paste/file flow and keyboard behavior (Milestone 6). Milestone 3 must update a card's `updatedAt` on every review.

## 2026-12-05 — Token-efficiency rule, WORKLOG untracked
- **Request:** Add a token-efficiency rule to AGENT.md (targeted edits, append-only WORKLOG). Add WORKLOG.md to .gitignore and remove it from the repo.
- **Done:** AGENT.md: added rule 6 (Token efficiency). .gitignore: added `WORKLOG.md`. Ran `git rm --cached WORKLOG.md` on branch `dev` so the local file stays but is no longer tracked. Change is staged, not committed.
- **Decisions / Assumptions confirmed:** "Remove from the repo" read as untracking, not deleting the local file. Other unstaged changes in the working tree (cards.ts, review.ts, ReviewScreen.tsx, kip-sleeping.png, tsconfig.tsbuildinfo) were not touched.
- **Open questions / Next:** Commit the untracking? Rule 3 suggests a `chore/untrack-worklog` branch from `dev`. Note that the WORKLOG.md already in git history remains there unless the history is rewritten, which the rules forbid without asking.
## 2026-12-05 — Milestone 3: Review Session
- **Request:** Execute Milestone 3 from `TASKS.md`.
- **Done:** Branch `feature/review-session` (from `dev`). Added `src/data/review.ts` (ts-fsrs scheduler per retention target, interval previews, `gradeCard` writes card state + review log + deck timestamps in one transaction, `undoReview`, `buildQueue` with daily limits and a 30-minute learning window). Added `src/ui/ReviewScreen.tsx` (flip by tap or `Space`, grade buttons after flip with interval labels, `1–4` keys, swipe left = Again and right = Good, progress bar, remaining count, Undo, Edit, Suspend, exit, completion screen with time and accuracy, sleeping Kip). Added `suspendCard` in `src/data/cards.ts`. Added `public/kip-sleeping.png` cropped from `assets/KIP-poses.png`. `App.tsx` now opens `ReviewScreen`; the placeholder is removed. Ticked the Milestone 3 items that are done in `TASKS.md`.
- **Verified:** `npm run build` passes. A throwaway Node script (fake-indexeddb, kept outside the repo) passed 20 checks: new-card and review limits, previews ordering, Learning/Review transitions, one log per grade, undo restores the exact schedule and removes the log, Again on a review card moves to Relearning, state survives a DB close and reopen, suspended cards are excluded, and interval labels. The screen itself was not opened in a browser or on a device.
- **Decisions / Assumptions (not yet confirmed by the user):** (1) Swipe left = Again, swipe right = Good, only after the answer is shown. (2) Accuracy = share of reviews not graded Again. (3) Queue order: due reviews first (earliest due), then new cards (oldest first). (4) Learning cards due within 30 minutes return in the same session. (5) Undo works for the most recent review in the current session only; it is kept in memory, so it does not survive leaving the screen. (6) Daily limits default to 20 new and 200 reviews, and retention defaults to 90%. Limits are enforced now but cannot be changed until Settings exists. (7) Suspend is not undoable. (8) Edit and delete use the existing card sheet.
- **Open questions / Next:** Left unticked on purpose: retention presets and daily limit settings (need the Settings screen in Milestone 4), and all P2 items (type-the-answer, progressive hint). Still needed: a browser or device check of the review flow and the "Done when" flow (50 cards, close, reopen). `WORKLOG.md` is now in `.gitignore` and staged as deleted in git, so it was not committed. Please confirm whether it should stay untracked.
