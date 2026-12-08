# DESIGN.md — Kip Design System, UI & CSS Rules

Visual source of truth for Kip's mobile-first flashcard and active-recall app. Follow it on every screen and component.

**Design direction:** Quiet, minimal, monochrome, friendly, study-focused. It should feel like a calm iOS app, not a gamified learning platform.

Related: [Kip.md](../Kip.md) · [Tech Stack and Architecture Plan.md](../Tech%20Stack%20and%20Architecture%20Plan.md)

When a design decision is not covered here, choose the simpler option that preserves readability, consistency, and focus.

## Visual Reference: `assets/mockup.png`
**`assets/mockup.png` is the authoritative visual reference. Follow it when designing or changing any screen.** Open and study it before building UI. Where this document and the mockup disagree on layout or appearance, the mockup wins; update this document to match.

The mockup shows five portrait screens (iPhone proportions, light theme only):

| Screen | What the mockup establishes |
| :--- | :--- |
| Home | "Kip" title with settings icon; "Good morning!" greeting with a one-line subtitle; Kip reading a book; large due count ("12 cards due"); full-width dark pill **Start Review** with a play icon; one rounded row with a progress ring ("8 / 20 reviewed") and streak ("3 day streak"); exam countdown row with calendar icon and chevron; "Your decks" with "See all →" and compact deck rows; sleeping Kip with "All done for today! Sleep helps you remember." |
| Your decks | Large title with a dark circular **+** button; search field; "Sort by" pill; deck rows with book icon, name, "N cards · N due", "Last studied" with clock icon, and chevron; empty state with Kip peeking over a card, "Paste your first deck", and a dark **Import Deck** pill. |
| Review | Close (X) at left, "8 / 20" centered, undo at right; thin progress bar below; Kip peeking over the top edge of a large white card; centered question; "Tap for hint" with lightbulb; no grading buttons (the card is dragged into a screen quadrant to grade it, see section 12.3); Edit and Suspend buttons at the bottom; no bottom navigation. |
| Create a deck | Back arrow and centered title; segmented control (Paste, CSV, PDF) with a dark selected pill; dashed drop/paste area with document icon ("Paste your deck here / or choose a file"); "Preview (3 cards)" with "See all →"; preview rows with a text icon, title, and two-line description; "Deck name" field; dark **Create Deck** pill. |
| Stats | Segmented range control (7d, 30d, All); Kip with a bar-chart board; Retention Rate card with a large percentage, a small change chip, and a line chart; two metric cards (Total Reviews, Cards Studied); "By State" donut chart with a grayscale legend and counts; "Upcoming Reviews" list. |

Shared traits to reproduce:
- Off-white canvas with white and light-gray rounded surfaces. No borders, only tonal contrast and very soft shadows.
- Dark charcoal primary buttons, fully pill-shaped, with white text.
- Bottom navigation with five items (Home, Decks, center dark circular **+**, Stats, Settings). The active item has a bold icon and a dark label. Hidden in Review.
- Kip drawn as a black-outline white fox in grayscale, small, and always secondary to the content.
- Section headings in bold sentence case, with a small "See all →" link at the right.
- Charts use grayscale only.

The mockup is a visual guide, not pixel-exact. Use the tokens in this document for exact colors, sizes, and radii.

> Exception: the review screen has no grading buttons. Grading is a drag into one of four screen quadrants (section 12.3).

---

## 1. Core Principles
1. **Content first.** Flashcards, study actions, and review progress take priority over decoration.
2. **Monochrome by default.** Off-white, white, light gray, charcoal, and black. No bright accent colors in the core interface.
3. **Kip is a companion, not the interface.** Use the fox mascot selectively for warmth, empty states, and acknowledging progress. It never competes with study content or blocks the task.
4. **Use surfaces, not outlines.** Separate sections with tonal differences, spacing, and subtle elevation. No visible borders on ordinary cards and controls.
5. **One clear primary action per screen.** Secondary actions are quieter.
6. **Designed for one hand.** Frequent actions sit in the bottom half of the screen, within thumb reach.
7. **No unnecessary gamification.** No hearts, lives, coins, leaderboards, default confetti, or streak pressure.
8. **Fast and quiet.** No decorative transitions. No spinners for local data; render immediately (or use skeletons). Avoid unnecessary confirmation dialogs.

