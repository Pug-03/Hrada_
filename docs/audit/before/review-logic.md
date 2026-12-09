# HRADA: ผลตรวจ baseline ด้านที่ไม่ใช่ visual

branch `feat/redesign` (e54009c) ตรวจแบบ read-only ไม่มีการแก้ไฟล์ ไม่ commit ไม่ push ไฟล์ probe ชั่วคราว (`src/zz_probe*.test.*`) ลบแล้ว `git status` สะอาด

## ผลคำสั่ง

- `npm test`: 19 ไฟล์ 305 tests ผ่านทั้งหมด
- `npm run typecheck`, `npm run lint`: ผ่าน
- `npm run build`: ผ่าน
- `npm audit`: 7 รายการ (3 moderate, 4 high), `npm audit --omit=dev`: 2 รายการ (`react-router`)
- `gh run list`: deploy บน `main` 5 ครั้งล่าสุดสำเร็จ

## คะแนน

| ด้าน | คะแนน | เหตุผลย่อ |
|---|---|---|
| สูตรคะแนน (`src/lib/scoring.ts`) | 6 | สูตรหลักตรง spec แต่ตัวเลข/ข้อความขัดกันหลายจุด และกฎ Developing Talent ใช้ไม่ได้จริงบางกรณี |
| ความถูกต้องของ mock data | 8 | planted cases อยู่ครบ มีความไม่สมจริงเล็กน้อยในข้อมูลที่ generate |
| สิทธิ์ตาม role / การรั่วของข้อมูล | 5 | route guard ดี แต่ Team Matching เปิด performance/workload ข้ามทีมให้ Manager |
| localStorage persistence | 6 | กัน JSON เสียและ storage ถูก block ได้ แต่ไม่ตรวจ shape/version |
| คุณภาพ test | 6 | จำนวนมากและผ่านหมด แต่ไม่จับข้อบกพร่องด้านบน แทบไม่มี test สิทธิ์ของ Manager และ persistence |
| CI และ deploy | 8 | lint, typecheck, test, build ก่อน deploy แต่ไม่รันบน PR |
| dependencies และ client-side security | 7 | ไม่พบ XSS sink หรือ request ออกนอก มี advisory ค้างและ dependency ที่ไม่ใช้ |

## ข้อที่ขอให้ยืนยัน: "3.20 → 3.25 แต่ข้อความบอกขยับ 0.0"

**ยืนยันว่าจริง** ดูข้อ F4

## Findings ที่ยืนยันแล้ว (เรียงตามความรุนแรง)

### F1. [blocker] Manager เห็น performance และ workload ของคนนอกทีม
- ที่: `src/pages/TeamMatching.tsx:48` (`selectTeam(project, EMPLOYEES, ...)`), `:190-267` (การ์ดสมาชิก), `:329` (panel)
- ขั้นตอน: sign in เป็น Manager · Sales → `/team-matching` → เลือก `Product Analytics Revamp` → กด `Why this person?` ที่ Piya S.
- คาดหวัง: spec §8 "Others' Performance / Others' Workload ... own team only"
- จริง: เห็น `Workload 92%`, `Workload Risk`, รายการ `activeWork` พร้อม % และใน panel เห็น `Latest performance 4.6/5.0` ของคนทีม Data รวมถึงเหตุผล talent ที่มีตัวเลข performance
- หมายเหตุ: comment ในไฟล์ตั้งใจให้ "เสนอคนข้ามแผนกได้" แต่ไม่มีใน `DECISIONS.md` และไม่ได้อนุญาตให้เปิดตัวเลขเหล่านี้ `canViewPerformance`/`canViewWorkload` ไม่ถูกเรียกในหน้านี้เลย ที่ให้เป็น blocker เพราะผิด acceptance §14.6
- แก้: คงชื่อและ skill ของผู้ถูกเสนอไว้ แต่ถ้า `!canViewPerformance(session, id)` ให้ซ่อน workload, `activeWork`, บรรทัด Availability/Performance ใน `ScoreBreakdown` และเหตุผล talent หรือบันทึกเป็นการเบี่ยงจาก spec ใน `DECISIONS.md`

