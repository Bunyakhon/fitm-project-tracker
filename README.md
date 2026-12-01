# FITM Project Tracker — CoopConnect + Custom Projects

เว็บติดตามความคืบหน้าสำหรับทีม ใช้ HTML, CSS, JavaScript และ Supabase Database/Auth/Storage
เผยแพร่ด้วย GitHub Pages ได้ โดยเจ้าของ Repository เป็นผู้ Merge และ Deploy เอง

## ฟีเจอร์

- **CoopConnect เดิม:** นำเข้าข้อมูล 10 สัปดาห์ / 68 ข้อจาก `data.js` เข้า Supabase แล้ว (Project slug `coopconnect-original`)
- **หลายโครงการ:** เลือกโครงการจากเมนูด้านบนหรือสร้างโครงการใหม่ โดยกำหนดชื่อและ **จำนวนสัปดาห์ตั้งแต่ 1–104**
- **สร้างสัปดาห์ใหม่:** โครงการใหม่ได้สัปดาห์ว่างตามจำนวนที่กรอกตั้งแต่เริ่มต้น; แก้เป้าหมาย งานที่ทำร่วมกัน และผลส่งมอบ
- **จัดการข้อ:** เพิ่มข้อ แก้ชื่อ/เลขข้อ/บทบาท/รายละเอียด/รายการย่อย ย้ายไปสัปดาห์อื่น เปลี่ยนสถานะและบันทึกโน้ต
- **หลักฐานภาพ:** แนบ JPG/PNG/WebP หลายรูปต่อข้อ อัปโหลดผ่าน Supabase Storage แบบ Private, ไม่เกิน 5 MB ต่อรูป และ UI จำกัดไม่เกิน 30 รูปต่อข้อ
- **Dashboard:** แสดงจำนวนสัปดาห์ งานทั้งหมด สถานะ และเปอร์เซ็นต์รายสัปดาห์/รวม พร้อมค้นหาและกรอง
- **การทำงานร่วมกัน:** คนทั่วไปเห็นชื่อโครงการ/สัปดาห์/ข้อ/โน้ตได้; เฉพาะสมาชิกตาราง `tracker_editors` เขียนข้อมูลได้ คนทั่วไปดูรูปหลักฐานและแสดงความคิดเห็นได้หลังรัน SQL สำหรับผู้เยี่ยมชม; Editor ลบความคิดเห็นได้
- **Realtime:** อัปเดตข้อมูลร่วมกันผ่าน Supabase Postgres Changes และรีเฟรชเมื่อกลับเข้าแท็บ

## ไฟล์สำคัญ

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | หน้า Tracker หลักใหม่ (มีตัวเลือกโครงการ) |
| `template.html` | หน้าเดียวกันสำหรับลิงก์เก่า |
| `template.js` | โหลด/บันทึกข้อมูลจาก Supabase, จัดการโครงการ และหลักฐาน |
| `styles.css`, `template.css` | ธีมเดิมและส่วนเสริม Responsive |
| `legacy.html` | สำรองหน้า Tracker แบบเดิม (ยังอ่านตาราง `tracker_progress`) |
| `app.js`, `cloud.js`, `data.js` | โค้ดและขอบเขต 68 ข้อเวอร์ชันเดิม เก็บไว้เพื่ออ้างอิง/ย้อนกลับ |
| `supabase/SHARED_TRACKER_V2.sql` | SQL Schema + RLS + private evidence storage |

## สถานะฐานข้อมูล

Supabase Project: `epqbivhfjdnmcwivogah`.

ได้ดำเนินการแล้วก่อน Merge PR นี้:
1. สร้างตาราง `tracker_custom_projects`, `tracker_custom_weeks`, `tracker_custom_tasks`, `tracker_custom_evidence` แบบเปิด RLS
2. สร้าง Private Bucket `fitm-evidence` พร้อม Storage Policies
3. นำเข้าข้อมูล CoopConnect 10 สัปดาห์ / 68 ข้อจาก `data.js` โดยคงเลขอ้างอิง ข้อความ และรายการย่อย
4. รักษา `tracker_progress` และ `tracker_editors` เดิมไว้
5. ตรวจสอบข้อมูล: 1 โครงการ, 10 สัปดาห์, 68 ข้อ และเปิดอ่านโครงการ/สัปดาห์/ข้อในสิทธิ์ `anon` ได้

