# Kip — Product & Technical Blueprint

**Keep what you study. Sleep on the rest.**

Kip is a blazing-fast, 100% offline-first flashcard and active-recall app powered by Anki’s **FSRS** (Free Spaced Repetition Scheduler) algorithm. Built to sit cleanly between paywalled, AI-bloated apps (Quizlet, Knowt, Knowunity, Gizmo) and dated desktop software (Anki), Kip lets students paste a deck and start studying in 10 seconds—with no account, no ads, and full local ownership of their notes.

---

## 1. Core Positioning & Principles

* **Zero Friction:** No sign-up walls, onboarding quizzes, or cloud loading spinners.
* **Local-First & $0 Server Cost:** Every deck, card, and review log lives directly on the user's device.
* **Anti-Paywall:** Basic study mechanics (unlimited imports, unlimited hearts, ad-free offline access, practice tests, and exam plans) are free forever.
* **True Ownership:** Standard CSV and JSON export/import in one tap. Notes are never locked behind an account.
* **Calm Identity:** Minimalist UI paired with the **Kip** mascot—reinforcing the FSRS philosophy of finishing daily reviews fast and letting sleep consolidate memory.

---

## 2. Tech Stack

Designed to launch as a **$0 PWA** (testable immediately on iPhone via Safari *Add to Home Screen*) and wrap cleanly into native **Android** and **iOS** apps later using a single codebase.

| Layer | Technology | Why It Fits Kip |
| :--- | :--- | :--- |
| **Frontend Framework** | **Vite + React + TypeScript** | Fast builds, strict typing for FSRS states, and seamless compatibility with Capacitor. |
| **Styling & UI** | **Tailwind CSS** | Rapid mobile-first UI development with clean safe-area handling (`env(safe-area-inset-*)`). |
| **Local Storage** | **IndexedDB (via Dexie.js)** | High-capacity, 100% offline structured storage for decks, cards, media, and review logs. |
| **Spaced Repetition** | **`ts-fsrs`** | Official TypeScript implementation of Anki’s FSRS algorithm; runs deterministically in milliseconds. |
| **PDF Extraction** | **`pdf.js` (PDF.js)** | 100% client-side PDF text extraction with zero server uploads. |
| **PWA Support** | **`vite-plugin-pwa`** | Offline caching, Service Worker generation, and full-screen home-screen installability. |
| **Native Wrapper** | **Capacitor** | Wraps the exact web build into native Android and iOS apps with access to haptics, native share sheets, and local notifications. |
| **Hosting (PWA)** | **Cloudflare Pages / Vercel** | Free tier hosting for instant web/PWA distribution and updates. |

---

## 3. System Architecture

Because Kip runs entirely on-device, the architecture eliminates backend latency and server costs.

```text
┌─────────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER (UI)                      │
│   Minimalist Review Screen · Keyboard & Drag-to-Grade Controls · Kip    │
└───────────────────────────────┬─────────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌───────────────┐     ┌───────────────────┐     ┌───────────────┐
│   INGESTION   │     │   FSRS ENGINE     │     │  STUDY / TEST │
│    LAYER      │     │   (ts-fsrs)       │     │    ENGINE     │
│               │     │                   │     │               │
│ • Quizlet/CSV │     │ • Difficulty (D)  │     │ • Flip / Type │
│ • Markdown    │     │ • Stability (S)   │     │ • Cloze       │
│ • pdf.js      │     │ • Retrievability  │     │ • Auto-MCQ    │
│ • AI Bridge   │     │ • Exam Countdown  │     │ • Cram Mode   │
└───────┬───────┘     └─────────┬─────────┘     └───────┬───────┘
        └───────────────────────┼───────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                 LOCAL VAULT (IndexedDB / Dexie)                 │
│     Decks · Cards · FSRS Review Logs · Settings · Backups       │
└───────────────────────────────┬─────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│             DEVICE ABSTRACTION LAYER (Web / Native)             │
│  Web APIs (PWA)  ◄── Swap cleanly ──►  Capacitor Native Plugins │
│  (Share, Vibration, Files)             (Haptics, Share, Files)  │
└─────────────────────────────────────────────────────────────────┘
```

### Key Architectural Habits (For Painless Capacitor Wrapping)
1. **Relative Paths:** Configure `base: "./"` in Vite so assets load reliably inside native WebViews.
2. **Safe Areas:** Respect mobile notches and home indicators via CSS safe-area insets from day one.
3. **Platform Abstraction:** Route device features (haptics, file export, native share) through a small utility module so Web APIs can be swapped for Capacitor plugins in one place.

---

## 4. Complete Function List

