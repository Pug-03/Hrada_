# รายงานตรวจโค้ด: สุขภาพโค้ด · ความพร้อมทำ chat assistant · ข้อเสนอ backend

ตรวจ `visual-a` (a8bf225) แบบอ่านอย่างเดียว การรันทั้งหมดทำในสำเนาที่ `reports/code/work`
หลักฐานอยู่ใน `reports/code/`

- `work/src/proof/*.test.ts(x)` คือ test ที่เขียนตามพฤติกรรมที่ถูกต้อง ดังนั้น **test ที่แดงคือบั๊กที่พิสูจน์แล้ว** ผลอยู่ใน `proof-output.txt` (แดง 14 จาก 20)
  ข้อ L6 และ L7 ไม่ใช่บั๊กของแอปวันนี้ แต่เป็นกับดักของ chat
- `measure.mjs` และ `measure.json` วัดใน Chrome จริง
- `mutate.py` และ `mutants.txt` แก้โค้ดทีละจุดแล้วดูว่า test เดิม 387 ข้อจับได้หรือไม่
- รันซ้ำ: `cd reports/code/work && npx vitest run src/proof/bugs-logic.test.ts src/proof/bugs-dom.test.tsx`

ป้ายกำกับ: **[วัด]** รันแล้วเห็นผล · **[อ่าน]** เห็นในโค้ดตรงๆ · **[อนุมาน]** ยังไม่ได้ทดสอบ

## 1. คะแนน

| หัวข้อ | คะแนน | เหตุผลหนึ่งบรรทัด |
|---|---|---|
| โครงสร้าง | 7 | scoring เป็นฟังก์ชันล้วน แยกภาษาออกชัด แต่ shell ถูกสร้างใหม่ทุกครั้งที่เปลี่ยนหน้า และ state ของหน้าไม่ตาม URL |
| ความถูกต้อง | 6 | คะแนนบวกตรงทุกคน แต่มี "เลื่อนตำแหน่ง" ที่เป็นการลดขั้น, coverage สองความหมายในหน้าเดียว และข้อมูลรั่วข้ามผู้ชมหลังกดเริ่มใหม่ |
| Permissions | 6 | หน้าจอกั้นถูกตามบทบาท แต่กฎซ่อนข้อมูลข้ามทีมฝังอยู่ใน JSX และข้อมูลทั้งหมดอยู่ใน browser |
| Tests | 6 | scoring หลักตรวจจริง แต่แก้พฤติกรรม 13 จุดหลุด 5 จุด ส่วนแก้หน้าตา 8 จุดทำ test แดงทั้ง 8 |
| ความเร็วโหลด | 8 | มือถือจำลอง (1.6 Mbps, RTT 150 ms, CPU ช้า 4 เท่า) LCP 1.7-2.0 วินาที |
| ความพร้อมทำ AI จริง | 4 | ฟังก์ชันคืนตัวเลขพร้อมเหตุผลอยู่แล้ว แต่ยังไม่มี endpoint, ชั้น tool, การกรองสิทธิ์ก่อนส่งโมเดล และลิงก์ตรงบางหน้า |

## 2. Findings เรียงตามความรุนแรง

### F1. กด "เริ่มใหม่" แล้วข้อมูลคนก่อนโผล่ให้คนถัดไป [วัด] · S
- ที่: `src/hooks/useAnalysis.ts:12` ไม่ยกเลิก timer และ `src/components/ResumeDropZone.tsx:42`
- หลักฐาน: ใน Chrome กดลอง resume แล้วกดเริ่มใหม่ทันที `hrada-resumes` มี 0 คนตอน reset และมี **1 คน** หลังจากนั้น 1.5 วินาที (`measure.json` D3)
- กระทบ: ผู้ชมบูธคนถัดไปเห็นผู้สมัครที่ตัวเองไม่ได้เพิ่ม
- แก้: เก็บ timer ใน ref แล้ว clear ตอน unmount และตอน run ซ้ำ **chat มีความเสี่ยงแบบเดียวกัน** คำตอบที่กำลัง stream ต้องถูก abort เมื่อ reset หรือเปลี่ยนบทบาท

### F2. Shell ทั้งชุดถูกทิ้งและสร้างใหม่ทุกครั้งที่เปลี่ยนหน้า [วัด] · S-M
- ที่: `src/App.tsx:28` ใส่ `key={location.pathname}` ที่ `<Routes>` ซึ่งครอบ `Layout`
- หลักฐาน: ติดเครื่องหมายที่ `<header>` แล้วเปลี่ยนหน้า เครื่องหมายหาย (D2) ใน `Layout.tsx` ต้องเก็บ `lastPath` ไว้นอก component เพราะเรื่องนี้
- กระทบ: chat panel ใน Layout จะปิดตัว เสียตำแหน่ง scroll และขาด stream ทันทีที่ผู้ใช้กดลิงก์ในคำตอบ และ page transition จะขยับ nav ไปด้วย
- แก้: ให้ `Layout` เป็น route แม่ที่ไม่มี key แล้วย้าย `AnimatePresence` กับ key ไปครอบเฉพาะ outlet และเก็บข้อความ chat ใน store **ทำข้อนี้ก่อนทุกอย่าง**