**หมายเหตุ:** การย้ายข้อมูลเดิมอ่านสถานะ/โน้ตที่มีใน `tracker_progress` ณ เวลานำเข้า ข้อมูลเก่าตารางนั้นในตอนนำเข้าเป็น 0 แถว หลังจากนี้หน้าใหม่แก้ไขข้อมูลในตาราง `tracker_custom_tasks` เท่านั้น การแก้ผ่าน `legacy.html` จะไม่ซิงก์ข้อมูลข้ามชุดตาราง

## วิธีใช้งาน

1. เปิด `index.html` จาก GitHub Pages (เมื่อเจ้าของ Merge/Deploy เอง)
2. เลือกโครงการ `CoopConnect` จะเห็น 10 สัปดาห์และ 68 ข้อเหมือนข้อมูลต้นฉบับ
3. ล็อกอินด้วยบัญชี Supabase ที่มีสิทธิ์ Editor เพื่อแก้ไขสถานะ/โน้ต หรือจัดการโครงการ
4. กด **สร้างโปรเจกต์ใหม่** → กรอกชื่อโครงการและจำนวนสัปดาห์ → บันทึก
5. เลือกสัปดาห์ กด **แก้ไขสัปดาห์** เพื่อกรอกเป้าหมาย/งานที่ทำร่วมกัน/ผลส่งมอบ
6. กด **เพิ่มข้อ / งาน** ใส่เลขอ้างอิง หัวข้อ บทบาท รายละเอียด และรายการย่อย (แต่ละบรรทัดเป็นหนึ่งรายการ)
7. เปิด **อ่านรายละเอียดทั้งหมด / โน้ต** ของการ์ด → เลือกรูปแนบ → ระบบบันทึกใน Supabase
8. คนอื่นเปิดเว็บไซต์เดียวกันจะเห็นสถานะงานใหม่จากฐานข้อมูลกลาง (รูปหลักฐานเปิดให้ผู้เยี่ยมชมอ่านหลังรัน SQL)

## ข้อควรระวัง

- **ก่อน Merge** ตรวจ Diff ใน PR, เปิดไฟล์บน Branch ของตัวเอง และทดสอบร่วมกับบัญชี Supabase จริง
- การจัดเก็บรูปภาพเป็น **Private Bucket** และใช้ Signed URL อายุ 15 นาทีเพื่อแสดงภาพ
- ตัวเว็บไซต์เป็น Public และชื่อโครงการ/สัปดาห์/ข้อ/โน้ต **เปิดให้อ่านได้สาธารณะ** ไม่ควรใส่ข้อมูลส่วนบุคคล/ความลับในโน้ตหรือรายละเอียด
- Editor คนใดก็สามารถแก้ไขงานได้ทุกโครงการ ยังไม่มีสิทธิ์แยกตามโครงการ
- งานต้นฉบับที่นำเข้ามี `source_key` และ **ปุ่มลบถูกปิดไว้ใน UI** เพื่อป้องกันการลบข้ออ้างอิงต้นฉบับโดยไม่ตั้งใจ
- ห้ามใส่ Secret Key, service_role หรือรหัสผ่านฐานข้อมูลในไฟล์เว็บ แม้ Repository จะเป็น Private
- URL, Publishable Key ที่ฝังใน Frontend ใช้ร่วมกับ Supabase RLS ตามปกติ
- หากต้องตั้งระบบใหม่ใน Supabase Project อื่น ให้รัน `supabase/SHARED_TRACKER_V2.sql` และนำเข้าข้อมูล `data.js` ด้วยกระบวนการแยก (ไฟล์ SQL Schema ไม่ได้สร้าง 68 ข้อให้เอง)

## การทดสอบที่ทำแล้ว

- ตรวจความครบถ้วนของ 68 ข้อและ 10 สัปดาห์ใน Supabase จริง
- ตรวจ RLS/Storage Policies และ Private Bucket ที่ฐานข้อมูลจริง
- ตรวจ JavaScript Syntax, HTML Targets, หน้าเริ่มต้น และรายละเอียดรายการย่อย
- ทดสอบผ่าน Supabase Mock: หน้า Viewer, Login Editor, สร้างโครงการใหม่ 3 สัปดาห์อัตโนมัติ, เพิ่มงาน, อัปโหลดภาพและคำอธิบาย และ Signed URL
- **ยังไม่ได้ทดสอบ** Browser E2E ที่ GitHub Pages หลัง Deploy หรืออัปโหลดรูปจริงด้วยบัญชี Editor ในระบบ Production

