# words-type-color: ภาษา ตัวอักษร สี และการเข้าถึง

ตรวจ visual-a (a8bf225) ที่ http://localhost:4281/Hrada_/ เทียบกับ redesign เฉพาะเรื่องสีและฟอนต์ ไม่ได้อ่าน docs/audit
หลักฐานและสคริปต์อยู่ใน /private/tmp/claude-501/-Users-nathaporn-Documents-Code-Hrada/783b2881-df23-4555-beaa-efc6c777cac7/scratchpad/reports/words-type-color/
(ชื่อไฟล์ในรายงานนี้อ้างจากโฟลเดอร์นั้น ส่วน path โค้ดอ้างจาก visual-a/)

## 1. คะแนน

| หัวข้อ | คะแนน | เหตุผล |
|---|---|---|
| ภาษาไทยเข้าใจง่าย | 6 | เมนูและไกด์ดี แต่พาดหัวแรก ป้ายตัวเลข และเหตุผลของระบบยังเป็นภาษาแปล และป้ายบางตัวไม่ตรงกับสูตร |
| ภาษาอังกฤษเข้าใจง่าย | 5 | ประโยคอธิบายดี แต่ป้ายแทบทั้งหมดเป็นศัพท์ HR เช่น At-Risk Skills, Time to Competency |
| ตัวอักษร | 7 | Anuphan อ่านได้ ตัวเลขกว้างเท่ากัน แต่ขนาดเล็กสามขั้นห่างกันขั้นละ 1px และชื่อคน/คำถูกตัดกลาง |
| สี | 5 | ข้อความหลักผ่านเกือบหมด แต่กรอบโฟกัสหายบนพื้นแบรนด์ (1.10:1) และสีแผนกแยกไม่ออกเมื่อตาบอดสี |
| การเข้าถึง | 5 | โครงสร้างดี (axe สะอาด 38 จาก 56 หน้าจอ) แต่คนใช้คีย์บอร์ดอ่านแผงเหตุผลไม่จบ และโฟกัสหลุดหลายจุด |

ไม่ได้ใช้ screen reader จริงเลย ผลด้านนี้มาจาก axe-core, DOM และการกดคีย์บอร์ดจริงผ่าน CDP

## 2. ปัญหา เรียงจากร้ายแรง

**1. แผง "ทำไมได้คะแนนนี้" เลื่อนด้วยคีย์บอร์ดไม่ได้ (วัดแล้ว, WCAG 2.1.1) ขนาด S**
/recruit 1440x800: เนื้อหา 1036px ในกรอบ 702px กด Tab และลูกศรลง 12 รอบ แผงอยู่ที่ scrollTop 0 แต่หน้าด้านหลังเลื่อนจาก 0 ไป 480 ดู panel-short.png
ต้นเหตุคือ focus trap ใน src/components/ui/SlidePanel.tsx ที่วนแค่ปุ่มปิด จุดแข็ง ทักษะที่ขาด และข้อความกำกับจึงอ่านไม่ได้
แก้: ใช้ `<dialog>` + showModal() ให้ตัวเนื้อหามี tabindex=0 พร้อมชื่อ และล็อกการเลื่อนของหน้าหลัง

**2. ปุ่ม "สร้างแผนพัฒนาให้คนสำรอง" พาไปแผนของทักษะอื่นทั้ง 8 จาก 8 ข้อ (วัดแล้ว) ขนาด M**
ตัวอย่าง: ข้อ SQL พาไปแผนของวราภรณ์ ซึ่งเป็นแผน AI Tools ข้อ Digital Marketing พาไปแผน Data Analysis ดู facts.mjs
generateLearningPath ใช้ทักษะที่ขาดของตำแหน่งเป้าหมาย ไม่ใช่ทักษะที่พึ่งคนเดียว กรรมการที่กดต่อจะเห็นทันที
แก้ทางเร็ว: เปลี่ยนป้ายตามตาราง แก้จริง: ส่ง skill ไปกับลิงก์ แล้วสร้างแผนของทักษะนั้น

**3. กรอบโฟกัสมองไม่เห็นบนแถบข้างและหน้าแรก ธีมสว่าง (วัดแล้ว, 2.4.7/1.4.11) ขนาด S**
sky บน brand = 1.10:1 (ธีมมืด 6.16 ผ่าน) ดู focus-sidebar-light.png, focus-entry-light.png กระทบเมนูทั้งหมดและปุ่มทดลองใช้
แก้: พื้น brand ใช้ outline ขาว และห้ามใช้ค่า sky กับพื้นเข้ม ปัญหานี้จะตามมากับ navy ถ้าไม่แยก token

**4. ป้ายบอกสิ่งที่โค้ดไม่ได้คำนวณ (ตรวจจาก scoring.ts) ขนาด S**
- "ความเข้ากับทีม" คือ ทักษะ 50 + เวลาว่าง 20 + ผลงาน 15 + ประวัติ 15 ไม่ได้วัดความเข้ากัน
- "ความพอใจของหัวหน้า" คือ ผลงาน/5 ไม่มีการถามใคร
- "ทักษะที่ขาดลดลง" แสดงจำนวนข้อที่ผ่าน "การเปลี่ยนตำแหน่ง" แสดงจำนวนปี
- "โตเร็วกว่าค่าเฉลี่ยขององค์กร" โค้ดเทียบกับ 0.15 (ค่าเฉลี่ยจริง 0.072 ข้อความจึงบังเอิญจริงในข้อมูลชุดนี้)
- "นัดสัมภาษณ์แล้ว" แค่บันทึกในเครื่อง "เปิดรับตำแหน่ง…" แค่ลิงก์ไปหน้าหาคนใหม่
- "งานที่ต้องใช้" นับรวมทักษะเสริมของตำแหน่งด้วย (Leadership, Market Research มาจากทักษะเสริมเท่านั้น) ควรใช้คำว่า "งานต้องการ"

**5. อ้าง AI ในที่ที่ยังไม่มี AI (อ่านโค้ด) ขนาด S**
หัวเรื่องฮาร์ดโค้ด "AI Recruit" (Recruit.tsx:100), "AI Team Matching" (TeamMatching.tsx:66), "AI Workforce Insights" (Insights.tsx:80), title และ description ใน index.html, useDocumentTitle.ts และ "เวอร์ชันจริงเชื่อมกับระบบ AI อ่าน resume จริง"
ขัดกับหน้าแรกที่บอกว่ายังไม่ได้เรียกใช้โมเดล AI เกณฑ์ Use of AI 15 คะแนนทำให้กรรมการถามเรื่องนี้แน่
แก้: ตัดบรรทัด feature ภาษาอังกฤษทิ้งทั้ง 7 หน้า ให้คำว่า AI อยู่เฉพาะแชตที่เรียกโมเดลจริง

**6. โฟกัสหลุดไปที่ body หลังทำงานเสร็จ (วัดแล้ว) ขนาด S-M**
หลังตัดสินใจผู้สมัคร, หลังลองเรซูเม่ตัวอย่าง, ปิดเมนูบทบาทด้วย Escape, เลือกบทบาทใหม่บน route เดิม, ปิดกล่อง "เริ่มใหม่" ด้วย Escape, จบไกด์, กดเพิ่มทีมจนปุ่มถูกปิด
เมนูบทบาทและ alertdialog ยังเปิดค้างเมื่อ Tab ออกไปแล้ว
แก้: คืนโฟกัสที่ปุ่มเปิด, หลังตัดสินใจย้ายไปปุ่มยกเลิก, ใช้ aria-disabled แทน disabled ที่ขนาดทีม, ใช้ popover/dialog ของเบราว์เซอร์

**7. แถบล่างบนมือถือบังปุ่มที่โฟกัส (วัดแล้ว, 2.4.11) ขนาด S**
390x844: /recruit, /insights, /learning มีปุ่มถูกบังทั้งปุ่ม เช่น "นัดสัมภาษณ์" อยู่ที่ y=800 หลัง BottomNav
แก้: html { scroll-padding-block: 5rem 6rem } แล้วทดสอบซ้ำพร้อมการ์ดไกด์

**8. สีแผนกแยกไม่ออกเมื่อตาบอดสี และวงแหวนงานล้นจาง (วัดแล้ว) ขนาด S**
ระยะสีต่ำสุด (OKLab x100): สว่าง protan 3.4 Data/Product, tritan 2.0 Marketing/Sales มืด protan 2.5 คู่เตือน/วิกฤต ธีมสว่าง deutan เหลือ 0.9
จุดใช้ opacity 0.45 ทำให้จุดจางสุดเหลือราว 1.9-2.2:1 วงแหวนภาระงาน 1.72:1 และคำอธิบายใช้คำว่า "วงสีส้ม"
แก้: ชุดสีใหม่ข้อ 5, opacity จุดไม่ต่ำกว่า 0.8, วงแหวนทึบ 2px, เขียนชื่อแผนกข้างกลุ่มจุด

**9. กราฟและแผนที่ทักษะใช้ไม่ได้ถ้ามองไม่เห็น (วัดแล้วจาก DOM) ขนาด M**
กราฟเป็น role=application ไม่มีชื่อ มี tab stop ไม่มีตารางสำรอง แกนเดือนเป็น 03-08 และหน้าติดตามผลรายบุคคลไม่มีคำอธิบายเส้นเลย
แผนที่มี 50 จุดจาก 71 tab stops ชื่อจุดมีแค่ชื่อกับตำแหน่ง ไม่บอกแผนก ภาระงาน หรือทักษะร่วม (Dashboard 1440)
แก้: ให้แผนที่เป็น tab stop เดียวแล้วใช้ลูกศร, เพิ่มปุ่ม "ดูเป็นรายการ", ใส่ข้อสรุปหนึ่งประโยคและตารางจริงให้ทุกกราฟ