---

## 2. Styling Approach (Tailwind)
- Tailwind CSS only. No inline styles except for dynamic values.
- Define all tokens (colors, spacing, radius, fonts, shadows) in `tailwind.config`, mirroring the CSS variables in section 18. No hard-coded hex values in components.
- Mobile-first breakpoints: base (mobile), `md` (tablet), `lg` (desktop).
- Theme: the first release ships the light theme only (see section 16). Dark mode comes later through a separate semantic token set and `dark:` variants.

---

## 3. Device Frame and Responsive Layout

### Reference device
Use the **iPhone 17 portrait viewport** as the primary design target.

| Property | Reference value |
| :--- | :--- |
| Logical viewport | 402 × 874 pt |
| Width : height | 9 : 19.5 |
| CSS aspect ratio | `9 / 19.5` (equivalent to `6 / 13`) |
| Orientation | Portrait |
| Layout grid | 4 pt |
| Horizontal page inset | 20 pt |
| Minimum touch target | 44 × 44 pt |

Do not design the UI as a tall poster or stretch content to fill a larger canvas. Multi-screen presentations show individual portrait devices with the same screen ratio.

### Responsive rules
- 402 × 874 pt is the reference, not a fixed size for every phone.
- On wide viewports the app is one centred 480 px column on the canvas.
- Keep the screen width fluid. Keep 20 pt horizontal insets on the reference device; reduce only when the viewport requires it.
- Use `100dvh`, never `100vh`.
- Do not hardcode a content height that pushes the bottom navigation or primary action off-screen.
- Scroll vertically for long lists and content. Do not shrink typography to fit one screen.
- On smaller screens, preserve hierarchy and touch target sizes before reducing spacing.

### Safe areas
- Set `viewport-fit=cover` in the HTML meta tag.
- Apply `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` in the PWA or native wrapper, for example `pb-[env(safe-area-inset-bottom)]`.
- The status bar, Dynamic Island area, and home indicator belong to the system layer, not app content.

| Region | Rule |
| :--- | :--- |
| Top system area | Respect the OS top safe area. |
| Screen header | Start below the top safe area; 20 pt side inset. |
| Main content | Scrolls independently when it exceeds the available height. |
| Bottom navigation | Fixed to the bottom, above the home indicator. |
| Home indicator | Never place app controls beneath it. |

---

## 4. Color System
The interface is grayscale. Color communicates hierarchy, state, and interaction, not decoration.

### Core tokens
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `background` | `#F2F2F2` | Main app canvas |
| `surface` | `#FFFFFF` | Main cards, sheets, input surfaces |
| `surface-secondary` | `#EBEBEB` | Secondary cards, chips, inactive controls |
| `surface-tertiary` | `#E3E3E3` | Subtle nested surfaces, progress tracks |
| `text-primary` | `#171717` | Headings, body text, important values |
| `text-secondary` | `#666666` | Supporting text, captions, metadata (4.8:1 on `surface-secondary`) |
| `text-tertiary` | `#757575` | Hints, placeholders, disabled metadata (4.6:1 on white) |
| `icon-primary` | `#171717` | Active and primary icons |
| `icon-secondary` | `#666666` | Inactive and supporting icons |
| `action-primary` | `#171717` | Primary buttons, selected controls |
| `action-primary-text` | `#FFFFFF` | Text/icons on primary actions |
| `divider-subtle` | `#E8E8E8` | Rare separators only |
| `progress-track` | `#E2E2E2` | Empty progress track |
| `progress-fill` | `#242424` | Completed progress |
| `overlay` | `#171717` at 40% opacity | Modal scrim |
| `field-edge` | `#8A8A8A` | One-pixel edge of text fields and the paste area, 3:1 against the canvas (WCAG 1.4.11) |
| `nav-inactive` | `#707070` | Inactive bottom-navigation items |

