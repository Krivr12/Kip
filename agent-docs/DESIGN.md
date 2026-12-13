# Kip — Design System (`DESIGN.md`)

A clean, minimalist, local-first flashcard interface inspired by **Apple Liquid Glass**. This document is the single source of truth for Kip's UI.

- **Rules:** this file. When this file and the reference disagree, this file wins.
- **Code reference:** [`assets/kip_liquid_glass_flashcards.html`](../assets/kip_liquid_glass_flashcards.html) shows the markup, tokens and CSS for every screen. Port it to React + Tailwind token classes; do not copy its inline `style` attributes or its Google Fonts / Tailwind CDN links.
- **Tokens live in `src/index.css`** (`@theme` plus the dark and `.reduce-transparency` overrides). Components use token classes (`bg-surface`, `text-text-secondary`, `glass`, `font-serif`), never raw hex values.

### Project decisions (confirmed with the product owner)
- **Fonts are self-hosted** through `@fontsource` packages so the app works offline and makes no network calls.
- **Theme** keeps three choices: *Light*, *Dark*, *System*. "Dark glass" is the dark theme.
- **Grading** keeps both styles: *Drag the card* (hold and drop in a quadrant) and *Buttons* (the 4-button row in §7 Review). The buttons option stays because it is the WCAG 2.5.7 alternative to dragging.
- **Study modes:** *Spaced review* (FSRS, saved), *One pass* (every active card once, in order), *Endless* (every active card on a shuffled loop until you stop). One pass and Endless are practice modes: they never change the FSRS schedule. Cram (⚡) stays a toggle inside Spaced review. Mode labels live in `src/ui/studyModes.ts`.
- **Default study mode is One pass.** The Deck Detail *Study* button starts it, and the mode sheet lists it first with a subtle *(Default)* label. The Home hero card still starts Spaced review, because it shows the deck's due count.
- **Deck Detail preview carousel** has no arrow buttons. It moves by swipe, and the page dots show the position.
- **App icons** (`app-icon.png`, `pwa-*.png`, favicon) are unchanged for now.

---

## 1. Core Principles

1. **Zero Mascots or Illustrations:** The Kip fox mascot is completely removed from all screens, empty states, headers, and modals. Visual personality comes exclusively from editorial typography, frosted glass depth, and tactile motion.
2. **Liquid Glass, Not Muddy Glass:** Surfaces use translucent fills, `backdrop-filter` blur + saturation, crisp specular top highlights, and subtle ambient pastel orbs behind the canvas.
3. **High-Contrast Legibility (WCAG AA):** Every piece of secondary text (card counts, `"Not studied yet"`, `"TAP TO FLIP"`, sort labels, dates) must be at least **`12px`** and maintain **$\ge 4.5:1$ contrast** against its surface in both Light and Dark modes.
4. **Tactile & Ergonomic:** Every interactive target is at least **`44px × 44px`**. Every scrollable screen reserves **`116px` of bottom padding** paired with a soft gradient fade scrim behind floating bars.
5. **Local-First Calm:** Settings and backup flows reinforce privacy (*"Everything stays on your device."*).

---

## 2. Color & Surface Tokens

### Light Glass (Default)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--canvas-bg` | `#f3f5f9` | Base app background |
| `--text-primary` | `#111318` | Headings, card terms, primary labels |
| `--text-secondary` | `#3F4452` | Card counts, metadata, timestamps ($\ge 7.5:1$ on glass) |
| `--glass-bg` | `rgba(255, 255, 255, 0.64)` | Standard cards, deck rows, inputs |
| `--glass-bg-strong` | `rgba(255, 255, 255, 0.84)` | Flashcards, modals, bottom sheets |
| `--glass-border` | `rgba(255, 255, 255, 0.85)` | Outer glass stroke |
| `--glass-border-subtle` | `rgba(17, 19, 24, 0.12)` | Dividers, dashed dropzones |
| `--hero-bg` | `rgba(17, 19, 25, 0.88)` | Smoked Obsidian hero card on Home |
| `--hero-text` / `--hero-subtext` | `#ffffff` / `#CBD2E1` | Hero card typography |
| `--dock-bg` | `rgba(255, 255, 255, 0.76)` | Floating bottom navigation dock |
| `--cta-bg` / `--cta-text` | `#13151B` / `#ffffff` | Primary buttons, active week pill, `+` FAB |
| `--orange-accent` | `#C94612` | Urgent exam pills ($\le 3\text{d}$), Cram mode text, `Again` outline |
| `--orange-dot` | `#E05A1E` | Week strip exam dot, Cram mode progress bar |