**10. จุดข้อความที่ contrast ไม่ถึง 4.5:1 ธีมสว่าง (วัดแล้ว) ขนาด S**
ป้ายวิกฤตบนการ์ดแดงใน /insights 4.22, ป้าย "พึ่งคนเดียว" หน้าแรก 4.34, ชื่อรองในโปรไฟล์ haze/70 3.24, placeholder 3.43 (มืด 4.40), รายการงานในกล่องเตือน warn/80 3.64
ขอบช่องค้นหา 2.21, กรอบโฟกัสช่องกรอก 2.53, ขอบกล่องวางไฟล์ 1.38
แก้: เลิกใช้ alpha กับข้อความและขอบ ใช้ token ทึบ *-soft และ line-strong

**11. ศัพท์อังกฤษฮาร์ดโค้ดในหน้าไทย (เห็นบนจอ) ขนาด M**
Practicing/Proficient, On Track/Blocked/Wrapping Up, Manager Review, Course/Mentorship, Full-time, Workload ในแผนที่, Certifications, Portfolio, ชื่อแผนก ดูตารางข้อ 3.4

**12. อื่นๆ ขนาด S**
- ตัวอักษรในวงกลมของ "เจนจิรา" แสดงแค่สระ "เ" เพราะ slice(0,1) (EmployeeProfile.tsx, EmployeeList.tsx) ใช้ name.match(/[ก-ฮA-Za-z]/)?.[0]
- ตัวเลือกตำแหน่ง/โปรเจกต์ และสลับรายบุคคล/ทั้งทีม ไม่มี aria-pressed สถานะมีแต่สี (4.1.2)
- LevelBar ใส่ aria-label บน div ไม่มี role ได้ผล axe serious ในหน้า learning ใช้ role=img หรือซ่อนเพราะมีตัวเลขอยู่แล้ว
- `<a><button>` ซ้อนกันใน not-authorized และ team-matching หน้าละ 2 จุด ทำให้มีจุดกดซ้อน
- 320px: โปรไฟล์ล้นแนวนอน 42px จัดทีมล้น 37px (1.4.10) เพิ่มระยะตัวอักษรตาม 1.4.12 แล้วล้น 118/106px
- toast สร้าง role=status พร้อมข้อความและหายใน 3.7 วินาที ควรมีกล่อง live ค้างไว้ก่อน (ผลต่อ screen reader เป็นการคาด)
- จุดในแผนที่กระพริบตลอด ไม่มีปุ่มหยุด นอกจากตั้ง reduced motion ในเครื่อง (2.2.2, อ่านโค้ด)
- ข้อมูลขัดกัน: หลักฐานของสุชาดาเขียนว่า "ทั้งบริษัท 126 คน" แต่แถบข้างบอก 56 (src/data/employees.ts:424)
- "งานล้นมือ" ใช้สามเกณฑ์: >85% (แผนที่), >85% และผลงาน >=4.0 (เรื่องที่ควรรู้), >90% (จัดทีม) ควรใช้ 85% แล้วแยกเงื่อนไขผลงานในคำอธิบาย
- อังกฤษขึ้น "1 items", "1 months" ใช้ Intl.PluralRules
- key ที่ไม่ถูกใช้ 10 ตัว เช่น dashboard.liveBadge, app.tagline ลบได้

## 3. ภาษา

### 3.1 คำกลาง ใช้คำเดียวทั้งแอปและในแชต AI

| แนวคิด | ไทย | English | สิ่งที่โค้ดคำนวณ |
|---|---|---|---|
| skill level | ระดับทักษะ (0-5) | Skill level (0-5) | ค่าในข้อมูล ทศนิยม 1 ตำแหน่ง |
| skill gap | ทักษะที่ยังขาด | Missing skills | max(0, ต้องการ - มี) |
| critical gap ของบริษัท | ยังไม่มีใครทำได้ถึงระดับ | Nobody at this level | งานต้องการ และคนถึงระดับ 0 คน |
| critical gap ของผู้สมัคร | ทักษะที่ต้องมียังขาดอยู่มาก | Far below a required skill | ขาดเกิน 1.0 ระดับ |
| พึ่งคนเดียว | พึ่งคนเดียว | Relies on one person | คนถึงระดับ 4.0 พอดี 1 คน |
| workload | ภาระงาน / งานล้นมือ | Workload / Overloaded | % ในข้อมูล |
| readiness | ความพร้อมเลื่อนตำแหน่ง | Promotion readiness | ทักษะ 70 + ผลงาน 20 + เวลา 10 |
| match score | คะแนนความเหมาะกับงาน | Job match | 50+15+15+10+10 เต็ม 100 |
| team fit | ความเหมาะกับโปรเจกต์ | Project fit | 50+20+15+15 เต็ม 100 |
| Core Expert | ผู้เชี่ยวชาญ | Specialist | ทักษะ >=4.3 มีหลักฐาน >=2 และผลงาน >=4.0 |
| Bridge Member | ตัวเชื่อมทีม | Connector | ระดับ >=3.2 ใน 3 ด้านขึ้นไป หรือโปรเจกต์ข้ามแผนก >=2 |
| Developing Talent | กำลังเติบโต | Growing fast | ยังมีทักษะที่ขาด และเพิ่ม >=0.15 ต่อเดือน |

คำที่ต้องรวมให้เหลือคำเดียว: โครงการ (11 ครั้ง)/โปรเจค (6) -> โปรเจกต์, องค์กร -> บริษัท, แบบทดสอบ/แบบประเมิน/Assessment -> แบบทดสอบ, resume/Resume/CV -> เรซูเม่, เงินเดือน/ค่าตอบแทน/Salary Range -> เงินเดือน, ผ่านเกณฑ์/ถึงเกณฑ์ -> ถึงระดับที่ต้องการ
คำไทยเรื่องเหล่านี้เป็นการตัดสินของผู้ตรวจ ยังไม่ได้ทดสอบกับคนอ่านจริง

### 3.2 ตารางแทนข้อความไทย 127 key
ตรวจด้วยสคริปต์แล้วว่า key มีจริงและตัวแปร {…} ครบทุกข้อ key ที่ไม่อยู่ในตารางให้คงความหมายเดิม แต่แทนคำตามข้อ 3.1

