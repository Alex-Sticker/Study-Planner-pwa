/**
 * Semester tabs & archival management (mirrors reference/app/services/semesters.py).
 */
import { db as defaultDb, getSettings, updateSettings } from "../db/database.js";
import { nowIso } from "./timeUtils.js";

function semesterSortKey(code, semId) {
  const m = /^([A-Za-z]+)\s*(\d+)$/.exec(String(code || "").trim());
  if (m) return [0, m[1].toUpperCase(), Number(m[2]), Number(semId)];
  return [1, String(code || "").toUpperCase(), 0, Number(semId)];
}

export async function listSemesters(db = defaultDb) {
  const settings = await getSettings(db);
  const activeId = settings.active_semester_id;
  const rows = await db.semesters.orderBy("id").toArray();
  const events = await db.calendar_events.toArray();
  const exams = await db.exams.toArray();

  const result = rows.map((r) => {
    const sid = Number(r.id);
    return {
      ...r,
      is_current: sid === Number(activeId),
      event_count: events.filter(
        (e) =>
          Number(e.semester_id) === sid &&
          e.status === "active" &&
          e.event_type !== "commute_to" &&
          e.event_type !== "commute_home"
      ).length,
      exam_count: exams.filter((x) => Number(x.semester_id) === sid).length,
    };
  });

  result.sort((a, b) => {
    const ka = semesterSortKey(a.code, a.id);
    const kb = semesterSortKey(b.code, b.id);
    for (let i = 0; i < ka.length; i += 1) {
      if (ka[i] < kb[i]) return -1;
      if (ka[i] > kb[i]) return 1;
    }
    return 0;
  });

  if (result.length && !result.some((s) => s.is_current)) {
    result[result.length - 1].is_current = true;
  }
  return result;
}

export async function getActiveSemester(db = defaultDb) {
  const settings = await getSettings(db);
  const activeId = settings.active_semester_id;
  if (activeId != null) {
    const row = await db.semesters.get(Number(activeId));
    if (row) return { ...row };
  }
  const rows = await db.semesters.toArray();
  let chosen = null;
  if (rows.length) {
    rows.sort((a, b) => {
      const aAct = a.status === "active" ? 0 : 1;
      const bAct = b.status === "active" ? 0 : 1;
      if (aAct !== bAct) return aAct - bAct;
      return Number(b.id) - Number(a.id);
    });
    chosen = rows[0];
  } else {
    const nowS = nowIso(settings.timezone);
    const id = await db.semesters.add({
      code: "S4",
      title: "L2 Physique-Chimie · S4",
      status: "active",
      final_grade: null,
      completed_at: null,
      created_at: nowS,
    });
    chosen = await db.semesters.get(id);
  }
  await updateSettings(db, { active_semester_id: Number(chosen.id) });
  return { ...chosen };
}

export async function resolveSemesterId(db = defaultDb, semesterId = null) {
  if (semesterId != null) return Number(semesterId);
  const active = await getActiveSemester(db);
  return Number(active.id);
}

export async function createSemester(db = defaultDb, code, title = "", activate = true) {
  const cleanCode = String(code || "").trim().toUpperCase().slice(0, 24);
  if (!cleanCode) throw new Error("Укажите код семестра (например, S5).");
  const existing = await db.semesters.where("code").equals(cleanCode).first();
  if (existing) throw new Error(`Семестр ${cleanCode} уже существует.`);
  const settings = await getSettings(db);
  const cleanTitle = String(title || "").trim().slice(0, 100) || `Семестр ${cleanCode}`;
  const semId = await db.semesters.add({
    code: cleanCode,
    title: cleanTitle,
    status: "active",
    final_grade: null,
    completed_at: null,
    created_at: nowIso(settings.timezone),
  });
  if (activate) {
    await updateSettings(db, { active_semester_id: Number(semId) });
  }
  return { ...(await db.semesters.get(semId)) };
}

export async function switchSemester(db = defaultDb, semesterId) {
  const row = await db.semesters.get(Number(semesterId));
  if (!row) throw new Error(`Семестр ${semesterId} не найден.`);
  await updateSettings(db, { active_semester_id: Number(semesterId) });
  return { ...row };
}

export async function completeSemester(db = defaultDb, semesterId, finalGrade = null) {
  const row = await db.semesters.get(Number(semesterId));
  if (!row) throw new Error(`Семестр ${semesterId} не найден.`);
  let fg = null;
  if (finalGrade !== null && finalGrade !== undefined && finalGrade !== "") {
    fg = Number(finalGrade);
    if (!Number.isFinite(fg) || fg < 0 || fg > 20) {
      throw new Error("Итоговый балл должен быть в диапазоне 0–20.");
    }
  }
  const settings = await getSettings(db);
  await db.semesters.update(Number(semesterId), {
    status: "archived",
    final_grade: fg,
    completed_at: nowIso(settings.timezone),
  });
  return { ...(await db.semesters.get(Number(semesterId))) };
}

export async function reopenSemester(db = defaultDb, semesterId) {
  const row = await db.semesters.get(Number(semesterId));
  if (!row) throw new Error(`Семестр ${semesterId} не найден.`);
  await db.semesters.update(Number(semesterId), {
    status: "active",
    final_grade: null,
    completed_at: null,
  });
  await updateSettings(db, { active_semester_id: Number(semesterId) });
  return { ...(await db.semesters.get(Number(semesterId))) };
}
