/**
 * Deterministic subject extraction, schedule folder sync, kind classification, and natural sort.
 * Mirrors the non-AI subset of reference/app/services/materials.py.
 */
import { db as defaultDb } from "../db/database.js";
import { resolveSemesterId } from "./semesters.js";

export const UNI_EVENT_TYPES = ["CM", "TD", "TP", "exam", "control"];
export const SCHEDULE_UE_CODE = "__SCHEDULE__";
export const SCHEDULE_FOLDER_NAME = "Расписание и изменения";
export const VALID_KINDS = ["EDT", "Modif", "Examen", "Partiel", "Annales", "TD", "TP", "CM", "Cours", "Fiche", "PDF"];
const KIND_SORT_ORDER = Object.fromEntries(VALID_KINDS.map((k, i) => [k, i]));

const GENERIC_TITLES = new Set([
  "занятие",
  "пара",
  "экзамен",
  "контрольная",
  "перерыв",
  "обед",
  "дорога",
  "cours",
  "seance",
  "examen",
  "partiel",
  "control",
  "controle",
  "td",
  "tp",
  "cm",
  "ds",
  "cc",
  "test",
  "demo",
  "демо",
]);

const SUBJECT_PREFIX_RE =
  /^(?:(?:cm|td|tp|ds|cc\d*|partiel|examen|exam|contr[oô]le|controle|r[eé]vision|revision|correction|colle|soutenance|tp\s+de|td\s+de|cm\s+de|cours\s+de|cours)(?:\s+(?:\d+[a-z]?|[a-h]|g\d+|gr\d+))?\s*[:\-–—]?\s+)+/i;
const TRAILING_GROUP_RE =
  /\s*(?:\([^)]*\)|\[[^\]]*\]|\b(?:td\s*\d+|tp\s*[a-h]|eg\s*[a-h]|cp\s*[a-h]|el\s*[a-h]|gr\s*\d+|d\d+|a\d+|s\d+(?:\s*[-–]\s*s?\d+)?)\b)\s*$/i;
const LEADING_GROUP_RE = /^(?:td\s*\d+|tp\s*[a-h]|eg\s*[a-h]|cp\s*[a-h]|el\s*[a-h]|if|d\d+|a\d+)\s+/i;