| key | ข้อความปัจจุบัน | ข้อความที่เสนอ | เหตุผล |
|---|---|---|---|
| `app.principle` | HRADA วิเคราะห์ เสนอแนะ และอธิบายเหตุผล — คนเป็นผู้ตัดสินใจเสมอ | HRADA ช่วยวิเคราะห์ แนะนำ และบอกเหตุผล ส่วนคนเป็นผู้ตัดสินใจ | ขีดยาวแบบแปล และตัดบรรทัดเป็น "ตัดสิน/ใจเสมอ" |
| `term.matchScore` | คะแนนความเหมาะสม (Match Score) | คะแนนความเหมาะกับงาน (เต็ม 100) | ซ้ำสองภาษา และไม่บอกคะแนนเต็ม สูตรรวม 50+15+15+10+10 |
| `term.teamFit` | ความเข้ากับทีม | ความเหมาะกับโปรเจกต์ | ผิดความหมาย: calcTeamFit วัดทักษะ เวลาว่าง ผลงาน ประวัติ ไม่ได้วัดว่าเข้ากับคนในทีมไหม |
| `term.levelScale` | ความหมายของแต่ละระดับ | แต่ละระดับหมายถึงอะไร | นามธรรม |
| `term.mobility` | ย้ายตำแหน่งภายใน | ตำแหน่งอื่นที่ทักษะตรง | "ย้ายตำแหน่งภายใน" ฟังเหมือนย้ายแล้ว สูตรคือทักษะผ่าน 70% ขึ้นไป |
| `talent.type.Core Expert` | ผู้เชี่ยวชาญ (Core Expert) | ผู้เชี่ยวชาญ | ตัดวงเล็บอังกฤษ |
| `talent.type.Bridge Member` | ตัวเชื่อมทีม (Bridge Member) | ตัวเชื่อมทีม | ตัดวงเล็บอังกฤษ |
| `talent.type.Developing Talent` | กำลังเติบโต (Developing Talent) | กำลังเติบโต | ตัดวงเล็บอังกฤษ |
| `score.preferred` | ทักษะที่มีจะดี | ทักษะเสริม | "ทักษะที่มีจะดี" อ่านสะดุด ใช้คู่กับ "ทักษะที่ต้องมี" |
| `score.projects` | โปรเจคที่เกี่ยวข้อง | โปรเจกต์ที่ตรงกับงาน | สะกดให้ตรงกันทั้งแอป |
| `score.skill` | ทักษะที่ช่วยโปรเจค | ทักษะที่ตรงกับโปรเจกต์ | "ทักษะที่ช่วยโปรเจค" กำกวม |
| `score.history` | ประวัติโปรเจค | โปรเจกต์ที่เคยทำ | สะกด |
| `score.availability` | เวลาว่าง | เวลาที่ยังรับงานได้ | "เวลาว่าง" ฟังเหมือนนอกเวลางาน สูตรคือ 100 ลบภาระงาน |
| `dashboard.summary` | เรื่องที่ควรทำก่อน และสุขภาพกำลังคนในภาพเดียว | เรื่องที่ควรทำก่อน และภาพรวมของคนในบริษัท | "สุขภาพกำลังคน" แปลจาก Workforce Health อ่านเหมือนเรื่องสุขภาพ |
| `dashboard.kpi.critical.explainTeam` | ทักษะที่งานของบริษัทต้องใช้ แต่ในทีมของคุณยังไม่มีใครถึงระดับนั้น | ทักษะที่งานต้องการ แต่ในทีมของคุณยังไม่มีใครทำได้ถึงระดับนั้น | ประธานหาย |
| `profile.summary.gapInBest` | เก่งที่สุดด้าน {best} แต่ {role} ต้องการระดับที่สูงกว่านี้ · พร้อมเลื่อนตำแหน่ง {percent}% | เก่งที่สุดด้าน {best} แต่ตำแหน่ง {role} ต้องการสูงกว่านี้อีก · พร้อมเลื่อนตำแหน่ง {percent}% | สั้นลง บอกว่า role คือตำแหน่ง |
| `profile.summary.gap` | เก่งที่สุดด้าน {best} · สำหรับ {role} ยังต้องพัฒนา {gap} · พร้อมเลื่อนตำแหน่ง {percent}% | เก่งที่สุดด้าน {best} · ถ้าจะเป็น {role} ต้องพัฒนา {gap} เพิ่ม · พร้อมเลื่อนตำแหน่ง {percent}% | "สำหรับ X ยังต้องพัฒนา Y" แปลตรง |
| `profile.summary.ready` | เก่งที่สุดด้าน {best} · ผ่านเกณฑ์ทักษะของ {role} ครบแล้ว · พร้อมเลื่อนตำแหน่ง {percent}% | เก่งที่สุดด้าน {best} · ทักษะครบสำหรับตำแหน่ง {role} · พร้อมเลื่อนตำแหน่ง {percent}% | "ผ่านเกณฑ์ทักษะ" เป็นภาษาราชการ |
| `nav.dashboard` | ภาพรวมกำลังคน | ภาพรวมบริษัท | "กำลังคน" เป็นศัพท์ HR |
| `common.scopeOrg` | ขอบเขตข้อมูล: ทั้งองค์กร | แสดงข้อมูลทั้งบริษัท | "ขอบเขตข้อมูล" เป็นภาษาระบบ |
| `common.scopeTeam` | ขอบเขตข้อมูล: ทีม {department} เท่านั้น | แสดงเฉพาะทีม {department} | เช่นกัน |
| `role.hr` | HR / HR Manager | ฝ่ายบุคคล (HR) | "HR / HR Manager" อ่านซ้ำ |
| `role.ceo` | CEO / Business Owner | เจ้าของกิจการหรือผู้บริหาร | อังกฤษล้วนในหน้าไทย |
| `entry.honest` | นี่คือต้นแบบ ข้อมูลทั้งหมดเป็นข้อมูลสมมติ ตัวเลขคำนวณด้วยสูตรที่เปิดดูได้ ยังไม่ได้เรียกใช้โมเดล AI | นี่คือต้นแบบ ข้อมูลทั้งหมดสมมติขึ้น ตัวเลขทุกตัวมาจากสูตรที่กดดูได้ และยังไม่ได้ใช้โมเดล AI | แก้ทันทีที่แชต AI ใช้จริง เพราะประโยคท้ายจะไม่จริง |
| `entry.org.note` | HR เห็นทุกอย่างรวมถึงการรับสมัครและ Salary Range · CEO เห็นภาพรวมกำลังคนแต่ไม่เห็นข้อมูลผู้สมัครและค่าตอบแทน | HR เห็นทุกอย่าง รวมถึงผู้สมัครและช่วงเงินเดือน · CEO เห็นภาพรวมของคนในบริษัท แต่ไม่เห็นผู้สมัครและเงินเดือน | "Salary Range", "ค่าตอบแทน", "ช่วงเงินเดือน" ใช้ปนกันสามคำ |
| `guide.4.title` | จัดทีมให้ครบ ไม่ใช่เอาคนคะแนนสูงสุด | จัดทีมให้ทักษะครบ ไม่ใช่เลือกแค่คนคะแนนสูง | "เอาคน" ห้วน |
| `guide.4.body` | ระบบเลือกคนที่เติมทักษะที่ยังขาดก่อน และบอกว่าทีมยังขาดอะไร | ระบบเลือกคนที่มีทักษะซึ่งทีมยังขาดก่อน แล้วบอกว่ายังขาดอะไรอีก | "เติมทักษะ" ซ้อนกัน |
| `dashboard.kpi.coverage` | ทักษะที่มีคนทำได้ 2 คนขึ้นไป | ทักษะที่มีคนทำแทนกันได้ | บอกความหมายว่าทำไมต้อง 2 คน |
| `dashboard.kpi.coverage.explain` | สัดส่วนทักษะที่งานเปิดรับและโครงการต้องการ แล้วมีคนถึงเกณฑ์อย่างน้อย 2 คน ({covered} จาก {total} ทักษะ) | จาก {total} ทักษะที่ตำแหน่งเปิดรับและโปรเจกต์ต้องการ มี {covered} ทักษะที่มีคนทำได้ถึงระดับตั้งแต่ 2 คนขึ้นไป | ประโยคซ้อน อ่านรอบเดียวไม่เข้าใจ (ตัวเลขเดิม) |
| `dashboard.kpi.critical` | งานต้องใช้แต่ไม่มีใครถึง | ทักษะที่ยังไม่มีใครทำได้ถึงระดับ | "งานต้องใช้แต่ไม่มีใครถึง" ประโยคขาด ถึงอะไร |
| `dashboard.kpi.critical.explain` | ทักษะที่มีงานรออยู่จริง แต่ไม่มีใครในองค์กรทำได้ถึงระดับที่งานนั้นต้องการ | มีตำแหน่งเปิดรับหรือโปรเจกต์ที่ต้องการทักษะนี้ แต่ทั้งบริษัทยังไม่มีใครทำได้ถึงระดับที่ต้องการ | ชัดว่า "งาน" คืออะไร |
| `dashboard.kpi.highPotential.explain` | คนที่มีความพร้อมเลื่อนตำแหน่งตั้งแต่ 75% ขึ้นไป | คนที่ได้คะแนนความพร้อม 75% ขึ้นไป | สั้นลง |
| `dashboard.kpi.atRisk.explain` | ทักษะที่มีคนเดียวในองค์กรทำได้ถึงระดับ {bar} ถ้าคนนั้นไม่อยู่จะไม่มีคนแทน | มีคนเดียวในบริษัทที่ทำได้ถึงระดับ {bar} ถ้าคนนั้นไม่อยู่ จะยังไม่มีคนแทนที่เก่งเท่ากัน | "จะไม่มีคนแทน" เกินจริง ข้อมูลมีคนรองถึง 3.8 |
| `dashboard.kpi.mobility` | ผ่านเกณฑ์ตำแหน่งอื่น | คนที่ทักษะตรงกับตำแหน่งอื่น | "ผ่านเกณฑ์" เกินจริง สูตรคือตรง 70% ขึ้นไป |
| `dashboard.kpi.mobility.explain` | สัดส่วนคนที่ผ่านเกณฑ์อย่างน้อย 70% ของอีกตำแหน่งหนึ่งในองค์กรอยู่แล้ว | สัดส่วนคนที่มีทักษะตรงอย่างน้อย 70% ของตำแหน่งอื่นในบริษัท | กระชับ |
| `dashboard.constellation.hint` | คนหนึ่งคน = จุดหนึ่งจุด · มีทักษะร่วมกันตั้งแต่ 3.0 จึงมีเส้นเชื่อม · กดที่จุดเพื่อเปิดโปรไฟล์ | หนึ่งจุดคือหนึ่งคน · เส้นเชื่อมคือคนที่ทำทักษะเดียวกันได้ระดับ 3.0 ขึ้นไป · กดจุดเพื่อดูโปรไฟล์ | เครื่องหมาย = และลำดับคำแบบสูตร |
| `dashboard.coverage.hint` | สัดส่วนทักษะที่งานต้องการ ซึ่งแผนกนั้นมีคนถึงระดับอย่างน้อย 1 คน | จากทักษะทั้งหมดที่งานต้องการ แผนกนี้มีคนทำได้ถึงระดับกี่เปอร์เซ็นต์ (นับเมื่อมีอย่างน้อย 1 คน) | ประโยคซ้อน |
| `constellation.legend` | เส้นเชื่อม = มีทักษะร่วมกันตั้งแต่ระดับ {level} · ขนาดจุด = ระดับทักษะรวม · วงสีส้ม = ภาระงาน เกิน {threshold} | เส้น: ทำทักษะเดียวกันได้ระดับ {level} ขึ้นไป · จุดใหญ่: ทักษะรวมสูง · วงแหวนรอบจุด: ภาระงานเกิน {threshold} | "วงสีส้ม" พึ่งสีอย่างเดียว |
| `employees.hint.self` | คุณเห็นเฉพาะโปรไฟล์ของตัวเอง ตามสิทธิ์ของบทบาท Employee | คุณเห็นได้เฉพาะโปรไฟล์ของตัวเอง | "ตามสิทธิ์ของบทบาท Employee" |
| `employees.unclassified` | ยังไม่เข้าเกณฑ์การจัดกลุ่ม | ยังไม่จัดกลุ่ม | 31 จาก 50 คนเห็นข้อความนี้ ฟังเหมือนสอบตก |
| `profile.skills.noEvidence` | ระดับนี้ยังไม่มีหลักฐานบันทึกไว้ — ระดับต่ำกว่า 3.0 ไม่บังคับให้มีหลักฐาน แต่การไม่มีหลักฐานเองก็เป็นข้อมูลที่ควรรู้ | ระดับนี้ยังไม่มีหลักฐาน (ระบบบังคับให้มีหลักฐานตั้งแต่ระดับ 3.0) | สองประโยคซ้อน ขีดยาว |
| `scale.name` | ชื่อระดับ | ชื่อระดับ | ปุ่มในหน้าโปรไฟล์ใช้ key นี้เป็นป้าย ให้ปุ่มใช้ term.levelScale แทน (EmployeeProfile.tsx) และเก็บ key นี้ไว้เป็นหัวตาราง |
| `profile.readiness.caveat` | ตัวเลขนี้เป็นข้อมูลประกอบการตัดสินใจ ไม่ใช่การอนุมัติเลื่อนตำแหน่ง — การตัดสินใจยังเป็นของหัวหน้าและ HR | ตัวเลขนี้ช่วยประกอบการตัดสินใจ หัวหน้าและ HR เป็นผู้ตัดสินว่าจะเลื่อนตำแหน่งหรือไม่ | ยาวและเป็นทางการ |
| `profile.growth.hint` | ระดับทักษะหลัก 3 ตัว ย้อนหลัง 6 เดือน (มี.ค.–ส.ค. 2026) | 3 ทักษะหลัก ย้อนหลัง 6 เดือน (มี.ค.–ส.ค. 2026) | "ทักษะ 3 ตัว" |
| `band.None` | ไม่มีประสบการณ์กับทักษะนี้ | ไม่มีประสบการณ์กับทักษะนี้ | คงเดิม แต่เพิ่มชื่อไทยของระดับ (ดูตารางคำกลาง) |
| `recruit.hint` | จัดอันดับผู้สมัครจาก Match Score พร้อมคำอธิบายทุกคะแนน — ระบบไม่ตัดใครออกเอง | เรียงผู้สมัครตามคะแนนความเหมาะกับงาน กดดูเหตุผลได้ทุกคะแนน และระบบไม่ตัดใครออกเอง | Match Score ในประโยคไทย |
| `recruit.candidateMeta` | {education} · ประสบการณ์ {years} ปี · Assessment {score}/100 | {education} · ประสบการณ์ {years} ปี · แบบทดสอบ {score}/100 | Assessment / แบบทดสอบ / แบบประเมิน ใช้ปนกัน |
| `recruit.dropzone.title` | เพิ่มผู้สมัครจาก Resume | เพิ่มผู้สมัครจากเรซูเม่ | สะกดปน resume/Resume/CV |
| `recruit.dropzone.label` | ลากไฟล์ resume/CV มาวางที่นี่ หรือกดเพื่อเลือกไฟล์ | ลากไฟล์เรซูเม่มาวาง หรือกดเพื่อเลือกไฟล์ | เช่นกัน |
| `recruit.dropzone.sample` | ลองใช้ resume ตัวอย่าง | ลองด้วยเรซูเม่ตัวอย่าง | เช่นกัน |
| `recruit.dropzone.disclaimer` | จำลองการทำงาน — เวอร์ชันจริงเชื่อมกับระบบ AI อ่าน resume จริง | จำลองให้ดู ระบบไม่ได้เปิดอ่านไฟล์ ผลที่เห็นเตรียมไว้ล่วงหน้า | "เวอร์ชันจริงเชื่อมกับระบบ AI" อ้างสิ่งที่ยังไม่มี |
| `recruit.dropzone.analysing` | กำลังวิเคราะห์ resume | กำลังแสดงผลตัวอย่าง | ไม่มีการวิเคราะห์ไฟล์จริง |
| `recruit.panel.extractedFrom` | ดึงข้อมูลจาก resume | ข้อความตัวอย่างในเรซูเม่ | "ดึงข้อมูลจาก" ขัดกับป้ายจำลองที่อยู่บรรทัดบน |
| `recruit.criticalWarning` | ยังขาดทักษะสำคัญเกิน {threshold} ระดับ: {gaps} ข้อนี้แยกจากคะแนนโดยตั้งใจ เพราะคะแนนเฉลี่ยกลบเรื่องนี้ได้ | ทักษะที่ต้องมียังต่ำกว่าที่ต้องการเกิน {threshold} ระดับ: {gaps} คะแนนรวมสูงอาจทำให้มองข้ามเรื่องนี้ได้ | "กลบเรื่องนี้", "แยกโดยตั้งใจ" พูดกับทีมพัฒนา |
| `recruit.criticalGapItem` | {skill} {current} จากที่ต้องการ {required} | {skill} มี {current} ต้องการ {required} | อ่านเป็นคู่ได้ทันที |
| `recruit.decision.interview` | นัดสัมภาษณ์ | เลือกไปสัมภาษณ์ | ปุ่มไม่ได้นัดจริง แค่บันทึก |
| `recruit.decision.interview.done` | นัดสัมภาษณ์แล้ว | บันทึกว่าเลือกไปสัมภาษณ์แล้ว | "นัดสัมภาษณ์แล้ว" ไม่จริง ไม่มีการส่งนัด |
| `recruit.panel.criticalGap` | ขาดทักษะสำคัญ | ทักษะที่ต้องมียังขาดอยู่มาก | แยกจาก "ยังไม่มีใครทำได้ถึงระดับ" ซึ่งเป็นคนละสูตร |
| `recruit.panel.noStrengths` | ยังไม่มีทักษะที่ต้องมีข้อใดถึงเกณฑ์ | ยังไม่มีทักษะที่ต้องมีข้อไหนถึงระดับที่ต้องการ | "ถึงเกณฑ์" ซ้อน |
| `recruit.panel.projects` | โครงการ | โปรเจกต์ | สะกด |
| `team.hint` | จัดทีมโดยเลือกคนที่ปิดทักษะที่ยังขาดได้มากที่สุดก่อน ไม่ได้เรียงจากคะแนนสูงสุด | เลือกคนที่มีทักษะซึ่งทีมยังขาดก่อน ไม่ได้เรียงจากคะแนนสูงสุด | "ปิดทักษะ" แปลจาก close the gap |
| `team.covered` | มีคนรับผิดชอบ | มีคนทำได้แล้ว | "มีคนรับผิดชอบ" ผิดความหมาย ยังไม่มีการมอบหมายงาน |
| `team.analysing` | กำลังวิเคราะห์ข้อมูลทักษะของพนักงาน {count} คน เทียบกับ {skills} ทักษะที่ต้องมี | กำลังเทียบทักษะของพนักงาน {count} คน กับ {skills} ทักษะที่โปรเจกต์ต้องมี | "วิเคราะห์ข้อมูลทักษะ" |
| `team.workloadRisk` | งานล้นมือ — {name} รับงานอยู่ {workload}% แล้ว | งานล้นมือ: {name} รับงานอยู่แล้ว {workload}% | ขีดยาว |
| `team.gapsTitle` | ทีมนี้ยังปิดไม่ครบ | ทีมนี้ยังขาดบางทักษะ | "ยังปิดไม่ครบ" ไม่มีใครพูด |
| `team.gapItem` | {skill}: คนที่เก่งที่สุดในทีมอยู่ที่ {current} โครงการต้องการ {required} | {skill}: คนที่เก่งที่สุดในทีมอยู่ระดับ {current} แต่โปรเจกต์ต้องการ {required} | สะกด ขาดคำเชื่อม |
| `team.openRole` | เปิดรับตำแหน่งสำหรับทักษะที่ขาด | ดูตำแหน่งที่เปิดรับ | ปุ่มพาไป /recruit เฉยๆ ไม่ได้เปิดรับตำแหน่ง |
| `team.complete` | คนที่มีอยู่ครอบคลุมครบทุกทักษะที่ต้องมีแล้ว ไม่ต้องเปิดรับเพิ่ม | ทีมนี้มีทักษะที่ต้องมีครบแล้ว | "ไม่ต้องเปิดรับเพิ่ม" เป็นข้อสรุปเกินข้อมูล |
| `team.panel.talent` | การจัดกลุ่มบุคลากร | กลุ่มของคนนี้ | "การจัดกลุ่มบุคลากร" |
| `team.panel.caveat` | รายชื่อนี้เป็นข้อเสนอ ไม่ใช่การมอบหมายงาน — หัวหน้าโครงการเป็นผู้ตัดสินใจว่าจะจัดทีมแบบใด | รายชื่อนี้เป็นข้อเสนอ หัวหน้าโปรเจกต์เป็นผู้ตัดสินใจจัดทีม | ยาว |
| `learning.completionRate` | อัตราทำแผนพัฒนาเสร็จ | ทำแผนพัฒนาไปแล้ว | "อัตราทำแผนพัฒนาเสร็จ" |
| `learning.gapTitle` | ทักษะที่ยังขาด ทั้งหมด | ทักษะที่ยังขาดทั้งหมด | เว้นวรรคเกิน |
| `learning.currentSkills` | ทักษะตอนนี้ | จำนวนทักษะที่มี | ตัวเลขในการ์ดคือจำนวนทักษะ ไม่ใช่ระดับ |
| `learning.markStarted` | ทำเครื่องหมายว่าเริ่มแล้ว | เริ่มทำแล้ว | "ทำเครื่องหมายว่า" แปลจาก Mark as |
| `learning.unmarkStarted` | ยกเลิกว่าเริ่มแล้ว | ยังไม่ได้เริ่ม | เช่นกัน |
| `tracking.impactHint` | ตัวชี้วัดผลของการพัฒนา ตามชุด KPI ของ HRADA | ทำตามแผนไปแค่ไหน และเก่งขึ้นเท่าไร | "ตัวชี้วัด…ชุด KPI" |
| `tracking.completionNote` | ทำเสร็จ {completed} จาก {assigned} ขั้นใน แผนพัฒนา | ทำเสร็จ {completed} จาก {assigned} ขั้นในแผนพัฒนา | เว้นวรรคเกิน |
| `tracking.engagement` | การลงมือตามแผนพัฒนา | เริ่มทำตามแผนแล้ว | "การลงมือตามแผนพัฒนา" |
| `tracking.timeToCompetency` | เวลาที่ใช้จนทำได้ | ใช้เวลากี่เดือนจึงทำได้ถึงระดับ | "จนทำได้" กำกวม |
| `tracking.notMeasurableNote` | ยังไม่มีทักษะไหนที่ประวัติ 6 เดือนวิ่งข้ามเกณฑ์ของตำแหน่งเป้าหมาย จึงยังไม่มีระยะเวลาให้วัด | ใน 6 เดือนที่ผ่านมา ยังไม่มีทักษะไหนขยับขึ้นถึงระดับที่ตำแหน่งเป้าหมายต้องการ | "ประวัติวิ่งข้ามเกณฑ์" |
| `tracking.managerSatisfaction` | ความพอใจของหัวหน้า | คะแนนผลงาน คิดเป็น % | ผิดความหมาย: ตัวเลขคือ ผลงาน/5 ไม่มีการถามความพอใจ |
| `manager.satisfaction.basis` | ใช้ผลงาน {performance}/5.0 และบันทึกประเมินจากหัวหน้า {reviews} รายการ เป็นตัวแทน ไม่ใช่แบบสำรวจความพอใจ | มาจากคะแนนผลงาน {performance}/5.0 มีบันทึกจากหัวหน้า {reviews} รายการ | จำนวนบันทึกไม่อยู่ในสูตร score |
| `tracking.improvement` | ผลที่ดีขึ้นหลังเรียน | ระดับทักษะหลังเรียน | สูตรวัดระดับทักษะ ไม่ใช่ผลงาน |
| `tracking.kpiTotal` | KPI / ผลงานรวม | คะแนนผลงาน | "KPI / ผลงานรวม" |
| `tracking.gapReduction` | ทักษะที่ขาดลดลง | ทักษะที่ผ่านแล้ว | ผิดความหมาย: แสดง ผ่าน x/y ไม่ได้วัดการลดลง |
| `tracking.roleChanges` | การเปลี่ยนตำแหน่ง | อายุงานในตำแหน่ง | แสดงจำนวนปี ไม่ใช่การเปลี่ยนตำแหน่ง |
| `tracking.roleTenure` | อยู่ตำแหน่งปัจจุบัน {years} ปี จากประสบการณ์รวม {total} ปี | {years} ปีในตำแหน่งนี้ ประสบการณ์รวม {total} ปี | สั้นลง |
| `tracking.avgReadiness` | ความพร้อมเลื่อนตำแหน่ง เฉลี่ย | ความพร้อมเลื่อนตำแหน่งเฉลี่ย | เว้นวรรคเกิน |
| `tracking.avgCompletion` | อัตราทำแผนพัฒนาเสร็จ เฉลี่ย | ทำแผนพัฒนาไปแล้วเฉลี่ย | "อัตรา" |
| `tracking.mobilityRate` | สัดส่วนคนที่ผ่านเกณฑ์ตำแหน่งอื่น | คนที่ทักษะตรงกับตำแหน่งอื่น | ให้ตรงกับหน้าภาพรวม |
| `tracking.mobilityNote` | {count} คนผ่านเกณฑ์ 70% ของอีกตำแหน่ง | {count} คนมีทักษะตรงอย่างน้อย 70% ของอีกตำแหน่ง | "ผ่านเกณฑ์ 70%" |
| `tracking.col.lowOutcome` | การเรียนที่ยังไม่เห็นผล | เรียนแล้วระดับแทบไม่ขยับ | "การเรียนที่ยังไม่เห็นผล" |
| `tracking.col.growth` | เติบโต/เดือน | ระดับที่เพิ่มต่อเดือน | "เติบโต/เดือน" |
| `insights.group.critical.hint` | มีงานที่รับปากไว้แล้ว แต่ไม่มีใครทำได้ถึงระดับที่ต้องการ | มีงานรออยู่ แต่ยังไม่มีใครทำได้ถึงระดับที่ต้องการ | "รับปาก" ไม่ใช่สิ่งที่ข้อมูลบอก |
| `insights.group.atRiskUrgent.hint` | มีตำแหน่งที่เปิดรับหรือโปรเจคที่ต้องใช้ทักษะนี้ และมีคนถึงระดับที่งานต้องการไม่เกินหนึ่งคน | มีงานที่ต้องการทักษะนี้ และมีคนทำได้ถึงระดับไม่เกิน 1 คน | ยาวและซ้อน |
| `insights.group.atRisk.note` | เรียงจากคนสำรองที่อ่อนที่สุดก่อน — ข้อบนสุดคือทักษะที่คนถัดไปห่างจากเจ้าของทักษะมากที่สุด | เรียงจากทักษะที่คนรองลงมายังมีระดับต่ำที่สุด | ผิดเล็กน้อย: โค้ดเรียงตามระดับของคนรอง ไม่ใช่ระยะห่าง |
| `insights.group.workload.hint` | ภาระงาน เกิน 85% และเป็นคนที่ผลงานสูง — กลุ่มที่เสี่ยงจะหมดไฟที่สุด | ภาระงานเกิน 85% และผลงานตั้งแต่ 4.0 ขึ้นไป | "เสี่ยงหมดไฟที่สุด" ไม่มีข้อมูลรองรับ |
| `insight.critical.title` | ไม่มีใครทำ {skill} ได้ถึงระดับที่งานที่รับปากไว้ต้องการ | ยังไม่มีใครทำ {skill} ได้ถึงระดับที่งานต้องการ | พาดหัวแรกที่กรรมการเห็น ปัจจุบันมี "ที่" ซ้อน 3 ชั้น |
| `insight.critical.computed` | {sources} ต้องการถึงระดับ {level} แต่ในองค์กร {headcount} คน ไม่มีใครถึงเกณฑ์นี้ | {sources} · ต้องมีคนถึงระดับ {level} แต่พนักงาน {headcount} คนยังไม่มีใครถึง | อ่านลื่นขึ้น |
| `insight.critical.formula` | ทักษะวิกฤต (Critical Skill Gap) = ทักษะที่มีงานเปิดรับหรือโครงการต้องการ และมีคนถึงเกณฑ์ 0 คน | นับเมื่อมีตำแหน่งเปิดรับหรือโปรเจกต์ต้องการทักษะนี้ และมีคนทำได้ถึงระดับ 0 คน | ตัดวงเล็บ Critical Skill Gap |
| `insight.atRisk.title` | {skill} มีคนเดียวที่ถึงระดับ {bar} | มีคนเดียวที่ทำ {skill} ได้ถึงระดับ {bar} | "SQL มีคนเดียวที่ถึง" ประธานผิด |
| `insight.atRisk.computed` | {owner} อยู่ที่ {level} คนถัดไปคือ {second} ที่ {secondLevel} | {owner} อยู่ระดับ {level} คนรองลงมาคือ {second} ระดับ {secondLevel} | "อยู่ที่ … ที่ …" |
| `insight.atRisk.formula` | ทักษะที่พึ่งคนเดียว (At-Risk Skill) = ทักษะที่มีคนถึงระดับ {bar} เพียง 1 คน ถือว่าด่วนเมื่อมีงานต้องใช้ และมีคนถึงระดับที่งานต้องการไม่เกิน 1 คน | นับเมื่อมีคนถึงระดับ {bar} เพียง 1 คน และถือว่าด่วนเมื่อมีงานต้องการ โดยมีคนถึงระดับของงานไม่เกิน 1 คน | ตัดวงเล็บ At-Risk Skill |
| `insight.atRisk.action` | สร้างแผนพัฒนาให้คนสำรอง | ดูแผนพัฒนาของคนรองลงมา | ปุ่มเดิมสัญญาแผนของทักษะนี้ แต่ 8 จาก 8 ข้อพาไปแผนของทักษะอื่น |
| `insight.workload.action` | กระจายงานผ่านหน้าจัดทีม | ไปหน้าจัดทีม | หน้านั้นไม่มีฟังก์ชันกระจายงาน |
| `insight.growth.title` | {employee} กำลังโตเร็วกว่าค่าเฉลี่ยขององค์กร | {employee} เก่งขึ้นเร็ว | โค้ดเทียบกับเกณฑ์ 0.15 ไม่ได้เทียบค่าเฉลี่ยองค์กร |
| `insight.growth.computed` | ประวัติทักษะ 6 เดือน (Mar–Aug 2026) โตเฉลี่ย {growth} ระดับต่อเดือน สูงกว่าเกณฑ์ {threshold} | ใน 6 เดือน (มี.ค.–ส.ค. 2026) ระดับทักษะเพิ่มเฉลี่ย {growth} ต่อเดือน เกณฑ์คือ {threshold} | "Mar–Aug" ในภาษาไทย และ "สูงกว่า" ผิดเมื่อเท่ากับเกณฑ์ |
| `insight.promotion.formula` | ความพร้อมเลื่อนตำแหน่ง = (ทักษะที่ผ่านเกณฑ์ × 0.7) + (ผลงาน/5 × 0.2) + (min(ปีในตำแหน่ง/3, 1) × 0.1) | ความพร้อมเลื่อนตำแหน่ง = ทักษะที่ผ่าน 70 คะแนน + ผลงาน 20 คะแนน + เวลาในตำแหน่ง 10 คะแนน (เต็มที่ 3 ปี) | มี min(...) แบบโค้ด น้ำหนักเท่าเดิม |
| `path.realProject.rationale` | ขั้นนี้บังคับเสมอ — ถ้าไม่ได้ใช้กับงานจริง ระดับทักษะมักไม่ขยับ | แผนทุกแผนต้องมีขั้นนี้ เพราะทักษะจะพัฒนาเมื่อได้ใช้กับงานจริง | "บังคับเสมอ" |
| `path.assessment.rationale` | ปิดวงจรด้วยหลักฐานใหม่ เพื่อให้ระดับที่บันทึกไว้ตรงกับความสามารถจริง | เพื่อให้ระดับที่บันทึกไว้ตรงกับความสามารถล่าสุด | "ปิดวงจรด้วยหลักฐานใหม่" แปลจาก close the loop |
| `outcome.low` | ขยับขึ้นเพียง {delta} ระดับ — การเรียนนี้ยังไม่เห็นผลที่วัดได้ ลองจับคู่กับงานจริงหรือ mentorship | ระดับเพิ่มแค่ {delta} ยังไม่เห็นผลชัด ลองให้ใช้กับงานจริงหรือมีพี่เลี้ยง | mentorship |
| `outcome.ok` | ขยับขึ้น {delta} ระดับ — การเรียนนี้เห็นผลที่วัดได้ | ระดับเพิ่ม {delta} เห็นผลชัด | "เห็นผลที่วัดได้" |
| `team.step.start` | เริ่มจากทักษะที่ต้องมี ที่ยังไม่มีคนรับผิดชอบ {count} รายการ: {list} | เริ่มจาก {count} ทักษะที่ต้องมี: {list} | "ยังไม่มีคนรับผิดชอบ" |
| `team.step.pick` | เลือก {employee} เพราะปิดได้ {count} ทักษะ: {list} | เลือก {employee} เพราะทำได้ถึงระดับ {count} ทักษะที่ทีมยังขาด: {list} | "ปิดได้" |
| `team.step.fill` | เติม {employee} จาก Fit {fit}% และยังมีกำลังเหลือ | เพิ่ม {employee} เพราะเหมาะกับโปรเจกต์ {fit}% และยังรับงานได้ | Fit |
| `team.reason.cover` | ครอบคลุม {count} ทักษะที่ยังขาด ({list}) และมี Fit {fit}% | ช่วยเติม {count} ทักษะที่ทีมยังขาด ({list}) และเหมาะกับโปรเจกต์ {fit}% | Fit |
| `team.reason.fill` | เติมทีมด้วยคนที่ Fit สูงสุดในกลุ่มที่ยังมีกำลังเหลือมากกว่า 20% (Fit {fit}%) | เหมาะกับโปรเจกต์มากที่สุด ({fit}%) ในกลุ่มคนที่ยังรับงานได้มากกว่า 20% | "Fit สูงสุด…กำลังเหลือ" |
| `team.reason.swap` | ทีมขนาด {size} คนควรมีคนที่กำลังเติบโต จึงสลับเข้ามาแทนคนที่ Fit ต่ำสุดซึ่งไม่ได้ถือทักษะสำคัญไว้คนเดียว | ทีม {size} คนควรมีคนที่กำลังเติบโต จึงให้มาแทนคนที่เหมาะน้อยที่สุด โดยทีมไม่เสียทักษะที่ต้องมี | Fit, "ถือทักษะไว้คนเดียว" |
| `team.swap.reason` | ทีมตั้งแต่ 4 คนขึ้นไปควรมีคนที่กำลังเติบโต จึงสลับ {swappedOut} (Fit {fit}%) ออก และให้ {swappedIn} เข้ามาแทน | ทีม 4 คนขึ้นไปควรมีคนที่กำลังเติบโต จึงให้ {swappedIn} มาแทน {swappedOut} (เหมาะ {fit}%) | Fit |
| `detail.availability` | ภาระงาน ปัจจุบัน {workload}% เหลือกำลัง {free}% | ภาระงานตอนนี้ {workload}% ยังรับงานได้อีก {free}% | เว้นวรรคเกิน "เหลือกำลัง" |
| `detail.projectRelevance` | {relevant} จาก {total} โครงการ ใช้ทักษะที่ตำแหน่งนี้ต้องการ | {relevant} จาก {total} โปรเจกต์ใช้ทักษะที่ตำแหน่งนี้ต้องการ | สะกด |
| `detail.projectHistory` | {relevant} จาก {total} โครงการที่ผ่านมา ใช้ทักษะของโครงการนี้ | {relevant} จาก {total} โปรเจกต์ที่เคยทำ ใช้ทักษะเดียวกับโปรเจกต์นี้ | สะกด |
| `talent.bridgeMember` | มีทักษะระดับ 3.2 ขึ้นไปใน {categories} หมวด และเคยทำโครงการข้ามแผนก {projects} โครงการ | ทำได้ระดับ 3.2 ขึ้นไปใน {categories} ด้าน และเคยทำโปรเจกต์ข้ามแผนก {projects} โปรเจกต์ | "หมวด" |
| `talent.unqualified` | ยังไม่เข้าเกณฑ์ Core Expert หรือ Bridge Member และอัตราการเติบโตเฉลี่ย {growth} ต่อเดือน ยังต่ำกว่าเกณฑ์ {threshold} | ยังไม่เข้ากลุ่มใด ระดับทักษะเพิ่มเฉลี่ย {growth} ต่อเดือน เกณฑ์ของกลุ่มกำลังเติบโตคือ {threshold} | ชื่อกลุ่มอังกฤษ ขีดยาว |
| `kind.critical-skill-gap` | ทักษะวิกฤต | ยังไม่มีใครทำได้ถึงระดับ | "ทักษะวิกฤต" น่าตกใจและไม่บอกว่าเกิดอะไร |
| `denied.explain` | สิทธิ์การเข้าถึงกำหนดตามบทบาท เพื่อให้ข้อมูลผลงานและค่าตอบแทนของแต่ละคนถูกเห็นเฉพาะคนที่ต้องใช้จริง หากต้องการดูหน้านี้ ให้สลับบทบาทจากมุมขวาบน | แต่ละบทบาทเห็นข้อมูลไม่เท่ากัน เพื่อปกป้องข้อมูลผลงานและเงินเดือน ถ้าต้องการดูหน้านี้ ให้เปลี่ยนบทบาทที่มุมขวาบน | ยาวและเป็นทางการ |
| `source.project` | โครงการ: {name} | โปรเจกต์: {name} | สะกด |
### 3.3 English
Same rule: label first, HR term only if a presenter needs it.

