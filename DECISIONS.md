# Decisions

Significant judgment calls made while building HRADA — one entry per decision: what was
decided, why, and what alternative was rejected. Ordered roughly data model → scoring logic →
performance → UX → feature scope, not chronologically.

---

## Role-requirement table: one fixed point, thirteen authored to "one step above"

**Decided:** The spec fixes exactly one requirement outright — Jenjira's target role,
Marketing Manager, needs Leadership 4.0 (§9.4 case 5). The other thirteen target roles in
`src/data/roles.ts` have no spec-mandated numbers, so each was authored to sit one clear,
achievable step above the specific person currently aiming at it, rather than at some
abstract "senior" level disconnected from anyone's actual trajectory. These roles deliberately
do **not** feed the organisation-wide skill-coverage analysis — only open jobs and active
projects count as demand there.

**Why:** A promotion-readiness score is only meaningful if the target is a believable next
step. Authoring against one department at a time, one level above the aspirant, keeps every
gap on the Learning and Tracking screens concrete and closeable rather than aspirational
noise. Excluding aspirational roles from org-wide demand keeps "the business needs this skill"
(a client commitment) distinct from "someone wants to grow into this" (a personal goal) —
conflating them would make the Dashboard's Critical Skill Gap KPI count skills nobody has
actually promised to deliver.

**Rejected:** Writing role requirements from a generic seniority ladder (e.g. every "Manager"
role needs Leadership 4.0 regardless of department) was rejected — it would have produced
requirement sets disconnected from what the specific person's skill profile actually looked
like, making some promotion-readiness scores trivially easy and others impossible regardless
of real growth.

---

## At-Risk vs. Critical Skill Gap: two different questions, not one threshold with two labels

**Decided:** `src/lib/scoring.ts` (§10.7) deliberately diverges from the spec's literal
wording. The spec defines Critical Skill Gap as "fewer than 2 people meet the bar" and
At-Risk Skill as "exactly 1 person meets the bar" — read literally, every at-risk skill would
also count as critical, but §9.4 expects them to name different, non-overlapping skills
(AI Tools as critical; UX Research and Financial Analysis as at-risk). The implementation
asks two separate questions instead of one threshold with two labels:

- **Critical** — the org has committed to work needing this skill and *nobody* can do it at
  the committed level (`meetingCount === 0`). A hiring problem.
- **At-Risk** — *exactly one* person owns this skill at `OWNERSHIP_BAR` (4.0), regardless of
  whether there's open work for it right now (`owners.length === 1`). A key-person / bus-factor
  problem.

Because one asks for zero owners and the other asks for exactly one, the two sets can never
intersect.

**Why:** The two are different business risks — a hiring gap and a bus-factor risk both matter,
but they call for different actions (recruit vs. cross-train a backup), and a Dashboard that
conflated them into one "fewer than 2" bucket would blur that distinction and fail the
spec's own planted-case requirement that they name different skills.

**Rejected:** Implementing the spec literally (both as "fewer than N owners" checks with
overlapping ranges) was rejected once it became clear it couldn't satisfy §9.4's requirement
that AI Tools be *only* critical and UX Research/Financial Analysis be *only* at-risk — the
literal reading was untestable against the spec's own worked example.

---

## At-Risk urgency: split the list instead of shrinking it

**Decided:** Every skill with exactly one owner at `OWNERSHIP_BAR` still counts as At-Risk. It
is additionally marked urgent when an open job or active project needs the skill and at most one
person meets the level that work asks for. The Dashboard shows the total with the urgent count
under it, and Insights lists urgent and watch separately.

**Why:** Eight warnings of equal weight, out of eighteen skills, did not say which to act on first.

**Rejected:** Counting only skills with current demand. It lowers the number, but hides real
key-person risks such as Financial Analysis, which no open work needs today.

---

## The 50-person department distribution: proportionally scaled down from 114 for performance

