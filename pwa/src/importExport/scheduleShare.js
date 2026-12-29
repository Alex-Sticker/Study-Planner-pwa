/**
 * Shareable group schedule export & multi-format import (JSON / ICS / CSV / PDF).
 * Includes duplicate detection, diff preview, selective merge (preserving personal tasks/notes),
 * and full Undo via change_history.
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { runSafeWrite } from "../db/storageHealth.js";
import { refreshDay } from "../domain/events.js";
import { base64ToBytes, extractPdfTextLocally, readBlobBytes } from "../domain/pdfExtractor.js";
import { getActiveSemester, resolveSemesterId } from "../domain/semesters.js";
import { UNI_EVENT_TYPES, foldText, linkSubjectForEvent } from "../domain/subjectMatcher.js";
import { addMinutes, nowIso, parseDate, parseIso, toIso, uuidHex } from "../domain/timeUtils.js";

export const SCHEDULE_SHARE_FORMAT = "study-planner-s4-schedule";
export const SCHEDULE_SHARE_VERSION = 1;

const UNI_TYPE_SET = new Set(UNI_EVENT_TYPES);
const VALID_MODES = new Set(["in_person", "self_study"]);

function sanitizeFilenamePart(str) {
  return String(str || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

function inferEventType(title, explicitType = "") {
  const raw = String(explicitType || "").trim();
  if (raw) {
    const low = foldText(raw);
    if (low === "cm" || low.includes("cours") || low.includes("lect")) return "CM";
    if (low === "td") return "TD";
    if (low === "tp" || low.includes("lab")) return "TP";
    if (low.includes("exam") || low.includes("partiel") || low.includes("экзамен") || low.includes("іспит")) return "exam";
    if (low.includes("control") || low === "ds" || low === "cc" || low.includes("контроль")) return "control";
    if (UNI_TYPE_SET.has(raw)) return raw;
  }
  const f = foldText(title);
  if (/(?:^|\W)(?:examen|exam|partiel|экзамен|іспит)(?:\W|$)/.test(f)) return "exam";
  if (/(?:^|\W)(?:controle|control|ds|cc\d*|colle|контроль)(?:\W|$)/.test(f)) return "control";
  if (/(?:^|\W)tp(?:\s*\d+|\W|$)/.test(f)) return "TP";
  if (/(?:^|\W)td(?:\s*\d+|\W|$)/.test(f)) return "TD";
  if (/(?:^|\W)cm(?:\s*\d+|\W|$)/.test(f)) return "CM";
  return "CM";
}

function defaultAttendanceMode(eventType, settings) {
  if (eventType === "CM") return settings?.cm_attendance_default || "self_study";
  if (eventType === "TD") return settings?.td_attendance_default || "in_person";
  if (eventType === "TP") return settings?.tp_attendance_default || "in_person";
  return UNI_TYPE_SET.has(eventType) ? "in_person" : "self_study";
}

function normalizeIncomingEvent(raw, timeZone, idx) {
  const title = String(raw.title || raw.summary || "").replace(/\s+/g, " ").trim();
  if (!title || !raw.start_at) return null;
  let startDt;
  let endDt;
  try {
    startDt = parseIso(raw.start_at, timeZone);
  } catch {
    return null;
  }
  try {
    endDt = raw.end_at ? parseIso(raw.end_at, timeZone) : addMinutes(startDt, 90, timeZone);
  } catch {
    endDt = addMinutes(startDt, 90, timeZone);
  }
  if (endDt.epochMs <= startDt.epochMs) {
    endDt = addMinutes(startDt, 60, timeZone);
  }
  const eventType = inferEventType(title, raw.event_type || raw.type || "");
  const modeRaw = String(raw.attendance_mode || "").trim().toLowerCase();
  const attendanceMode = VALID_MODES.has(modeRaw) ? modeRaw : "";
  const uid = raw.external_uid ? String(raw.external_uid).trim().slice(0, 180) : null;
  return {
    key: `ev_${idx}`,
    title,
    event_type: eventType,
    attendance_mode: attendanceMode,
    start_at: toIso(startDt, timeZone),
    end_at: toIso(endDt, timeZone),
    date: startDt.dateStr,
    start_hhmm: startDt.hhmm,
    end_hhmm: endDt.hhmm,
    building: String(raw.building || "").trim(),
    room: String(raw.room || raw.location || "").trim(),
    teacher: String(raw.teacher || "").trim(),
    topic: String(raw.topic || "").trim(),
    external_uid: uid,
    subject_name: String(raw.subject_name || "").trim(),
  };
}

function normalizeIncomingExam(raw, timeZone, idx) {
  const title = String(raw.title || "").replace(/\s+/g, " ").trim();
  if (!title || !raw.exam_at) return null;
  let dt;
  try {
    dt = parseIso(raw.exam_at, timeZone);
  } catch {
    return null;
  }
  return {
    key: `ex_${idx}`,
    title,
    exam_at: toIso(dt, timeZone),
    duration_min: Math.max(15, Math.trunc(Number(raw.duration_min || 120))),
    room: String(raw.room || "").trim(),
    weight: raw.weight != null ? Number(raw.weight) : null,
    buffer_days: Math.max(0, Math.trunc(Number(raw.buffer_days ?? 3))),
    subject_name: String(raw.subject_name || "").trim(),
  };
}

export async function exportShareableSchedule(
  db = defaultDb,
  { semesterId = null, groupLabel = "", includeExams = true } = {}
) {
  const sem = semesterId != null ? await db.semesters.get(Number(semesterId)) : await getActiveSemester(db);
  if (!sem) throw new Error("Semester not found.");
  const sid = Number(sem.id);
  const settings = await db.settings.get(1);
  const tz = settings?.timezone || "Europe/Paris";

  const subjects = await db.subjects.where("semester_id").equals(sid).toArray();
  const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));
  const allEvents = await db.calendar_events.where("semester_id").equals(sid).toArray();

  const uniEvents = allEvents
    .filter((e) => e.status === "active" && UNI_TYPE_SET.has(e.event_type))
    .sort((a, b) => a.start_at.localeCompare(b.start_at) || Number(a.id) - Number(b.id));

  const usedSubjIds = new Set();
  const exportedEvents = uniEvents.map((e) => {
    const sub = e.subject_id != null ? subjMap.get(Number(e.subject_id)) : null;
    if (sub) usedSubjIds.add(Number(sub.id));
    return {
      title: e.title,
      event_type: e.event_type,
      attendance_mode: e.attendance_mode || "in_person",
      start_at: e.start_at,
      end_at: e.end_at,
      building: e.building || "",
      room: e.room || "",
      teacher: e.teacher || "",
      topic: e.topic || "",
      subject_name: sub?.name || "",
      external_uid: e.external_uid || `sp:${sem.code}:${e.start_at}:${foldText(e.title).replace(/\s+/g, "-")}`,
    };
  });

  let exportedExams = [];
  if (includeExams) {
    const exams = (await db.exams.where("semester_id").equals(sid).toArray()).sort((a, b) =>
      String(a.exam_at || "").localeCompare(String(b.exam_at || ""))
    );
    exportedExams = exams.map((x) => {
      const sub = x.subject_id != null ? subjMap.get(Number(x.subject_id)) : null;
      if (sub) usedSubjIds.add(Number(sub.id));
      return {
        title: x.title,
        exam_at: x.exam_at,
        duration_min: Number(x.duration_min || 120),
        room: x.room || "",
        weight: x.weight ?? null,
        buffer_days: Number(x.buffer_days ?? 3),
        subject_name: sub?.name || "",
      };
    });
  }

  // Strip personal fields (absence_count, weak_topics) from shared subjects
  const exportedSubjects = [...usedSubjIds]
    .map((id) => subjMap.get(id))
    .filter(Boolean)
    .map((s) => ({
      name: s.name,
      ue_code: s.ue_code || "",
      coefficient: s.coefficient ?? null,
      ects: s.ects ?? null,
      is_programming: Boolean(s.is_programming),
    }));

  const cleanGroup = String(groupLabel || "").trim();
  const baseName = cleanGroup
    ? sanitizeFilenamePart(cleanGroup)
    : `${sanitizeFilenamePart(sem.code || "S4")}_schedule`;
  const filename = `${baseName || "schedule"}.json`;

  const payload = {
    format: SCHEDULE_SHARE_FORMAT,
    version: SCHEDULE_SHARE_VERSION,
    semester_code: sem.code,
    semester_title: sem.title,
    group_label: cleanGroup,
    timezone: tz,
    exported_at: nowIso(tz),
    subjects: exportedSubjects,
    events: exportedEvents,
    exams: exportedExams,
  };

  return { filename, payload };
}

/* ---------- ICS (RFC 5545) parser ---------- */