### Dark Glass (`[data-theme="dark"]`)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--canvas-bg` | `#0c0e14` | Base app background |
| `--text-primary` | `#F5F7FB` | Primary text |
| `--text-secondary` | `#C4CAD8` | Secondary text ($\ge 8:1$ on dark glass) |
| `--glass-bg` | `rgba(28, 32, 44, 0.62)` | Standard glass cards |
| `--glass-bg-strong` | `rgba(34, 39, 54, 0.84)` | Flashcards, modals, sheets |
| `--glass-border` | `rgba(255, 255, 255, 0.15)` | Outer glass stroke |
| `--hero-bg` | `rgba(24, 29, 44, 0.88)` | Smoked hero card |
| `--dock-bg` | `rgba(22, 26, 36, 0.82)` | Floating bottom dock |
| `--cta-bg` / `--cta-text` | `#F2F4F8` / `#12141A` | Primary buttons |
| `--orange-accent` | `#FF824A` | High-contrast orange on dark surfaces |

### Reduce Transparency Mode (`.reduce-transparency`)
When toggled on in Settings:
- Disable `backdrop-filter` (`none`) on all glass surfaces.
- Swap translucent backgrounds for solid, slightly tinted surfaces (`#FFFFFF` / `#F7F8FB` in Light; `#171A23` / `#1E222E` in Dark) with crisp `1px` borders (`#D4D9E4` / `#2E3446`).
- Dim the ambient mesh orbs to `opacity: 0.25`.

### Ambient Pastel Mesh
Three large blurred orbs (`filter: blur(66px)`) float slowly behind the canvas so frosted cards refract subtle color:
- **Light:** Soft lavender `rgba(212, 202, 246, 0.72)`, warm peach `rgba(247, 221, 204, 0.68)`, cool sky `rgba(192, 222, 246, 0.68)`.
- **Dark:** Deep indigo, slate blue, and muted plum at `30–38%` opacity.

---

## 3. Typography System

| Role | Font Family | Usage |
| :--- | :--- | :--- |
| **Editorial Display** | `Instrument Serif` | Brand wordmark (`Kip`), greetings (`Good evening`), screen titles, deck names, flashcard front terms |
| **UI Chrome** | `Bricolage Grotesque` | Body copy, buttons, definitions, navigation labels, settings rows |
| **Telemetry & Numbers** | `JetBrains Mono` (`tabular-nums`) | Card counts, review counters (`1 / 13`), dates, intervals (`1m`, `10m`, `1d`, `4d`), percentages |

### Type Scale
- **Greeting:** `44px` `Instrument Serif`, line-height `1.02` (italicize time of day, e.g., `Good *evening*`).
- **Flashcard Front Term:** `36px–40px` `Instrument Serif`, centered.
- **Screen Title:** `34px–36px` `Instrument Serif`.
- **Section Heading / Deck Row Title:** `24px` `Instrument Serif`.
- **Body / Definition:** `14px–16px` `Bricolage Grotesque`, line-height `1.5`.
- **Secondary / Metadata:** **`12px` minimum** (`Bricolage Grotesque` or `JetBrains Mono`). Never use `10px` or `11px` for readable labels.

---

## 4. Glass Surfaces, Radii & Spacing

### Glass Recipe
```css
.glass {
  background: var(--glass-bg);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid var(--glass-border);
  box-shadow: var(--glass-shadow), var(--glass-highlight);
}
```

