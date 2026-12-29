/**
 * Deterministic exam priority engine (zero AI).
 * Exact parity with reference/app/services/exam_priority.py.
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { resolveSemesterId } from "./semesters.js";
import { diffDays, nowDate, parseDate, parseIso, roundHalfToEven } from "./timeUtils.js";

const OPEN_DEBT_STATUSES = new Set(["not_started", "in_progress", "partial", "postponed", "repeat"]);

export async function computeExamPriorities(db = defaultDb, refDate = null, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const today = refDate == null ? nowDate(tz) : parseDate(refDate, tz);
  const sid = await resolveSemesterId(db, semesterId);

  const exams = (await db.exams.where("semester_id").equals(sid).toArray()).sort((a, b) =>
    String(a.exam_at || "").localeCompare(String(b.exam_at || ""))
  );
  const subjects = await db.subjects.where("semester_id").equals(sid).toArray();
  const tasks = await db.tasks.where("semester_id").equals(sid).toArray();
  const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));

  const items = [];
  const missingData = [];
  const upcomingDates = [];

  for (const e of exams) {
    const examDt = parseIso(e.exam_at, tz);
    const daysLeft = diffDays(examDt.dateStr, today);
    if (daysLeft < -1) continue;

    const sub = e.subject_id != null ? subjMap.get(Number(e.subject_id)) : null;
    const rawCoeff = e.weight != null ? e.weight : sub?.coefficient;
    let coeffVal;
    if (rawCoeff == null) {
      coeffVal = 1.0;
      missingData.push(
        `Не задан официальный коэффициент для «${sub?.name || e.title}» (временно 1.0).`
      );
    } else {
      coeffVal = Math.max(0.5, Number(rawCoeff));
    }

    let weakTopics = [];
    if (Array.isArray(sub?.weak_topics)) {
      weakTopics = sub.weak_topics;
    } else if (typeof sub?.weak_topics_json === "string") {
      try {
        weakTopics = JSON.parse(sub.weak_topics_json || "[]");
      } catch {
        weakTopics = [];
      }
    }

    // In SQL, WHERE subject_id = NULL matches 0 rows
    const openDebts =
      e.subject_id == null
        ? 0
        : tasks.filter(
            (t) => Number(t.subject_id) === Number(e.subject_id) && OPEN_DEBT_STATUSES.has(t.status)
          ).length;

    const urgency = 100.0 / Math.max(1, daysLeft);
    const weakBonus = weakTopics.length * 6.0;
    const debtBonus = Math.min(20.0, openDebts * 4.0);
    const score = roundHalfToEven(urgency * coeffVal + weakBonus + debtBonus, 1);

    const bufferDays = Math.trunc(Number(e.buffer_days || 3));
    const inExamBuffer = daysLeft >= 0 && daysLeft <= bufferDays;
    let recommendedShare;
    let phase;
    if (daysLeft <= bufferDays) {
      recommendedShare = 60;
      phase = "Финальное повторение, разбор ошибок и пробный экзамен на время";
    } else if (daysLeft <= 14) {
      recommendedShare = 45;
      phase = "Топ-приоритет недели: практика без подсказок и annales";
    } else if (daysLeft <= 28) {
      recommendedShare = 25;
      phase = "Плавное усиление (+20–30% времени на повторение)";
    } else {
      recommendedShare = 15;
      phase = "Обычный темп программы";
    }

    upcomingDates.push([examDt.dateStr, e.title]);
    items.push({
      exam_id: e.id,
      subject_id: e.subject_id ?? null,
      subject_name: sub?.name || e.title,
      ue_code: sub?.ue_code || "",
      title: e.title,
      exam_at: e.exam_at,
      room: e.room || "",
      days_left: daysLeft,
      weight_used: coeffVal,
      weak_topics: weakTopics,
      open_debts: openDebts,
      priority_score: score,
      in_exam_buffer: inExamBuffer,
      recommended_share_pct: recommendedShare,
      phase,
      is_demo: Boolean(e.is_demo),
    });
  }

  items.sort((a, b) => b.priority_score - a.priority_score);
  upcomingDates.sort((a, b) => a[0].localeCompare(b[0]));

  const collisions = [];
  for (let i = 0; i < upcomingDates.length - 1; i += 1) {
    const [d1, t1] = upcomingDates[i];
    const [d2, t2] = upcomingDates[i + 1];
    const gap = diffDays(d2, d1);
    if (gap >= 0 && gap <= 4) {
      collisions.push(
        `Плотный график: «${t1}» (${d1}) и «${t2}» (${d2}) — всего ${gap} дн. между ними. Заранее перераспредели нагрузку.`
      );
    }
  }

  return {
    reference_date: today,
    formula: "score = (100 / max(1, days_left)) × weight + 6 × weak_topics + min(20, 4 × open_debts)",
    items,
    collisions,
    missing_data_notes: [...new Set(missingData)],
  };
}