### F3. ลิงก์ไปคนอื่นหรือตำแหน่งอื่นในหน้าเดียวกันไม่ทำงาน [วัด] · S
- ที่: `Learning.tsx:45`, `Recruit.tsx:55`, `EmployeeList.tsx:24` อ่าน query แค่ตอน mount
- หลักฐาน: URL เป็น `#/learning?person=emp-05` แต่หน้ายังแสดง `emp-08` (D1) ส่วน `/recruit?job=` เป็นเหมือนกัน
- ยังไม่มีเลย: `/team-matching?project=&size=` (`TeamMatching.tsx:42`) และ `/tracking?person=` (`Tracking.tsx:48`)
- กระทบ: chat ที่บอกว่า "ดูที่หน้านี้" จะพาไปผิดคน ซึ่งแย่กว่าไม่มีลิงก์
- แก้: ให้ URL เป็นที่เก็บค่าเดียว อ่านจาก `useSearchParams` และเขียนกลับเมื่อผู้ใช้เลือก

### F4. บอกว่า "พร้อมเลื่อนตำแหน่ง" แต่เป็นการลงขั้น [วัด] · S
- `emp-26` Key Account **Manager** มีเป้าหมายเป็น Senior Sales Executive ได้ 79.7% จึงถูกนับเป็น High Potential และขึ้น insight พร้อมเลื่อนตำแหน่ง
- `emp-30` Data Analyst มีเป้าหมายเป็น Data Analyst คือตำแหน่งเดิมของตัวเอง
- ที่: `src/data/generateEmployees.ts:222`, `:239`, `:399` สุ่มเป้าหมายโดยไม่เทียบระดับ ตัวตรวจ `seniorityOf` (`scoring.ts:923`) ถูกใช้กับการย้ายงานแต่ไม่ใช้กับการเลื่อนตำแหน่ง
- กระทบ: กรรมการสาย HR เห็นแล้วเสียความเชื่อถือทันที และ chat จะพูดซ้ำอย่างมั่นใจ
- แก้: กรองเป้าหมายให้สูงกว่าตำแหน่งปัจจุบันตอนสร้างข้อมูล และเพิ่ม test คงจำนวนครั้งที่เรียก rng ไว้ ไม่เช่นนั้นข้อมูลคนถัดไปจะเปลี่ยนทั้งชุด

### F5. คำว่า coverage มีสองความหมายในหน้าเดียวกัน และ Manager เห็นสัญญาณเตือนเกินจริง [วัด] · M
- KPI นับทักษะที่มีคนถึงเกณฑ์ **2 คนขึ้นไป** (`scoring.ts:934`) ส่วนกราฟนับ **1 คน** (`scoring.ts:1019`) คำอธิบายใต้แต่ละอันบอกไว้ แต่ตัวเลขยังดูขัดกัน

| ทีม | KPI | กราฟ | ช่องว่างวิกฤต |
|---|---|---|---|
| Marketing | 29% | 43% | 8 จาก 14 |
| Sales | 29% | 29% | 10 จาก 14 |
| Data | **0%** | 21% | **11 จาก 14** |
| Product | 29% | 36% | 9 จาก 14 |
| Operations | 14% | 29% | 10 จาก 14 |

- สาเหตุ: เอาทีมเดียวไปเทียบกับความต้องการของทั้งบริษัท ทีม Data จึงโดนเตือนว่าไม่มีใครทำ Content ได้
- กระทบ: ถาม chat ในบทบาท Manager ว่า "ทีมฉันครอบคลุมกี่ %" จะได้คำตอบที่ขัดกับอีกกราฟบนหน้าเดียวกัน
- แก้: ใช้นิยามเดียวหรือคนละชื่อ และระบุใน tool ว่าเทียบกับความต้องการทั้งบริษัท ถ้าจะทำให้ถูกจริงต้องผูกความต้องการเข้ากับแผนก