### Squircle Border Radii
- **Hero Cards, Modals, Flashcards:** `28px–30px`
- **Deck Rows, Week Strip, Exam Rows, Settings Groups:** `22px`
- **Inner Stat Tiles, Card List Items, Grade Buttons:** `16px–18px`
- **Buttons, Search Bar, Pills, Floating Dock:** `9999px` (Full pill)

### Bottom Clearance & Fade Scrim
- All scrollable screens have `padding-bottom: 116px`.
- Place a `108px`-tall `pointer-events: none` gradient scrim behind the floating bottom dock (and behind sticky bottom CTAs) fading from `rgba(var(--canvas-rgb), 0.96)` to `transparent`.

---

## 5. Navigation Architecture

### Floating Frosted Bottom Dock (5 Slots)
Keep your **5-slot** layout from the current build, styled as a floating Liquid Glass pill (`left: 20px; right: 20px; bottom: 16px; border-radius: 30px`):

| Slot | Icon | Label | Destination |
| :--- | :--- | :--- | :--- |
| 1 | Home | `Home` | Home dashboard |
| 2 | Stacked Layers | `Decks` | All decks list |
| 3 | `+` (48px solid CTA circle) | *(none, aria-label="Create deck")* | Create a deck |
| 4 | Bar Chart | `Stats` | Study statistics |
| 5 | Calendar | `Exams` | Exams schedule & planner |

- **Active Indicator:** A sliding translucent pill (`--pill-active-bg`) animates behind the active tab using the spring curve.
- **Settings:** Lives exclusively in the **top-right header gear icon** (`44px × 44px` glass circle) on Home.
- **Auto-Hide:** Hide the bottom dock on full-focus sub-screens (`Create Deck`, `Deck Detail`, `Review`, `Settings`).

---

## 6. Motion & Micro-Interactions

- **Primary Spring Curve:** `cubic-bezier(0.22, 1, 0.36, 1)`
- **Tactile Press:** Interactive cards and buttons scale down to `scale(0.97)` on `:active`.
- **3D Card Flip:** `perspective: 1400px`, `transform-style: preserve-3d`, `0.56s` spring rotation on `Y`-axis.
- **Stacked Depth:** Upcoming card peeks behind the active flashcard (`translateY(12px) scale(0.95)`, `opacity: 0.72`).
- **Reduce Motion:** When enabled, set all animation and transition durations to `0.01ms`.

---

## 7. Screen-by-Screen Specifications

### Home
1. **Header:** `Kip` (`Instrument Serif`, `30px`) on left; Settings gear (`44px` glass circle) on right.
2. **Greeting:** `Good *morning/evening*` (`44px` `Instrument Serif`). No mascot peeking over the card.
3. **Hero Card (Smoked Obsidian Glass):**
   - **Due State:** Entire card is tappable with a small play icon pill in the top-right. Shows *"Continue where you left off"*, deck name, `X cards · Y due`, thin white progress bar, and `0 of X done`.
   - **All Caught Up State:** Displays *"All caught up"*, next due timestamp, and a full-width white `"Study anyway"` button that opens the **Mode Picker Bottom Sheet** (*Spaced review*, *One pass*, *Endless*).
4. **This Week Strip:** 7-column frosted container (`Dec 2026` mono label). Active day uses solid `--cta-bg`. Below each date number:
   - Neutral dot for days with study activity.
   - Orange dot (`--orange-dot`) for days with an exam.
5. **Exams Section:** Header with `"Add exam"` text button (`44px` tap height).
   - **Populated:** Rows with a tinted date block (`DEC` / `12`), exam name, `X days left · Y cards/day`, and an orange pill (`In 2d`) for exams within 3 days.
   - **Empty State:** Clean frosted card with a minimal calendar icon, *"No exams yet"*, and *"Add an exam date to plan your reviews."* (no mascot).
6. **Your Decks Preview:** `"See all >"` link + top 2 deck rows.

### Decks
- Header with title + circular `+` button.
- Pill glass search bar (`min-height: 46px`), `"Sort by"` pill button + mono deck count.
- Vertical list of frosted deck rows with `116px` bottom padding so the last deck clears the dock.

