# Kip — App Summary (for Mockup & Design)

**Tagline:** Keep what you study. Sleep on the rest.

Kip is an offline-first flashcard and active-recall app that uses the FSRS spaced-repetition algorithm. Users paste a deck and start studying in about 10 seconds. There is no account, no ads, and all data stays on the device. Platform: mobile-first PWA, later wrapped for Android and iOS.

**Design principles**
- Calm, minimalist Liquid Glass UI (see agent-docs/DESIGN.md). No mascot: personality comes from typography, frosted glass and motion.
- No sign-up, onboarding quiz, loading spinners, ads, hearts, or paywalls.
- One-handed mobile use. Respect safe areas (notch and home indicator).
- Fast review: keyboard shortcuts on desktop, drag-to-grade quadrants on mobile.

---

## 1. Pages / Screens

### 1.1 Home (Today)
- Greeting by time of day.
- Due cards count and a primary **Start Review** button.
- Daily progress (reviews done, new cards done, streak, optional).
- Exam countdown card(s) with days left and today's load.
- Quick actions: **Import / Paste Deck**, **New Deck**.
- Deck list preview (name, due count, new count).
- "All done" state: Kip sleeping, with the message that sleep consolidates memory.

### 1.2 Decks (Library)
- List or grid of decks with card count, due count, and last studied.
- Search and sort. Create, rename, delete, and move decks.
- Optional tags and folders.
- Empty state: Kip with a "Paste your first deck" prompt.

### 1.3 Deck Detail
- Header: deck name, stats (new, learning, review, mastered).
- Actions: **Study**, **Practice Test**, **Cram**, **Set Exam Date**, **Add Card**, **Export**.
- Card list with search, filter (due, new, failed, tagged), and bulk actions (tag, delete, suspend).
- Retention preset selector for the deck.

### 1.4 Import / Paste Deck
- Large paste area plus file picker (CSV, TSV, TXT, JSON, PDF).
- Auto-detected delimiter, with a manual override (tab, comma, dash, custom).
- **Live preview** of the cards that will be created.
- Deck name field, then a **Create Deck** button.
- Source tabs: Paste/Quizlet export, CSV/TSV file, Markdown, PDF, AI Bridge.

### 1.5 PDF Import
- File picker, then extracted text view.
- **Smart Parser:** auto-detected `Term: Definition` and Q&A pairs, with tap-to-select sentences to make Cloze cards.
- **AI Bridge:** **Copy PDF + Kip Prompt** button, an instruction step ("Paste into ChatGPT, Gemini or Claude"), and a paste-back area with preview.
- Optional v2 section: on-device local model (desktop WebGPU, mobile native).

### 1.6 Review Session (core screen)
- Minimal card view: front, tap or `Space` to flip, back.
- No Show answer or grading buttons. After the flip, hold the card and drag it into a screen quadrant to grade: top-left **Again**, top-right **Easy**, bottom-left **Hard**, bottom-right **Good**, with the next interval shown in each quadrant. A quick swipe scrolls a long answer instead.
- Shortcuts (`Space`, `1–4`, `←` back, `→` skip). Chevron buttons go back one step or skip the card.
- Cram mode (lightning button): all cards in the deck, weakest first with one solid card after every 3 weaker ones; Again/Hard/Good bring a card back later in the session; the FSRS schedule is never changed.
- Progress bar, remaining count, undo, edit card, suspend, and exit.
- Progressive hint button (first letters, word count, partial reveal).
- Cloze cards render the blanks inline.
- Session complete screen: reviewed, accuracy and time, with Study again and Back to deck.

### 1.7 Study Modes
- **Classic Flip:** the default review.
- **Type the Answer:** typo-tolerant matching with feedback.
- **Cram / Missed Cards:** drill failed or tagged cards, with a note that it does not affect FSRS intervals.