### Color rules
- Use `#F2F2F2` for the canvas, not pure white. Use white for prominent content surfaces for quiet elevation.
- Primary buttons are dark (`#171717`) with white text.
- Use secondary gray for supporting information, not for essential text. Avoid low-contrast gray text on gray surfaces.
- Do not use pure black for every text element; use the secondary text colors to keep hierarchy.
- No gradients, glassmorphism, neon accents, colorful charts, or colorful status badges.
- Semantic colors (accessibility or system feedback) are allowed only sparingly, only for the relevant state, and must not become an accent palette.
- Contrast: WCAG AA minimum (4.5:1 for text).
- Grading quadrants are gray until highlighted; the highlighted one gets a soft red, orange, blue, or green tint with its label (see section 12.3).

---

## 5. Typography
**Typeface: Inter.** Fallback stack: `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. Do not mix multiple typefaces. Use weight, size, and spacing for hierarchy. Bundle the font locally so it works offline.

### Type scale
| Style | Size | Weight | Line height | Usage |
| :--- | :--- | :--- | :--- | :--- |
| Display | 32 pt | 700 | 38 pt | Large due count or key result |
| H1 | 28 pt | 700 | 34 pt | Main screen title when needed |
| H2 | 22 pt | 650–700 | 28 pt | Greeting or major section |
| H3 | 18 pt | 600–650 | 24 pt | Card titles, question text |
| Body | 15 pt | 400–500 | 22 pt | Main body copy |
| Body small | 13 pt | 400–500 | 18 pt | Deck metadata, descriptions |
| Label | 12 pt | 500–600 | 16 pt | Tabs, chips, field labels |
| Caption | 11 pt | 400–500 | 14 pt | Timestamps, supporting metadata |
| Button | 15 pt | 600 | 20 pt | Button labels |

### Typography rules
- Sentence case. No all-caps headings.
- Use bold weights for hierarchy, not large size jumps. No ultra-light weights.
- Keep body copy short and direct.
- Use tabular numerals for counts, percentages, dates, and intervals.
- No more than three text sizes in a small card.
- Long deck names and card content wrap naturally. Never clip important text.
- Text inputs use at least 16 px font size to prevent iOS Safari zoom-on-focus. This overrides the 15 pt body size for inputs.

---

## 6. Spacing
4 pt scale.

| Token | Size | Typical use |
| :--- | :--- | :--- |
| `space-1` | 4 pt | Icon-to-label micro spacing |
| `space-2` | 8 pt | Tight related elements |
| `space-3` | 12 pt | Input internals, compact card gaps |
| `space-4` | 16 pt | Standard component gap |
| `space-5` | 20 pt | Page inset, section spacing |
| `space-6` | 24 pt | Major card padding |
| `space-8` | 32 pt | Large section separation |
| `space-10` | 40 pt | Major breathing room |
| `space-12` | 48 pt | Occasional hero spacing |

- Page horizontal inset: **20 pt**. Card padding: **16 pt**. Large feature card padding: **20–24 pt**.
- Gap between stacked cards: **10–12 pt**. Gap between major sections: **24 pt**.
- Keep related labels and values close together.
- No large empty vertical gaps to imitate a marketing page.
- Align card edges and section headings to the same page grid.

---

## 7. Corner Radius
| Component | Radius |
| :--- | :--- |
| Device frame in mockups | 34–40 pt |
| Large feature card | 24 pt |
| Standard card | 18–20 pt |
| Compact list row | 14–16 pt |
| Text input / search field | 14–16 pt |
| Segmented control container | 18 pt or pill |
| Chip / small filter | 999 pt (pill) |
| Primary button | 999 pt (pill) |
| Icon button | 14 pt or circular |
| Bottom sheet top corners | 24–28 pt |

- Same radius for components of the same hierarchy. No random radii.
- No sharp square cards.
- Do not nest a rounded card in another rounded card unless the grouping is functionally necessary.

---

## 8. Elevation, Shadows, Borders
```css
--shadow-card: 0 4px 18px rgba(0, 0, 0, 0.035);
--shadow-floating: 0 8px 28px rgba(0, 0, 0, 0.08);
--shadow-device: 0 18px 48px rgba(0, 0, 0, 0.12);
```
- No shadow for ordinary list rows on a secondary surface.
- Very subtle shadow for white cards above the canvas.
- Stronger elevation only for floating controls, sheets, and device mockups.
- **No visible outlines or borders on ordinary cards, buttons, or icons.**
- Use a subtle divider only when spacing or surface contrast cannot group content.
- No neumorphic inset shadows or glossy effects.

---

## 9. Buttons, Inputs, Controls

### Primary button
- Background `#171717`, text and icon `#FFFFFF`. Height 48–52 pt. Pill radius. Horizontal padding 20 pt minimum. Label 15 pt, weight 600.
- One primary button per major screen section. Examples: **Start Review**, **Create Deck**, **Import Deck**.

