# Shared brief: read-only audit of HRADA

HRADA is a React 19 + Vite + Tailwind 4 + Framer Motion prototype that shows Thai SMEs who is good at what, who fits
which work, and what to develop. All data is fictional. Scores come from formulas in src/lib/scoring.ts. There is no
backend and no AI model call today.

## Why this audit
The owner pitches it at Visionaries Pitching @ Bangkok 2026 (MIT Media Lab; event 15-18 Dec 2026, today is 8 Dec).
Format: 7 min pitch + 3 min Q&A, plus booths and a popular vote. Judging: Vision 30, Innovation 25, Impact 20,
Use of AI 15, Communication 10.
The owner wants: every existing feature kept; UX/UI free to be redesigned completely; phone, iPad and MacBook support;
light and dark modes; a minimal, calm, tasteful look in blue/navy; words a non-HR person understands; smooth page
transitions and motion; and a new AI chat assistant that answers from the app's real data.
The audit decides what must change to get from today's score to 8-9.

## What to audit
- Primary: visual-a (commit a8bf225, green/lime, newest code). Source: /private/tmp/claude-501/-Users-nathaporn-Documents-Code-Hrada/783b2881-df23-4555-beaa-efc6c777cac7/scratchpad/visual-a  Running: http://localhost:4281/Hrada_/
- Comparison only: redesign (commit a475294, its blue parent). Source: /private/tmp/claude-501/-Users-nathaporn-Documents-Code-Hrada/783b2881-df23-4555-beaa-efc6c777cac7/scratchpad/redesign  Running: http://localhost:4282/Hrada_/
- Green is known to be going away. Do not report "it is green" as a finding.
- Screenshots (reduced motion, HR role, Thai; widths 390, 820, 1440, 1920): /private/tmp/claude-501/-Users-nathaporn-Documents-Code-Hrada/783b2881-df23-4555-beaa-efc6c777cac7/scratchpad/shots/visual-a (light+dark), /private/tmp/claude-501/-Users-nathaporn-Documents-Code-Hrada/783b2881-df23-4555-beaa-efc6c777cac7/scratchpad/shots/redesign (light)
- Routes use the hash: #/dashboard, employees, employees/emp-01, recruit, team-matching, learning, tracking, insights, register, not-authorized
- Skip the entry screen by setting localStorage 'hrada-session' = {"state":{"role":"HR","managerDepartment":null,"employeeId":null},"version":0};
  roles are HR, Manager (needs managerDepartment, e.g. "Marketing"), Employee (needs employeeId, e.g. "emp-01"), CEO.
  'hrada-theme' = {"state":{"theme":"light"},"version":0}
- /private/tmp/claude-501/-Users-nathaporn-Documents-Code-Hrada/783b2881-df23-4555-beaa-efc6c777cac7/scratchpad/tools/capture.mjs shows how to drive headless Chrome over CDP with no extra dependencies. Copy it, do not edit it.

## Rules
- Read-only. Do not edit /private/tmp/claude-501/-Users-nathaporn-Documents-Code-Hrada/783b2881-df23-4555-beaa-efc6c777cac7/scratchpad/visual-a, /private/tmp/claude-501/-Users-nathaporn-Documents-Code-Hrada/783b2881-df23-4555-beaa-efc6c777cac7/scratchpad/redesign or anything in /Users/nathaporn/Documents/Code/Hrada. Another session may be using that repo:
  no git commands that change state there. No installs into those folders, no commits, no pushes.
- Other auditors are running at the same time. Use headless Chrome with your own debugging port (given in your task) and your own
  --user-data-dir. Do not use the claude-in-chrome tools. Do not stop the servers on 4281/4282. Kill only the Chrome you started.
- Put scripts and evidence in /private/tmp/claude-501/-Users-nathaporn-Documents-Code-Hrada/783b2881-df23-4555-beaa-efc6c777cac7/scratchpad/reports/<your-name>/.
- Before trusting a capture, confirm it shows the app. An earlier run produced 120 pictures of Chrome's "connection refused" page with "0 errors".
- Judge for yourself first. docs/audit in the source holds earlier reviews of older commits; read it only after forming your own view.
- Do not spawn subagents.

## Scoring, 0-10, same scale for everyone
10 best-in-class shipping product; 8-9 a judge would believe a professional team shipped it, only small nits;
6-7 works, visibly unfinished in places; 4-5 a user notices friction or it looks like a template; 0-3 broken.
Score what you observed, with no encouragement bonus. If you could not test something, say "not tested" and leave it unscored.

## Output
Write /private/tmp/claude-501/-Users-nathaporn-Documents-Code-Hrada/783b2881-df23-4555-beaa-efc6c777cac7/scratchpad/reports/<your-name>.md in Thai (keep code and technical terms in English), and return a short version as your final message:
1. score per item in your scope, each with a one-line reason
2. findings, most serious first: what is wrong, where (route + width, or file:line), evidence (measurement or screenshot path),
   who it hurts, the specific fix, effort S/M/L. Mark each as measured/observed or inferred.
3. the shortest list of changes that would move your scope to 8-9
4. what is already good and must survive the redesign
5. what you did not test