| key | Current | Proposed |
|---|---|---|
| `term.matchScore` | Match Score | Job match (out of 100) |
| `term.teamFit` | Team fit | Project fit |
| `term.mobility` | Internal mobility | Other roles that fit |
| `talent.type.Core Expert` | Core Expert | Specialist |
| `talent.type.Bridge Member` | Bridge Member | Connector |
| `talent.type.Developing Talent` | Developing Talent | Growing fast |
| `dashboard.kpi.coverage` | Skill Coverage | Skills with a backup |
| `dashboard.kpi.critical` | Critical Skill Gaps | Skills nobody has at the level needed |
| `dashboard.kpi.highPotential` | High Potential | Ready for promotion |
| `dashboard.kpi.atRisk` | At-Risk Skills | Skills that rely on one person |
| `dashboard.kpi.atRisk.explain` | Skills only one person in the organisation can do at level {bar} — if that person is away, the work stops | Only one person reaches level {bar}. If they are away, nobody else is as skilled |
| `dashboard.kpi.mobility` | Internal Mobility | People who fit another role |
| `recruit.panel.criticalGap` | Critical gap | Far below a required skill |
| `recruit.panel.gaps` | Skill Gap | Missing skills |
| `recruit.dropzone.disclaimer` | Demo simulation — production version connects to a real AI resume parser | Simulation. No file is read; the result was prepared in advance |
| `recruit.decision.interview` | Schedule Interview | Choose for interview |
| `recruit.decision.interview.done` | Interview scheduled | Marked for interview |
| `learning.primaryGap` | Primary Skill Gap | Biggest missing skill |
| `learning.completionRate` | Skill Completion Rate | Plan completed |
| `learning.pathTitle` | Learning Path | Development steps |
| `learning.gapTitle` | Full Skill Gap | All missing skills |
| `tracking.engagement` | Employee Engagement in Development Plan | Plan started |
| `tracking.timeToCompetency` | Time to Competency | Months to reach the level |
| `tracking.managerSatisfaction` | Manager Satisfaction | Performance score as % |
| `tracking.improvement` | Performance Improvement After Learning | Skill level after learning |
| `tracking.landed` | Landed | Worked |
| `tracking.gapReduction` | Skill Gap Reduction | Skills met |
| `tracking.roleChanges` | Role Changes | Time in role |
| `insights.group.atRiskUrgent` | Urgent: one person deep, with work waiting | Urgent: relies on one person, with work waiting |
| `insights.group.atRisk` | Watch: one person deep | Watch: relies on one person |
| `insights.group.atRisk.note` | Thinnest bench first — the top entry is the skill where the next-best person is furthest behind its owner | Sorted by the next person's level, lowest first |
| `insights.group.workload.hint` | Workload above 85% and a strong performer — the group most likely to burn out | Workload above 85% and performance of 4.0 or more |
| `insight.critical.title` | Nobody can do {skill} at the level the committed work needs | Nobody can do {skill} at the level the work needs |
| `insight.atRisk.title` | {skill} has only one person at level {bar} | Only one person reaches level {bar} in {skill} |
| `insight.atRisk.action` | Build a Learning Path for a second person | See the next person's plan |
| `insight.growth.title` | {employee} is growing faster than the organisation average | {employee} is improving quickly |
| `insight.growth.computed` | 6 months of skillHistory (Mar–Aug 2026) growing {growth} levels per month on average, above the {threshold} bar | Skill levels rose {growth} a month on average over 6 months (Mar–Aug 2026). The bar is {threshold} |
| `kind.critical-skill-gap` | Critical Skill Gap | Nobody at this level |
| `kind.at-risk-skill` | At-Risk Skill | Relies on one person |
| `kind.workload-risk` | Workload Risk | Overloaded |
| `team.analysing` | Analysing the Skill Graph of {count} people against {skills} required skills | Comparing the skills of {count} people with {skills} required skills |
| `team.openRole` | Open a role for the missing skill | See open roles |
| `team.panel.talent` | Talent Classification | Group |
### 3.4 ข้อความฮาร์ดโค้ดและในข้อมูล ให้ย้ายเข้า dictionary