### Secondary button
- Background `#EBEBEB` or transparent. Text `#171717`. Height at least 44 pt. Radius 14–18 pt, or pill as a compact chip. No visible border.

### Icon button
- Minimum touch area 44 × 44 pt; visible icon 18–22 pt.
- Use a neutral surface only when a visible hit area is needed.
- Every icon-only button has an `aria-label`.

### Inputs
- Height 48–52 pt. Background `#FFFFFF` or `#EBEBEB` by context. Radius 14–16 pt. Horizontal padding 14–16 pt.
- Placeholder `#A0A0A0`, text `#171717`. Visible labels. Error text directly under the field.
- Fields carry a one-pixel `field-edge` ring so their boundary is visible (WCAG 1.4.11). This is the one exception to "no borders". Provide a clear focus treatment for keyboard and accessibility.

### Interaction rules
- Every interactive target is at least 44 × 44 pt.
- Provide pressed, focused, disabled, and selected states.
- Do not signal selection by color alone; combine tonal change with an icon, weight, or label.
- Haptics only for meaningful actions, through the platform abstraction module, and respecting the user's haptics setting.
- Sheets and modals: bottom sheets on mobile, dismissed by swipe or a close button.
- Toasts: short, non-blocking, with Undo where possible.

---

## 10. Iconography
- One icon family throughout. Simple outline icons with rounded joins, similar to Lucide.
- Sizes: typical 18–22 pt; navigation 20–22 pt; small metadata 14–16 pt. Stroke about 1.8–2 pt.
- Default color `#171717`; inactive `#737373`.
- Do not mix filled, outlined, 3D, and hand-drawn UI icons. The mascot is the exception.

Suggested concepts: Home: house · Decks: layers or book-open · Import: plus · Stats: chart-no-axes-column · Settings: settings · Search: search · Exam date: calendar · Review: play · Hint: lightbulb · Undo: undo-2 · Export: download.

---

## 11. Kip Mascot
Kip is a small white fox with a friendly, simple silhouette. It adds personality without turning the app into a cartoon game.

### Construction
- White / off-white fill, near-black outline (`#171717`).
- Hand-drawn, smooth, rounded, consistent line style.
- Simple dark eyes, small nose, minimal mouth. Rounded head, pointed ears, compact body, fluffy tail.
- Grayscale only in the default theme. Any special-state accent must stay muted.
- One or two simple props per illustration.
- Delivered as SVG or a small sprite sheet so it works offline. Keep each asset small.

### States
| State | Intended use | Direction |
| :--- | :--- | :--- |
| Idle | Home greeting | Sitting or standing calmly |
| Studying | Review session | Reading or holding a flashcard |
| Correct | Positive answer | Small, restrained celebration |
| Wrong | Incorrect answer | Thinking or mildly puzzled |
| Done for today | Queue completed | Relaxed, content pose |
| Sleeping | All done / empty queue | Curled up or asleep |