### 1.8 Practice Test
- **Setup:** pick the question types (Multiple Choice, True/False, Written, Matching), question count, and optional timer.
- **Test view:** one question per screen, or Matching as a board.
- **Results:** score, missed questions, and a button to **Cram missed cards**.

### 1.9 Exam Countdown
- Select deck(s), exam date, and target retention.
- Shows the daily new-card and review load needed, the days left, and projected readiness.
- Adjust or remove the plan.

### 1.10 Card Editor
- Front, back, tags, and card type (Basic, Cloze).
- Cloze helper that wraps selected text in `{{ }}`.
- Preview, save, and delete.
- v2: **Image Occlusion editor** (upload an image, draw boxes over labels on a canvas).

### 1.11 Stats
- Review history and heatmap, retention rate, cards by state, forecast of upcoming due cards.
- Per-deck and overall views.

### 1.12 Settings
- Retention preset: Chill 85%, Standard 90%, Exam 95%.
- Daily new-card and review limits.
- Theme (light, dark, system), haptics, sound.
- Reminders (native notifications later).
- Backup: export or import full library (`.json`, `.csv`).
- Data: clear all data.
- About, privacy statement ("Everything stays on your device"), and PWA install help.

---

## 2. Functions

### Study and scheduling
- FSRS daily queue (difficulty, stability, retrievability) via `ts-fsrs`.
- Drag-to-grade quadrants (Again, Hard, Good, Easy) with interval preview.
- Retention presets.
- Exam countdown planner.
- Cram mode that leaves FSRS data untouched.
- Undo last review.

### Card creation
- Paste-to-deck with auto-delimiter detection and live preview.
- Imports: Quizlet export, CSV, TSV, plain text (`Term - Definition`), Markdown, JSON.
- Cloze deletions with `{{ }}`.
- Manual card add and edit.
- Image Occlusion (v2).
- Anki `.apkg` import (phase 3).

### Practice and testing
- Multiple Choice with distractors taken from the same deck.
- True/False.
- Written answers with fuzzy matching.
- Matching.
- Progressive hints.

### PDF and AI
- Local PDF text extraction (`pdf.js`).
- Smart parser for Term/Definition and Q&A patterns.
- Tap-to-Cloze.
- AI Bridge: copy text with a Kip prompt, paste back the result.
- On-device models (v2).

### Data and device
- Local storage (IndexedDB), fully offline.
- One-tap JSON/CSV export and import.
- Haptics, native share, and file access through an abstraction layer.
- PWA installable on the home screen.

### Excluded
- Cloud AI tutors, AI podcasts, lecture recording, marketplaces, login walls, ads, hearts/lives.

---

## 3. Navigation

**Bottom tab bar (mobile):** Home · Decks · Import (+) · Stats · Settings

**Key flows**
1. **First use:** Home (empty) → Import → paste → preview → Create Deck → Review.
2. **Daily:** Home → Start Review → Review Session → Complete screen.
3. **Exam prep:** Deck Detail → Set Exam Date → Exam Countdown → Practice Test → Cram missed cards.
4. **PDF:** Import → PDF → Smart Parser or AI Bridge → Preview → Create Deck.
5. **Backup:** Settings → Export / Import.

---

## 4. Data Entities (for reference)

- **Deck:** name, tags, retention preset, exam date.
- **Card:** front, back, type (basic, cloze, occlusion), tags, FSRS state (D, S, due, state), suspended flag.
- **Review log:** card, rating, timestamp, interval.
- **Settings:** limits, theme, retention, reminders.

---

## 5. Release Scope (what to mock first)

| Phase | Screens / features |
| :--- | :--- |
| **1: PWA** | Home, Decks, Deck Detail, Import (paste/CSV), PDF Import (parser + AI Bridge), Review Session (Flip + Type), Practice Test, Settings, Backup |
| **2: Android** | Cloze, Exam Countdown, Cram mode, Stats |
| **3: Polish / iOS** | Image Occlusion, on-device LLM PDF-to-quiz, Anki `.apkg` import, optional encrypted sync |
