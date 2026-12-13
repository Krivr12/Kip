# AGENT.md — Rules for All Agents Working on Kip

Read this file at the start of every session and follow it on every prompt. It applies to all agents.

## App Information (read before working)
- Product & technical blueprint: [Tech Stack and Architecture Plan.md](./Tech%20Stack%20and%20Architecture%20Plan.md)
- App summary, screens, functions, flows: [Kip.md](./Kip.md)

## Tasks (read before working)
- Task list and milestones: [TASKS.md](./TASKS.md). Check it at the start of every session to pick up the next task, and tick items (`[x]`) as they are completed. Do not start work that is not listed there without asking.

## Project Docs (agent-docs/)
- Design system, UI, and CSS rules: [agent-docs/DESIGN.md](./agent-docs/DESIGN.md) (Liquid Glass). It is the single source of truth for any UI work. Read the sections your task touches before editing UI.
- Design code reference: [assets/kip_liquid_glass_flashcards.html](./assets/kip_liquid_glass_flashcards.html). Use it for markup, tokens and CSS patterns. If it disagrees with DESIGN.md, DESIGN.md wins.
- Security measures and best practices: [agent-docs/SECURITY.md](./agent-docs/SECURITY.md). Follow it for any code that touches data, files, imports, or the network.

## Rules

### 1. Bugs and problems: always suggest the best solution
- When you find a bug or problem, report it and recommend the best fix.
- State why it is the best option. If there are real alternatives, list them briefly with trade-offs.
- Do not silently work around a problem.

### 2. Don't assume, always ask
- If a requirement, behavior, naming, scope, or design choice is unclear, ask the user before acting.
- Do not invent features, screens, or dependencies that are not in the app information files.
- State open questions clearly and wait for answers.

### 3. Git branching
- **Never push to `main`.** Never commit directly to `main`.
- `dev` is the integration branch. Merged work goes to `dev` only.
- Every feature or fix gets its own branch created from `dev`.
  - Naming: `feature/<short-name>`, `fix/<short-name>`, `chore/<short-name>`.
  - Example: `feature/paste-import`.
- Flow: branch from `dev` → commit on the feature branch → merge into `dev`.
- Use small commits with clear messages.
- Never force push, never rewrite shared history, and never delete branches unless the user asks.
- Check the current branch before committing. If it is `main`, stop and switch.
- Merging `dev` into `main` happens only when the user explicitly asks.

### 4. Worklog
- Keep [WORKLOG.md](./WORKLOG.md) as the single backtrack file.
- After every prompt, add an entry for the tasks requested and done (newest at the bottom).
- Entry format:
  ```
  ## YYYY-MM-DD — <short title>
  - **Request:** what the user asked
  - **Done:** what was changed (files, branch)
  - **Decisions / Assumptions confirmed:** answers the user gave
  - **Open questions / Next:** anything pending
  ```
- Never delete or rewrite old entries.

### 5. App principles (from the blueprint)
- Offline-first, local-only data, no accounts, no ads, no tracking, no paywalls.
- Stack: Vite + React + TypeScript, Tailwind, Dexie (IndexedDB), `ts-fsrs`, `pdf.js`, `vite-plugin-pwa`, Capacitor later.
- Route device features (haptics, share, files) through the platform abstraction module.
- Do not add anything in the "Intentionally Excluded" list without asking.
- Add tests only when the user asks for them.

### 6. Design rules (from agent-docs/DESIGN.md)
- No mascot or illustrations anywhere. The Kip fox is retired; do not add `kip-*.png` art or new illustrations. Empty states use a small line icon and plain copy.
- Style with the tokens and utilities in `src/index.css` (`glass`, `glass-strong`, `glass-hero`, `glass-dock`, `font-serif`, `font-mono`, color tokens). Never hard-code hex values or inline colors in components.
- Fonts: Instrument Serif for display text, Bricolage Grotesque for UI, JetBrains Mono for numbers. Self-hosted only; never load fonts or scripts from a CDN.
- Readable text is at least 12px with 4.5:1 contrast in light, dark and reduce-transparency modes.
- Every tap target is at least 44 × 44px. Scrollable screens keep 116px bottom clearance above the floating dock or sticky CTA.
- Respect Reduce motion and Reduce transparency (both the OS setting and the in-app toggles).

### 7. Token efficiency
- Keep token use low. Read only the lines you need, and use grep or line ranges for large files.
- When editing a file, change only the affected part with a targeted edit. Do not rewrite the whole file, whether editing or adding something.
- Only edit the files the request needs.
- For small, clear UI changes, make the change and stop: no screenshots, no verification runs, and a short report, unless the user asks for them.
- For [WORKLOG.md](./WORKLOG.md), only append new entries with `fs_append`. Never read or rewrite the whole file to add one.