### Placement
- Show on Home, empty states, and meaningful completion states. During active review show only a small indicator, if anything.
- Empty states: Kip illustration, one sentence, one action.
- Not on every screen. Not a substitute for functional icons.
- Consistent scale and line weight across poses. Do not recolor per page.
- No speech bubbles, elaborate backgrounds, or sparkles without a clear purpose.

---

## 12. Navigation and Screens

### 12.0 Bottom navigation
Five destinations: Home · Decks · Import (+) · Stats · Settings.
- Floats above the bottom of primary screens as a fully rounded pill (same shape as the Study Deck button), white with the floating shadow, 20 pt side inset, and 16 pt (or the safe area) below it. The canvas shows around it.
- Height about 64–72 pt, excluding the home-indicator safe area.
- Evenly distributed. Icon 20–22 pt. Label 10–11 pt, medium weight.
- Active: `#171717`, stronger icon weight, dark label. Inactive: `#707070`.
- The center Import action may be a filled dark circle, about 44–48 pt.
- Hidden during the focused Review Session; use a close/exit control in its header.
- Use a back control for secondary flows (Deck Detail, Card Editor, Import sub-pages). Preserve the user's place when going back.
- Same navigation style on every main page.

### 12.1 Home — Today
**Purpose:** a calm overview and one obvious way to start studying.

Order: header (Kip name, Settings icon) → greeting and short line → small Kip illustration → due-card count → primary **Start Review** → daily progress (reviewed count, streak) → exam countdown (when configured) → quick actions (Paste Deck, New Deck) → deck preview list → optional all-done state.

- Due count and Start Review are visible without scrolling on the reference viewport when practical.
- The mascot never takes more space than the main review action.
- Keep progress compact. Hide streak if disabled or not meaningful.
- With no due cards, replace the main action with a calm all-done message and sleeping Kip, and say the user can return when cards are due. Reinforce that sleep consolidates memory.

### 12.2 Decks — Library
**Purpose:** find and manage decks.

Order: title **Your decks** → add deck action → search field → sort/filter control → deck list → empty state.

Deck row: icon left, title and metadata (total cards, due cards, last studied) in the middle, chevron right. Row height about 68–78 pt, one or two metadata lines maximum. Consistent book/layers icon. Search and sort stay easy to reach.

### 12.3 Review Session
**Purpose:** keep attention on one card and make grading fast.

Order: exit/close control → progress indicator and remaining count → deck label → optional small Kip studying pose → flashcard → Edit and Suspend buttons. There are no Show answer or grading buttons.

- Card: white surface, 24 pt radius, centered content, comfortable padding. Question 22–26 pt semibold, supporting text 15–17 pt, line height 1.4–1.6. Large centered, tap to flip.
- Spacing: 16 pt between the progress bar and the top edge of the card.
- Grading: after the answer is shown, the user drags the card into a screen quadrant and releases. Top-left **Again**, top-right **Easy**, bottom-left **Hard**, bottom-right **Good**. Left is "missed", right is "recalled".
  - Quadrant overlay: appears when the card is picked up. It covers the whole screen, sits above the card, and ignores touches. Each quadrant's label and next interval sit in its center, on a very faint gray tint in a muted tone. The quadrant under the finger gets a soft color tint (Again red, Hard orange, Good blue, Easy green; tokens `grade-*`), darker text, and a bold label. Color appears only on the highlighted quadrant and is always paired with the label. This is the one place color is used in the core interface.
  - Pick-up rule (touch): hold still for about 180 ms to pick the card up. Moving more than 8 px before then scrolls the answer instead and never grades. Once picked up, the page does not scroll. Mouse and pen pick up immediately.
  - Release rule: a drag shorter than 12 px counts as a tap and does nothing. Otherwise the quadrant under the finger at release is the grade. The card stays at the drop point and fades while the grade is saved.
  - Accessibility: four visually hidden buttons expose the same grades to screen readers. `1–4` keys also grade. Dragging has a visible alternative (WCAG 2.5.7): Settings > Review > Grading switches to four grade buttons under the card. The review screen shows no hint text, so the card fills the space.