### F2. [major] ขอบเขตทีมของ Manager ถูกเขียนว่าเป็น "ทั้งองค์กร" ทำให้ข้อสรุปผิด
- ที่: `src/lib/scoring.ts:900, 1367-1394` ร่วมกับ `src/pages/Dashboard.tsx:35`, `src/pages/Insights.tsx:78`; ข้อความ `src/lib/i18n/en.ts` คีย์ `insight.critical.computed`, `insight.critical.title`, `insight.atRisk.*`, `dashboard.kpi.critical.explain`, `dashboard.kpi.atRisk.explain` (และคู่ใน `th.ts`)
- ขั้นตอน: Manager · Sales → `/insights` → ขยายการ์ด critical
- คาดหวัง: บอกว่าเป็นช่องว่างของทีม
- จริง: `... need level 4.0, and of 11 people in the organisation nobody reaches it` และทีม Sales มี critical 10 skill รวม SQL ทั้งที่ในองค์กรมี Piya SQL 4.7 (Marketing มี 8, Data 11, Product 9, Operations 10)
- แก้: ใช้คีย์ข้อความแยกตาม `insightScope` ("ในทีมของคุณ") หรือคำนวณ critical/at-risk จากทั้งองค์กรแล้วกรองเฉพาะส่วนที่เกี่ยวกับทีม

### F3. [major] ปุ่ม action พา role ไปหน้า "คุณเข้าหน้านี้ไม่ได้"
- ที่: `src/lib/scoring.ts:1376, 1393, 1413, 1430` (`to:` ตายตัว), `src/pages/Insights.tsx:216`, `src/pages/TeamMatching.tsx:302`
- ขั้นตอน/ผลจริง:
  - Manager → Team Matching → `AI Marketing Campaign` → `Open a role for the missing skill` → `This page is open to HR only — your current role is Manager`
  - Manager → Insights → `See open roles` → `/recruit` (HR เท่านั้น)
  - CEO → Insights → `See open roles` (`/recruit`), `Build a Learning Path for a second person` และ `See the Learning Path` (`/learning`), `Redistribute through Team Matching` (`/team-matching`) CEO เปิดไม่ได้ทั้งหมด
- คาดหวัง: ไม่เสนอ action ที่ role ทำไม่ได้
- แก้: ตรวจ `canOpen(session, screen)` ก่อน render ปุ่ม และแสดงข้อความ "ส่งต่อให้ HR" แทน

### F4. [major] Learning Outcome แสดง 3.20 → 3.25 แต่บอกว่าขยับ 0.0
- ที่: `src/lib/scoring.ts:1115-1128` (`round1` และ `toFixed(1)`), `src/pages/Learning.tsx:267-283` (`toFixed(2)`), `src/pages/Tracking.tsx` ส่วน improvement (`outcome.delta.toFixed(2)`)
- Input: Nicha (emp-08) ทั้งสองรายการ `3.2→3.25` และ `3.25→3.3`
- คาดหวัง: delta 0.05
- จริง: `3.25 - 3.2 = 0.04999999999999982` → `round1` = 0 หน้า Learning เขียน `Moved only 0.0 levels` ใต้ `3.20 → 3.25` หน้า Tracking เขียน `3.20 → 3.25 ... No effect yet +0.00`
- ผลพ่วง: `round1` ปัดก่อนเทียบเกณฑ์ `calcLearningOutcome(2.0, 2.25)` ได้ `delta 0.3, lowOutcomeFlag false` ทั้งที่ spec §10.9 บอก `delta < 0.3` ต้อง flag (ข้อมูลปัจจุบันยังไม่มี record ที่โดน)
- แก้: `const delta = round2(after - before)` และใช้ `delta.toFixed(2)` ในข้อความ เพิ่ม test เคส 3.2→3.25 และ 2.0→2.25

### F5. [major] Promotion Readiness: ผลรวมที่แสดงไม่เท่าผลบวกขององค์ประกอบ
- ที่: `src/lib/scoring.ts:779` (`score = round2(sum / 100)`), `src/pages/EmployeeProfile.tsx` :327 (`total={readiness.score * 100}` ส่งเข้า `ScoreBreakdown` ที่แสดง 1 ตำแหน่ง)
- ขั้นตอน: HR → `/employees/emp-01` → `How this is worked out`
- คาดหวัง: 56.0 + 16.8 + 10.0 = 82.8
- จริง: แสดงผลรวม `83.0` เกิดกับ 45 จาก 50 คน (เช่น Mark 80.3 แสดง 80.0) ผิด §14.2 "explanation matches the actual breakdown" และการ์ด insight promotion ก็แสดงองค์ประกอบคู่กับ % ที่ปัดแล้ว
- แก้: ส่ง `total` เป็น `round1(ผลรวม earned)` หรือไม่ปัด score ก่อนแสดง ถ้าเปลี่ยนค่าที่ใช้ตัดสิน High Potential (ปัจจุบันเทียบค่าที่ปัดแล้ว 74.5 ขึ้นไปจึงนับเป็น 75) ให้ตัดสินใจเรื่องนี้ชัดเจน