| ที่อยู่ | ปัจจุบัน | ไทย | English |
|---|---|---|---|
| src/data/skills.ts SKILL_BANDS | None / Aware / Practicing / Proficient / Advanced / Expert | ยังไม่มีพื้นฐาน / พอรู้ / ทำได้ มีคนตรวจ / ทำได้เอง / สอนคนอื่นได้ / เป็นต้นแบบ | New to this / Knows the basics / Can do with review / Works alone / Can teach others / Sets the standard |
| WorkloadBreakdown.tsx | On Track / At Risk / Blocked / Wrapping Up | ตามแผน / เสี่ยงล่าช้า / ติดปัญหา / ใกล้เสร็จ | On track / May be late / Blocked / Nearly done |
| evidence.kind | Project / Manager Review / Peer Feedback / Assessment / Certification | โปรเจกต์ / หัวหน้าประเมิน / เพื่อนร่วมงานบอก / แบบทดสอบ / ใบรับรอง | Project / Manager review / Colleague feedback / Test / Certificate |
| learning type | Course / Workshop / Mentorship / Certification / Project / On-the-job | คอร์ส / เวิร์กช็อป / พี่เลี้ยงสอน / ใบรับรอง / โปรเจกต์ / ฝึกกับงานจริง | คงเดิม เปลี่ยน Mentorship เป็น Mentoring |
| แผนก | Marketing / Data / Product / Operations / Sales | การตลาด / ข้อมูล / ผลิตภัณฑ์ / ปฏิบัติการ / ขาย (แปลเฉพาะป้าย id คงเดิม) | คงเดิม |
| ทักษะที่คนทั่วไปไม่รู้จัก | Client Handling, Copywriting, UX Research, Leadership, Data Analysis | ดูแลลูกค้า, เขียนข้อความโฆษณา, วิจัยผู้ใช้, นำทีม, วิเคราะห์ข้อมูล (SQL, SEO คงเดิม มีคำอธิบายสั้น) | คงเดิม |
| SkillConstellation.tsx | Workload 92% | ภาระงาน 92% | Workload 92% |
| Recruit.tsx | Certifications / Portfolio / Full-time | ใบรับรอง / ผลงานตัวอย่าง / งานประจำ | Certificates / Portfolio / Full-time |
| RoleSwitcher.tsx, permissions.ts | Manager · / Employee · | หัวหน้าทีม · / พนักงาน · | Manager / Employee |
| EmployeeProfile.tsx:80, Tracking.tsx:116 แกนเดือน | 03 … 08 | มี.ค. … ส.ค. | Mar … Aug |
| resumeSamples.ts, employees.ts | demand forecasting, data warehouse, onboarding, sales pitch deck, trade-off, brief, tone | พยากรณ์ยอดขาย, คลังข้อมูล, แนะนำลูกค้าใหม่, สไลด์ขาย, การเลือกข้อดีข้อเสีย, โจทย์งาน, น้ำเสียง | คงเดิม |