### F6. กฎซ่อนข้อมูลข้ามทีมอยู่ใน JSX ไม่ได้อยู่ในชั้นข้อมูล [วัด] · S-M
- ที่: `TeamMatching.tsx:238`, `:245`, `:281`
- หลักฐาน: `selectTeam(PROJECTS[2])` ในมุม Sales Manager คืนทั้ง object ของคนทีมอื่น เช่น `emp-02` performance 4.6, workload 92 (L6) หน้าจอซ่อนถูก แต่ tool ที่ส่งผลลัพธ์ดิบจะเปิดเผยทันที
- ยังรั่วเล็กน้อยบนหน้าจอ: ป้าย Core Expert ของคนทีมอื่นแปลว่า performance ≥ 4.0 (`scoring.ts:678`) [อ่าน]
- แก้: ย้ายไปเป็นฟังก์ชันเดียวใน `permissions.ts` ให้หน้าจอและ chat ใช้ร่วมกัน

### F7. Tests ขวาง redesign แต่ไม่คุมสิทธิ์บางจุด [วัด] · S-M
- แก้พฤติกรรมแล้ว **ไม่มี test จับได้ 5 จาก 13**: `canViewSalary` เปิดให้ทุกบทบาท, CEO เปิด Tracking ได้, เกณฑ์ critical gap เปลี่ยนจาก > 1.0 เป็น ≥ 0.5, coverage รายแผนกคิดผิดทั้งฟังก์ชัน, ทำเสร็จแล้วไม่นับว่าเริ่ม
  ข้อเงินเดือนวันนี้ยังไม่เกิดผล เพราะหน้า Recruit เปิดได้เฉพาะ HR แต่ chat จะพึ่งฟังก์ชันนี้โดยตรง
- แก้หน้าตาแล้ว **แดง 8 จาก 8** เช่น มุมป้าย, ขนาดตัวอักษรที่ 7, ขอบ focus 3px เป็น 2px, แก้คำไทยหนึ่งคำ
- ควรทิ้งหรือเขียนใหม่ก่อน redesign:

| Test | ทำอะไร |
|---|---|
| `screens.dom.test.tsx:252` (class ของ Badge) | ลบ เพราะ `cn.test.ts` คุมสาเหตุแล้ว |
| `screens.dom.test.tsx:299` (ข้อความใน comment ของ scoring.ts) | ลบ |
| `design-rules.test.ts:68`, `:74`, `:89`, ขนาดขอบ focus | ลบ หรือเหลือแค่ตรวจว่ามี focus ring |
| `mono-numbers.dom.test.tsx` | ลบถ้าดีไซน์ใหม่ใช้ tabular figures ทั้งหน้า |
| `reduced-motion` และ `constellation.dom` ส่วนที่จับ `data-constellation-starfield` | เก็บเฉพาะ "ไม่มี animation เมื่อ reduce" |
| `screens.dom` และ `locale.dom` ที่พิมพ์คำไทยตรงๆ | เปลี่ยนเป็น `translate('th', key)` หรือหาด้วย role |

- ต้องเก็บ: `scoring.test.ts`, `audit-fixes.test.ts`, `manager-privacy`, `storage`, `guest`, `round2` (ส่วนพฤติกรรม), contrast ใน `theme.test.ts`

### F8. ปุ่มใน insight ไม่พาไปหาคนที่พูดถึง [วัด] · S
- `growth-emp-05` และ `growth-emp-14` ไป `/learning` เฉยๆ จึงเปิดคนแรกในรายการ (`scoring.ts:1478`) และ workload ไป `/team-matching` ที่ไม่รับคน (`:1461`)
- แก้: growth ไป `/learning?person=<id>`, workload ไป `/employees/<id>` (Manager กับ CEO เปิดได้)

### F9. Resume ใบที่สองเป็นคนเดิมหลังออกจากหน้าแล้วกลับมา [วัด] · S
- `Recruit.tsx:69` เก็บลำดับไว้ใน state ของหน้า แต่ผู้สมัครเก็บถาวร แก้: นับจากจำนวนที่เพิ่มแล้วของตำแหน่งนั้น

### F10. ค่าที่เก็บในเครื่องตรวจไม่ครบ [วัด] · S · ความรุนแรงต่ำ
- `resumes.ts:19` รับผู้สมัครที่ไม่มี `assessmentScore` แล้วคะแนนเป็น `NaN` · `decisions.ts:37` รับค่าตัดสินใจที่ไม่รู้จัก · session Manager ที่ไม่มีแผนกได้หน้า "Manager · null" 0 คน
- เกิดเมื่อมีคนแก้ storage หรือเปลี่ยนรูปข้อมูลข้ามเวอร์ชัน **ถ้า redesign เปลี่ยนรูป store ให้เพิ่ม `version` ของ persist**

### F11. เรื่องเล็ก
- เกณฑ์ workload 85 เขียนซ้ำ 6 จุดนอก data และ Team Matching ใช้ 90 (`scoring.ts:541`) คน 88% จึงเป็นความเสี่ยงหน้าหนึ่งแต่ไม่เตือนอีกหน้า · S
- `useSession() as unknown as Session` ซ้ำ 15 จุด แก้ด้วย hook เดียว · S
- โค้ดตาย: `candidatesForJob`, `textIn` และคำแปลที่ไม่พบการเรียก 17 key · S ไม่รีบ
- ชื่อซ้ำ "สุรเดช ผ." สองคน (`emp-23` Sales, `emp-47` Operations) ชื่ออังกฤษก็ซ้ำ chat ต้องถามกลับ