### F6. [major] กฎ "ทีม 4 คนขึ้นไปต้องมี Developing Talent" ใช้ไม่ได้บางกรณี
- ที่: `src/lib/scoring.ts:560-590` (เช็ค `talent.type` ไม่เช็ค `qualified`; ถ้าคนคะแนนต่ำสุดเป็น sole cover ก็เลิกเลย ไม่ลองคนถัดไป)
- Input และผลจริง:
  - `proj-product-analytics` ขนาด 4 และ 5: ไม่มี Developing Talent เลย ไม่มี swap ไม่มีคำอธิบาย
  - `proj-customer-retention` ขนาด 4, 5, 6 และ `proj-product-analytics` ขนาด 6: "Developing Talent" ที่นับมีแต่คน `qualified: false` ซึ่ง UI ติดป้าย `Unclassified`
- คาดหวัง: spec §10.4 ข้อ 4 และข้อความบนจอ `team.sizeNote` "must include at least one Developing Talent"
- แก้: ใช้ `qualified && type === 'Developing Talent'` ทั้งเงื่อนไขและ pool; เลือก outgoing จากคนคะแนนต่ำสุดที่ไม่ load-bearing; ถ้าทำไม่ได้ให้เพิ่ม step อธิบาย

### F7. [major] Radar ตัด skill ที่เป้าหมายต้องการออก รวมถึง Primary Gap ของ Jenjira
- ที่: `src/pages/EmployeeProfile.tsx:99` (`sortedSkills.slice(0, 8)`)
- ขั้นตอน: เปิด `/employees/emp-01`
- คาดหวัง: hint บอก `The dashed line is what {role} requires` จึงต้องมีแกนครบทุก requirement
- จริง: ไม่มีแกน Leadership ซึ่งเป็น planted case §9.4 ข้อ 5 เกิดกับ Piya (coaching), Mark (leadership), Araya (leadership, project-management), Kitti (client-handling), Pimchanok (leadership) ด้วย ยืนยันจากข้อมูลที่ส่งเข้า chart (ไม่ได้ดูภาพ)
- แก้: รวม required skills ก่อน (level 0 ถ้าไม่มี) แล้วเติม skill สูงสุดจนครบ 8

### F8. [minor] ค่าใน localStorage ที่ผิดรูปทำให้จอขาวหรือหน้าพังถาวร
- ที่: `src/store/storage.ts:29`, `src/store/session.ts:34`, `learning.ts:46`, `decisions.ts:34`, `src/lib/i18n/locale.ts:24` (ไม่มี `version`/`merge` ตรวจค่า), `src/lib/i18n/index.ts:30`
- Input และผลจริง:
  - `hrada-locale = {"state":{"locale":"fr"},"version":0}` → `TypeError: Cannot read properties of undefined (reading 'nav.dashboard')` นอก ErrorBoundary จอขาว reload ไม่หาย
  - `hrada-learning = {"state":{"completed":null,"started":null},"version":0}` → `/learning` ขึ้น error boundary
  - `hrada-learning = {"state":{"completed":{"emp-01":5},...}}` → เช่นเดียวกัน
  - `hrada-decisions = {"state":{"decisions":null},"version":0}` → `/recruit` ขึ้น error boundary
  - JSON เสีย (`not json{`) ไม่พัง
- คาดหวัง: กลับไปค่า default
- ความรุนแรง minor เพราะต้องแก้ storage เองหรือเปลี่ยน schema ในอนาคต
- แก้: ใส่ `version` และ `merge` ที่ validate ชนิดค่าในทั้ง 4 store; `translate` fallback เป็น `DICTIONARIES[locale]?.[key]`

