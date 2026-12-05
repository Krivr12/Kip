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