## 4. ตัวอักษร

**เลือก Anuphan Variable ต่อไป** ทั้งหัวเรื่อง เนื้อหา และตัวเลข ภาพเทียบ 8 ฟอนต์: fonts.png

| ฟอนต์ (OFL, fontsource) | ความสูงสระบน-ล่างรวม 400 / 700 (เท่าของขนาดอักษร) | ขนาดไฟล์ไทย+ละติน | ตัวเลขกว้างเท่ากัน |
|---|---|---|---|
| **Anuphan Variable** | 1.32 / 1.52 | 54.0 KB ทุกน้ำหนัก | ได้ |
| IBM Plex Sans Thai | 1.50 / 1.64 | 90.3 KB สามน้ำหนัก | ได้ |
| IBM Plex Sans Thai Looped | 1.66 / 1.80 | 96.8 KB สามน้ำหนัก | ได้ |
| Noto Sans Thai Variable | 1.44 / 1.49 | 57.7 KB | ได้ |
| Noto Sans Thai Looped Variable | 1.57 / 1.64 | 55.7 KB | ได้ |
| Google Sans Variable | 1.46 / 1.50 | 53.5 KB | ได้ |
| Sarabun | 1.79 / 1.85 | 64.3 KB สามน้ำหนัก | ได้ |
| Prompt | 1.37 / 1.45 | 93.6 KB สามน้ำหนัก | ไม่ได้ |