### Exams (Dedicated Tab)
- Header with `"Exams"` (`Instrument Serif`, `36px`) + `"Add exam"` button.
- Upcoming exams list with countdowns, daily card targets, and urgent `<= 3d` orange pills.
- Tapping an exam opens its linked deck; `"Add exam"` opens the frosted sheet (name, date, linked deck). Each row can be edited or removed.
- Cards/day = cards in the linked deck not yet in Review state, divided by the days left (minimum 1).

### Deck Detail
- **Header:** Back button + `...` button. Tapping `...` opens a **Bottom Action Sheet** with *Export*, *Duplicate*, *Rename*, *Reset progress* (which triggers a confirmation dialog), and *Delete deck* (confirmation dialog).
- **Compact Preview Carousel:** ~`25%` viewport height (`176px`), 3D flippable, subtly condenses on scroll so stats and the card list are immediately visible.
- **Progress Card:** One clear SVG progress ring (`%`) paired with a 3-column breakdown: **New**, **Learning**, **Review** (mono counts).
- **Cards List:** Header with `"+ Add card"` pill button. The Add Card modal includes both `"Save card"` and `"Save & add another"`.
- **Sticky Bottom CTA:** Pinned `"Study"` primary pill button + mode picker icon button over a soft fade scrim.

### Review (Study Mode)
- **Header:** Close (`✕`), centered counter (`1 / 13`; Endless shows `N seen`) with dynamic mode subtitle (`"Spaced review"`, `"One pass"`, or `"Endless"`), and `⚡` Cram Mode button (Spaced review only).
- **Cram Mode Active:** `⚡` button fills with orange (`#E05A1E`), progress bar tints orange, and subtitle changes to `"Not saved to schedule"`.
- **Before Flip:** Bottom bar shows navigation row (`‹` `Edit` `Suspend` `›`).
- **After Flip (Buttons grading):** Hide the navigation row and show a 4-column row of **`60px`-tall** grade buttons, each with readable `>= 12px` mono interval labels. With *Drag the card* grading, the navigation row stays and the card is dragged into a quadrant instead:
  - **Again (`1m`):** Red-orange outline + soft tint
  - **Hard (`10m`):** Neutral solid gray (`--hard-bg`)
  - **Good (`1d`):** Solid primary CTA (`--cta-bg`)
  - **Easy (`4d`):** High-contrast outline (`--text-primary`)
- **Session Complete:** Frosted summary card showing **Reviewed**, **Accuracy (%)**, and **Time**, with `"Study again"` and `"Back to deck"` buttons.

### Settings
- **Appearance:** *Theme* (Light / Dark / System), *Reduce motion*, *Reduce transparency*. (No *Card flip axis* setting.)
- **Review:** *Grading* (Drag the card / Buttons).
- **Daily Limits:** Steppers (`44px` buttons) for *New cards / day* and *Max reviews / day*.
- **Retention Preset:** 3-segment frosted selector: *Chill (85%)*, *Standard (90%)*, *Exam (95%)*.
- **Backup:** *Export library*, *Import library*, *Last backup* date, and *Backup reminder* toggle. Per-deck CSV export and *Clear all data* stay in this section.
- **Footer Note:** Centered `"Everything stays on your device."`

---

## 8. Migration Checklist (From Current Build)

- [ ] Remove all Kip fox SVG/PNG assets from Home, empty states, and modals.
- [ ] Load `Instrument Serif`, `Bricolage Grotesque`, and `JetBrains Mono` fonts.
- [ ] Add CSS custom properties for Light Glass, Dark Glass, and `.reduce-transparency`.
- [ ] Add the 3-orb ambient pastel mesh background layer behind the main scroll container.
- [ ] Upgrade flat white cards to `.glass` / `.glass-strong` with `backdrop-filter` and specular top highlights.
- [ ] Raise all secondary text to `>= 12px` and `#3F4452` (light) / `#C4CAD8` (dark).
- [ ] Add `116px` bottom padding and the soft fade scrim behind the 5-slot floating dock (`Home`, `Decks`, `+`, `Stats`, `Exams`).