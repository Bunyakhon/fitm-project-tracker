-- Roadmap V2 (approved 2026-12-05): Week 4–10 only.
-- MANUAL RUN in the Tracker Supabase SQL Editor AFTER reviewing/merging the PR.
-- This is a data-only change, not a schema migration; no automatic deploy.
-- Preserves task/week UUIDs, source_key, references, titles, details, status, notes,
-- evidence, comments, other projects, Week 1–3, and the legacy tracker.
-- Expected: 68 tasks, 10 weeks, six cross-week moves. Re-running is safe.
BEGIN;

DO $roadmap$
DECLARE
  target_project constant uuid := 'a573629b-1a34-4448-9a56-c692401b262c';
  plan constant jsonb := $plan$[
  {
    "week": 4,
    "title": "ระบบจัดการเอกสารและปฏิทินกิจกรรม",
    "goal": "ติดตามคำร้องและเอกสารให้ทุกฝ่ายเห็นข้อมูลตรงกัน พร้อมเตรียมปฏิทินสำหรับการนิเทศและการสอบ",
    "together": "สถานะนักศึกษา/เจ้าหน้าที่ + ยกเลิกคำร้อง + หนังสือขอความอนุเคราะห์/ส่งตัว + ปฏิทินกิจกรรม (F06)",
    "deliverable": "ติดตามสถานะและยกเลิกคำร้องตามสิทธิ์ได้; จัดการหนังสือในขอบเขต Mockup ที่อนุมัติ (ไม่ใช่การออกหนังสือทางการ); จัดการปฏิทินกิจกรรมได้",
    "keys": [
      "S06",
      "F01",
      "F02",
      "F03",
      "F06"
    ],
    "old": [
      "S06",
      "F01",
      "F02",
      "F03",
      "S15",
      "F04"
    ]
  },
  {
    "week": 5,
    "title": "ระบบอาจารย์ที่ปรึกษาและอาจารย์นิเทศ",
    "goal": "จัดการกระบวนการเลือก/รับนักศึกษาและผู้รับผิดชอบโครงการโดยไม่ให้บทบาททับซ้อน",
    "together": "นักศึกษาเลือกและยืนยันที่ปรึกษา + อาจารย์รับ/ยืนยันนักศึกษา + หัวหน้าภาคกำหนดอาจารย์ + ประธานจัดสรรกรณียังไม่มี + ค้นหานักศึกษา; Database → Backend/CRUD/RBAC/Super Admin → Frontend",
    "deliverable": "นักศึกษา อาจารย์ หัวหน้าภาค และประธานเห็นสถานะที่ปรึกษาตรงกัน พร้อมประวัติและสิทธิ์ที่ตรวจสอบได้; ทดสอบและตรวจรับโดยผู้ใช้",
    "keys": [
      "H02",
      "S07",
      "T01",
      "T02",
      "S08",
      "H03",
      "C01"
    ],
    "old": [
      "H02",
      "S07",
      "T01",
      "T02",
      "S08",
      "H03",
      "C01"
    ]
  },
  {
    "week": 6,
    "title": "ระบบพี่เลี้ยงและการนัดหมายนิเทศ",
    "goal": "เตรียมพี่เลี้ยง ผู้แทน และการนัดนิเทศ 2 ครั้งก่อนเริ่มบันทึกผลจริง",
    "together": "นักศึกษากรอกพี่เลี้ยง + ยืนยัน Gmail + อาจารย์ตรวจข้อมูล + กำหนดวันนิเทศ + ยืนยันนัด + มอบหมายและยืนยันผู้แทน",
    "deliverable": "ข้อมูลพี่เลี้ยงและผู้แทนถูกต้อง มีวันนิเทศครั้งที่ 1–2 และการยืนยันตามบทบาท; ใช้ปฏิทินจาก Week 4",
    "keys": [
      "S10",
      "M02",
      "T05",
      "T04",
      "M03",
      "T06",
      "M04"
    ],
    "old": [
      "S10",
      "M02",
      "T05",
      "T06",
      "M03",
      "M04",
      "T04",
      "T19"
    ]
  },
  {
    "week": 7,
    "title": "ระบบบันทึกการปฏิบัติงานและผลการนิเทศ",
    "goal": "เก็บหลักฐานระหว่างปฏิบัติงานจริงเป็นชุดเดียว ทั้งบันทึกฝึกงานและผลนิเทศ",
    "together": "บันทึกงานประจำวัน + พี่เลี้ยงตรวจ/บันทึกการขาดลา/สาย + กล้อง Responsive (T19) + บันทึกนิเทศครั้งที่ 1–2 พร้อมภาพและสร้าง PDF รายครั้ง",
    "deliverable": "นักศึกษาส่งบันทึกรายวัน/รวมเล่มได้ พี่เลี้ยงตรวจได้ อาจารย์ถ่ายภาพและบันทึกผลนิเทศครั้งที่ 1–2 พร้อมภาพ 2 รูปและ PDF แยกตามนักศึกษา",
    "keys": [
      "S11",
      "M01",
      "M05",
      "T19",
      "T07",
      "T08",
      "T09",
      "T10"
    ],
    "old": [
      "S11",
      "M01",
      "M05",
      "T07",
      "T08",
      "T09",
      "T10"
    ]
  },
  {
    "week": 8,
    "title": "ระบบจัดการโครงงาน CO-09 และการสอบ",
    "goal": "ทำเอกสารโครงงานและตารางสอบให้ใช้ข้อมูลร่วมกันตั้งแต่เสนอหัวข้อจนถึงสอบจบ",
    "together": "หัวข้อสอบ + CO-09 + Overleaf + เล่ม/โปสเตอร์ + อาจารย์เปิดอ่าน + เจ้าหน้าที่จัดสอบหัวข้อและสอบจบ; ใช้ปฏิทินจาก Week 4 และข้อมูลอาจารย์จาก Week 5",
    "deliverable": "อัปโหลดเอกสารและเปิดอ่านตามสิทธิ์ได้; จัดตารางสอบ CO-09/100% พร้อมกรรมการ 2 ท่าน วันเวลาและสถานะตาม Requirement เดิม",
    "keys": [
      "S09",
      "S18",
      "S17",
      "S13",
      "S14",
      "T17",
      "T18",
      "F09"
    ],
    "old": [
      "S09",
      "S18",
      "S17",
      "S13",
      "S14",
      "T17",
      "T18",
      "F09",
      "F06"
    ]
  },
  {
    "week": 9,
    "title": "ระบบประเมินผลและ Chatbot นักศึกษา",
    "goal": "รวบรวมการประเมินตามบทบาทและพัฒนา Shared AI Service สำหรับสอบถามขั้นตอนเอกสารสหกิจ",
    "together": "นักศึกษา/อาจารย์/พี่เลี้ยงประเมิน + S15 Student Chatbot; ใช้ Shared FITM Coop Assistant เดิมและเชื่อม Backend/NLP/API เมื่อพร้อม",
    "deliverable": "บันทึกผลประเมินครบตาม Requirement และส่งต่อข้อมูลคะแนนไป Week 10; Chatbot นักศึกษาตอบขั้นตอนเอกสารจากข้อมูลอ้างอิงที่เชื่อถือได้และผ่านการทดสอบสิทธิ์; ผู้ให้บริการ AI ยังต้องเลือก",
    "keys": [
      "S12",
      "T12",
      "T11",
      "T13",
      "T14",
      "M06",
      "S15"
    ],
    "old": [
      "S12",
      "T12",
      "T11",
      "T13",
      "T14",
      "M06",
      "F08",
      "G01"
    ]
  },
  {
    "week": 10,
    "title": "ระบบคะแนน Super Admin และ Chatbot เจ้าหน้าที่",
    "goal": "สรุปคะแนนตามน้ำหนักที่กำหนด จัดการภาพรวมและสิทธิ์ประธาน เชื่อม Chatbot เจ้าหน้าที่ และตรวจรับทั้งระบบ",
    "together": "F08 จัดการคะแนน + G01 คำนวณ 50/50 + C02 Dashboard + C03 Super Admin + F04 Staff Chatbot ใช้ Shared AI Service จาก Week 9 + Regression/UAT ทั้ง 68 ข้อ",
    "deliverable": "คำนวณคะแนน 20%+30%+10%+5%+25%+10%=100% จากข้อมูลที่ตรวจสอบได้; ประธานใช้งานตามสิทธิ์; Chatbot เจ้าหน้าที่อ่านสถานะเอกสารจริงผ่าน API ที่จำกัดสิทธิ์โดยไม่แก้ฐานข้อมูลโดยตรง; ตรวจรับโดยผู้ใช้",
    "keys": [
      "F08",
      "G01",
      "C02",
      "C03",
      "F04"
    ],
    "old": [
      "C02",
      "C03"
    ]
  }
]$plan$::jsonb;
  before_plan jsonb;
  after_plan jsonb;
  actual_plan jsonb;
  n integer;
  changed_tasks integer;
  changed_weeks integer;