**Deploy เป็นหน้าที่ของเจ้าของ Repository เท่านั้น:** PR นี้ไม่ Merge และไม่ตั้งค่า Deploy อัตโนมัติ

## เปิดรูปและความคิดเห็นสำหรับผู้เยี่ยมชม

หลังตรวจ PR ให้รัน `supabase/PUBLIC_EVIDENCE_COMMENTS.sql` ใน Supabase SQL Editor แล้ว Merge PR ด้วยตนเอง ไม่ต้องเปลี่ยน bucket เป็น Public. การอนุญาตนี้ทำให้ทุกคนที่เข้าถึงเว็บไซต์หรือ API ดูและดาวน์โหลดหลักฐานเดิมและใหม่ที่ผูกกับงานได้ ตรวจรูปและโน้ตว่าปราศจากข้อมูลส่วนตัวหรือความลับก่อนรัน SQL. ผู้เยี่ยมชมกด Comment ของแต่ละงานแล้วกรอกชื่อ (ไม่บังคับ) และข้อความ 1–2,000 ตัวอักษรได้ ชื่อไม่ผ่านการยืนยัน ทุกคนอ่านความคิดเห็นล่าสุดได้ Editor ลบได้ ไม่มีการแก้ไขความคิดเห็นจากภายนอก. จำกัด 10 ข้อความต่อหนึ่งงานต่อนาทีฝั่งฐานข้อมูล; ยังไม่มี CAPTCHA หรือ rate limit รายบุคคล.

ทดสอบในหน้าต่าง Incognito: เปิดรายละเอียด/โน้ตและรูปเดิม, ส่งความคิดเห็น, รีเฟรชรายการและตรวจจากอีกหน้าต่าง; ยืนยันว่าไม่สามารถเปลี่ยนสถานะ บันทึกโน้ต อัปโหลด/ลบรูป หรือลบความคิดเห็นได้. จากนั้น Login Editor และตรวจการลบความคิดเห็นและการอัปโหลดเดิม. SQL ไม่ถูกนำไปรันกับฐานข้อมูลจริงโดยอัตโนมัติ.

## Comment Center v2

ติดตั้งหลัง SQL `PUBLIC_EVIDENCE_COMMENTS.sql` แล้ว: รัน `supabase/COMMENT_CENTER_V2.sql` ใน SQL Editor ก่อน Merge PR เอง. ไม่มีการลบความคิดเห็นเดิม. ผู้เยี่ยมชมอ่าน/ส่ง/ตอบกลับใต้การ์ดงานได้; Editor เห็น Comment Center บน Dashboard และจำนวนยังไม่ได้อ่านทุกโปรเจกต์, กรองโปรเจกต์/สัปดาห์/สถานะ, ค้นหา, ตอบกลับ, ไปยังงาน, ลบ และอ่านทั้งหมดแล้ว. จำนวนรวมข้อความตอบกลับด้วย. อ่านแล้วแยกตามบัญชี Editor, เริ่มต้นความคิดเห็นเดิมทั้งหมดเป็นยังไม่ได้อ่าน. ตอบกลับหนึ่งระดับ; ตอบกลับข้อความย่อยจะเพิ่มในเธรดเดิม. ลบข้อความต้นทางจะลบข้อความตอบกลับด้วย. ความคิดเห็นอัปเดตผ่าน Realtime พร้อม fallback ทุก 30 วินาทีขณะเปิดแท็บ; สถานะอ่านของบัญชีซิงค์เมื่อกลับเข้าแท็บหรือรอบ polling โดยไม่เผยแพร่ตาราง read receipts. ไม่ใช่ browser push notification. ข้อจำกัด flood control เดิมยังคงอยู่. SQL ต้องรันเอง; ทดสอบจริงใน Incognito + Editor สองบัญชีหลังติดตั้ง.


## Weekly Evidence v2 — release visibility and cache diagnostics
- The weekly evidence management button is always visible when a week is displayed, but remains disabled unless the connected account is an Editor and the app is ready.
- The header displays a static release identifier and a separate JavaScript runtime indicator. A missing release identifier suggests old HTML; a missing runtime indicator suggests a stale or failed script.
- All local scripts and styles on the main/compatibility pages use a new version parameter. Explicit `v` and `build` URL parameters survive project loading.
- After merging and successful Pages deployment, `tracker-weekly-evidence-v2.html` is a fresh diagnostic entry URL containing the same markup as `index.html`. It is a version-specific snapshot, not the canonical URL; future releases should use the main page.
- No database changes; existing deletion permissions remain in effect.