### A. Paywall-Beating Core Functions (100% Free & Local)
Features competitors lock behind subscriptions, rebuilt cleanly client-side:
* **Unlimited Imports:** Instant paste-to-deck from Quizlet exports, CSV, TSV, and plain text (`Term - Definition`), with auto-delimiter detection and live preview.
* **Unlimited Studying (No Hearts/Lives):** Zero artificial energy bars or mistake penalties.
* **Customizable Practice Tests:** Auto-generate Multiple Choice (using smart client-side distractors from the same deck), True/False, Written (with typo-tolerant fuzzy matching), and Matching quizzes.
* **Exam Countdown Mode:** Enter an upcoming exam date; FSRS calculates the exact daily new cards and review load needed to hit target retention by test day.
* **Progressive Hints:** Reveal first letters, word counts, or partially unmasked answers without needing AI.
* **100% Offline & Ad-Free:** Zero ads, zero trackers, instant load times.

### B. Modern Anki Capabilities
* **FSRS Review Queue:** Daily due-card queue with drag-to-grade quadrants (*Again, Hard, Good, Easy*) and a simple retention preset (*Chill 85%*, *Standard 90%*, *Exam 95%*).
* **Cram / Missed-Cards Mode:** Drill failed or tagged cards before an exam without corrupting long-term FSRS intervals.
* **Cloze Deletions:** Wrap text in `{{brackets}}` to generate fill-in-the-blank cards instantly.
* **Local Image Occlusion (v2):** Upload diagrams (anatomy, maps, charts) and draw boxes over labels using HTML Canvas.
* **Speed-First Controls:** Desktop keyboard shortcuts (`Space` to flip, `1–4` to grade) and one-handed mobile drag-to-grade quadrants.
* **One-Click Backup:** Export/import the entire library as a single `.json` or `.csv` file.

### C. Smart PDF Uploads & Question Generation (Zero Server Cost)
To avoid 1GB+ mobile downloads and iOS Safari memory crashes, PDF-to-quiz is split into three tiers:
1. **Smart Local PDF Parser (v1 — Works Everywhere):** Extracts text locally with `pdf.js`, auto-detects `Term: Definition` or Q&A patterns, and lets users tap sentences to create Cloze cards.
2. **Zero-Cost AI Bridge (v1 — High Quality, $0 Cost):** Extracts and cleans PDF text locally, then provides a one-tap **"Copy PDF + Kip Prompt"** button. Students paste it into their preferred free AI (ChatGPT, Gemini, Claude) and paste the formatted output back into Kip to build a full deck and practice test instantly.
3. **Optional On-Device Local Models (v2 — Hardware-Aware):**
   * *Desktop PWA:* Opt-in WebGPU local model (1.5B–3B via WebLLM / Transformers.js) cached in the browser for offline PDF-to-quiz generation.
   * *Mobile (Capacitor):* Native plugin bridging to OS-level on-device models (Apple Foundation Models on iOS / Gemini Nano via AICore on Android) to avoid bloating app size.

### D. Intentionally Excluded (The Anti-Bloat Line)
* Cloud AI chat tutors, AI podcasts, and live lecture audio recorders.
* Crowdsourced "Verified Notes" marketplaces requiring moderation and accounts.
* Mandatory login walls.

---

## 5. Development & Rollout Strategy

Optimized for a solo developer with an **Apple computer/iPhone** and a **$0 initial budget**:

### Phase 1: Mobile-First PWA ($0)
* **Build:** Core Vite + React + Tailwind + Dexie + `ts-fsrs` app.
* **Test:** Deploy to Cloudflare Pages/Vercel and install on iPhone via Safari *Add to Home Screen*.
* **Deliverables:** 10-second Quizlet/CSV importer, FSRS review queue, Classic Flip + Type-the-Answer, Practice Test generator, Smart Local PDF Parser + AI Bridge, and JSON/CSV backup.

### Phase 2: Android Launch via Capacitor ($25 one-time)
* **Build:** Run `npx cap add android` and add native plugins (`@capacitor/haptics`, `@capacitor/share`, `@capacitor/filesystem`).
* **Test:** Validate in Android Studio Emulator, then sideload `.apk` onto a borrowed physical Android device to verify touch latency and keyboard behavior.
* **Deliverables:** Google Play Store release, Kip mascot states, Cloze deletions, Exam Countdown mode, and Cram mode.

### Phase 3: Polish, Power Features & iOS ($99/year when validated)
* **Build:** Run `npx cap add ios`, test locally on iPhone via Xcode, and publish to the Apple App Store once demand is proven on Web/Android.
* **Deliverables:** Local Image Occlusion, Desktop WebGPU / Mobile OS-native local LLM PDF-to-quiz plugin, Anki `.apkg` importer, and optional encrypted cross-device sync (potential low-cost monetization tier while keeping local-first free forever).