### F9. [minor] ผู้สมัครจาก resume หายเมื่อออกจากหน้า แต่การตัดสินของ HR ยังค้างใน storage
- ที่: `src/pages/Recruit.tsx:64` (`useState`), `src/store/decisions.ts`
- ขั้นตอน: HR → Recruit → `Try a sample resume` → กด `Schedule Interview` ที่ผู้สมัครใหม่ → ไปหน้าอื่นแล้วกลับมา
- คาดหวัง: ผู้สมัครและสถานะยังอยู่ (spec §2 "demos survive page refresh")
- จริง: การ์ดหาย (5 → 4 ใบ) ส่วน `{"cand-resume-...":"interview"}` กลายเป็นข้อมูลกำพร้า
- แก้: ย้าย `addedCandidates` เข้า persisted store

### F10. [minor] ข้อความภาษาไทยมีคำว่า "and" ภาษาอังกฤษ
- ที่: `src/lib/i18n/insights.ts:34` (`.join(' and ')`)
- ผลจริง: `ตำแหน่งเปิดรับ: Senior Data Analyst and โครงการ: AI Marketing Campaign ต้องการระดับ 4.0 ...`
- แก้: `new Intl.ListFormat(locale, { type: 'conjunction' })`

### F11. [minor] ข้อมูลที่ generate ไม่สอดคล้องกันในตัวเอง
- ที่: `src/data/generateEmployees.ts` (`DEPARTMENT_SHAPE`, `generateName`)
- ผลจริง: emp-39 `UX Researcher` และ emp-45 `UX Research Assistant` ไม่มี skill `ux-research`; emp-47, emp-49 `Finance Assistant` ไม่มี `financial-analysis`; ชื่อซ้ำ `Suradet Ph.` / `สุรเดช ผ.` สองคน; emp-30 ตำแหน่ง `Data Analyst` มี career goal เป็น `Data Analyst`
- แก้: เลือก core skills ตาม title, กันชื่อซ้ำ, กัน goal เท่าตำแหน่งปัจจุบัน (ระวังคง planted cases)

### F12. [minor] Internal Mobility เสนอตำแหน่งที่ต่ำกว่าปัจจุบัน
- ที่: `src/lib/scoring.ts:941-965`
- ผลจริง: Wichai `Sales Manager -> Senior Sales Executive 75%` นับเป็น mobility (ตัวกรอง "outgrown" ทำงานเฉพาะ `pctMet === 1`)
- แก้: ใส่ระดับ seniority ใน `RoleDefinition` แล้วกรองตำแหน่งระดับต่ำกว่าออก

### F13. [minor] CI ไม่รันบน pull request หรือ feature branch
- ที่: `.github/workflows/deploy.yml:3-7` (`push: [main]`, `workflow_dispatch`)
- ขั้นตอน: เปิด PR จาก `feat/redesign` จะไม่มี check; รู้ว่าพังหลัง merge
- ประกอบ: `permissions` (`pages: write`, `id-token: write`) ให้ทั้ง workflow รวม job `build`; action อ้างด้วย tag ไม่ pin SHA
- แก้: เพิ่ม `pull_request` (ข้าม job deploy), ย้ายสิทธิ์เขียนไปที่ job `deploy`

### F14. [minor] dependency
- `npm audit`: `react-router` (high), `vite`, `undici`, `source-map-js` (high), `@vitest/mocker` (moderate) มี `npm audit fix`
- ประเมินจากชื่อ advisory (ไม่ได้ทดสอบ exploit): ของ `react-router` เกี่ยวกับ SSR/turbo-stream ซึ่งแอปนี้ใช้ `HashRouter` ฝั่ง client เท่านั้น ที่เหลือเป็น dev tooling
- `date-fns` อยู่ใน `package.json:18` แต่ไม่มีไฟล์ใดใน `src` import
- แก้: `npm audit fix`, ลบ `date-fns` หรือบันทึกเหตุผล

### F15. [minor] ช่องว่างของ test (สาเหตุที่ข้อบกพร่องข้างต้นหลุด)
- `src/lib/permissions.ts` ไม่มี unit test; ไม่มี test เรียก `canViewSalary`/`canViewEmployee`; test ของ Manager มีกลุ่มเดียว (`src/test/screens.dom.test.tsx:95`)
- ไม่มี test ของ `src/store/*` (persist, ค่าเสีย, storage ถูก block)
- `src/lib/scoring.test.ts:256-259` ตรวจกฎ Developing Talent แค่โปรเจกต์เดียว และดูแค่ `type`
- `src/lib/scoring.test.ts:432-444` ตรวจแค่ `lowOutcomeFlag` ไม่ตรวจ delta/ข้อความ
- `:324-330` ใช้ `toBeCloseTo(expected, 2)` ไม่ตรวจว่าตัวเลขที่แสดงตรงกัน
- ไม่มีการวัด coverage
- แก้: ตารางสิทธิ์ §8 เป็น test, วนทุกโปรเจกต์ × ทุกขนาดทีม, test invariant "ผลรวมองค์ประกอบ = total ที่แสดง"