**Decided:** The org models 50 people (14 hand-authored + 36 generated) across
Marketing 10 / Sales 11 / Data 8 / Product 13 / Operations 8, rather than the originally
approved 114-person breakdown (Marketing 22 / Sales 26 / Data 18 / Product 30 / Operations 18).
The 50-person split is that same distribution scaled down proportionally, not re-derived from
scratch. `ORG.totalHeadcount` was moved from 120 to 56 to preserve the same "a believable
sample of a bigger org" framing (a small, plausible gap between headcount and modeled
employees) at the new scale rather than leaving a stale ratio.

**Why:** The Skill Constellation stuttered at 114 nodes even after fixing the per-frame
drift/twinkle overhead that was the actual root cause (see below) — real per-frame cost aside,
114 individually-authored-feeling synthetic people added rendering weight the interaction
model didn't need to prove out. Scaling proportionally rather than picking new department
sizes preserves the org's shape (relative team sizes, department character) exactly, so cutting
headcount doesn't quietly change what the dataset is *about*. Every one of the seven §9.4
planted cases (AI Tools critical gap, UX Research/Financial Analysis at-risk, Piya/Wichai
workload risk, Jenjira/Mark/Kitti in High Potential) was re-verified to still hold at the new
scale rather than assumed.

**Rejected:** Keeping 114 people and optimizing rendering harder instead of reducing headcount
was tried first (see the two performance commits below) — it fixed the *stutter*, but 114 was
never load-bearing for anything the product needed to demonstrate, so once the actual
per-frame bugs were fixed, cutting the unnecessary extra weight was the more honest fix rather
than declaring victory at a headcount nobody asked for.

---

## Talent classification: qualify-then-rank by confidence, not a top-N-by-score ranking

**Decided:** `classifyTalent` (§10.5) checks a person against three independent criteria sets
— Core Expert, Bridge Member, Developing Talent — and a person can qualify for more than one.
When they do, each qualifying type gets its own 0–1 confidence score, and the highest-scoring
type wins as the displayed label (`qualifiesFor` keeps the full ranked list for the "why"
panel). There is no "top 30% of the org" ranking rule anywhere in the function — qualification
is evaluated against fixed evidence criteria per person, never against how colleagues scored.
Someone who meets none of the three criteria sets still displays as "Developing Talent" but
carries `qualified: false`, and the UI shows that muted with an explanation rather than hiding
the case or inventing a fourth category.

**Why:** A ranking-based classifier ("top 30% get Core Expert") would make a person's label
depend on who else happens to be in the dataset — add or remove people and someone's talent
type could flip with no change in their own record. Evidence-based qualification keeps a
label explainable purely from the person's own skills, evidence, and performance. Admitting
"met none of the criteria" openly, rather than always forcing a confident-looking label, is
the same explainability principle: a rule that didn't fire should say so, not get papered over.