- Behavior: tap or `Space` reveals the answer; hold and drag into a quadrant, or `1–4`, to grade; progressive hints only on request; undo, edit, suspend, and exit available without crowding the card.
- Flip animation under 200 ms and never delays grading.
- Header: close (X) at left, count centered (with "Cram mode" caption while cramming), lightning button at right. The lightning button replaces undo. It is filled dark while cram mode is on.
- Bottom row: ‹ chevron, **Edit**, **Suspend**, › chevron. Left goes back one step (undoes the last saved grade, or restores the queue after a skip or cram answer). Right skips to the next card without grading and sends the skipped card to the back of the queue. Arrow keys do the same. Disabled chevrons use tertiary text.
- Cram mode: tapping the lightning button shows a full-screen dark overlay with a lightning icon, "CRAM MODE ACTIVATED", and a short message. The icon fades in and the text rises a few pixels; there is no flash or shake. It dismisses on tap, Enter, Space, Escape, or after 2.6 s. Cram includes every active card in the deck and never changes the FSRS schedule or review log.
  - Order: weakest first (new, then learning/relearning, then by difficulty and lapses). One solid card (learned, no lapses, difficulty under 5) is slipped in after every 3 weaker ones.
  - Answers: Again returns the card 3 cards later, Hard 6 later, Good 10 later (the second consecutive Good finishes it), Easy finishes it. Quadrant sub-labels show these ("3 cards later", "Done") instead of intervals.

### 12.4 Create Deck / Import
**Purpose:** create a deck from existing notes as fast as possible.

Order: back control and title → source selector (Paste, CSV, PDF, others) → large paste/file input → live preview → deck name field → primary **Create Deck**.

- Paste is the default source.
- Preview shows the actual parsed card content, not placeholder rows.
- Show parsing errors next to the affected content.
- Keep Create Deck visible near the bottom when possible, while the page scrolls.
- Do not make import look like a complex multi-step form.

### 12.5 Stats
**Purpose:** useful feedback without competition.

Order: title → date-range selector → retention rate and trend → total reviews and cards studied → cards by state (New, Learning, Review) → upcoming reviews forecast.

- Grayscale charts only: simple bars, lines, ring charts. Label values clearly. No gradients or excessive grid lines.
- Never imply a high streak or review count matters more than retention.
- Keep charts readable at mobile width.

---

## 13. Cards, Lists, Data

### Standard content card
Background `#FFFFFF` or `#EBEBEB`, radius 18–20 pt, padding 16 pt, no border. Subtle shadow only when elevated above the canvas.

### Progress
Track `#E2E2E2`, fill `#242424`, rounded ends, 6–8 pt tall. Update only when the value changes; do not animate continuously.

### Charts
Restrained grayscale range with distinguishable adjacent segments. Use labels or legends so meaning never depends on shade alone. No 3D or decoration.

---

## 14. Motion and Feedback
- Short, functional transitions, 150–220 ms (card flip under 200 ms), ease-out.
- Prefer opacity and small positional changes. No bounce or spring.
- Do not animate every card or navigation element on load.
- Restrained success response on session completion. No full-screen celebration per correct answer.
- Honor `prefers-reduced-motion`; disable non-essential animation.

---

## 15. Accessibility
- Readable contrast for all essential text and controls (WCAG AA).
- Never use color alone to communicate status.
- Support Dynamic Type or sensible text scaling, up to 200% without breaking layout.
- All controls have accessible names; images have alt text.
- Keyboard reachable with a visible focus ring. Review shortcuts: `Space` to flip, `1–4` to grade.
- Long questions, answers, and deck names wrap and scroll. Do not truncate flashcard content.

---

## 16. Dark Mode
The first release ships the light theme only. If dark mode is added later:
- Create a separate semantic token set; do not simply invert colors.
- Preserve hierarchy, spacing, and contrast relationships.
- Keep Kip's line art legible on dark surfaces.
- Do not introduce bright accent colors because the theme is dark.

---

## 17. Copy Tone
- Short, friendly, calm. No pressure or shame (never "You missed a day").
- Done-for-the-day message reinforces that sleep consolidates memory.