### เรื่องที่ตรวจแล้วไม่ใช่ปัญหา
- **หน้า import แบบ eager ไม่ต้องแก้** ลอง build แบบ lazy ทุกหน้า: JS ก้อนของแอปลดจากราว 87 KB เหลือ 65 KB (gzip) และหน้าแรกลดจาก 261 KB เหลือ 239 KB เพราะน้ำหนักจริงคือ React, Framer Motion และข้อมูลพนักงานที่ทุกหน้าใช้ แลกกับจอว่างระหว่าง transition ไม่คุ้ม Recharts (112 KB) แยกไว้แล้ว ให้ lazy เฉพาะ chat panel
- Greedy team ครอบคลุมทักษะได้เท่าคำตอบที่ดีที่สุดแบบไล่ทุกทีม สำหรับทีม 2 และ 3 คนทุกโครงการ
- ไม่มีใครอยู่ใกล้เส้น 75% จนปัดเลขแล้วขัดกัน และ history ตรงกับระดับปัจจุบันทุกคน

## 3. Refactor: ทำอะไร ไม่ทำอะไร (5 วันทำงาน)

| ทำ | ทำไม | แรง |
|---|---|---|
| Layout ไม่ remount (F2) | chat และ transition ต้องใช้ | 0.5 วัน |
| URL เป็นแหล่งค่าเดียว (F3) | ลิงก์จาก chat ต้องถูก | 0.5 วัน |
| `src/lib/assistant/tools.ts` ที่รับ session และกรองก่อนคืน (F6) | จุดบังคับสิทธิ์จุดเดียว | 1 วัน |
| จัดการ test ที่ผูกหน้าตา (F7) | redesign ไม่ต้องสู้กับ test | 0.5 วัน |
| แยกหน้าที่กำลังออกแบบใหม่อยู่แล้ว (Tracking เป็น Individual/Team, Recruit เป็น CandidateCard/MatchPanel) | ทำพร้อม redesign ไม่แยกเป็นงาน | รวมใน redesign |

**อย่าแตะ**
- `scoring.ts` 1,510 บรรทัด: ยาวแต่แบ่งหมวดชัดและมี test การแยกไฟล์ไม่ช่วยบูธ
- `SkillConstellation.tsx` 851 บรรทัด ปรับแค่สี
- i18n ที่เขียนเอง, zustand store 8 ตัว, HashRouter, การย้ายเป็น Next.js, lazy รายหน้า

## 4. ความพร้อมของ chat assistant

### ของดีที่มีอยู่
Scoring รับข้อมูลเข้าแล้วคืนตัวเลข ส่วนประกอบ และเหตุผลเป็น `Msg` ที่แปลได้สองภาษานอก React ผ่าน `translate` และ `renderMessage` (`src/lib/i18n/index.ts:27`, `:103`) ใช้ต่อได้เลย

### Tools ที่ต้องมี
ทุกตัวรับ `session` จาก store ไม่ใช่จากโมเดล และคืน `{data, link, scope}` โดย `link` สร้างจากโค้ด