function unfoldIcsLines(text) {
  return String(text || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\n[ \t]/g, "")
    .split("\n");
}

function unescapeIcsText(val) {
  return String(val || "")
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

function parseIcsDateTime(rawValue, params, fallbackTz) {
  const val = String(rawValue || "").trim();
  const tzidMatch = /(?:^|;)TZID=([^;]+)/i.exec(params || "");
  const isDateOnly = /(?:^|;)VALUE=DATE(?:;|$)/i.test(params || "") || /^\d{8}$/.test(val);
  const srcTz = tzidMatch ? tzidMatch[1].replace(/^"|"$/g, "").trim() : fallbackTz;

  if (isDateOnly) {
    const m = /^(\d{4})(\d{2})(\d{2})$/.exec(val);
    if (!m) return null;
    return parseIso(`${m[1]}-${m[2]}-${m[3]}T09:00`, fallbackTz);
  }
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/i.exec(val);
  if (!m) return null;
  const isoBase = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] || "00"}`;
  if (m[7]) {
    return parseIso(`${isoBase}Z`, fallbackTz);
  }
  // Parse wall time in event's TZID, then convert to target fallbackTz
  const parsedInSrc = parseIso(isoBase, srcTz);
  return parseIso(toIso(parsedInSrc, srcTz), fallbackTz);
}

function parseIcsSchedule(text, timeZone) {
  const lines = unfoldIcsLines(text);
  const events = [];
  const warnings = [];
  let current = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.toUpperCase() === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (trimmed.toUpperCase() === "END:VEVENT") {
      if (current && current.start_at && current.title) {
        events.push(current);
      }
      current = null;
      continue;
    }
    if (!current) continue;
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const propPart = line.slice(0, colonIdx);
    const valPart = line.slice(colonIdx + 1);
    const semiIdx = propPart.indexOf(";");
    const propName = (semiIdx === -1 ? propPart : propPart.slice(0, semiIdx)).toUpperCase();
    const params = semiIdx === -1 ? "" : propPart.slice(semiIdx + 1);

    if (propName === "SUMMARY") current.title = unescapeIcsText(valPart);
    else if (propName === "UID") current.external_uid = valPart.trim();
    else if (propName === "LOCATION") current.room = unescapeIcsText(valPart);
    else if (propName === "DESCRIPTION") current.topic = unescapeIcsText(valPart).split("\n")[0].slice(0, 140);
    else if (propName === "DTSTART") {
      const dt = parseIcsDateTime(valPart, params, timeZone);
      if (dt) current.start_at = toIso(dt, timeZone);
    } else if (propName === "DTEND") {
      const dt = parseIcsDateTime(valPart, params, timeZone);
      if (dt) current.end_at = toIso(dt, timeZone);
    }
  }

  const normalized = events.map((e, i) => normalizeIncomingEvent(e, timeZone, i)).filter(Boolean);
  if (!normalized.length) warnings.push("No valid VEVENT entries found in ICS file.");
  return { format: "ics", events: normalized, exams: [], warnings, meta: {} };
}

/* ---------- CSV (RFC 4180) parser ---------- */

function parseCsvRows(text) {
  const clean = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const firstLine = clean.split("\n")[0] || "";
  const semiCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const delim = semiCount > commaCount ? ";" : ",";

  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function parseCsvSchedule(text, timeZone) {
  const rows = parseCsvRows(text);
  if (rows.length < 2) {
    return { format: "csv", events: [], exams: [], warnings: ["CSV file has no data rows."], meta: {} };
  }
  const headers = rows[0].map((h) => foldText(h).replace(/[^a-z0-9_]+/g, "_"));
  const colIdx = (aliases) => headers.findIndex((h) => aliases.includes(h));

  const idxDate = colIdx(["date", "start_date", "day", "jour", "дата"]);
  const idxStart = colIdx(["start_at", "start", "start_time", "debut", "heure_debut", "начало"]);
  const idxEnd = colIdx(["end_at", "end", "end_time", "fin", "heure_fin", "конец"]);
  const idxTitle = colIdx(["title", "summary", "subject", "cours", "matiere", "название", "предмет"]);
  const idxType = colIdx(["event_type", "type", "kind", "тип"]);
  const idxRoom = colIdx(["room", "location", "salle", "аудитория"]);
  const idxBuilding = colIdx(["building", "batiment", "корпус"]);
  const idxTeacher = colIdx(["teacher", "prof", "enseignant", "преподаватель"]);
  const idxTopic = colIdx(["topic", "description", "notes", "тема"]);
  const idxMode = colIdx(["attendance_mode", "mode", "формат"]);
  const idxUid = colIdx(["external_uid", "uid"]);

  const events = [];
  const warnings = [];

  for (let i = 1; i < rows.length; i += 1) {
    const r = rows[i];
    const title = idxTitle >= 0 ? r[idxTitle] : "";
    const rawStart = idxStart >= 0 ? r[idxStart] : "";
    const rawEnd = idxEnd >= 0 ? r[idxEnd] : "";
    const rawDate = idxDate >= 0 ? r[idxDate] : "";
    if (!title || (!rawStart && !rawDate)) continue;

    let startAt = rawStart;
    let endAt = rawEnd;
    if (rawDate && !rawStart.includes("T") && !rawStart.includes("-")) {
      let dIso;
      try {
        dIso = normalizeFlexibleDate(rawDate);
      } catch {
        warnings.push(`Row ${i + 1}: invalid date "${rawDate}".`);
        continue;
      }
      startAt = `${dIso}T${normalizeFlexibleTime(rawStart || "09:00")}`;
      if (rawEnd && !rawEnd.includes("T") && !rawEnd.includes("-")) {
        endAt = `${dIso}T${normalizeFlexibleTime(rawEnd)}`;
      }
    }

    const norm = normalizeIncomingEvent(
      {
        title,
        event_type: idxType >= 0 ? r[idxType] : "",
        start_at: startAt,
        end_at: endAt,
        room: idxRoom >= 0 ? r[idxRoom] : "",
        building: idxBuilding >= 0 ? r[idxBuilding] : "",
        teacher: idxTeacher >= 0 ? r[idxTeacher] : "",
        topic: idxTopic >= 0 ? r[idxTopic] : "",
        attendance_mode: idxMode >= 0 ? r[idxMode] : "",
        external_uid: idxUid >= 0 ? r[idxUid] : "",
      },
      timeZone,
      i - 1
    );
    if (norm) events.push(norm);
    else warnings.push(`Row ${i + 1}: could not parse schedule row.`);
  }

  return { format: "csv", events, exams: [], warnings, meta: {} };
}

function normalizeFlexibleDate(raw) {
  const s = String(raw || "").trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{2})[/.](\d{2})[/.](\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return parseDate(s);
}

function normalizeFlexibleTime(raw) {
  const s = String(raw || "").trim().toLowerCase().replace("h", ":");
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (!m) return "09:00";
  return `${String(Number(m[1])).padStart(2, "0")}:${m[2]}`;
}

/* ---------- PDF schedule parser (local text layer) ---------- */

function parsePdfScheduleText(extractedText, timeZone) {
  const warnings = [];
  const text = String(extractedText || "").trim();
  if (!text) {
    return {
      format: "pdf",
      events: [],
      exams: [],
      warnings: ["PDF has no embedded text layer (scanned image). Use JSON/ICS/CSV or add classes manually."],
      meta: {},
    };
  }

  const lines = text.split(/\r?\n/);
  let currentDate = null;
  const events = [];
  const dateRe = /(\d{4}-\d{2}-\d{2}|\d{2}[/.]\d{2}[/.]\d{4})/;
  const timeRangeRe = /(\d{1,2}[:h]\d{2})\s*[-–—to]+\s*(\d{1,2}[:h]\d{2})\s+(.+)/i;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("--- Page")) continue;

    const dm = dateRe.exec(line);
    if (dm && !timeRangeRe.test(line)) {
      try {
        currentDate = normalizeFlexibleDate(dm[1]);
        continue;
      } catch {
        // Not a date header
      }
    }

    const lineDate = dm ? (() => { try { return normalizeFlexibleDate(dm[1]); } catch { return null; } })() : null;
    const useDate = lineDate || currentDate;
    const tm = timeRangeRe.exec(line);
    if (useDate && tm) {
      const sHm = normalizeFlexibleTime(tm[1]);
      const eHm = normalizeFlexibleTime(tm[2]);
      let rest = tm[3].trim();
      let room = "";
      const rm = /(?:salle|room|ауд\.?)\s*([A-Za-z0-9\-]+)/i.exec(rest);
      if (rm) {
        room = rm[1];
        rest = rest.replace(rm[0], "").replace(/[\s·\-–—,]+$/, "").trim();
      }
      const norm = normalizeIncomingEvent(
        {
          title: rest || "Cours",
          start_at: `${useDate}T${sHm}`,
          end_at: `${useDate}T${eHm}`,
          room,
        },
        timeZone,
        events.length
      );
      if (norm) events.push(norm);
    }
  }

  if (!events.length) {
    warnings.push("Could not extract structured schedule rows from PDF text. Try JSON, ICS, or CSV.");
  }
  return { format: "pdf", events, exams: [], warnings, meta: { extracted_chars: text.length } };
}

/* ---------- Public parse / preview / apply ---------- */

export async function parseScheduleFile({ filename = "", text = null, rawBytes = null, timeZone = "Europe/Paris" } = {}) {
  const lower = String(filename || "").toLowerCase();
  const warnings = [];

  if (lower.endsWith(".pdf") || (rawBytes && rawBytes.length >= 5 && rawBytes[0] === 0x25 && rawBytes[1] === 0x50)) {
    const extracted = text != null ? String(text) : await extractPdfTextLocally(rawBytes || new Uint8Array(0));
    return parsePdfScheduleText(extracted, timeZone);
  }

  let content = text;
  if (content == null && rawBytes != null) {
    const bytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
    content = new TextDecoder("utf-8").decode(bytes);
  }
  const str = String(content || "").trim();
  if (!str) throw new Error("Schedule file is empty.");

  if (lower.endsWith(".ics") || str.includes("BEGIN:VCALENDAR") || str.includes("BEGIN:VEVENT")) {
    return parseIcsSchedule(str, timeZone);
  }
  if (lower.endsWith(".csv") || (!str.startsWith("{") && !str.startsWith("["))) {
    return parseCsvSchedule(str, timeZone);
  }

  let obj;
  try {
    obj = JSON.parse(str);
  } catch {
    throw new Error("Invalid JSON schedule file.");
  }

  let rawEvents = [];
  let rawExams = [];
  let meta = {};

  if (Array.isArray(obj)) {
    rawEvents = obj;
  } else if (obj.format === SCHEDULE_SHARE_FORMAT) {
    rawEvents = Array.isArray(obj.events) ? obj.events : [];
    rawExams = Array.isArray(obj.exams) ? obj.exams : [];
    meta = {
      semester_code: obj.semester_code || "",
      group_label: obj.group_label || "",
      exported_at: obj.exported_at || "",
    };
  } else if (obj.format === "study-planner-s4-backup" && obj.tables && typeof obj.tables === "object") {
    rawEvents = (Array.isArray(obj.tables.calendar_events) ? obj.tables.calendar_events : []).filter(
      (e) => e.status === "active" && UNI_TYPE_SET.has(e.event_type)
    );
    rawExams = Array.isArray(obj.tables.exams) ? obj.tables.exams : [];
    warnings.push("Imported university schedule events only from full backup file.");
  } else if (Array.isArray(obj.events)) {
    rawEvents = obj.events;
    rawExams = Array.isArray(obj.exams) ? obj.exams : [];
  } else {
    throw new Error("Unrecognized JSON schedule format.");
  }

  const events = rawEvents.map((e, i) => normalizeIncomingEvent(e, timeZone, i)).filter(Boolean);
  const exams = rawExams.map((x, i) => normalizeIncomingExam(x, timeZone, i)).filter(Boolean);
  return { format: "json", events, exams, warnings, meta };
}

export async function previewScheduleImport(db = defaultDb, parsed, { semesterId = null } = {}) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId);
  const existingEvents = (await db.calendar_events.where("semester_id").equals(sid).toArray()).filter(
    (e) => e.status === "active"
  );
  const existingExams = await db.exams.where("semester_id").equals(sid).toArray();

  const byUid = new Map();
  const byExact = new Map();
  const bySlotKey = new Map();
  for (const e of existingEvents) {
    if (e.external_uid) byUid.set(e.external_uid, e);
    const dt = parseIso(e.start_at, tz);
    const endDt = parseIso(e.end_at, tz);
    const exactKey = `${dt.dateStr}|${dt.hhmm}|${endDt.hhmm}|${foldText(e.title)}`;
    byExact.set(exactKey, e);
    const slotKey = `${dt.dateStr}|${foldText(e.title)}|${e.event_type}`;
    if (!bySlotKey.has(slotKey)) bySlotKey.set(slotKey, e);
  }

  const added = [];
  const updated = [];
  const duplicates = [];

  for (const inc of parsed.events || []) {
    const exactKey = `${inc.date}|${inc.start_hhmm}|${inc.end_hhmm}|${foldText(inc.title)}`;
    const slotKey = `${inc.date}|${foldText(inc.title)}|${inc.event_type}`;
    const match =
      (inc.external_uid && byUid.get(inc.external_uid)) ||
      byExact.get(exactKey) ||
      bySlotKey.get(slotKey) ||
      null;

    if (!match) {
      added.push(inc);
      continue;
    }

    const changedFields = [];
    if (match.start_at !== inc.start_at) changedFields.push("start_at");
    if (match.end_at !== inc.end_at) changedFields.push("end_at");
    if (String(match.room || "") !== String(inc.room || "") && inc.room) changedFields.push("room");
    if (String(match.building || "") !== String(inc.building || "") && inc.building) changedFields.push("building");
    if (String(match.teacher || "") !== String(inc.teacher || "") && inc.teacher) changedFields.push("teacher");
    if (String(match.topic || "") !== String(inc.topic || "") && inc.topic) changedFields.push("topic");

    if (changedFields.length === 0) {
      duplicates.push({ ...inc, existing_id: match.id });
    } else {
      updated.push({
        key: inc.key,
        existing_id: Number(match.id),
        changed_fields: changedFields,
        before: {
          title: match.title,
          start_at: match.start_at,
          end_at: match.end_at,
          room: match.room || "",
          building: match.building || "",
          teacher: match.teacher || "",
          topic: match.topic || "",
        },
        after: inc,
      });
    }
  }

  const examKeys = new Set(existingExams.map((x) => `${x.exam_at.slice(0, 16)}|${foldText(x.title)}`));
  const examsAdded = [];
  const examsDuplicates = [];
  for (const ex of parsed.exams || []) {
    const k = `${ex.exam_at.slice(0, 16)}|${foldText(ex.title)}`;
    if (examKeys.has(k)) examsDuplicates.push(ex);
    else examsAdded.push(ex);
  }

  return {
    format: parsed.format || "json",
    warnings: parsed.warnings || [],
    meta: parsed.meta || {},
    added,
    updated,
    duplicates,
    exams_added: examsAdded,
    exams_duplicates: examsDuplicates,
    counts: {
      added: added.length,
      updated: updated.length,
      duplicates: duplicates.length,
      exams_added: examsAdded.length,
      exams_duplicates: examsDuplicates.length,
    },
  };
}

export async function applyScheduleImport(
  db = defaultDb,
  preview,
  { selectedKeys = null, semesterId = null } = {}
) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId);
  const allowAll = selectedKeys == null;
  const selectedSet = allowAll ? null : new Set(selectedKeys.map(String));
  const isSelected = (k) => allowAll || selectedSet.has(String(k));

  const nowS = nowIso(tz);
  const changeGroupId = `imp_${uuidHex(10)}`;
  const beforeEvents = [];
  const createdEventIds = [];
  const createdExamIds = [];
  const affectedDates = new Set();
  let addedCount = 0;
  let updatedCount = 0;
  let examsCount = 0;

  await runSafeWrite(async () => {
    for (const ev of preview.added || []) {
      if (!isSelected(ev.key)) continue;
      const subjId = await linkSubjectForEvent(db, sid, ev.subject_name || ev.title, ev.event_type);
      const mode = ev.attendance_mode || defaultAttendanceMode(ev.event_type, settings);
      const newId = Number(
        await db.calendar_events.add({
          semester_id: sid,
          source_layer: "official",
          subject_id: subjId,
          title: ev.title,
          event_type: ev.event_type,
          is_demo: false,
          attendance_mode: mode,
          start_at: ev.start_at,
          end_at: ev.end_at,
          building: ev.building || "",
          room: ev.room || "",
          teacher: ev.teacher || "",
          topic: ev.topic || "",
          materials: [],
          notes: "",
          status: "active",
          attendance_status: "normal",
          moved_to_event_id: null,
          moved_from_event_id: null,
          pinned: false,
          series_id: null,
          external_uid: ev.external_uid || null,
          change_group_id: changeGroupId,
          created_at: nowS,
          updated_at: nowS,
        })
      );
      createdEventIds.push(newId);
      affectedDates.add(parseIso(ev.start_at, tz).dateStr);
      addedCount += 1;
    }

    for (const upd of preview.updated || []) {
      if (!isSelected(upd.key)) continue;
      const existing = await db.calendar_events.get(Number(upd.existing_id));
      if (!existing) continue;
      beforeEvents.push({ ...existing });
      const inc = upd.after;
      // Update schedule fields ONLY — preserve personal notes and linked tasks!
      await db.calendar_events.update(existing.id, {
        start_at: inc.start_at,
        end_at: inc.end_at,
        room: inc.room || existing.room || "",
        building: inc.building || existing.building || "",
        teacher: inc.teacher || existing.teacher || "",
        topic: inc.topic || existing.topic || "",
        attendance_mode: inc.attendance_mode || existing.attendance_mode,
        external_uid: inc.external_uid || existing.external_uid || null,
        updated_at: nowS,
        change_group_id: changeGroupId,
      });
      affectedDates.add(parseIso(existing.start_at, tz).dateStr);
      affectedDates.add(parseIso(inc.start_at, tz).dateStr);
      updatedCount += 1;
    }

    for (const ex of preview.exams_added || []) {
      if (!isSelected(ex.key)) continue;
      const subjId = await linkSubjectForEvent(db, sid, ex.subject_name || ex.title, "exam");
      const exId = Number(
        await db.exams.add({
          semester_id: sid,
          subject_id: subjId,
          title: ex.title,
          exam_at: ex.exam_at,
          duration_min: ex.duration_min,
          room: ex.room || "",
          weight: ex.weight ?? null,
          buffer_days: ex.buffer_days ?? 3,
          is_demo: false,
        })
      );
      createdExamIds.push(exId);
      affectedDates.add(parseIso(ex.exam_at, tz).dateStr);
      examsCount += 1;
    }

    if (addedCount || updatedCount || examsCount) {
      await db.change_history.add({
        change_group_id: changeGroupId,
        action_type: "schedule_import",
        description: `Schedule import (${preview.format || "file"}): +${addedCount}, ~${updatedCount}, exams +${examsCount}`,
        before_snapshot_json: JSON.stringify({
          semester_id: sid,
          events: beforeEvents,
          created_event_ids: createdEventIds,
          created_exam_ids: createdExamIds,
          dates: [...affectedDates].sort(),
        }),
        after_snapshot_json: JSON.stringify({
          added: addedCount,
          updated: updatedCount,
          exams_added: examsCount,
        }),
        undone: false,
        created_at: nowS,
      });
    }
  });

  const sortedDates = [...affectedDates].sort();
  for (const dStr of sortedDates) {
    await refreshDay(db, dStr, sid);
  }

  return {
    applied: addedCount + updatedCount + examsCount > 0,
    added_count: addedCount,
    updated_count: updatedCount,
    exams_added_count: examsCount,
    change_group_id: addedCount + updatedCount + examsCount > 0 ? changeGroupId : null,
    affected_dates: sortedDates,
  };
}

export async function readScheduleInputFromPayload(payload) {
  if (typeof FormData !== "undefined" && payload instanceof FormData) {
    const file = payload.get("file");
    if (!file) throw new Error("No schedule file provided.");
    const rawBytes = await readBlobBytes(file);
    return { filename: file.name || "schedule.json", rawBytes };
  }
  const filename = String(payload?.filename || "schedule.json");
  if (payload?.raw_b64) {
    return { filename, rawBytes: base64ToBytes(payload.raw_b64) };
  }
  if (payload?.text != null) {
    return { filename, text: String(payload.text) };
  }
  throw new Error("No schedule content provided.");
}
