/**
 * AI schedule proposal expansion, safety validation, conflict detection, apply, and 1-click Undo.
 * Ported from reference/app/services/gemini_client.py with Master Prompt §10 safety checks:
 *   - Validates action types, ISO timestamps, durations, and target event existence.
 *   - Runs findConflicts() on every create/move proposal.
 *   - Flags destructive (cancel/delete), conflicting, and mass (>=3) changes for extra confirmation.
 *   - Applies changes under a single change_history group for atomic 1-click Undo.
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import {
  cancelEvent,
  createEvent,
  findConflicts,
  moveEvent,
  recordChange,
} from "../domain/events.js";
import { syncSubjectFoldersFromSchedule } from "../domain/subjectMatcher.js";
import {
  addDays,
  addMinutes,
  nowDate,
  nowIso,
  parseDate,
  parseIso,
  toIso,
  weekBounds,
} from "../domain/timeUtils.js";

const ALLOWED_ACTIONS = new Set(["move", "cancel", "create", "room_change"]);
const ALLOWED_EVENT_TYPES = new Set([
  "CM", "TD", "TP", "exam", "control", "self_study", "review", "homework", "extra_course",
]);

const WEEKDAY_MAP = {
  понедельник: 0, понеділок: 0, lundi: 0, monday: 0,
  вторник: 1, вівторок: 1, mardi: 1, tuesday: 1,
  среда: 2, среду: 2, середа: 2, середу: 2, mercredi: 2, wednesday: 2,
  четверг: 3, четвер: 3, jeudi: 3, thursday: 3,
  пятница: 4, пятницу: 4, "п'ятниця": 4, "п'ятницю": 4, пятницю: 4, vendredi: 4, friday: 4,
  суббота: 5, субботу: 5, субота: 5, суботу: 5, samedi: 5, saturday: 5,
  воскресенье: 6, неділя: 6, неділю: 6, dimanche: 6, sunday: 6,
};

export function detectLang(text) {
  const low = String(text || "").toLowerCase();
  if (/[іїєґ]/.test(low) || (low.includes("перенесли") && (low.includes("з ") || low.includes("скасув")))) {
    return "uk";
  }
  if (["déplacé", "annulé", "salle", "lundi", "mardi", "mercredi", "jeudi", "vendredi"].some((w) => low.includes(w))) {
    return "fr";
  }
  if (["moved", "cancelled", "room", "monday", "tuesday", "wednesday", "thursday", "friday"].some((w) => low.includes(w))) {
    return "en";
  }
  return "ru";
}

function isoDateFromIsoWeek(isoYear, isoWeek, weekdayMon0) {
  const jan4 = new Date(Date.UTC(isoYear, 0, 4));
  const jan4DowMon0 = (jan4.getUTCDay() + 6) % 7;
  const week1MondayMs = jan4.getTime() - jan4DowMon0 * 86400000;
  const targetMs = week1MondayMs + ((isoWeek - 1) * 7 + weekdayMon0) * 86400000;
  const d = new Date(targetMs);
  // Validate that ISO week exists in that ISO year (e.g. week 53 only exists in some years)
  const checkThursday = new Date(targetMs + (3 - weekdayMon0) * 86400000);
  if (checkThursday.getUTCFullYear() !== isoYear) return null;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseIsoWeeks(raw, maxWeeks = 26) {
  const weeks = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      const n = Math.trunc(Number(String(item ?? "").trim().replace(/^[sSwW]+/, "")));
      if (n >= 1 && n <= 53 && !weeks.includes(n)) weeks.push(n);
      if (weeks.length >= maxWeeks) break;
    }
    return weeks;
  }
  if (typeof raw !== "string" || !raw.trim()) return [];
  const txt = raw.replace(/[–—]/g, "-").replace(/\s+à\s+/gi, "-").replace(/\s+to\s+/gi, "-");
  const re = /(?:[sSwW]|sem\.?\s*)?(\d{1,2})(?:\s*-\s*(?:[sSwW]|sem\.?\s*)?(\d{1,2}))?/g;
  let m;
  while ((m = re.exec(txt)) !== null) {
    const a = Math.trunc(Number(m[1]));
    const b = m[2] ? Math.trunc(Number(m[2])) : a;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    for (let w = lo; w <= hi; w += 1) {
      if (w >= 1 && w <= 53 && !weeks.includes(w)) weeks.push(w);
      if (weeks.length >= maxWeeks) return weeks;
    }
  }
  return weeks;
}

function inferIsoYear(weekNum, refDateStr, explicitYear = null) {
  if (explicitYear !== null && explicitYear !== undefined) {
    const y = Math.trunc(Number(explicitYear));
    if (y >= 2020 && y <= 2035) return y;
  }
  const refYear = Number(refDateStr.slice(0, 4));
  const refMonth = Number(refDateStr.slice(5, 7));
  if (refMonth >= 11 && weekNum <= 26) return refYear + 1;
  if (refMonth <= 2 && weekNum >= 45) return refYear - 1;
  return refYear;
}

export function expandIsoWeekChanges(changes, refDateStr = null, tz = "Europe/Paris") {
  const today = refDateStr ? parseDate(refDateStr, tz) : nowDate(tz);
  const expanded = [];
  for (const ch of changes || []) {
    if (!ch || typeof ch !== "object") continue;
    if (ch.action === "create" && ch.iso_weeks && ch.weekday !== null && ch.weekday !== undefined) {
      const weeks = parseIsoWeeks(ch.iso_weeks);
      const wd = Math.trunc(Number(ch.weekday));
      let stT = String(ch.start_time || "").trim();
      let enT = String(ch.end_time || "").trim();
      if (!stT && ch.new_start && String(ch.new_start).includes("T")) {
        stT = String(ch.new_start).split("T", 2)[1].slice(0, 5);
      }
      if (!enT && ch.new_end && String(ch.new_end).includes("T")) {
        enT = String(ch.new_end).split("T", 2)[1].slice(0, 5);
      }
      if (weeks.length && wd >= 0 && wd <= 6 && /^\d{2}:\d{2}$/.test(stT) && /^\d{2}:\d{2}$/.test(enT)) {
        for (const wk of weeks) {
          const yr = inferIsoYear(wk, today, ch.year ?? null);
          const dateStr = isoDateFromIsoWeek(yr, wk, wd);
          if (!dateStr) continue;
          const item = { ...ch };
          delete item.iso_weeks;
          delete item.weekday;
          delete item.start_time;
          delete item.end_time;
          delete item.year;
          item.new_start = `${dateStr}T${stT}`;
          item.new_end = `${dateStr}T${enT}`;
          item.iso_week = wk;
          const baseReason = String(ch.reason || "").trim();
          item.reason = [baseReason, `S${String(wk).padStart(2, "0")}`].filter(Boolean).join(" · ");
          expanded.push(item);
        }
        continue;
      }
    }
    expanded.push({ ...ch });
  }
  return expanded;
}

export function deterministicFallbackParse(text, events = [], refDateStr = null, tz = "Europe/Paris") {
  const cleanText = String(text || "");
  const low = cleanText.toLowerCase();
  const lang = detectLang(cleanText);
  if (!cleanText.trim()) {
    return {
      language: lang,
      summary: "Could not parse without AI.",
      clarification_question: null,
      changes: [],
    };
  }
  const today = refDateStr ? parseDate(refDateStr, tz) : nowDate(tz);
  let targetWd = null;
  for (const [name, wd] of Object.entries(WEEKDAY_MAP)) {
    if (low.includes(name)) {
      targetWd = wd;
      break;
    }
  }
  const timeM = /(\d{1,2})[:h](\d{2})/.exec(low);
  const roomM = /(?:ауд\.?|аудиторія|аудитория|salle|room)\s*([A-Za-z0-9-]+)/i.exec(cleanText);

  let matchedEvent = null;
  for (const ev of events) {
    if (ev.status !== "active" || ev.event_type === "commute_to" || ev.event_type === "commute_home") continue;
    const titleL = String(ev.title || "").toLowerCase();
    const subjL = String(ev.subject_name || "").toLowerCase();
    const hit =
      (subjL && subjL.length >= 4 && low.includes(subjL.slice(0, 4))) ||
      ((low.includes("хими") || low.includes("хімі") || low.includes("chim") || low.includes("chem")) && titleL.includes("chim")) ||
      ((low.includes("электр") || low.includes("електр") || low.includes("électr") || low.includes("electr")) && titleL.includes("lectr")) ||
      ((low.includes("матем") || low.includes("math")) && titleL.includes("math")) ||
      ((low.includes("физик") || low.includes("фізик") || low.includes("phys")) && titleL.includes("phys"));
    if (hit) {
      if (
        (low.includes("td") && ev.event_type === "TD") ||
        (low.includes("tp") && ev.event_type === "TP") ||
        (low.includes("cm") && ev.event_type === "CM")
      ) {
        matchedEvent = ev;
        break;
      }
      if (!matchedEvent) matchedEvent = ev;
    }
  }

  const isCancel = low.includes("отмен") || low.includes("скасув") || low.includes("annul") || low.includes("cancel");
  const changes = [];
  if (matchedEvent && targetWd !== null && timeM) {
    const [monday] = weekBounds(today);
    let targetDay = addDays(monday, targetWd);
    if (targetDay < today) targetDay = addDays(targetDay, 7);
    const hh = String(Math.trunc(Number(timeM[1]))).padStart(2, "0");
    const mm = String(Math.trunc(Number(timeM[2]))).padStart(2, "0");
    const oldS = parseIso(matchedEvent.start_at, tz);
    const oldE = parseIso(matchedEvent.end_at, tz);
    const durMin = Math.max(15, Math.round((oldE.epochMs - oldS.epochMs) / 60000));
    const newS = parseIso(`${targetDay}T${hh}:${mm}`, tz);
    const newE = addMinutes(newS, durMin, tz);
    changes.push({
      action: "move",
      event_id: matchedEvent.id,
      title: matchedEvent.title,
      event_type: matchedEvent.event_type,
      old_start: toIso(oldS, tz),
      old_end: toIso(oldE, tz),
      new_start: toIso(newS, tz),
      new_end: toIso(newE, tz),
      new_room: roomM ? roomM[1] : matchedEvent.room || "",
      new_building: matchedEvent.building || "",
      reason: "Offline fallback parser",
    });
  } else if (matchedEvent && roomM && !isCancel) {
    changes.push({
      action: "room_change",
      event_id: matchedEvent.id,
      title: matchedEvent.title,
      event_type: matchedEvent.event_type,
      old_start: matchedEvent.start_at,
      old_end: matchedEvent.end_at,
      new_start: matchedEvent.start_at,
      new_end: matchedEvent.end_at,
      new_room: roomM[1],
      new_building: matchedEvent.building || "",
      reason: "Offline fallback room change",
    });
  } else if (matchedEvent && isCancel) {
    changes.push({
      action: "cancel",
      event_id: matchedEvent.id,
      title: matchedEvent.title,
      event_type: matchedEvent.event_type,
      old_start: matchedEvent.start_at,
      old_end: matchedEvent.end_at,
      new_start: null,
      new_end: null,
      new_room: null,
      new_building: null,
      reason: "Offline fallback cancellation",
    });
  }

  return {
    language: lang,
    summary: changes.length
      ? `Offline parser found ${changes.length} change(s) (review before applying).`
      : "Offline parser found no unambiguous change — edit manually or connect an AI API key.",
    clarification_question: changes.length ? null : "Specify subject, class type (TD/TP/CM), day, and time.",
    changes,
  };
}

export function computeProposalSafety(changes) {
  const list = Array.isArray(changes) ? changes : [];
  let destructiveCount = 0;
  let conflictCount = 0;
  for (const ch of list) {
    if (ch?.action === "cancel" || ch?.action === "delete") destructiveCount += 1;
    if (Array.isArray(ch?.conflicts) && ch.conflicts.length > 0) conflictCount += 1;
  }
  const isMassChange = list.length >= 3;
  return {
    destructive_count: destructiveCount,
    conflict_count: conflictCount,
    is_mass_change: isMassChange,
    requires_extra_confirm: isMassChange || destructiveCount > 0 || conflictCount > 0,
  };
}

export async function validateProposalChanges(db = defaultDb, sid, rawChanges = [], tz = "Europe/Paris") {
  const valid = [];
  const rejected = [];

  for (const raw of Array.isArray(rawChanges) ? rawChanges : []) {
    if (!raw || typeof raw !== "object") {
      rejected.push({ reason: "Malformed change item." });
      continue;
    }
    const action = String(raw.action || "").trim().toLowerCase();
    if (!ALLOWED_ACTIONS.has(action)) {
      rejected.push({ title: raw.title || "", reason: `Unsupported action: ${action || "empty"}` });
      continue;
    }
    const etype = ALLOWED_EVENT_TYPES.has(String(raw.event_type || "")) ? String(raw.event_type) : "TD";
    const item = {
      action,
      event_id: raw.event_id !== null && raw.event_id !== undefined ? Math.trunc(Number(raw.event_id)) : null,
      title: String(raw.title || "Class").trim().slice(0, 160),
      event_type: etype,
      old_start: raw.old_start ? String(raw.old_start) : null,
      old_end: raw.old_end ? String(raw.old_end) : null,
      new_start: raw.new_start ? String(raw.new_start) : null,
      new_end: raw.new_end ? String(raw.new_end) : null,
      new_room: raw.new_room ? String(raw.new_room).slice(0, 60) : null,
      new_building: raw.new_building ? String(raw.new_building).slice(0, 60) : null,
      teacher: raw.teacher ? String(raw.teacher).slice(0, 120) : null,
      weight: raw.weight ?? null,
      reason: String(raw.reason || "").slice(0, 240),
      conflicts: [],
    };

    if (action === "move" || action === "cancel" || action === "room_change") {
      if (!Number.isInteger(item.event_id) || item.event_id <= 0) {
        rejected.push({ title: item.title, reason: `Missing valid event_id for ${action}.` });
        continue;
      }
      const existing = await db.calendar_events.get(item.event_id);
      if (!existing) {
        rejected.push({ title: item.title, reason: `Event #${item.event_id} does not exist.` });
        continue;
      }
      item.old_start = item.old_start || existing.start_at;
      item.old_end = item.old_end || existing.end_at;
      item.title = item.title || existing.title;
      item.event_type = existing.event_type || item.event_type;
      if (action === "room_change") {
        item.new_start = existing.start_at;
        item.new_end = existing.end_at;
      }
    }

    if (action === "create" || action === "move") {
      if (!item.new_start) {
        rejected.push({ title: item.title, reason: `Missing new_start for ${action}.` });
        continue;
      }
      try {
        const sDt = parseIso(item.new_start, tz);
        item.new_start = toIso(sDt, tz);
        if (item.new_end) {
          const eDt = parseIso(item.new_end, tz);
          if (eDt.epochMs <= sDt.epochMs) {
            rejected.push({ title: item.title, reason: "End time must be after start time." });
            continue;
          }
          item.new_end = toIso(eDt, tz);
        } else if (action === "create" && item.event_type !== "exam") {
          item.new_end = toIso(addMinutes(sDt, 90, tz), tz);
        } else if (action === "move" && item.old_start && item.old_end) {
          const oldS = parseIso(item.old_start, tz);
          const oldE = parseIso(item.old_end, tz);
          const durMin = Math.max(15, Math.round((oldE.epochMs - oldS.epochMs) / 60000));
          item.new_end = toIso(addMinutes(sDt, durMin, tz), tz);
        }
        if (item.new_end && item.event_type !== "exam") {
          const conflicts = await findConflicts(db, item.new_start, item.new_end, item.event_id, sid);
          item.conflicts = conflicts.map((c) => ({
            id: c.id,
            title: c.title,
            start_at: c.start_at,
            end_at: c.end_at,
          }));
        }
      } catch {
        rejected.push({ title: item.title, reason: `Invalid date/time: ${item.new_start}` });
        continue;
      }
    }

    valid.push(item);
  }

  return { valid, rejected, safety: computeProposalSafety(valid) };
}

export async function saveProposal(
  db = defaultDb,
  sid,
  sourceType,
  parsed = {},
  { documentId = null, refDate = null, timeZone = null } = {}
) {
  const s = await getSettings(db);
  const tz = timeZone || s.timezone;
  const nowS = nowIso(tz);
  const expanded = expandIsoWeekChanges(parsed.changes || [], refDate || nowDate(tz), tz);
  const { valid, rejected, safety } = await validateProposalChanges(db, sid, expanded, tz);
  const summary = String(parsed.summary || `Found changes: ${valid.length}`).slice(0, 260);
  const lang = String(parsed.language || "ru");
  const id = await db.pending_proposals.add({
    semester_id: Number(sid),
    source_type: String(sourceType || "chat"),
    language: lang,
    document_id: documentId ?? null,
    summary,
    diff_json: JSON.stringify(valid),
    validation_rejected_json: JSON.stringify(rejected),
    status: "pending",
    created_at: nowS,
  });
  return {
    id,
    proposal_id: id,
    semester_id: Number(sid),
    source_type: String(sourceType || "chat"),
    language: lang,
    document_id: documentId ?? null,
    summary,
    clarification_question: parsed.clarification_question || null,
    changes: valid,
    rejected_changes: rejected,
    ...safety,
    status: "pending",
    created_at: nowS,
  };
}

export async function listProposals(db = defaultDb, sid, status = "pending") {
  let rows = await db.pending_proposals.where("semester_id").equals(Number(sid)).toArray();
  if (status) rows = rows.filter((r) => r.status === status);
  rows.sort((a, b) => Number(b.id) - Number(a.id));
  return rows.slice(0, 30).map((r) => {
    let changes = [];
    let rejected = [];
    try {
      changes = JSON.parse(r.diff_json || "[]");
    } catch {
      changes = [];
    }
    try {
      rejected = JSON.parse(r.validation_rejected_json || "[]");
    } catch {
      rejected = [];
    }
    return {
      ...r,
      proposal_id: Number(r.id),
      changes,
      rejected_changes: rejected,
      ...computeProposalSafety(changes),
    };
  });
}

export async function applyProposal(db = defaultDb, proposalId) {
  const pid = Number(proposalId);
  const row = await db.pending_proposals.get(pid);
  if (!row) throw new Error(`Proposal ${pid} not found.`);
  if (row.status === "applied") {
    return { applied: true, already_applied: true, proposal_id: pid, results: [] };
  }
  if (row.status !== "pending") {
    throw new Error("Proposal has already been processed.");
  }
  await db.pending_proposals.update(pid, { status: "applying" });

  let changes = [];
  try {
    changes = JSON.parse(row.diff_json || "[]");
  } catch {
    changes = [];
  }
  const sid = Number(row.semester_id);
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const results = [];
  const beforeEventsById = new Map();
  const createdEventIds = [];
  const movedPairs = [];
  const createdExamIds = [];
  const affectedDates = new Set();

  function mergeBeforeSnap(snap) {
    if (!snap || typeof snap !== "object") return;
    for (const evSnap of snap.events || []) {
      const k = Number(evSnap.id);
      if (!beforeEventsById.has(k)) beforeEventsById.set(k, evSnap);
    }
    for (const cid of snap.created_event_ids || []) {
      if (!createdEventIds.includes(cid)) createdEventIds.push(cid);
    }
    for (const pair of snap.moved_pairs || []) {
      if (!movedPairs.some((p) => p[0] === pair[0] && p[1] === pair[1])) {
        movedPairs.push(pair);
      }
    }
    for (const d of snap.dates || []) affectedDates.add(d);
  }

  for (const ch of changes) {
    const action = ch?.action;
    const eid = ch?.event_id != null ? Number(ch.event_id) : null;
    if ((action === "move" || action === "room_change") && eid) {
      const res = await moveEvent(db, eid, ch.new_start || ch.old_start, ch.new_end || ch.old_end, {
        newRoom: ch.new_room ?? null,
        newBuilding: ch.new_building ?? null,
        force: true,
        recordHistory: false,
      });
      mergeBeforeSnap(res.before_snapshot);
      results.push({ action, result: res });
    } else if (action === "cancel" && eid) {
      const res = await cancelEvent(db, eid, false);
      mergeBeforeSnap(res.before_snapshot);
      results.push({ action, result: res });
    } else if (action === "create" && ch?.new_start) {
      const etype = String(ch.event_type || "TD");
      const titleS = String(ch.title || "Class").trim();
      const nsIso = toIso(parseIso(ch.new_start, tz), tz);
      if (etype === "exam") {
        let durMin = 120;
        if (ch.new_end) {
          try {
            durMin = Math.max(
              15,
              Math.round((parseIso(ch.new_end, tz).epochMs - parseIso(ch.new_start, tz).epochMs) / 60000)
            );
          } catch {
            durMin = 120;
          }
        }
        const existingExams = await db.exams.where("semester_id").equals(sid).toArray();
        const dup = existingExams.find((e) => e.title === titleS && e.exam_at === nsIso);
        if (dup) {
          results.push({ action: "skip_duplicate_exam", title: titleS, exam_at: nsIso });
          continue;
        }
        const examId = await db.exams.add({
          semester_id: sid,
          subject_id: null,
          title: titleS,
          exam_at: nsIso,
          duration_min: durMin,
          room: String(ch.new_room || ""),
          weight: Number(ch.weight || 1.0),
          buffer_days: 2,
          is_demo: false,
        });
        createdExamIds.push(Number(examId));
        affectedDates.add(nsIso.slice(0, 10));
        results.push({ action: "create_exam", exam_id: examId, title: titleS, exam_at: nsIso });
      } else if (ch.new_end) {
        const existingEvents = await db.calendar_events.where("semester_id").equals(sid).toArray();
        const dup = existingEvents.find(
          (e) => e.status === "active" && e.title === titleS && e.start_at === nsIso
        );
        if (dup) {
          results.push({ action: "skip_duplicate_event", title: titleS, start_at: nsIso });
          continue;
        }
        const ev = await createEvent(
          db,
          {
            semester_id: sid,
            source_layer: "official",
            title: titleS,
            event_type: etype,
            start_at: ch.new_start,
            end_at: ch.new_end,
            room: ch.new_room || "",
            building: ch.new_building || "",
            teacher: ch.teacher || "",
            notes: ch.reason || "",
          },
          sid,
          false
        );
        createdEventIds.push(Number(ev.id));
        affectedDates.add(String(ev.start_at).slice(0, 10));
        results.push({ action, event: ev });
      }
    }
  }

  let chgId = null;
  if (beforeEventsById.size > 0 || createdEventIds.length > 0 || createdExamIds.length > 0) {
    chgId = await recordChange(
      db,
      "apply_proposal",
      `AI proposal: ${String(row.summary || "").slice(0, 120)}`,
      {
        semester_id: sid,
        proposal_id: pid,
        events: Array.from(beforeEventsById.values()),
        moved_pairs: movedPairs,
        created_event_ids: createdEventIds,
        created_exam_ids: createdExamIds,
        dates: Array.from(affectedDates).sort(),
      },
      { results_count: results.length }
    );
  }
  await db.pending_proposals.update(pid, { status: "applied", change_group_id: chgId });
  try {
    await syncSubjectFoldersFromSchedule(db, sid);
  } catch {
    // Non-fatal
  }
  return {
    applied: true,
    already_applied: false,
    proposal_id: pid,
    change_group_id: chgId,
    results,
  };
}

export async function rejectProposal(db = defaultDb, proposalId) {
  const pid = Number(proposalId);
  const row = await db.pending_proposals.get(pid);
  if (!row) return { rejected: false, proposal_id: pid };
  if (row.status === "rejected") return { rejected: true, proposal_id: pid };
  if (row.status !== "pending") return { rejected: false, proposal_id: pid };
  await db.pending_proposals.update(pid, { status: "rejected" });
  return { rejected: true, proposal_id: pid };
}