BEGIN
  -- Lock only the relevant project, target weeks and task rows during the update.
  PERFORM id FROM public.tracker_custom_projects WHERE id = target_project FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Target project not found'; END IF;
  PERFORM id FROM public.tracker_custom_weeks
    WHERE project_id = target_project AND position BETWEEN 4 AND 10 FOR UPDATE;
  PERFORM t.id FROM public.tracker_custom_tasks t
    JOIN public.tracker_custom_weeks w ON w.id = t.week_id
    WHERE w.project_id = target_project AND w.position BETWEEN 4 AND 10 FOR UPDATE OF t;
  SELECT count(*) INTO n FROM public.tracker_custom_weeks WHERE project_id = target_project;
  IF n <> 10 THEN RAISE EXCEPTION 'Expected 10 weeks, found %', n; END IF;
  SELECT count(*) INTO n FROM public.tracker_custom_tasks t
    JOIN public.tracker_custom_weeks w ON w.id = t.week_id WHERE w.project_id = target_project;
  IF n <> 68 THEN RAISE EXCEPTION 'Expected 68 tasks, found %', n; END IF;

  SELECT jsonb_object_agg(p->>'week', p->'old'), jsonb_object_agg(p->>'week', p->'keys')
    INTO before_plan, after_plan FROM jsonb_array_elements(plan) AS a(p);
  SELECT jsonb_object_agg(s.week, s.keys) INTO actual_plan FROM (
    SELECT w.position AS week, jsonb_agg(t.source_key ORDER BY t.position, t.id) AS keys
    FROM public.tracker_custom_weeks w JOIN public.tracker_custom_tasks t ON t.week_id = w.id
    WHERE w.project_id = target_project AND w.position BETWEEN 4 AND 10
    GROUP BY w.position
  ) s;
  IF actual_plan IS DISTINCT FROM before_plan AND actual_plan IS DISTINCT FROM after_plan THEN
    RAISE EXCEPTION 'Current Week 4–10 assignment differs from both reviewed roadmaps; no changes applied';
  END IF;

  -- Update existing rows in place, not delete/reinsert.
  WITH desired AS (
    SELECT (p->>'week')::integer AS week, k.source_key, k.ordinality::integer AS position
    FROM jsonb_array_elements(plan) AS a(p)
    CROSS JOIN LATERAL jsonb_array_elements_text(p->'keys') WITH ORDINALITY AS k(source_key, ordinality)
  )
  UPDATE public.tracker_custom_tasks t
  SET week_id = destination.id, position = d.position
  FROM desired d
  JOIN public.tracker_custom_weeks destination
    ON destination.project_id = target_project AND destination.position = d.week
  JOIN public.tracker_custom_weeks source
    ON source.project_id = target_project AND source.position BETWEEN 4 AND 10
  WHERE t.source_key = d.source_key AND t.week_id = source.id
    AND (t.week_id, t.position) IS DISTINCT FROM (destination.id, d.position);
  GET DIAGNOSTICS changed_tasks = ROW_COUNT;

  UPDATE public.tracker_custom_weeks w
  SET title = p.title, goal = p.goal, together = p.together, deliverable = p.deliverable
  FROM jsonb_to_recordset(plan) AS p(week integer, title text, goal text, together text, deliverable text)
  WHERE w.project_id = target_project AND w.position = p.week AND w.position BETWEEN 4 AND 10
    AND (w.title, w.goal, w.together, w.deliverable)
      IS DISTINCT FROM (p.title, p.goal, p.together, p.deliverable);
  GET DIAGNOSTICS changed_weeks = ROW_COUNT;

  SELECT jsonb_object_agg(s.week, s.keys) INTO actual_plan FROM (
    SELECT w.position AS week, jsonb_agg(t.source_key ORDER BY t.position, t.id) AS keys
    FROM public.tracker_custom_weeks w JOIN public.tracker_custom_tasks t ON t.week_id = w.id
    WHERE w.project_id = target_project AND w.position BETWEEN 4 AND 10 GROUP BY w.position
  ) s;
  IF actual_plan IS DISTINCT FROM after_plan THEN
    RAISE EXCEPTION 'Post-update verification failed; transaction rolled back';
  END IF;
  SELECT count(*) INTO n FROM public.tracker_custom_tasks t
    JOIN public.tracker_custom_weeks w ON w.id = t.week_id WHERE w.project_id = target_project;
  IF n <> 68 THEN RAISE EXCEPTION 'Task count changed; transaction rolled back'; END IF;
  RAISE NOTICE 'Roadmap verified: % task rows and % week rows updated; 68 tasks preserved', changed_tasks, changed_weeks;
END;
$roadmap$;

COMMIT;

-- Read-only verification output (expected counts: 7,8,6,5,7,7,8,8,7,5).
SELECT w.position AS week, w.title, count(t.id) AS requirements,
       count(t.id) FILTER (WHERE t.status = 'completed') AS completed,
       array_agg(t.source_key ORDER BY t.position, t.id) AS requirement_order
FROM public.tracker_custom_weeks w
LEFT JOIN public.tracker_custom_tasks t ON t.week_id = w.id
WHERE w.project_id = 'a573629b-1a34-4448-9a56-c692401b262c'::uuid
GROUP BY w.id, w.position, w.title
ORDER BY w.position;