export function foldText(text) {
  return String(text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function extractSubjectNameFromTitle(title) {
  const raw = String(title || "").replace(/\s+/g, " ").trim();
  if (!raw) return "";
  let cleaned = raw;
  for (let i = 0; i < 4; i += 1) {
    const nxt = cleaned.replace(TRAILING_GROUP_RE, "").replace(/^[\s\-–—·:,]+|[\s\-–—·:,]+$/g, "");
    if (nxt === cleaned) break;
    cleaned = nxt;
  }
  cleaned = cleaned.replace(SUBJECT_PREFIX_RE, "").replace(/^[\s\-–—·:,]+|[\s\-–—·:,]+$/g, "");
  for (let i = 0; i < 3; i += 1) {
    const nxt = cleaned.replace(LEADING_GROUP_RE, "").replace(/^[\s\-–—·:,]+|[\s\-–—·:,]+$/g, "");
    if (nxt === cleaned) break;
    cleaned = nxt;
  }
  if (cleaned.includes(":")) {
    const idx = cleaned.indexOf(":");
    const left = cleaned.slice(0, idx).trim();
    const right = cleaned.slice(idx + 1).trim();
    if (left.length >= 2 && left.length <= 40) cleaned = left;
    else if (right.length >= 2 && right.length <= 40) cleaned = right;
  }
  cleaned = cleaned.replace(/\s+/g, " ").replace(/^[\s\-–—·:,.]+|[\s\-–—·:,.]+$/g, "");
  if (cleaned.length < 2) return "";
  const folded = foldText(cleaned);
  if (GENERIC_TITLES.has(folded) || /^\d+$/.test(folded)) return "";
  if (cleaned.length > 60) {
    const cut = cleaned.slice(0, 60);
    const sp = cut.lastIndexOf(" ");
    cleaned = (sp > 0 ? cut.slice(0, sp) : cut).trim();
  }
  return cleaned;
}

function findMatchingSubjectId(subjectsMap, rawName) {
  const key = foldText(rawName);
  if (!key) return null;
  if (subjectsMap.has(key)) return subjectsMap.get(key);
  for (const [existingKey, existingId] of subjectsMap.entries()) {
    if (key === existingKey) return existingId;
    if (key.length >= 4 && existingKey.length >= 4) {
      if (existingKey.startsWith(key) || key.startsWith(existingKey)) return existingId;
      if (key.startsWith("math") && existingKey.startsWith("math")) return existingId;
    }
  }
  return null;
}

async function ensureSubjectByName(db, sid, name, subjectsMap) {
  const clean = String(name || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const existingId = findMatchingSubjectId(subjectsMap, clean);
  if (existingId != null) return existingId;

  const all = await db.subjects.where("semester_id").equals(sid).toArray();
  const byFold = all.find((r) => foldText(r.name) === foldText(clean));
  if (byFold) {
    subjectsMap.set(foldText(byFold.name), Number(byFold.id));
    return Number(byFold.id);
  }

  const newId = await db.subjects.add({
    semester_id: sid,
    name: clean,
    ue_code: "",
    coefficient: null,
    ects: null,
    is_in_official_schedule: 1,
    is_programming: 0,
    cm_attendance_default: "self_study",
    difficulty: 3,
    weak_topics: [],
    absence_count: 0,
  });
  subjectsMap.set(foldText(clean), Number(newId));
  return Number(newId);
}

export async function ensureScheduleFolder(db = defaultDb, semesterId = null) {
  const sid = await resolveSemesterId(db, semesterId);
  const rows = await db.subjects.where("semester_id").equals(sid).toArray();
  const byCode = rows.find((r) => (r.ue_code || "") === SCHEDULE_UE_CODE);
  if (byCode) return Number(byCode.id);
  const byName = rows.find((r) => r.name === SCHEDULE_FOLDER_NAME);
  if (byName) {
    await db.subjects.update(byName.id, { ue_code: SCHEDULE_UE_CODE, is_in_official_schedule: 0 });
    return Number(byName.id);
  }
  const newId = await db.subjects.add({
    semester_id: sid,
    name: SCHEDULE_FOLDER_NAME,
    ue_code: SCHEDULE_UE_CODE,
    coefficient: null,
    ects: null,
    is_in_official_schedule: 0,
    is_programming: 0,
    cm_attendance_default: "self_study",
    difficulty: 1,
    weak_topics: [],
    absence_count: 0,
  });
  return Number(newId);
}

export async function linkSubjectForEvent(db = defaultDb, sid, title, eventType) {
  if (!UNI_EVENT_TYPES.includes(eventType)) return null;
  const subjName = extractSubjectNameFromTitle(title);
  if (!subjName) return null;
  const rows = (await db.subjects.where("semester_id").equals(Number(sid)).toArray()).filter(
    (r) => (r.ue_code || "") !== SCHEDULE_UE_CODE
  );
  const subjectsMap = new Map(rows.map((r) => [foldText(r.name), Number(r.id)]));
  return ensureSubjectByName(db, Number(sid), subjName, subjectsMap);
}

export function normalizeKind(rawKind) {
  const k = foldText(rawKind || "");
  if (!k) return "PDF";
  if (["modif", "chang", "измен", "перенос", "отмен", "змін", "скасув", "report"].some((t) => k.includes(t))) return "Modif";
  if (["edt", "emploi du temps", "расписан", "розклад", "planning", "schedule"].some((t) => k.includes(t))) return "EDT";
  if (k.includes("annal") || k.includes("анал") || k.includes("аннал")) return "Annales";
  if (["partiel", "парсел", "парсьел", "контрольн", "colle", "controle"].some((t) => k.includes(t)) || /\b(?:ds|cc\d*)\b/.test(k)) {
    return "Partiel";
  }
  if (k.includes("exam") || k.includes("экзамен") || k.includes("іспит")) return "Examen";
  if (k.includes("tp") || k.includes("тп")) return "TP";
  if (k.includes("td") || k.includes("тд")) return "TD";
  if (k.includes("cm") || k.includes("цм")) return "CM";
  if (k.includes("cours") || k.includes("лекц") || k.includes("course")) return "Cours";
  if (k.includes("fiche") || k.includes("конспект") || k.includes("memo")) return "Fiche";
  return "PDF";
}

export function inferDisplayKind(rawKind, title = "", filename = "") {
  const norm = normalizeKind(rawKind);
  if (norm === "Examen" || norm === "PDF") {
    const probe = foldText(`${title || ""} ${filename || ""}`);
    if (/(?:^|\W)(?:partiels?|ds|cc\d*|controle|colle|парсел\w*|парсьел\w*|контрольн\w*)(?:\W|$)/i.test(probe)) {
      return "Partiel";
    }
    if (norm === "PDF") {
      if (/(?:^|\W)(?:annales?|анал\w*|аннал\w*)(?:\W|$)/i.test(probe)) return "Annales";
      if (/(?:^|\W)(?:examens?|exams?|экзамен\w*|іспит\w*)(?:\W|$)/i.test(probe)) return "Examen";
      if (/(?:^|\W)tp(?:\s*\d+|\W|$)/i.test(probe)) return "TP";
      if (/(?:^|\W)td(?:\s*\d+|\W|$)/i.test(probe)) return "TD";
      if (/(?:^|\W)cm(?:\s*\d+|\W|$)/i.test(probe)) return "CM";
      if (/fiche|конспект/i.test(probe)) return "Fiche";
      if (/cours|лекц/i.test(probe)) return "Cours";
    }
  }
  return norm;
}

function compareNaturalTokens(aStr, bStr) {
  const ta = foldText(aStr).split(/(\d+)/).filter(Boolean);
  const tb = foldText(bStr).split(/(\d+)/).filter(Boolean);
  const len = Math.min(ta.length, tb.length);
  for (let i = 0; i < len; i += 1) {
    const aNum = /^\d+$/.test(ta[i]);
    const bNum = /^\d+$/.test(tb[i]);
    if (aNum && bNum) {
      const diff = Number(ta[i]) - Number(tb[i]);
      if (diff !== 0) return diff;
    } else if (aNum !== bNum) {
      return aNum ? -1 : 1;
    } else if (ta[i] !== tb[i]) {
      return ta[i] < tb[i] ? -1 : 1;
    }
  }
  return ta.length - tb.length;
}

export function sortMaterialFiles(files) {
  return [...files].sort((a, b) => {
    const ka = inferDisplayKind(a.kind, a.title, a.filename);
    const kb = inferDisplayKind(b.kind, b.title, b.filename);
    const ra = KIND_SORT_ORDER[ka] ?? VALID_KINDS.length;
    const rb = KIND_SORT_ORDER[kb] ?? VALID_KINDS.length;
    if (ra !== rb) return ra - rb;
    const nat = compareNaturalTokens(a.title || a.filename || "", b.title || b.filename || "");
    if (nat !== 0) return nat;
    const fa = foldText(`${a.title || ""} ${a.filename || ""}`);
    const fb = foldText(`${b.title || ""} ${b.filename || ""}`);
    if (fa !== fb) return fa < fb ? -1 : 1;
    return Number(a.id || 0) - Number(b.id || 0);
  });
}

export async function syncSubjectFoldersFromSchedule(db = defaultDb, semesterId = null) {
  const sid = await resolveSemesterId(db, semesterId);
  const scheduleSid = await ensureScheduleFolder(db, sid);

  let allSubjects = await db.subjects.where("semester_id").equals(sid).toArray();
  const subjectsMap = new Map(
    allSubjects.filter((r) => (r.ue_code || "") !== SCHEDULE_UE_CODE).map((r) => [foldText(r.name), Number(r.id)])
  );

  const events = await db.calendar_events.where("semester_id").equals(sid).toArray();
  for (const ev of events) {
    if (ev.status !== "active" || ev.subject_id != null || !UNI_EVENT_TYPES.includes(ev.event_type)) continue;
    const sName = extractSubjectNameFromTitle(ev.title);
    if (!sName) continue;
    const subjId = await ensureSubjectByName(db, sid, sName, subjectsMap);
    await db.calendar_events.update(ev.id, { subject_id: subjId });
  }

  const exams = await db.exams.where("semester_id").equals(sid).toArray();
  for (const ex of exams) {
    if (ex.subject_id != null) continue;
    const sName = extractSubjectNameFromTitle(ex.title);
    if (!sName) continue;
    const subjId = await ensureSubjectByName(db, sid, sName, subjectsMap);
    await db.exams.update(ex.id, { subject_id: subjId });
  }

  allSubjects = await db.subjects.where("semester_id").equals(sid).toArray();
  const subjById = new Map(allSubjects.map((s) => [Number(s.id), s]));
  const fileRows = (await db.material_files.where("semester_id").equals(sid).toArray()).sort(
    (a, b) => Number(b.id) - Number(a.id)
  );

  const filesBySubj = new Map();
  for (const row of fileRows) {
    const sub = row.subject_id != null ? subjById.get(Number(row.subject_id)) : null;
    const meta = {
      id: Number(row.id),
      semester_id: Number(row.semester_id),
      subject_id: row.subject_id != null ? Number(row.subject_id) : null,
      subject_name: sub?.name || "",
      filename: row.filename,
      mime_type: row.mime_type,
      file_size: Number(row.file_size || 0),
      kind: inferDisplayKind(row.kind, row.title, row.filename),
      title: row.title,
      ai_named: Boolean(row.ai_named),
      has_text: Boolean(row.extracted_text && String(row.extracted_text).length > 0),
      created_at: row.created_at,
    };
    const key = meta.subject_id;
    if (!filesBySubj.has(key)) filesBySubj.set(key, []);
    filesBySubj.get(key).push(meta);
  }

  const folders = [];
  const schedFiles = sortMaterialFiles(filesBySubj.get(scheduleSid) || []);
  folders.push({
    subject_id: scheduleSid,
    subject_name: SCHEDULE_FOLDER_NAME,
    is_schedule_folder: true,
    ue_code: SCHEDULE_UE_CODE,
    file_count: schedFiles.length,
    files: schedFiles,
  });

  const sortedSubjects = [...allSubjects].sort((a, b) => foldText(a.name).localeCompare(foldText(b.name)));
  for (const s of sortedSubjects) {
    const subjId = Number(s.id);
    if (subjId === scheduleSid || (s.ue_code || "") === SCHEDULE_UE_CODE) continue;
    const fList = sortMaterialFiles(filesBySubj.get(subjId) || []);
    folders.push({
      subject_id: subjId,
      subject_name: s.name,
      ue_code: s.ue_code || "",
      file_count: fList.length,
      files: fList,
    });
  }

  const orphanFiles = sortMaterialFiles(filesBySubj.get(null) || []);
  if (orphanFiles.length) {
    folders.push({
      subject_id: null,
      subject_name: "Общие файлы",
      is_orphan: true,
      ue_code: "",
      file_count: orphanFiles.length,
      files: orphanFiles,
    });
  }
  return folders;
}