---

## 18. Do / Do Not

### Always
- Use the grayscale palette, Inter, the type scale, the 4 pt spacing, and the radius hierarchy defined here.
- Respect the 9:19.5 reference ratio, 20 pt page insets, and top/bottom safe areas.
- Keep primary actions dark with white text.
- Use tonal contrast instead of borders.
- Keep the mascot small, consistent, and purposeful.
- Keep the review experience focused on the flashcard.

### Never
- Bright, saturated accents in the default theme.
- Gradients, glassmorphism, glossy or neumorphic effects.
- Thick outlines around cards or controls.
- Multiple font families or random corner radii.
- A different navigation style on each main page.
- Phone mockups stretched beyond the screen ratio.
- Fixed controls beneath the home indicator.
- Screens filled with mascot illustrations.
- Hearts, lives, coins, leaderboards.
- UI that is more prominent than the study material.

---

## 19. CSS Starter Tokens
```css
:root {
  /* Color */
  --color-background: #F2F2F2;
  --color-surface: #FFFFFF;
  --color-surface-secondary: #EBEBEB;
  --color-surface-tertiary: #E3E3E3;

  --color-text-primary: #171717;
  --color-text-secondary: #666666;
  --color-text-tertiary: #757575;

  --color-icon-primary: #171717;
  --color-icon-secondary: #666666;

  --color-action-primary: #171717;
  --color-action-primary-text: #FFFFFF;

  --color-divider-subtle: #E8E8E8;
  --color-progress-track: #E2E2E2;
  --color-progress-fill: #242424;

  /* Typography */
  --font-sans: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;

  --font-size-display: 32px;
  --font-size-h1: 28px;
  --font-size-h2: 22px;
  --font-size-h3: 18px;
  --font-size-body: 15px;
  --font-size-body-small: 13px;
  --font-size-label: 12px;
  --font-size-caption: 11px;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;

  /* Radius */
  --radius-card: 20px;
  --radius-feature: 24px;
  --radius-row: 16px;
  --radius-input: 16px;
  --radius-pill: 999px;

  /* Elevation */
  --shadow-card: 0 4px 18px rgba(0, 0, 0, 0.035);
  --shadow-floating: 0 8px 28px rgba(0, 0, 0, 0.08);
}

* {
  box-sizing: border-box;
}

html,
body {
  min-height: 100%;
  font-family: var(--font-sans);
  background: var(--color-background);
  color: var(--color-text-primary);
}

button,
input,
textarea,
select {
  font: inherit;
}

/* Mobile app shell */
.app-shell {
  min-height: 100dvh;
  padding-top: env(safe-area-inset-top);
  padding-bottom: env(safe-area-inset-bottom);
  background: var(--color-background);
}

.screen-content {
  padding-inline: 20px;
}

.primary-button {
  min-height: 48px;
  padding-inline: 20px;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--color-action-primary);
  color: var(--color-action-primary-text);
  font-size: 15px;
  font-weight: 600;
}
```

---

## 20. Implementation Checklist
Before approving a screen, verify:

- [ ] Device mockups follow the 9:19.5 portrait ratio.
- [ ] The layout adapts to the actual available viewport (`dvh`, no fixed heights).
- [ ] Top and bottom safe areas are respected.
- [ ] Colors come from the grayscale tokens in `tailwind.config`.
- [ ] Typography uses Inter and the defined hierarchy; inputs are at least 16 px.
- [ ] Spacing follows the 4 pt scale; page inset is 20 pt.
- [ ] Corner radii follow the component hierarchy.
- [ ] Ordinary cards and controls have no visible borders.
- [ ] There is one clear primary action.
- [ ] All touch targets are at least 44 × 44 pt; icon-only buttons have `aria-label`.
- [ ] Mascot use is restrained and consistent.
- [ ] Main navigation is consistent across primary screens and hidden in Review.
- [ ] Text wraps without clipping or overlapping.
- [ ] Animations are short and honor `prefers-reduced-motion`.
- [ ] The design stays calm, minimal, and focused on studying.