## ข้อสงสัย (ยังไม่ยืนยัน หรือเป็นเรื่องออกแบบ)

1. `safeStorage` probe ครั้งเดียวตอนโหลด ถ้า quota เต็มภายหลัง `setItem` น่าจะ throw ออกจาก action; ถ้าเต็มตั้งแต่ตอนโหลดจะ fallback เป็น memory แม้ค่าเดิมยังอ่านได้ (อ่านจากโค้ด ไม่ได้ทดสอบ)
2. หลายแท็บไม่ sync กัน แท็บหลังอาจเขียนทับ (ไม่ได้ทดสอบ)
3. `bandFor` (`src/data/skills.ts:64`) ค่าระหว่างช่วง เช่น 4.75 ได้ `Expert`, 3.05 ได้ `Proficient` ข้อมูลปัจจุบันยังไม่พบค่าที่โดนผลชัดเจน
4. `talent.unqualified` บอกว่า growth ต่ำกว่าเกณฑ์เสมอ แม้เหตุจริงอาจเป็น "ไม่มี gap"; ข้อมูลปัจจุบันไม่เกิด
5. `summariseTeam` นับคนไม่มี path เป็น completion 0%; ข้อมูลปัจจุบันไม่มีคนแบบนั้น
6. `learningHistory` กับ `skillHistory` ของ Thanakorn เดือนไม่ตรงกันนัก (คอร์สจบเม.ย. ที่ 2.7 แต่กราฟถึง 2.7 ในก.ค.)
7. "Skill Gap Reduction" ใน Tracking แสดง `passed x/y` ณ ปัจจุบัน ไม่ใช่การลดลงตามเวลา
8. `useAnalysis` ไม่ clear timer สลับ job เร็ว ๆ loader อาจจบก่อนเวลา
9. ข้อจำกัดโดยธรรมชาติ (ไม่นับเป็นบั๊ก): ข้อมูลเงินเดือน/performance ทั้งหมดอยู่ใน bundle และเปลี่ยน role ได้จาก `hrada-session` สิทธิ์เป็นการจำลอง UI ไม่ใช่ security boundary ควรบอกผู้ดูเดโมถ้าจะใช้ข้อมูลจริง
10. `index.html` ไม่มี CSP เป็น defense-in-depth ที่เพิ่มได้ผ่าน `<meta http-equiv>`

## สิ่งที่ตรวจแล้วผ่าน

- route guard: role ที่ไม่มีสิทธิ์ถูก redirect; salary แสดงเฉพาะ HR; ค้นหาใน `EmployeeList` อยู่ในขอบเขต role (ตัวเลือกคนใน Entry/RoleSwitcher แสดงทุกคนโดยตั้งใจ เพราะใช้แทน login)
- render ทุกคน × `/employees/:id`, `/tracking`, `/learning` × th/en: ไม่มี console error และไม่มีหน้าพัง
- planted cases ของผู้สมัคร (§9.6) ยังเป็นจริง; ผลรวม `activeWork` มี test คุม
- ไม่พบ `dangerouslySetInnerHTML`, `innerHTML`, `eval` หรือ request ไป origin ภายนอกใน `src`
- `HashRouter` + `base: '/Hrada_/'` ตรงกับชื่อ repo จึง refresh deep link บน Pages ได้

## ข้อจำกัดของการตรวจ

ตรวจด้วย jsdom และอ่านโค้ด ไม่ได้เปิด browser จริงหรือเว็บที่ deploy; `SkillConstellation.tsx`, `constellation.ts` และ `th.ts` ไม่ได้ตรวจละเอียด

### Modern Web Guidance

ดู guide `security` ประกอบข้อ client-side security ใช้เป็น checklist (sink อันตราย และ CSP ในข้อสงสัย 10) ไม่มีการแก้โค้ด; CLI แจ้งว่ามี SKILL.md ของ skill นี้เวอร์ชันใหม่กว่า