**Rejected:** Ranking-based percentile classification was rejected for the reason above. So
was resolving multi-qualification ties by category priority order alone (e.g. "Core Expert
always wins if qualified") — the chosen confidence-score approach means a borderline Core
Expert can legitimately lose to a strong Bridge Member match, which a fixed priority order
would never allow even when the evidence pointed the other way. (On an exact score tie, the
fallback is insertion order — Core Expert checked first, then Bridge Member, then Developing
Talent — but this only breaks ties, it doesn't decide the common case.)

---

## Constellation stutter: root-caused by measurement, not architectural guessing — three separate fixes

**Decided:** The Skill Constellation's intermittent stutter turned out to have three distinct,
unrelated causes, found and fixed in sequence rather than as one guessed rewrite:

1. **Per-frame drift math duplication.** `useDrift` called `magnetOffset` twice per point per
   frame (once each for dx and dy) instead of once, and the idle-twinkle layer ran one
   independent Framer `animate()` keyframe loop *per node, forever* instead of sharing a clock.
   Fixed by deriving dx/dy from a single combined `useTransform`, and moving twinkle to one
   shared, throttled (~12fps) clock — the same pattern `EdgePulse` already used.
2. **Live SVG filters and per-event pointer handling.** Both glow layers used `feDropShadow`
   SVG filters, which force a repaint on every opacity or ancestor-transform change; replaced
   with a shared radial-gradient "fake blur" circle, a compositor-only paint. Pointer tracking
   moved from a React `onPointerMove` prop (fires once per raw browser event) to a native,
   passive `pointermove` listener that only stashes coordinates, with the actual work done at
   most once per animation frame via `requestAnimationFrame`.
3. **The dominant cost, found only by profiling, not reasoning:** `Node` and `Edge` were plain,
   non-memoized components, so any hover-target change re-rendered all 50 nodes and ~209 edges,
   not just the ones whose emphasis actually changed. Wrapped both in `React.memo`, with
   derived opacity/active state computed once in the parent and passed down instead of a raw
   `hoveredId` (which would have defeated memoization, since it differs on every hover
   transition even for nodes it doesn't affect).

Every fix was measured with real headless Chromium under CPU throttling to make the effect
reproducible on demand: average frame time went 42ms → 22ms → 10ms across the three fixes,
frames over the 33ms budget went 65 → 9 → 0 in the throttled scenario.

**Why:** Fixing performance problems by guessing at architecture (e.g. "SVG must be slow,
switch to Canvas") risks solving the wrong problem or introducing a rewrite's worth of new
bugs for no measured gain. Profiling first identified that the render-storm from missing
memoization was the dominant cost — the SVG filter and pointer-event fixes mattered, but were
not what "42ms → 10ms" actually reduced to. Locking the fix in with tests (rather than trusting
it to stay fixed by convention) means a future change that reintroduces a full-graph
recompute fails the suite instead of shipping a silent regression.

**Rejected:** A full rewrite of the constellation off SVG (e.g. to Canvas or WebGL) was never
attempted — profiling showed the actual bottleneck was avoidable React re-render volume, not
SVG's rendering model itself, so a rewrite would have cost far more than the fix it needed.

---

## Responsive/touch pass: three nav tiers on Tailwind's own breakpoints, not a custom scale

**Decided:** No custom Tailwind breakpoint configuration — mobile/tablet/desktop map onto
Tailwind's stock `sm`/`lg` boundaries (640px / 1024px) exactly, chosen because the app had
never overridden `--breakpoint-*` in the first place, so introducing custom values would have
meant fighting the framework's defaults everywhere else for no benefit. Navigation gets three
distinct implementations rather than one shrinking layout: a hamburger-triggered drawer under
640px, a persistent icon-only rail from 640–1023px, and the original full sidebar unchanged
at 1024px+. The Skill Constellation's touch redesign is gated on an actual pointer-capability
check (`matchMedia('(pointer: coarse)')`), not a viewport-width guess, so a touchscreen laptop
with a mouse plugged in still gets mouse behavior. Tap-to-select uses an explicit "view
profile" affordance to activate, rather than a second tap on the same node, because double-tap
is ambiguous against mobile Safari's own double-tap-to-zoom gesture.

**Why:** The sidebar was `hidden lg:flex` with no fallback at all below 1024px — mobile and
tablet had zero navigation before this pass, not a degraded one. A single shrinking layout
would have made the tablet tier either cramped (full sidebar) or wasteful (mobile drawer with
unused width). Gating touch behavior on pointer capability rather than screen width is the
correct signal for what it's actually testing — hover-driven effects don't make sense on a
touchscreen regardless of that screen's physical size.

**Rejected:** Reusing the mobile drawer pattern all the way up through tablet widths (one
nav treatment for everything under 1024px) was considered and rejected in favor of the
dedicated icon rail — simpler to build, but tablet widths have room for persistent nav that a
drawer would waste. Gating touch effects on `window.innerWidth` instead of `matchMedia` was
also rejected for the reason above. Two real bugs were found and fixed only because the
touch redesign was verified in an actual browser (Playwright + real Chromium) rather than
jsdom alone: a touch tap's synthetic `mouseenter` (a real mobile-browser compatibility
behavior) was fighting the tap-toggle logic, and the hover/tap tooltip had no `top`/`left` set,
so its pre-transform position fell in normal document flow instead of the intended origin —
a latent bug on desktop too, just never visible until checked at real pixel coordinates.

---

## Workload breakdown: lightweight explainability data, explicitly not a task-management system

**Decided:** `Employee.activeWork` adds 2–4 "current assignment" items per person (project,
load-percentage, status) so the Workload % figure has something behind it, shown as a stacked
bar plus a short list on the Employee Profile and inline inside Team Matching's existing
workload-risk warning. Retrofit onto the 14 hand-authored people plus 8 generated ones with
the highest workload per department (22 of 50), not the full roster.

**Why:** Workload % was reported as confusing precisely because it was an unexplained number —
the same Explainability principle that governs every other score in the product (a value and
the reasoning behind it, never just an assertion) was missing here. Twenty-two of fifty is
enough to cover every person the product actually surfaces a Workload figure for prominently
(both §9.4 workload-risk cases, everyone likely to appear in a Team Matching proposal) without
inventing plausible-sounding data for people nothing in the UI currently points at.

**Rejected:** A full kanban/task-board (drag targets, per-item detail views, real-time
collaboration) was explicitly ruled out — that's a different product (a Trello-class tool),
and building it would have meant maintaining state, interaction, and UI far beyond what
"explain a percentage" requires. A generic free-text "notes" field instead of structured
items was also rejected, since it wouldn't support the stacked-bar visualization or let a
test enforce that the numbers actually sum close to the workload they explain.

---

## Resume drop-zone: simulated against a fixed sample pool, not a real parser or random generation

**Decided:** The Recruit screen's resume drop-zone never reads the dropped file. Dragging a
file, browsing for one, and clicking "Try a sample resume" all resolve to the same simulated
analysis, which draws from a small, fixed pool of pre-written outcomes (two per job, six
total) matched to whichever job is currently selected, cycling through them by a counter
rather than `Math.random()`.

**Why:** This is a frontend-only prototype with "no backend, no database, and no LLM call at
runtime" as a standing architectural principle — a real parser was never in scope. A fixed,
curated pool keeps every demoed outcome coherent and reviewable (every sample provably clears
its target job's required-skill bar, so the feature never demos an unexplained low score on
the first try) and reproducible, matching the same determinism reasoning already applied to
`generateEmployees.ts`'s synthetic population. Two samples per job rather than one means
demoing the same job twice in a row doesn't show an identical result.

**Rejected:** Randomly generating plausible-looking resume data per drop was rejected — it
would trade coherence for novelty, risking a demo that occasionally produces a nonsensical or
unexplainable result with no way to review it in advance. Wiring up an actual client-side
resume-parsing library was also out of scope for the same "no real backend or LLM" principle
the rest of the product holds to — and would have meant shipping parsing quality as a real
product concern rather than a described-but-simulated one, which the honest "Demo simulation"
disclaimer next to the drop-zone exists specifically to avoid overclaiming.

---

## Booth redesign: plain language over the original §6 terminology

**Decided:** Screens use everyday Thai, keeping the HR term in brackets where a professional
looks for it. This replaces §6's "HR terminology stays in English" and §3.1's single dark
palette: there are now two themes, light by default, and the smallest type is 13px.

**Why:** The audience at a booth is judges and the public. A first-round reviewer playing a
visitor averaged about 5 out of 10 for understanding.

**Rejected:** Keeping English terms with tooltips (touch screens cannot hover), and a separate
demo page (two interfaces to maintain).

---

## Registration is simulated and asks for no credentials

**Decided:** A nickname (optional) and a role, stored in the browser. A one-press trial is the
primary action.

**Why:** There is no server. Asking for an email or password would collect data nothing here can
protect, and would suggest an account exists.

**Rejected:** Real authentication through a hosted service: needs accounts, network at the booth
and personal-data duties, for a prototype.