| Tool | Input | ฟังก์ชันเดิม | คืน | Link | ใครใช้ได้ | ที่ขาด |
|---|---|---|---|---|---|---|
| `find_person` | `query` | filter ใน `EmployeeList.tsx:28` + `visibleEmployees` `permissions.ts:66` | id, ชื่อ, ตำแหน่ง, แผนก สูงสุด 5 | `/employees/:id` | ทุกคนตามขอบเขต | แยกเป็นฟังก์ชัน, รองรับชื่อซ้ำ |
| `get_person` | `employeeId` | `calcSkillGap` `scoring.ts:169`, `classifyTalent` `:670`, `calcPromotionReadiness` `:763`, `avgMonthlyGrowth` `:98` | ทักษะ, ช่องว่าง, ความพร้อม, workload | `/employees/:id` | `canViewEmployee` `permissions.ts:80` | ตัวรวมผล |
| `find_by_skill` | `skillId`, `minLevel` | `skillLevelOf` `:84` | รายชื่อและระดับ | `/employees` | ตามขอบเขต | **ฟังก์ชันใหม่** และ query `?skill=` |
| `workforce_summary` | ไม่มี | `calcWorkforceHealth` `:931`, `skillCoverageByDepartment` `:1013` | KPI 6 ตัวพร้อมนิยาม | `/dashboard` | HR, CEO, Manager (ทีม) | แก้ F5, ตัด object พนักงานออก |
| `list_insights` | `kind?` | `generateInsights` `:1412` + `renderInsight` `i18n/insights.ts:25` | ข้อความ, ที่มา, สูตร | `insight.to` ผ่าน `canOpenPath` | HR, CEO, Manager | แก้ F8 |
| `list_jobs` | `jobId?` | `JOBS` `data/jobs.ts:6` | ข้อกำหนด และช่วงเงินเดือนเฉพาะ HR | `/recruit?job=` | HR | ตัดเงินเดือนด้วย `canViewSalary` `permissions.ts:93` |
| `rank_candidates` | `jobId` | `rankCandidates` `:368` + `useResumes` + `useDecisions` | คะแนน, ส่วนประกอบ, critical gap, การตัดสินใจของผู้ชม | `/recruit?job=` | HR | ส่งรายชื่อที่เพิ่มเองเข้าไป, ติดป้ายว่าจำลอง |
| `propose_team` | `projectId`, `size` 2-6 | `selectTeam` `:495` | สมาชิก, เหตุผล, ทักษะที่ขาด | `/team-matching?project=&size=` | HR, Manager | **กรอง F6**, ลิงก์ F3 |
| `learning_plan` | `employeeId` | `generateLearningPath` `:1066`, `learningOutcomes` `:1166`, `calcSkillCompletionRate` `:1182` + `useLearning` | ขั้นตอน, ผลก่อนหลัง, ความคืบหน้า | `/learning?person=` | HR, Manager (ทีม), Employee (ตัวเอง) | ไม่มีเรื่องใหญ่ |
| `team_progress` | ไม่มี | `summariseTeam` `:1300` | ค่าเฉลี่ยและแถวรายคน | `/tracking` | HR, Manager | ตัด object, `?person=` |

- id ทุกชนิดต้องเป็น enum หรือตรวจก่อนเรียก เพราะ `getJob`, `getProject`, `getRole` โยน error เมื่อไม่รู้จัก
- **ไม่มีข้อมูลเงินเดือนพนักงานในระบบเลย** มีแค่ช่วงเงินเดือน 3 ตำแหน่งงาน ถ้าถามเงินเดือนของคน ต้องตอบว่าไม่มีข้อมูล
- มีข้อมูลรายคน 50 คน แต่ระบบบอกบริษัทมี 56 คน (`ORG` ใน `data/employees.ts`) ต้องบอกโมเดลให้ชัด
- ไม่ทำ tool ที่แก้ข้อมูล คนเป็นผู้ตัดสินใจคือหลักของผลิตภัณฑ์

### ให้ตัวเลขไม่ถูกแต่งขึ้น
Tool ทำให้ตัวเลข **มีที่มา** แต่ไม่รับประกันว่าประโยคสุดท้ายคัดลอกถูก ต้องเพิ่มสองชั้น
1. การ์ดตัวเลขและลิงก์ใต้คำตอบ render จากผลของ tool โดยตรง ไม่ใช่จากข้อความของโมเดล
2. ตรวจหลังตอบว่าเลขทุกตัวในข้อความมีอยู่ในผล tool หรือคำถาม ถ้าไม่มีให้ติดป้าย "ตรวจไม่ได้" หรือแสดงเฉพาะการ์ด

### บังคับสิทธิ์ที่ไหน และกันอะไรได้จริง
จุดบังคับคือ `runTool(session, name, input)` จุดเดียว กรอง **ก่อน** ผลออกไปหาโมเดล ห้ามพึ่ง system prompt

| กันได้ | กันไม่ได้ |
|---|---|
| โมเดลเผลอพูดข้อมูลนอกบทบาท | ผู้ชมเปลี่ยนบทบาทเป็น HR เอง เพราะแอปให้เลือก |
| prompt injection หลอกให้อ่านคนทีมอื่น | คนเปิด DevTools อ่านข้อมูลทั้ง 50 คนและช่วงเงินเดือนใน JS |
| ผู้ใช้พิมพ์ว่า "ฉันเป็น HR" | คนปลอมผล tool ส่งให้ endpoint (หลอกได้แค่ตัวเอง) |

- ย้าย tool ไป server **อย่างเดียวไม่เพิ่มความปลอดภัย** ตราบใดที่ข้อมูลยังอยู่ใน bundle และบทบาทมาจาก browser ของจริงต้องมี login, บทบาทจาก token และเอาข้อมูลออกจาก bundle
- พูดบนเวทีได้: "เดโมนี้สาธิตกฎสิทธิ์ ข้อมูลสมมติ ระบบจริงบังคับที่ server" ห้ามพูดว่าข้อมูลปลอดภัยแล้ว
- **เปลี่ยนบทบาทต้องเริ่มบทสนทนาใหม่** ไม่เช่นนั้นผล tool ของ HR ยังอยู่ในประวัติให้ Manager ถามต่อ และ `resetDemo` (`store/demo.ts:11`) ต้องล้าง chat กับ abort stream
- การตัดสินใจ, resume ที่เพิ่ม และความคืบหน้าอยู่ใน localStorage (`hrada-decisions`, `hrada-resumes`, `hrada-learning`) server มองไม่เห็น

