/**
 * Explicitly labeled synthetic demo week seeder.
 * Exact parity with reference/app/services/seed_demo.py.
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { createTask } from "./checkin.js";
import { recomputeCommutesForDay } from "./commute.js";
import { createEvent } from "./events.js";
import { syncRemindersForDay } from "./reminders.js";
import { resolveSemesterId } from "./semesters.js";
import { syncSundayProgramming } from "./sundayProgramming.js";
import { addDays, dayIso, nowDate, nowIso, parseDate, toIso, weekBounds, weekdayMon0 } from "./timeUtils.js";

async function ensureSubject(
  db,
  semesterId,
  name,
  ueCode,
  isOfficial = true,
  isProgramming = false,
  difficulty = 3,
  weakTopics = []
) {
  const sid = Number(semesterId);
  const rows = await db.subjects.where("semester_id").equals(sid).toArray();
  const existing = rows.find((r) => r.name === name);
  if (existing) return Number(existing.id);
  const id = await db.subjects.add({
    semester_id: sid,
    name,
    ue_code: ueCode,
    coefficient: null,
    ects: null,
    is_in_official_schedule: isOfficial ? 1 : 0,
    is_programming: isProgramming ? 1 : 0,
    cm_attendance_default: "self_study",
    difficulty,
    weak_topics: weakTopics,
    absence_count: 0,
  });
  return Number(id);
}

export async function clearDemoData(db = defaultDb, semesterId = null) {
  const sid = await resolveSemesterId(db, semesterId);
  const demoEvs = (await db.calendar_events.where("semester_id").equals(sid).toArray()).filter((e) => Boolean(e.is_demo));
  for (const ev of demoEvs) {
    const rems = await db.reminders.where("event_id").equals(ev.id).toArray();
    for (const r of rems) await db.reminders.update(r.id, { status: "cancelled" });
  }
  const tasks = await db.tasks.where("semester_id").equals(sid).toArray();
  for (const t of tasks) if (t.is_demo) await db.tasks.delete(t.id);
  const exams = await db.exams.where("semester_id").equals(sid).toArray();
  for (const ex of exams) if (ex.is_demo) await db.exams.delete(ex.id);
  const mats = await db.materials.where("semester_id").equals(sid).toArray();
  for (const m of mats) if (m.is_demo) await db.materials.delete(m.id);
  const grades = await db.grades.where("semester_id").equals(sid).toArray();
  let clearedGrades = 0;
  for (const g of grades) {
    if (g.is_demo) {
      await db.grades.delete(g.id);
      clearedGrades += 1;
    }
  }
  for (const ev of demoEvs) await db.calendar_events.delete(ev.id);
  return { cleared_events: demoEvs.length, cleared_grades: clearedGrades };
}

export async function seedDemoGrades(db = defaultDb, referenceMonday = null, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId);
  const [monday] = weekBounds(referenceMonday == null ? nowDate(tz) : parseDate(referenceMonday, tz));

  const existingDemo = (await db.grades.where("semester_id").equals(sid).toArray()).some((g) => Boolean(g.is_demo));
  if (existingDemo) return { already_seeded: true, grades_created: 0 };

  const sElec = await ensureSubject(db, sid, "Électronique", "UE Électronique", true, false, 4, ["Quadripôles", "Filtres RC"]);
  const sChem = await ensureSubject(db, sid, "Chimie", "UE Chimie", true, false, 3, ["Cinétique"]);
  const sMath = await ensureSubject(db, sid, "Mathématiques", "UE Mathématiques", true, false, 4, ["Séries de Fourier"]);
  const sPhys = await ensureSubject(db, sid, "Physique", "UE Physique", true, false, 4, []);
  const sPy = await ensureSubject(db, sid, "Python", "UE Info (демо)", true, true, 2, []);

  const d = (offset) => addDays(monday, offset);
  const nowS = nowIso(tz);
  const demoGrades = [
    [sElec, "Électronique", "CC1", 11.5, 1.0, d(-21)],
    [sElec, "Électronique", "TP", 14.5, 1.0, d(-10)],
    [sElec, "Électronique", "Partiel", 13.25, 2.0, d(-3)],
    [sChem, "Chimie", "CC1", 9.5, 1.0, d(-19)],
    [sChem, "Chimie", "CC2", 14.0, 1.5, d(-6)],
    [sMath, "Mathématiques", "CC1", 12.5, 1.0, d(-18)],
    [sMath, "Mathématiques", "Partiel", 15.5, 2.0, d(-4)],
    [sPhys, "Physique", "TP", 16.0, 1.0, d(-12)],
    [sPhys, "Physique", "CC2", 15.25, 1.5, d(-2)],
    [sPy, "Python", "TP", 17.5, 1.0, d(-5)],
  ];

  for (const [subjId, subjName, examTitle, score, weight, gradedAt] of demoGrades) {
    await db.grades.add({
      semester_id: sid,
      subject_id: subjId,
      subject_name: subjName,
      exam_title: examTitle,
      score,
      max_score: 20,
      weight,
      graded_at: gradedAt,
      notes: "Демо-оценка",
      is_demo: true,
      created_at: nowS,
      updated_at: nowS,
    });
  }
  return { already_seeded: false, grades_created: demoGrades.length };
}

export async function seedDemoWeek(db = defaultDb, referenceMonday = null, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId);
  const [monday] = weekBounds(referenceMonday == null ? nowDate(tz) : parseDate(referenceMonday, tz));

  const existingDemo = (await db.calendar_events.where("semester_id").equals(sid).toArray()).some((e) => Boolean(e.is_demo));
  if (existingDemo) return { already_seeded: true, monday };

  const sElec = await ensureSubject(db, sid, "Électronique", "UE Électronique", true, false, 4, ["Quadripôles", "Filtres RC"]);
  const sChem = await ensureSubject(db, sid, "Chimie", "UE Chimie", true, false, 3, ["Cinétique"]);
  const sMath = await ensureSubject(db, sid, "Mathématiques", "UE Mathématiques", true, false, 4, ["Séries de Fourier"]);
  const sPhys = await ensureSubject(db, sid, "Physique", "UE Physique", true, false, 4, []);
  const sPy = await ensureSubject(db, sid, "Python", "UE Info (демо)", true, true, 2, []);
  await ensureSubject(db, sid, "SystemVerilog", "Доп. курс", false, true, 3, []);

  const d = (offset) => addDays(monday, offset);

  const demoClasses = [
    [sElec, "CM Électronique", "CM", "self_study", d(0), "08:30", "10:30", "A", "Amphi 1", "Теория цепей"],
    [sElec, "TD Électronique", "TD", "in_person", d(0), "10:45", "12:45", "B", "B204", "Метод узловых потенциалов"],
    [sPhys, "TP Physique", "TP", "in_person", d(0), "14:00", "16:00", "P", "P108", "Интерферометр"],
    [sMath, "TD Mathématiques", "TD", "in_person", d(1), "08:30", "10:30", "C", "C102", "Séries de Fourier"],
    [sChem, "CM Chimie", "CM", "self_study", d(1), "10:45", "12:45", "A", "Amphi 2", "Cinétique chimique"],
    [sPhys, "TD Physique", "TD", "in_person", d(1), "14:00", "16:00", "P", "P205", "Optique ondulatoire"],
    [sChem, "TD Chimie", "TD", "in_person", d(2), "10:45", "12:45", "C", "C204", "Équilibres chimiques"],
    [sMath, "CM Mathématiques", "CM", "self_study", d(3), "08:30", "10:30", "A", "Amphi 1", "Intégrales multiples"],
    [sChem, "TD Chimie", "TD", "in_person", d(3), "10:45", "12:45", "C", "C204", "Thermodynamique"],
    [sElec, "TP Électronique (4 ч)", "TP", "in_person", d(3), "14:00", "18:00", "B", "B110", "Oscilloscope et filtres"],
    [sElec, "TD Électronique", "TD", "in_person", d(4), "08:30", "10:30", "B", "B204", "Filtres actifs"],
    [sMath, "TD Mathématiques", "TD", "in_person", d(4), "10:45", "12:45", "C", "C102", "Exercices révision"],
  ];

  const createdEvents = {};
  for (const [subj, title, etype, mode, dayD, st, en, bld, room, topic] of demoClasses) {
    const ev = await createEvent(
      db,
      {
        source_layer: "official",
        subject_id: subj,
        title,
        event_type: etype,
        is_demo: true,
        attendance_mode: mode,
        start_at: toIso(dayIso(dayD, st, tz), tz),
        end_at: toIso(dayIso(dayD, en, tz), tz),
        building: bld,
        room,
        topic,
        notes: "Демонстрационная пара (не реальное расписание S4).",
      },
      sid
    );
    createdEvents[`${weekdayMon0(dayD)}:${title}`] = ev;
  }

  const monE1 = await createEvent(
    db,
    {
      source_layer: "auto_plan",
      subject_id: sElec,
      title: "Électronique: метод из TD и задача с ошибкой",
      event_type: "self_study",
      is_demo: true,
      start_at: toIso(dayIso(d(0), "17:30", tz), tz),
      end_at: toIso(dayIso(d(0), "18:30", tz), tz),
      topic: "Восстановить по памяти метод и перерешать ошибку",
    },
    sid
  );
  await createTask(
    db,
    {
      subject_id: sElec,
      linked_event_id: createdEvents["0:TD Électronique"].id,
      scheduled_event_id: monE1.id,
      title: "Метод из TD и задача с ошибкой",
      action_text: "Восстановить по памяти шаги метода и решить 4 упражнения без подсказки",
      material_ref: "Демо: PDF TD3 Électronique",
      done_criterion: "Верный ответ без подсказки, единицы и знаки проверены",
      category: "self_study",
      estimated_min: 60,
      progress_pct: 0,
      remaining_min: 60,
      priority_score: 82.0,
      is_demo: true,
    },
    sid
  );

  const tueChem = await createEvent(
    db,
    {
      source_layer: "auto_plan",
      subject_id: sChem,
      title: "Chimie: разобрать конспект CM до TD",
      event_type: "self_study",
      is_demo: true,
      start_at: toIso(dayIso(d(1), "17:30", tz), tz),
      end_at: toIso(dayIso(d(1), "18:30", tz), tz),
      topic: "Cinétique chimique",
    },
    sid
  );
  await createTask(
    db,
    {
      subject_id: sChem,
      linked_event_id: createdEvents["2:TD Chimie"].id,
      scheduled_event_id: tueChem.id,
      title: "Разобрать конспект CM Chimie",
      action_text: "Выполнить 4 пункта конспекта и формулы до TD в среду",
      material_ref: "Демо: конспект CM Chimie",
      done_criterion: "Могу объяснить понятия без конспекта",
      category: "self_study",
      estimated_min: 60,
      progress_pct: 75,
      completed_units: 3,
      total_units: 4,
      remaining_min: 15,
      status: "partial",
      due_at: toIso(dayIso(d(2), "10:45", tz), tz),
      priority_score: 85.0,
      is_demo: true,
    },
    sid
  );

  const tueMath = await createEvent(
    db,
    {
      source_layer: "auto_plan",
      subject_id: sMath,
      title: "Mathématiques: практика без подсказок",
      event_type: "review",
      is_demo: true,
      start_at: toIso(dayIso(d(1), "18:45", tz), tz),
      end_at: toIso(dayIso(d(1), "19:30", tz), tz),
      topic: "Séries de Fourier",
    },
    sid
  );
  await createTask(
    db,
    {
      subject_id: sMath,
      scheduled_event_id: tueMath.id,
      title: "Mathématiques: 4 задачи из TD",
      action_text: "Решить задачи на ряды Фурье без конспекта",
      material_ref: "Демо: листок TD Mathématiques",
      done_criterion: "Все задачи сошлись с ответом",
      category: "review",
      estimated_min: 45,
      progress_pct: 0,
      remaining_min: 45,
      priority_score: 70.0,
      is_demo: true,
    },
    sid
  );

  const tuePy = await createEvent(
    db,
    {
      source_layer: "auto_plan",
      subject_id: sPy,
      title: "Python: практика (срок — пятница)",
      event_type: "homework",
      is_demo: true,
      start_at: toIso(dayIso(d(1), "19:45", tz), tz),
      end_at: toIso(dayIso(d(1), "20:30", tz), tz),
      topic: "Численное решение уравнений",
    },
    sid
  );
  await createTask(
    db,
    {
      subject_id: sPy,
      scheduled_event_id: tuePy.id,
      title: "Python: сдать практику",
      action_text: "Дописать функцию и прогнать 3 теста",
      material_ref: "Демо: ноутбук Python",
      done_criterion: "Все тесты проходят, файл готов к сдаче",
      category: "homework",
      estimated_min: 45,
      progress_pct: 0,
      remaining_min: 45,
      due_at: toIso(dayIso(d(4), "18:00", tz), tz),
      priority_score: 90.0,
      is_demo: true,
    },
    sid
  );

  const wedExamPrep = await createEvent(
    db,
    {
      source_layer: "auto_plan",
      subject_id: sElec,
      title: "Подготовка к Partiel Électronique (демо)",
      event_type: "exam",
      attendance_mode: "self_study",
      is_demo: true,
      start_at: toIso(dayIso(d(2), "17:30", tz), tz),
      end_at: toIso(dayIso(d(2), "18:30", tz), tz),
      topic: "Повторить Quadripôles и прошлый Partiel (демо)",
      notes: "Демо-блок подготовки к экзамену (самостоятельно дома).",
    },
    sid
  );
  await createTask(
    db,
    {
      subject_id: sElec,
      scheduled_event_id: wedExamPrep.id,
      title: "Подготовка к Partiel Électronique (демо)",
      action_text: "Разобрать билет прошлого года и повторить формулы фильтров",
      material_ref: "Демо: annales Électronique",
      done_criterion: "2 задачи экзаменационного уровня решены без подсказки",
      category: "review",
      estimated_min: 60,
      progress_pct: 25,
      completed_units: 1,
      total_units: 4,
      remaining_min: 45,
      status: "partial",
      due_at: toIso(dayIso(d(9), "09:00", tz), tz),
      priority_score: 95.0,
      is_demo: true,
    },
    sid
  );

  await db.exams.add({
    semester_id: sid,
    subject_id: sElec,
    title: "Partiel Électronique (демо)",
    exam_at: toIso(dayIso(d(9), "09:00", tz), tz),
    duration_min: 120,
    room: "Amphi A",
    weight: 2.0,
    buffer_days: 3,
    is_demo: true,
  });
  await db.exams.add({
    semester_id: sid,
    subject_id: sMath,
    title: "Contrôle Mathématiques (демо)",
    exam_at: toIso(dayIso(d(12), "10:45", tz), tz),
    duration_min: 90,
    room: "C102",
    weight: 1.5,
    buffer_days: 3,
    is_demo: true,
  });

  const nowS = nowIso(tz);
  for (const [subj, kind, title, doneEx, totEx] of [
    [sElec, "TD", "TD3 Électronique — Quadripôles (демо)", 3, 4],
    [sChem, "CM", "CM Cinétique chimique (демо)", 2, 4],
    [sPhys, "TP", "TP Interféromètre (демо)", 0, 1],
  ]) {
    await db.materials.add({
      semester_id: sid,
      subject_id: subj,
      kind,
      title,
      url_or_ref: "",
      notes: "Демо-материал",
      done_exercises: doneEx,
      total_exercises: totEx,
      is_demo: true,
      created_at: nowS,
    });
  }

  for (let i = 0; i < 7; i += 1) {
    await recomputeCommutesForDay(db, d(i), sid);
    await syncRemindersForDay(db, d(i), sid);
  }
  await syncSundayProgramming(db, d(6), sid);

  return { already_seeded: false, monday, events_created: demoClasses.length + 4 };
}