เหตุผล: วรรณยุกต์ซ้อนเตี้ยที่สุดในกลุ่มที่น้ำหนักปกติ รูปละตินเข้ากับชื่อทักษะอังกฤษ ไฟล์เล็กและมีอยู่แล้ว
ข้อแลก: เป็นแบบไม่มีหัว "ร." คล้าย "s." ถ้าทดสอบกับผู้อ่านสูงอายุแล้วสะดุด ตัวสำรองคือ Noto Sans Thai Looped Variable

- **ขนาด**: ปัจจุบัน 17/16/15 ต่างกัน 1px และใช้ text-micro 111 ครั้ง บวกขนาดนอกระบบ 7 ค่า เสนอ display 44, title 32, section 22, body 17, small 15 รวม micro เข้ากับ small ข้อความอธิบายยาวใช้ 17 มือถือ title 28 display 36
- **กราฟ**: tooltip 11-12px, แกน 12-13px ให้เป็น 14 ขึ้นไป (Charts.tsx)
- **น้ำหนัก**: 400 เนื้อหา, 600 ป้าย/ปุ่ม/หัวข้อ, 700 เฉพาะ title และตัวเลขใหญ่
- **ระยะบรรทัด**: หัวเรื่อง 1.3 และ snug 1.375 ต่ำกว่า 1.52 ที่ต้องใช้กรณีเลวสุดของตัวหนา เสนอหัวเรื่อง 1.5, body 1.65, small 1.6 ไม่พบตัวอักษรถูกตัดในภาพที่ดู
- **ตัดบรรทัด**: Chrome ตัด "ตัดสิน/ใจเสมอ", "วราภ/รณ์", "ฐิติ/พร" ครอบชื่อคนและ "ตัวเลข+หน่วย" ด้วย white-space: nowrap และใส่ U+2060 ในคำว่า ตัดสินใจ อย่าใช้ word-break: break-all
- **ตัวเลข**: เลขอารบิกและ tabular-nums ถูกแล้ว ระดับทักษะให้มีทศนิยม 1 ตำแหน่งเสมอ หน้า learning ใช้ 2 ตำแหน่งเพราะขยับทีละ 0.05 ให้คงไว้
- **การโหลด**: โหลดจริงสองไฟล์ 54.6 KB, font-display: swap, ไม่มี preload เสนอ preload ไฟล์ไทย และละติน กับ fallback ที่ตั้ง size-adjust ไว้

## 5. สี

คนดูควรรู้สึกสงบ เชื่อถือได้ และเห็นเรื่องสำคัญทันที navy เป็นกรอบที่นิ่ง ฟ้าใช้กับสิ่งที่กดได้และตัวเลข ส่วนเหลืองน้ำตาลและแดงไวน์โผล่เฉพาะเรื่องที่ต้องดู จึงไม่ต้องตะโกนเพื่อให้เห็น

ทดลองครอบ token นี้บนแอปจริง: palette-dashboard-light.png, palette-dashboard-dark.png, palette-insights-light.png, palette-insights-dark.png


| token | light | dark |
|---|---|---|
| `--color-ink` | #F4F7FB | #0B1220 |
| `--color-panel` | #FFFFFF | #121C2E |
| `--color-panel-raised` | #E9EFF7 | #1B2840 |
| `--color-line` | #D3DCE9 | #2C3B56 |
| `--color-line-strong` | #74839B | #7587A8 |
| `--color-signal` | #1D4FA8 | #9CC2FF |
| `--color-on-signal` | #FFFFFF | #0B1220 |
| `--color-sky` | #1D56C0 | #9CC2FF |
| `--color-haze` | #4A5A73 | #A6B4CC |
| `--color-text` | #0F1B33 | #E8EEF8 |
| `--color-warn` | #8A5200 | #FFC766 |
| `--color-critical` | #9B1035 | #FF8A80 |
| `--color-sky-soft` | #E1EBFC | #1B3158 |
| `--color-warn-soft` | #FCF0DA | #362A12 |
| `--color-critical-soft` | #FBE6EA | #3D1D22 |
| `--color-brand` | #14294F | #16284C |
| `--color-on-brand` | #FFFFFF | #FFFFFF |
| `--color-brand-muted` | #C6D5EF | #C6D5EF |
| `--color-lime` | #BFD7FF | #BFD7FF |
| `--color-on-lime` | #0F1B33 | #0B1220 |
| `--color-focus-on-brand` | #FFFFFF | #FFFFFF |
| `--color-dept-1` | #BD4C07 | #FFB42F |
| `--color-dept-2` | #23367B | #73BAEA |
| `--color-dept-3` | #833EC4 | #936FF6 |
| `--color-dept-4` | #397F83 | #B8F2E9 |
| `--color-dept-5` | #70002C | #EC4F7B |