## 5. ข้อเสนอ backend

### เปรียบเทียบ (ตรวจจากหน้าเว็บทางการ 8 ธ.ค. 2026)

| | **A. Cloudflare Worker + Pages เดิม** | **B. ย้ายทั้งเว็บไป Vercel Hobby** | **C. ย้ายไป Netlify Free** |
|---|---|---|---|
| เวลาตั้ง [อนุมาน] | 0.5-1 วัน เว็บเดิมไม่ขยับ | 0.5-1 วัน ต้องแก้ `base: '/Hrada_/'`, URL และ QR | ใกล้เคียง B |
| Free tier | 100,000 req/วัน, CPU 10 ms/ครั้ง, 50 subrequests [1][2] | 1M invocations, 4 CPU-ชม., 100 GB/เดือน [5] | 300 credits; compute 10 ต่อ GB-ชม., production deploy ครั้งละ 15 [9] |
| Streaming | ได้ ไม่จำกัดเวลาขณะผู้ใช้ยังต่ออยู่ [1] | ได้ สูงสุด 300 วินาที [6] | ได้ สูงสุด 20 MB, sync 60 วินาที [10] |
| Secret | Worker secret (จำกัด 64 ตัว ตัวละ 5 KB) [1] | environment variable | environment variable (ไม่ได้ตรวจหน้าเอกสาร) |
| Rate limit | binding ช่วง 10 หรือ 60 วินาที นับแยกตาม location และไม่แม่น [3] ตัวนับแม่นใช้ Durable Object ซึ่งมีใน Free [4] | WAF 1 กฎต่อโปรเจกต์ ช่วง 10 วินาที-10 นาที นับแยกตาม region [7] | ไม่ได้ตรวจ |
| เพดานเงิน | Durable Object นับต่อวัน + เพดานใน Claude Console | ไม่มีที่นับในตัว ต้องต่อ storage เพิ่ม | เหมือน B |
| ข้อห้าม | ไม่พบในหน้าที่อ่าน | Hobby ใช้ได้เฉพาะ "personal or non-commercial use" [8] การ pitch ธุรกิจเสี่ยงตีความ | โควตา deploy หมดเร็ว (300/15 = 20 ครั้ง) |

GitHub Pages ก็ห้ามใช้เป็น hosting ฟรีเพื่อทำธุรกิจออนไลน์ [11] เดโมพออยู่ได้ แต่หลังงานต้องย้าย

### แนะนำ A: Cloudflare Worker หนึ่ง endpoint และ tool ทำงานใน browser

```
Browser: ผู้ใช้ถาม -> POST /chat (ประวัติ + locale)
Worker : ตรวจ origin, ขนาด, rate, งบ -> เติม model + system + tools ที่ล็อกไว้ -> Claude API -> ส่ง stream กลับ
Browser: เจอ tool_use -> runTool(session, ...) ด้วย scoring เดิม -> ส่ง tool_result -> วนไม่เกิน 4 รอบ
```

ทำไม tool อยู่ใน browser
- เห็น resume, การตัดสินใจ และความคืบหน้าใน localStorage โดยไม่ต้องส่งทั้งชุดขึ้น server
- โค้ดเดียวกับหน้าจอ ตัวเลขใน chat กับบนจอจึงตรงกัน
- โหมดเน็ตล่มใช้ tool เดิมได้
- Worker ฟรีมี CPU 10 ms ส่วน `calcWorkforceHealth` ครั้งแรกใช้ 6.2 ms บนเครื่องนี้ (`cost.txt`) เฉียดเกินไป
- ย้ายไป server หลังงานเมื่อมี login และฐานข้อมูล โดยย้าย `tools.ts` ทั้งไฟล์ได้เพราะเป็นฟังก์ชันล้วน

