# HRADA UX Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Make HRADA understandable to a booth visitor without explanation, in light and dark, at 390 to 1920 px.

**Architecture:** Same static React app. Colours become CSS variables switched by `data-theme`; navigation becomes five groups over the existing routes; a guest mode and a guide sit on top of the existing session store. Scoring formulas do not change except for confirmed bugs.

**Tech Stack:** React 19, TypeScript, Vite 8, Tailwind 4, Zustand 5, Framer Motion, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-07-hrada-ux-redesign-design.md`

## Global Constraints
- No server, database, passwords, email collection or real AI calls.
- Widths 390, 820, 1440, 1920; themes light and dark; languages th and en. No horizontal page scroll.
- Text contrast at least 4.5:1; touch targets at least 44 px on coarse pointers; smallest text 13 px, sizes in rem.
- The computed-number colour means "the system calculated this" and is never decoration.
- Role permissions, explainability and "a person decides" stay as they are.
- Light theme values: bg #F7F9FC, panel #FFFFFF, text #0F1826, muted #465B78, button #1D4ED8, computed #0369A1, warn #92400E, critical #B91C1C. Dark keeps today's values.
- One commit per task on `feat/redesign`. No push without the user's word.
- UI work loads modern-web-guidance first, then the impeccable and interfaces skills.

## Review Focus
- localStorage blocked or holding old data: the app still opens and enters guest mode.
- A guest presses reset mid-guide or on a deep link: lands on the first screen with no leftover state.
- Role switched while the guide is open: the guide closes rather than pointing at a forbidden screen.
- Long Thai names and English strings at 390 px: wrap, never clip or overflow.
- Theme or language switched with a chart or the constellation on screen: it repaints correctly.

---

### Task 1: Baseline (read only)
**Files:** Create `scripts/capture.mjs`.
- [ ] Capture every route at four widths and record horizontal overflow, console errors and targets under 44 px.
- [ ] One front-end reviewer agent and one logic/security reviewer agent score the spec's dimensions, with evidence.
- [ ] Add confirmed bugs to the task that owns the file. Commit the script.

### Task 2: Confirmed bugs from the baseline
- [ ] Fix B1 to B11, B14 to B16 and B18 to B20 from `docs/audit/before/summary.md`, most severe first, one commit each: failing test, fix, pass. Details and reproduction steps are in the four review files beside it.
- [ ] B2, B12, B13, B17 and B21 are fixed inside the tasks that rebuild those parts (4, 7, 10, 2, 4).
- [ ] B1 rule: a Manager may see a proposed person's name and matching skills, never performance, workload or work items outside their department.
- [ ] B5 rule: show two decimals and compare the unrounded-to-0.1 delta against 0.3, so +0.25 is flagged.

### Task 3: Two themes
**Files:** `src/index.css`, `src/lib/theme.ts`, `src/store/theme.ts` (new), `src/components/ThemeSwitcher.tsx` (new), `src/test/design-rules.test.ts`, `src/lib/theme.test.ts`.
**Produces:** `useTheme(): { theme: 'light'|'dark'; setTheme(t): void }`, persisted as `hrada-theme`, default `light`, sets `document.documentElement.dataset.theme`.
- [ ] Tests: default is light; choice survives reload; blocked storage does not throw; every text token pair in both themes is at least 4.5:1.
- [ ] `colors.*` in theme.ts become `var(--color-*)`; `withAlpha` uses `color-mix`; department colours stay between the two blues in both themes.
- [ ] Remove the grain overlay in light; type scale 40/28/20/16/14/13 px.

### Task 4: Navigation shell
**Files:** `src/lib/permissions.ts`, `src/components/{Layout,NavRail,NavDrawer}.tsx`, `src/components/BottomNav.tsx` (new), `src/components/PageHeader.tsx` (new).
**Produces:** `navGroupsFor(session): { key: 'overview'|'people'|'hiring'|'teams'|'growth'; labelKey; items: NavItem[] }[]`; `<PageHeader title feature summary action? />`.
- [ ] Tests: each role sees only groups containing a screen it may open; five-button bottom bar under 640 px; current group is marked with `aria-current`.

### Task 5: First screen, guest mode, simulated registration
**Files:** `src/pages/Entry.tsx`, `src/pages/Register.tsx` (new), `src/store/session.ts`, `src/components/ResetDemo.tsx` (new), `src/data/demoState.ts` (new).
**Produces:** `useSession`: `signInAsGuest()`, `isGuest`, `displayName`; `register({ nickname, role, department?, employeeId? })`; `resetDemo()` clears session, decisions and learning, keeps theme and language.
- [ ] Tests: one click on "try it" reaches the overview as HR; guest mode seeds example learning progress labelled as example data; registration works with an empty nickname; reset asks first, then clears; role permissions unchanged.

### Task 6: Guide
**Files:** `src/components/Guide.tsx`, `src/store/guide.ts` (new).
**Produces:** `useGuide(): { step: number|null; start(); next(); close() }`, five steps in the spec's order.
- [ ] Tests: starts once for a guest; Esc and skip close it; changing role closes it; restartable from the menu; focus returns to where it was.

### Task 7: Overview and insights
### Task 8: People list and skill profile
### Task 9: Hiring and team matching
### Task 10: Learning and tracking
### Task 11: Not-authorized and screen error
Each of 7 to 11:
- [ ] Follow the spec's "ทีละหน้า" row and the five-part page layout, using `PageHeader`.
- [ ] Rewrite that screen's th and en strings per the spec's wording table.
- [ ] Update the screen's tests for the new text; add one test that the page's summary and primary action are present.
- [ ] Capture at four widths in both themes and look before committing.

### Task 12: Review rounds
- [ ] Reviewer agents that did not write the code score every page. Fix findings with a failing test where behaviour changes. Repeat, at most three rounds.
- [ ] Update README, DECISIONS.md and screenshots.

### Task 13: Before and after page
- [ ] One web page: paired screenshots, scores per page per dimension for both rounds, bugs found and fixed, what stayed below 9 and why.