token ใหม่ที่ต้องเพิ่ม: `line-strong` (ขอบช่องกรอกและกล่องวางไฟล์), `*-soft` (พื้นป้ายแบบทึบแทน alpha), `focus-on-brand` ส่วน `lime` คงชื่อไว้ก็ได้แต่ควรเปลี่ยนเป็น `accent`
ต้องแก้ src/lib/theme.ts และ public/favicon.svg ให้ตรงกันด้วย `lime` ใช้เฉพาะบนพื้น brand ปุ่มสลับที่เลือกบนพื้นขาวใช้ signal/on-signal เพราะ lime บนขาวจางเกินไป

### Contrast ที่วัดแล้ว (สว่าง / มืด)

| ข้อความ | บน ink | บน panel | บน panel-raised |
|---|---|---|---|
| text | 15.96 / 16.06 | 17.14 / 14.63 | 14.82 / 12.65 |
| haze | 6.51 / 8.94 | 7.00 / 8.14 | 6.05 / 7.04 |
| sky | 6.22 / 10.32 | 6.68 / 9.40 | 5.77 / 8.13 |
| signal | 7.14 / 10.32 | 7.68 / 9.40 | 6.64 / 8.13 |
| warn | 5.94 / 12.14 | 6.39 / 11.06 | 5.52 / 9.56 |
| critical | 7.76 / 8.20 | 8.34 / 7.47 | 7.21 / 6.46 |

| คู่ | สว่าง | มืด |
|---|---|---|
| sky บน sky-soft | 5.56 | 7.11 |
| warn บน warn-soft | 5.66 | 9.10 |
| critical บน critical-soft | 6.99 | 6.58 |
| text บน sky/warn/critical-soft | 14.28 / 15.20 / 14.38 | 11.07 / 12.04 / 12.89 |
| haze บน sky/warn/critical-soft | 5.83 / 6.20 / 5.87 | 6.16 / 6.70 / 7.17 |
| on-signal บน signal | 7.68 | 10.32 |
| on-brand บน brand | 14.39 | 14.56 |
| brand-muted บน brand | 9.70 | 9.82 |
| lime บน brand | 9.85 | 9.97 |
| on-lime บน lime | 11.74 | 12.82 |
| ink บน text (toast) | 15.96 | 16.06 |
| line-strong บน panel / ink / raised (เกณฑ์ 3) | 3.84 / 3.58 / 3.32 | 4.70 / 5.16 / 4.06 |
| แถบ sky / warn บนราง line (เกณฑ์ 3) | 4.83 / 4.62 | 6.20 / 7.29 |
| โฟกัส sky บน ink | 6.22 | 10.32 |
| โฟกัส focus-on-brand บน brand | 14.39 | 14.56 |
| dept 1-5 กับ panel (จุด และอักษรในวงกลม) | 5.00 / 11.14 / 6.08 / 4.63 / 12.17 | 9.60 / 8.07 / 4.75 / 13.74 / 4.85 |

`line` เป็นเส้นตกแต่งเท่านั้น ห้ามใช้เป็นขอบเดียวของปุ่มหรือช่องกรอก

### ตาบอดสี (Machado 2009 เต็มระดับ, ระยะ OKLab x100 ของคู่ที่ใกล้สุด)

| ชุด | ปกติ | protan | deutan | tritan |
|---|---|---|---|---|
| แผนก ปัจจุบัน สว่าง / มืด | 11.7 / 9.9 | 3.4 / 2.5 | 4.9 / 5.2 | 2.0 / 3.7 |
| **แผนก ที่เสนอ สว่าง / มืด** | 19.9 / 17.8 | 14.6 / 17.2 | 14.6 / 15.8 | 14.3 / 15.9 |
| sky-warn-critical ปัจจุบัน | 8.5 / 11.4 | 5.6 / 10.5 | 0.9 / 6.8 | 6.6 / 6.9 |
| **sky-warn-critical ที่เสนอ** | 14.0 / 16.0 | 13.0 / 16.1 | 6.3 / 11.6 | 8.2 / 13.6 |

dept-1 Marketing, 2 Data, 3 Product, 4 Operations, 5 Sales
- warn กับ critical ธีมสว่างยังใกล้กันสำหรับ deutan (6.3) และ Marketing ธีมมืดใกล้ warn (5.0) จึงต้องมีไอคอนหรือคำคู่สถานะเสมอ และสีแผนกใช้เฉพาะจุดกับวงกลมชื่อ
- แถบทักษะที่ถึงและไม่ถึงต่างกันแค่สี (1.17:1) มีขีดเป้ากับตัวเลขช่วยอยู่ แต่ขีดบนแถบเข้มเหลือ 1.70:1 ให้ขีดมีขอบสี panel และเพิ่มคำว่า "ขาด 1.9"
- เส้นกราฟ: signal, dept-1, dept-4 แต่ละเส้นมีรูปแบบเส้นต่างกันและเขียนชื่อที่ปลายเส้น

## 6. การเข้าถึง: สิ่งที่ผ่านและไม่ผ่าน

| เรื่อง | ผล |
|---|---|
| axe-core 56 หน้าจอ (14 หน้า x 2 ธีม x 1440/390) | 38 สะอาด, พบ 3 กฎ: color-contrast, aria-prohibited-attr, label-content-name-mismatch |
| คีย์บอร์ด | เข้าได้ทุกเส้นทาง ยกเว้นการเลื่อนแผงเหตุผล |
| โฟกัสหลังเปลี่ยนหน้า / skip link / ไกด์ | ดี โฟกัสไป main และอยู่ที่ปุ่มถัดไปของไกด์ |
| แผงเหตุผล | มีชื่อ มี trap, Escape คืนโฟกัสที่ปุ่มเดิม แต่เลื่อนไม่ได้ |
| หัวข้อและ landmark | h1 หน้าละหนึ่ง ลำดับไม่ข้าม การ์ดผู้สมัครและสมาชิกทีมควรเป็น h3 หน้าลงทะเบียน h2 ซ้อนควรเป็น h3 |
| ป้ายฟอร์ม | ครบ |
| ประกาศสด | จำนวนคนที่ค้นเจอและตัวโหลดมี ขนาดทีมและผลจัดทีมใหม่ไม่มี |
| lang | html เปลี่ยน th/en ถูก ชื่อทักษะอังกฤษในหน้าไทยและปุ่ม English/ไทย ไม่มี lang ของตัวเอง (3.1.2) |
| ขนาดเป้า | ไม่พบต่ำกว่า 24px ใน 4 หน้าที่วัด |

## 7. รายการสั้นที่สุดเพื่อไป 8-9

1. ซ่อม SlidePanel, การคืนโฟกัส, โฟกัสบนพื้น brand และ scroll-padding (S รวมกันราวครึ่งวัน โดยประมาณ)
2. ใช้ชุดสีข้อ 5 และเลิกใช้ alpha กับข้อความ ขอบ และจุด
3. ใช้คำกลางและตารางข้อความทั้งสองภาษา เริ่มจาก insight.*, dashboard.kpi.*, team.* เพราะอยู่ในเส้นทางเดโม
4. ตัดป้าย AI ที่ไม่จริง และแก้ปุ่มแผนของทักษะที่พึ่งคนเดียวให้ไปถูกทักษะ
5. แปลข้อความฮาร์ดโค้ด ระดับทักษะ สถานะงาน ชนิดหลักฐาน
6. ยุบขนาดอักษรเหลือ 5 ขั้น หัวเรื่อง line-height 1.5 ไม่ตัดกลางชื่อคน
7. กราฟและแผนที่: ข้อสรุป ตาราง/รายการ tab stop เดียว
8. ให้คนไทยนอกสาย HR 3 คนอ่านหน้าภาพรวมแล้วเล่ากลับ ก่อนล็อกคำ

## 8. สิ่งที่ดีและต้องเก็บไว้

- เมนู "หาคนใหม่ / จัดทีม / พัฒนาคน" และหัวหน้าแรก "รู้ว่าใครเก่งอะไร…"
- ความซื่อสัตย์: บอกว่าเป็นต้นแบบ บอกว่ายังวัดไม่ได้ บอกเมื่อไม่มีหลักฐาน และเตือนทักษะที่ขาดแยกจากคะแนน
- ทุกคะแนนมีเหตุผลที่ตรงกับสูตร และคนเป็นผู้ตัดสินใจ ยกเลิกได้
- dictionary แบบมี type ทำให้ key ไม่หาย, tabular-nums, ฟอนต์ไฟล์เดียวหลายน้ำหนัก
- skip link, โฟกัสหลังเปลี่ยนหน้า, reduced motion, ปุ่มสัมผัส 44px, ชื่อแท็บตามหน้า

## 9. ไม่ได้ทดสอบ

- VoiceOver, NVDA, TalkBack หรือ screen reader ใดๆ
- Safari, Firefox, iPhone/iPad จริง (การตัดคำไทยและการวาดวรรณยุกต์อาจต่างจาก Chrome บน macOS)
- ผู้อ่านจริง ผู้ตาบอดสีจริง จอโปรเจกเตอร์และแสงในบูธ
- Windows High Contrast / forced-colors, ซูม 400% จริง (ใช้ความกว้าง 320px แทน), สั่งงานด้วยเสียง
- redesign ไม่ได้รัน axe หรือคีย์บอร์ด ดูเฉพาะภาพและ token
- แชต AI ยังไม่มีให้ตรวจ ต้องมีประกาศสด การคืนโฟกัส และใช้คำกลางข้อ 3.1