รายละเอียดที่ต้องถูก
- **model, system, tools ต้องอยู่ใน Worker** ถ้ารับจาก browser จะกลายเป็น Claude ฟรีให้คนทั้งอินเทอร์เน็ต
- ใช้ `claude-opus-5-5` effort `low` แล้ววัดเวลาตอบภาษาไทยจริง ถ้าช้าค่อยให้เจ้าของเลือก `claude-sonnet-5-5` หรือ `claude-haiku-5-5`
- Opus 5.5 ปิด thinking ไม่ได้ และบังคับเรียก tool ด้วย `tool_choice` `any` หรือ `tool` ไม่ได้ (ได้ 400) ใช้ `auto` กับ `strict: true`
- ส่ง content block กลับครบทุกอันรวม thinking และห้ามแก้ประวัติ, system หรือรายการ tool กลางบทสนทนา
- จัดการ `stop_reason` `refusal` และ `max_tokens` และเปิด `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`)
- ใช้ Messages API ไม่ใช้ Managed Agents เพราะ tool อยู่ใน browser และไม่ต้องการ container
- **ความเสี่ยงเฉพาะไทย [อนุมาน]:** Claude API รองรับไทยและสิงคโปร์ แต่ไม่มีฮ่องกงในรายชื่อ [12] ถ้า Cloudflare รัน Worker ที่ฮ่องกง คำขออาจถูกปฏิเสธ ตั้ง `placement.region` เช่น `aws:ap-southeast-1` [13] (หน้าเอกสารไม่ระบุว่า Free ใช้ได้) และทดสอบจากเน็ตไทยหลายค่ายตั้งแต่วันแรก ถ้าไม่ผ่านใช้ B ที่เลือก region ได้

### ค่าใช้จ่าย
ราคาต่อ 1M tokens (input / output / cache read) [14]: Opus 5.5 $4 / $20 / $0.20 · Sonnet 5.5 $2 / $10 / $0.10 · Haiku 5.5 $0.10 / $0.50 / $0.01 (prompt ไม่เกิน 100K)
ประมาณ [อนุมาน ยังไม่ได้เรียก API]: สองรอบต่อคำถาม, prefix ราว 3K ที่ cache แล้ว, input ใหม่รวมราว 3K, output รวม thinking ราว 800 ได้ **ราว $0.03 ต่อคำถามบน Opus 5.5** หรือ $15 ต่อ 500 คำถาม
API ไม่มี free tier ซื้อ credit ขั้นต่ำ $5 [14]

### เพดานเงิน 4 ชั้น
1. Workspace แยกสำหรับงานนี้ ตั้ง spend limit เช่น $30 [15] เมื่อถึงเพดานได้ HTTP 400 ให้ UI สลับเป็นโหมดสำรอง
2. Durable Object นับจำนวนคำขอและ token ต่อวัน ถึงเพดานแล้วปิด
3. `max_tokens` ราว 2,000 (รวม thinking ต้องทดสอบว่าไม่ตัดคำตอบ), คำถามไม่เกิน 500 ตัวอักษร, ประวัติไม่เกิน 10 คำถาม, tool ไม่เกิน 4 รอบ, body ไม่เกิน 100 KB
4. ไม่เปิดเติมเงินอัตโนมัติ (ไม่ได้ตรวจหน้าตั้งค่าจริง)

### เมื่อเน็ตล่มที่บูธ
- คำถามตัวอย่าง 5-6 ข้อเรียก tool ตรงๆ แล้วแสดงผลด้วย template ไม่ผ่านโมเดล ตัวเลขเป็นของจริง
- หมดเวลา 8 วินาทีก่อน token แรก หรือได้ 4xx/5xx ให้สลับเองและบอกว่า **"คำตอบสำเร็จรูปจากข้อมูลในเครื่อง ไม่ได้ใช้ AI"** ห้ามทำให้ดูเหมือน AI ตอบ
- Pages ก็ต้องใช้เน็ตตอนโหลดครั้งแรก และยังไม่มี service worker ให้เตรียม `vite preview` บน MacBook กับ hotspot สำรอง และมีวิดีโอสำหรับเวที

### Prompt injection
- วันนี้ไฟล์ resume ไม่ถูกอ่านเลย ผู้สมัครที่เพิ่มมาจากตัวอย่างคงที่ (`ResumeDropZone.tsx:40`) ช่องที่ผู้ชมพิมพ์เองคือชื่อเล่น (30 ตัว, `session.ts:38`) **อย่าส่งชื่อเล่นเข้าโมเดล** และ localStorage ก็แก้เองได้
- ถ้าเพิ่มการอ่าน resume จริง: ใส่ข้อความเฉพาะใน `tool_result` แบบ JSON พร้อมระบุที่มา ไม่ใส่ใน system หรือข้อความผู้ใช้ และบอกใน system ว่าเป็นข้อมูลไม่ใช่คำสั่ง [16]
- กันด้วยโครงสร้าง: tool อ่านอย่างเดียว, สิทธิ์มาจาก session, ลิงก์สร้างจากโค้ดผ่าน `canOpenPath`, แสดงเป็นข้อความธรรมดา ไม่ render HTML, รูป หรือลิงก์ภายนอกจากโมเดล
- คะแนน match มาจากสูตร คำสั่งใน resume จึงเปลี่ยนคะแนนไม่ได้ ตราบใดที่ไม่ให้โมเดลประเมินระดับทักษะ ถ้าให้ประเมิน ต้องให้คนยืนยันก่อน

