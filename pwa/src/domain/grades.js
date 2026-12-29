/**
 * Exam grades tracking & averages service (per-subject, semester, and annual /20).
 * Exact parity with reference/app/services/grades.py.
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { getActiveSemester, resolveSemesterId } from "./semesters.js";
import { nowDate, nowIso, parseDate, roundHalfToEven } from "./timeUtils.js";

const SEM_CODE_RE = /^S(\d+)$/i;

export function academicYearBucket(code) {
  const m = SEM_CODE_RE.exec(String(code || "").trim());
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isInteger(n) || n <= 0) return null;
  return Math.floor((n + 1) / 2);
}

function semesterAveragesFromRows(rows, subjMap) {
  const groups = new Map();
  const flatGrades = [];

  for (const r of rows) {
    const linked = r.subject_id != null ? subjMap.get(Number(r.subject_id)) : null;
    let maxS = Number(r.max_score ?? 20);
    if (!Number.isFinite(maxS) || maxS <= 0) maxS = 20.0;
    const score = Number(r.score || 0);
    let weight = Number(r.weight ?? 1);
    if (!Number.isFinite(weight) || weight <= 0) weight = 1.0;

    const score20 = roundHalfToEven((score / maxS) * 20.0, 2);
    const displayName = String(linked?.name || r.subject_name || "").trim();
    const key = r.subject_id != null ? `id:${r.subject_id}` : `name:${displayName.toLowerCase()}`;

    const gradeItem = {
      id: Number(r.id),
      semester_id: Number(r.semester_id),
      subject_id: r.subject_id ?? null,
      subject_name: displayName,
      exam_title: r.exam_title || "",
      score: roundHalfToEven(score, 2),
      max_score: roundHalfToEven(maxS, 2),
      score_20: score20,
      weight: roundHalfToEven(weight, 2),
      graded_at: r.graded_at || "",
      notes: r.notes || "",
      created_at: r.created_at || "",
      updated_at: r.updated_at || "",
    };
    flatGrades.push(gradeItem);

    if (!groups.has(key)) {
      const rawCoeff = linked?.coefficient;
      const hasCoeff = rawCoeff != null && Number(rawCoeff) > 0;
      groups.set(key, {
        subject_id: r.subject_id ?? null,
        subject_name: displayName,
        ue_code: linked?.ue_code || "",
        subject_coefficient: hasCoeff ? roundHalfToEven(Number(rawCoeff), 2) : 1.0,
        has_custom_coeff: hasCoeff,
        grades: [],
      });
    }
    groups.get(key).grades.push(gradeItem);
  }

  const subjectList = [];
  for (const grp of groups.values()) {
    const gs = grp.grades;
    const wSum = gs.reduce((acc, g) => acc + g.weight, 0);
    const weightedAvg =
      wSum > 0 ? roundHalfToEven(gs.reduce((acc, g) => acc + g.score_20 * g.weight, 0) / wSum, 2) : 0.0;
    const arithAvg =
      gs.length > 0 ? roundHalfToEven(gs.reduce((acc, g) => acc + g.score_20, 0) / gs.length, 2) : 0.0;
    const scores = gs.map((g) => g.score_20);
    const trend = scores.length >= 2 ? roundHalfToEven(scores[scores.length - 1] - scores[0], 2) : null;
    const status = weightedAvg >= 14.0 ? "target" : weightedAvg >= 10.0 ? "pass" : "risk";
    subjectList.push({
      ...grp,
      average_20: weightedAvg,
      arithmetic_20: arithAvg,
      min_20: scores.length ? Math.min(...scores) : 0.0,
      max_20: scores.length ? Math.max(...scores) : 0.0,
      grade_count: gs.length,
      trend_delta: trend,
      status,
    });
  }

  subjectList.sort((a, b) => a.subject_name.toLowerCase().localeCompare(b.subject_name.toLowerCase()));

  let overallWeighted = null;
  let overallArithmetic = null;
  const usesCoeffs = subjectList.some((s) => s.has_custom_coeff);
  if (subjectList.length > 0) {
    const cwSum = subjectList.reduce((acc, s) => acc + s.subject_coefficient, 0);
    overallWeighted =
      cwSum > 0
        ? roundHalfToEven(subjectList.reduce((acc, s) => acc + s.average_20 * s.subject_coefficient, 0) / cwSum, 2)
        : null;
    overallArithmetic = roundHalfToEven(
      subjectList.reduce((acc, s) => acc + s.average_20, 0) / subjectList.length,
      2
    );
  }

  return {
    subjects: subjectList,
    grades: flatGrades,
    overall_average_20: overallWeighted,
    overall_arithmetic_20: overallArithmetic,
    uses_subject_coefficients: usesCoeffs,
  };
}

async function computeAnnualSummary(db, activeSem) {
  const targetBucket = academicYearBucket(activeSem.code);
  const semRows = await db.semesters.orderBy("id").toArray();
  const allSubjects = await db.subjects.toArray();
  const subjMap = new Map(allSubjects.map((s) => [Number(s.id), s]));

  const annualItems = [];
  for (const sr of semRows) {
    const semCode = String(sr.code || "");
    const semBucket = academicYearBucket(semCode);
    if (targetBucket !== null && semBucket !== null && semBucket !== targetBucket) {
      continue;
    }
    const sid = Number(sr.id);
    const gRows = (await db.grades.where("semester_id").equals(sid).toArray()).sort(
      (a, b) => String(a.graded_at || "").localeCompare(String(b.graded_at || "")) || Number(a.id) - Number(b.id)
    );
    if (gRows.length > 0) {
      const calc = semesterAveragesFromRows(gRows, subjMap);
      if (calc.overall_average_20 !== null) {
        annualItems.push({
          id: sid,
          code: semCode,
          title: sr.title,
          average_20: calc.overall_average_20,
          arithmetic_20: calc.overall_arithmetic_20,
          grade_count: gRows.length,
          source: "grades",
        });
      }
    } else if (sr.final_grade != null) {
      const fg = roundHalfToEven(Number(sr.final_grade), 2);
      annualItems.push({
        id: sid,
        code: semCode,
        title: sr.title,
        average_20: fg,
        arithmetic_20: fg,
        grade_count: 0,
        source: "final_grade",
      });
    }
  }

  let annualAvg = null;
  let annualArith = null;
  if (annualItems.length > 0) {
    annualAvg = roundHalfToEven(annualItems.reduce((acc, x) => acc + x.average_20, 0) / annualItems.length, 2);
    annualArith = roundHalfToEven(annualItems.reduce((acc, x) => acc + x.arithmetic_20, 0) / annualItems.length, 2);
  }

  return {
    year_label: targetBucket !== null ? `L${targetBucket}` : "YEAR",
    annual_average_20: annualAvg,
    annual_arithmetic_20: annualArith,
    annual_semesters: annualItems,
  };
}

export async function getGradesProgress(db = defaultDb, semesterId = null) {
  let sem;
  if (semesterId != null) {
    sem = (await db.semesters.get(Number(semesterId))) || (await getActiveSemester(db));
  } else {
    sem = await getActiveSemester(db);
  }
  const sid = Number(sem.id);

  const subRows = await db.subjects.where("semester_id").equals(sid).toArray();
  const subjMap = new Map(subRows.map((s) => [Number(s.id), s]));
  const rows = (await db.grades.where("semester_id").equals(sid).toArray()).sort(
    (a, b) => String(a.graded_at || "").localeCompare(String(b.graded_at || "")) || Number(a.id) - Number(b.id)
  );
  const calc = semesterAveragesFromRows(rows, subjMap);
  const subjectList = calc.subjects;
  const flatGrades = calc.grades;
  const overallAvg = calc.overall_average_20;
  const overallArith = calc.overall_arithmetic_20;

  const knownSet = new Set();
  for (const r of subRows) {
    if ((r.ue_code || "") !== "__SCHEDULE__") {
      const n = String(r.name || "").trim();
      if (n) knownSet.add(n);
    }
  }
  for (const s of subjectList) {
    if (s.subject_name) knownSet.add(s.subject_name);
  }
  const knownSubjects = [...knownSet].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));

  const bestSubj = subjectList.length
    ? subjectList.reduce((best, s) => (s.average_20 > best.average_20 ? s : best), subjectList[0])
    : null;
  const lowSubj = subjectList.length
    ? subjectList.reduce((low, s) => (s.average_20 < low.average_20 ? s : low), subjectList[0])
    : null;
  const belowPass = subjectList.filter((s) => s.average_20 < 10.0).length;
  const annual = await computeAnnualSummary(db, sem);

  return {
    semester: { ...sem },
    summary: {
      overall_average_20: overallAvg,
      overall_arithmetic_20: overallArith,
      uses_subject_coefficients: calc.uses_subject_coefficients,
      annual_average_20: annual.annual_average_20,
      annual_arithmetic_20: annual.annual_arithmetic_20,
      annual_year_label: annual.year_label,
      annual_semesters: annual.annual_semesters,
      total_grades: flatGrades.length,
      total_subjects: subjectList.length,
      target_min: 14.0,
      target_max: 16.0,
      pass_threshold: 10.0,
      delta_to_14: overallAvg !== null ? roundHalfToEven(14.0 - overallAvg, 2) : null,
      delta_to_16: overallAvg !== null ? roundHalfToEven(16.0 - overallAvg, 2) : null,
      best_subject: bestSubj ? { subject_name: bestSubj.subject_name, average_20: bestSubj.average_20 } : null,
      lowest_subject: lowSubj ? { subject_name: lowSubj.subject_name, average_20: lowSubj.average_20 } : null,
      below_pass_count: belowPass,
    },
    subjects: subjectList,
    grades: flatGrades,
    known_subjects: knownSubjects,
  };
}

async function resolveSubjectLink(db, sid, subjectId, subjectName) {
  const cleanName = String(subjectName || "").trim();
  if (subjectId != null && subjectId !== "") {
    const row = await db.subjects.get(Number(subjectId));
    if (row && Number(row.semester_id) === sid) {
      return [Number(row.id), String(row.name)];
    }
  }
  if (!cleanName) throw new Error("Укажите название предмета.");
  const rows = await db.subjects.where("semester_id").equals(sid).toArray();
  const match = rows.find((r) => String(r.name || "").toLowerCase() === cleanName.toLowerCase());
  if (match) return [Number(match.id), String(match.name)];
  return [null, cleanName];
}

export async function createGrade(db = defaultDb, payload = {}, semesterId = null) {
  const settings = await getSettings(db);
  const sid = await resolveSemesterId(db, semesterId);
  const [subjId, cleanName] = await resolveSubjectLink(
    db,
    sid,
    payload.subject_id,
    String(payload.subject_name || "")
  );

  const maxScore = payload.max_score != null ? Number(payload.max_score) : 20.0;
  if (!Number.isFinite(maxScore) || maxScore <= 0) throw new Error("Максимальный балл должен быть больше 0.");
  const score = Number(payload.score);
  if (!Number.isFinite(score) || score < 0 || score > maxScore) {
    throw new Error(`Оценка должна быть в диапазоне 0–${maxScore}.`);
  }
  const weight = payload.weight != null ? Number(payload.weight) : 1.0;
  if (!Number.isFinite(weight) || weight <= 0) throw new Error("Вес (коэффициент) должен быть больше 0.");

  const gradedAt = payload.graded_at ? parseDate(payload.graded_at, settings.timezone) : nowDate(settings.timezone);
  let examTitle = String(payload.exam_title || "").trim();
  if (!examTitle) {
    const rows = await db.grades.where("semester_id").equals(sid).toArray();
    const cnt = rows.filter((g) => String(g.subject_name || "").toLowerCase() === cleanName.toLowerCase()).length;
    examTitle = `#${cnt + 1}`;
  }
  const notes = String(payload.notes || "").trim();
  const nowS = nowIso(settings.timezone);

  const id = await db.grades.add({
    semester_id: sid,
    subject_id: subjId,
    subject_name: cleanName,
    exam_title: examTitle,
    score,
    max_score: maxScore,
    weight,
    graded_at: gradedAt,
    notes,
    created_at: nowS,
    updated_at: nowS,
  });
  return {
    grade: { ...(await db.grades.get(id)) },
    progress: await getGradesProgress(db, sid),
  };
}

export async function updateGrade(db = defaultDb, gradeId, payload = {}) {
  const row = await db.grades.get(Number(gradeId));
  if (!row) throw new Error("Оценка не найдена.");
  const settings = await getSettings(db);
  const sid = Number(row.semester_id);

  const subjNameIn = "subject_name" in payload ? payload.subject_name : row.subject_name;
  let subjIdIn = "subject_id" in payload ? payload.subject_id : row.subject_id;
  if (
    "subject_name" in payload &&
    !("subject_id" in payload) &&
    String(subjNameIn || "").trim().toLowerCase() !== String(row.subject_name || "").trim().toLowerCase()
  ) {
    subjIdIn = null;
  }
  const [subjId, cleanName] = await resolveSubjectLink(db, sid, subjIdIn, String(subjNameIn || ""));

  const maxScore = payload.max_score != null ? Number(payload.max_score) : Number(row.max_score);
  if (!Number.isFinite(maxScore) || maxScore <= 0) throw new Error("Максимальный балл должен быть больше 0.");
  const score = payload.score != null ? Number(payload.score) : Number(row.score);
  if (!Number.isFinite(score) || score < 0 || score > maxScore) {
    throw new Error(`Оценка должна быть в диапазоне 0–${maxScore}.`);
  }
  const weight = payload.weight != null ? Number(payload.weight) : Number(row.weight);
  if (!Number.isFinite(weight) || weight <= 0) throw new Error("Вес (коэффициент) должен быть больше 0.");

  const examTitle = String("exam_title" in payload ? payload.exam_title : row.exam_title).trim() || String(row.exam_title);
  const rawDate = "graded_at" in payload ? payload.graded_at : row.graded_at;
  const gradedAt = rawDate ? parseDate(rawDate, settings.timezone) : String(row.graded_at);
  const notes = String("notes" in payload ? payload.notes : row.notes).trim();
  const nowS = nowIso(settings.timezone);

  await db.grades.update(Number(gradeId), {
    subject_id: subjId,
    subject_name: cleanName,
    exam_title: examTitle,
    score,
    max_score: maxScore,
    weight,
    graded_at: gradedAt,
    notes,
    updated_at: nowS,
  });
  return {
    grade: { ...(await db.grades.get(Number(gradeId))) },
    progress: await getGradesProgress(db, sid),
  };
}

export async function deleteGrade(db = defaultDb, gradeId) {
  const row = await db.grades.get(Number(gradeId));
  if (!row) throw new Error("Оценка не найдена.");
  const sid = Number(row.semester_id);
  await db.grades.delete(Number(gradeId));
  return {
    deleted: true,
    id: Number(gradeId),
    progress: await getGradesProgress(db, sid),
  };
}