### การใช้ endpoint ผิดทาง
- CORS ล็อก origin ช่วยแค่ browser ไม่กัน `curl` ต้องมี rate limit ต่อ IP **และ** ต่อ session id เพราะทั้งงานอาจใช้ IP เดียว เช่น IP 60 ครั้ง/นาที, session 10 ครั้ง/นาที
- Worker รับเฉพาะรูป message ที่กำหนด ปฏิเสธ `model`, `system`, `tools`, รูปภาพ และไฟล์
- มีสวิตช์ปิดเป็นตัวแปรใน Worker เพิ่ม Turnstile เฉพาะเมื่อเจอการใช้ผิดจริง

### เก็บ log อะไร
- เก็บ: เวลา, session id สุ่ม, locale, บทบาท, ชื่อ tool, จำนวนรอบ, token จาก `usage`, เวลาถึง token แรก, `stop_reason`, รหัส error, `request_id`
- ไม่เก็บ: ข้อความคำถาม, ผล tool, ชื่อเล่น, IP เต็ม ถ้าจะเก็บคำถามไว้ปรับปรุงต้องบอกผู้ชมบนจอและลบหลังงาน

## 6. รายการสั้นที่สุดเพื่อไป 8-9

1. Layout ไม่ remount และ URL เป็นแหล่งค่าเดียว (F2, F3) · 1 วัน
2. แก้ F1, F4, F5, F8, F9 พร้อมย้าย proof tests เข้า suite · 1 วัน
3. `tools.ts` ที่กรองตาม session พร้อม test ตาราง 4 บทบาท × 10 tool (F6, F7) · 1 วัน
4. Worker, stream, เพดานเงิน, โหมดสำรอง และทดสอบจากเน็ตไทย · 1-1.5 วัน
5. ชุดคำถามทดสอบ 30 ข้อ ไทยและอังกฤษ รวมข้อที่ต้องปฏิเสธ · 0.5 วัน

รวมราว 4.5-5 วัน **ไม่รวมงาน redesign** ถ้าคนเดียวทำทั้งสองอย่าง ให้ลดเหลือ 5 tool แรกที่ใช้บนเวที: `find_person`, `get_person`, `list_insights`, `rank_candidates`, `propose_team`

## 7. ของดีที่ต้องรอดจาก redesign
- Scoring เป็นฟังก์ชันล้วน คืนส่วนประกอบและเหตุผล และผลลัพธ์ทุกหน้ามาจากที่เดียวกัน
- แยก `critical gap` ออกจากคะแนน และไม่มีการปฏิเสธคนอัตโนมัติ
- สิทธิ์กั้นที่ route และหน้า not-authorized บอกเหตุผล
- ErrorBoundary ต่อหน้า, storage ที่ล้มแล้วยังใช้งานได้, การตรวจค่าที่อ่านกลับ
- คำแปลครบสองภาษาด้วย type และ Recharts แยกก้อน
- ป้ายบอกว่าข้อมูลจำลอง

## 8. สิ่งที่ไม่ได้ทดสอบ
- ไม่ได้เรียก Claude API และไม่ได้ deploy Worker: ความหน่วง, คุณภาพภาษาไทย, ค่าใช้จ่ายจริง, ปัญหาฮ่องกง
- Free plan ใช้ rate limit binding และ placement hint ได้หรือไม่ เอกสารไม่ระบุ
- LCP ของแบบ lazy วัดไม่ได้ (Chrome ไม่รายงาน paint ในรอบนั้น) ใช้ได้เฉพาะขนาดไฟล์
- Safari, iPad และมือถือจริง · accessibility และหน้าตา (อยู่ในขอบเขตคนอื่น) · commit `redesign`

## แหล่งอ้างอิง
1. https://developers.cloudflare.com/workers/platform/limits/
2. https://developers.cloudflare.com/workers/platform/pricing/
3. https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ และ GA: https://developers.cloudflare.com/changelog/post/2025-09-19-ratelimit-workers-ga/
4. https://developers.cloudflare.com/durable-objects/platform/pricing/
5. https://vercel.com/docs/plans/hobby
6. https://vercel.com/docs/functions/limitations
7. https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting
8. https://vercel.com/legal/terms (ข้อ 4)
9. https://www.netlify.com/pricing/
10. https://docs.netlify.com/build/functions/configuration
11. https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
12. https://www.anthropic.com/supported-countries
13. https://developers.cloudflare.com/workers/configuration/placement/
14. https://platform.claude.com/docs/en/about-claude/pricing
15. https://platform.claude.com/docs/en/api/rate-limits
16. https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks

ข้อเท็จจริงเรื่องพฤติกรรมของโมเดลมาจาก claude-api skill
