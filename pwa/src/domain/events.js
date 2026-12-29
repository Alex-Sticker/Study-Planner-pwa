/**
 * Calendar event CRUD, conflict checks, reversible move/cancel/delete, undo & settings audit.
 * Exact parity with reference/app/services/events.py.
 */
import { db as defaultDb, getSettings, normalizeUiLang, updateSettings } from "../db/database.js";
import { recomputeCommutesForDay } from "./commute.js";
import { cancelRemindersForEvent, syncRemindersForDay } from "./reminders.js";
import { resolveSemesterId } from "./semesters.js";
import { linkSubjectForEvent } from "./subjectMatcher.js";
import { syncSundayProgramming } from "./sundayProgramming.js";
import {
  addDays,
  dayRangeBounds,
  nowDate,
  nowDateTime,
  nowIso,
  parseDate,
  parseIso,
  toIso,
  uuidHex,
  weekdayMon0,
} from "./timeUtils.js";

export const IN_PERSON_TYPES = new Set(["CM", "TD", "TP", "exam", "control"]);

const TRACKED_SETTINGS_KEYS = new Set([
  "timezone",
  "ui_lang",
  "normal_sleep_start",
  "normal_wake_time",
  "early_sleep_start",
  "early_wake_time",
  "commute_to_min",
  "commute_home_min",
  "weekday_study_limit_min",
  "saturday_study_limit_min",
  "sunday_soft_reserve_min",
  "sunday_exam_max_min",
  "sunday_programming_enabled",
  "sunday_programming_min",
  "sunday_programming_start",
  "sunday_programming_default_lang",
  "sunday_programming_load_threshold_min",
  "absence_critical_threshold",
  "cm_attendance_default",
  "td_attendance_default",
  "tp_attendance_default",
  "evening_checkin_normal",
  "evening_checkin_early",
  "evening_digest_time",
  "student_groups",
  "default_block_min",
  "default_break_min",
  "post_commute_rest_min",
  "quiet_start",
  "quiet_end",
  "early_quiet_start",
  "early_quiet_end",
  "morning_summary_time",
  "leave_home_lead_min",
  "study_start_lead_min",
  "ai_thinking_level",
  "ai_monthly_budget_usd",
  "ai_daily_request_cap",
  "theme",
  "pet_persona",
  "active_semester_id",
  "palette",
]);

function eventToDict(row) {
  if (!row) return null;
  let mats = [];
  if (Array.isArray(row.materials)) {
    mats = row.materials;
  } else if (typeof row.materials_json === "string") {
    try {
      mats = JSON.parse(row.materials_json || "[]");
    } catch {
      mats = [];
    }
  }
  const d = { ...row, materials: mats, is_demo: Boolean(row.is_demo), pinned: Boolean(row.pinned) };
  delete d.materials_json;
  return d;
}

export async function getEvent(db = defaultDb, eventId) {
  const row = await db.calendar_events.get(Number(eventId));
  return row ? eventToDict(row) : null;
}

export async function listEventsRange(db = defaultDb, startDate, endDateInclusive, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId);
  const [s] = dayRangeBounds(startDate, tz);
  const [, e] = dayRangeBounds(endDateInclusive, tz);

  const subjects = await db.subjects.where("semester_id").equals(sid).toArray();
  const subjMap = new Map(subjects.map((sub) => [Number(sub.id), sub]));
  const rows = await db.calendar_events
    .where("[semester_id+start_at]")
    .between([sid, s], [sid, e], true, false)
    .toArray();

  return rows
    .sort((a, b) => a.start_at.localeCompare(b.start_at) || Number(a.id) - Number(b.id))
    .map((ev) => {
      const sub = ev.subject_id != null ? subjMap.get(Number(ev.subject_id)) : null;
      return {
        ...eventToDict(ev),
        subject_name: sub?.name ?? null,
        ue_code: sub?.ue_code ?? "",
        subject_official: sub ? (sub.is_in_official_schedule ? 1 : 0) : null,
        subject_absences: sub ? Number(sub.absence_count || 0) : 0,
      };
    });
}

export async function findConflicts(db = defaultDb, startAt, endAt, excludeEventId = null, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId);
  const sIso = toIso(parseIso(startAt, tz), tz);
  const eIso = toIso(parseIso(endAt, tz), tz);
  const rows = await db.calendar_events.where("semester_id").equals(sid).toArray();
  return rows
    .filter((e) => {
      if (excludeEventId != null && Number(e.id) === Number(excludeEventId)) return false;
      if (e.status !== "active") return false;
      if (e.source_layer === "auto_sunday_prog") return false;
      if (e.event_type === "commute_to" || e.event_type === "commute_home") return false;
      if (["CM", "TD", "TP"].includes(e.event_type) && e.attendance_mode === "self_study") return false;
      return e.start_at < eIso && e.end_at > sIso;
    })
    .sort((a, b) => a.start_at.localeCompare(b.start_at))
    .map(eventToDict);
}

export async function refreshDay(db = defaultDb, dateVal, sid) {
  const settings = await getSettings(db);
  const d = parseDate(dateVal, settings.timezone);
  await recomputeCommutesForDay(db, d, sid);
  await syncRemindersForDay(db, d, sid);
  await syncRemindersForDay(db, addDays(d, -1), sid);
  if (weekdayMon0(d) === 6) {
    await syncSundayProgramming(db, d, sid);
  }
}

export async function recordChange(
  db = defaultDb,
  actionType,
  description,
  beforeSnapshot,
  afterSnapshot = null,
  changeGroupId = null
) {
  const gid = changeGroupId || `chg_${uuidHex(12)}`;
  const settings = await getSettings(db);
  await db.change_history.add({
    change_group_id: gid,
    action_type: String(actionType),
    description: String(description),
    before_snapshot_json: JSON.stringify(beforeSnapshot || {}),
    after_snapshot_json: JSON.stringify(afterSnapshot || {}),
    undone: false,
    created_at: nowIso(settings.timezone),
  });
  return gid;
}

function normalizeSettingVal(key, val) {
  if (val === null || val === undefined) return null;
  if (key === "sunday_programming_enabled") return Boolean(val);
  if (key === "ai_thinking_level") return String(val).trim().toUpperCase();
  if (key === "ui_lang") return normalizeUiLang(val);
  if (key === "pet_persona") return String(val).trim().toLowerCase();
  if (key === "student_groups") return String(val).trim().slice(0, 200);
  if (key === "absence_critical_threshold") return Math.max(1, Math.min(20, Math.trunc(Number(val))));
  if (["cm_attendance_default", "td_attendance_default", "tp_attendance_default"].includes(key)) {
    return String(val).trim().toLowerCase();
  }
  if (key === "ai_daily_request_cap") return Math.trunc(Number(val));
  if (key === "ai_monthly_budget_usd") return Number(val);
  return val;
}

export async function recordSettingsChange(db = defaultDb, oldSettings, patch, source = "ui") {
  const beforeMap = {};
  const afterMap = {};
  for (const [k, rawNew] of Object.entries(patch || {})) {
    if (!TRACKED_SETTINGS_KEYS.has(k) || rawNew === null || rawNew === undefined) continue;
    if (k === "palette" && typeof rawNew === "object" && !Array.isArray(rawNew)) {
      const oldPal = oldSettings?.palette && typeof oldSettings.palette === "object" ? oldSettings.palette : {};
      const palBefore = {};
      const palAfter = {};
      for (const [pk, pv] of Object.entries(rawNew)) {
        const pks = String(pk);
        const pvs = String(pv);
        if (String(oldPal[pks] ?? "") !== pvs) {
          palBefore[pks] = String(oldPal[pks] ?? "");
          palAfter[pks] = pvs;
        }
      }
      if (Object.keys(palAfter).length) {
        beforeMap.palette = palBefore;
        afterMap.palette = palAfter;
      }
      continue;
    }
    const oldVal = normalizeSettingVal(k, oldSettings?.[k]);
    const newVal = normalizeSettingVal(k, rawNew);
    if (oldVal !== newVal) {
      beforeMap[k] = oldSettings?.[k];
      afterMap[k] = newVal;
    }
  }
  const keys = Object.keys(afterMap);
  if (keys.length === 0) return null;
  if (source === "ui" && keys.length === 1 && keys[0] === "pet_persona") return null;

  const prefix = source === "chat" ? "Настройки (Чат ИИ)" : "Настройки";
  const parts = keys.slice(0, 4).map((k) => `${k}: ${beforeMap[k]} → ${afterMap[k]}`);
  if (keys.length > 4) parts.push(`+${keys.length - 4}`);
  const desc = `${prefix}: ${parts.join(", ")}`;
  const sid = await resolveSemesterId(db, null);
  return recordChange(db, "update_settings", desc, { semester_id: sid, settings: beforeMap, dates: [] }, { settings: afterMap });
}

export async function createEvent(db = defaultDb, payload = {}, semesterId = null, recordHistory = false) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId != null ? semesterId : payload.semester_id);
  const eventType = String(payload.event_type || "self_study");
  let attendanceMode = payload.attendance_mode;
  if (!attendanceMode) {
    if (eventType === "CM") attendanceMode = settings.cm_attendance_default || "self_study";
    else if (eventType === "TD") attendanceMode = settings.td_attendance_default || "in_person";
    else if (eventType === "TP") attendanceMode = settings.tp_attendance_default || "in_person";
    else attendanceMode = IN_PERSON_TYPES.has(eventType) ? "in_person" : "self_study";
  }

  const startDt = parseIso(payload.start_at, tz);
  const endDt = parseIso(payload.end_at, tz);
  if (endDt.epochMs <= startDt.epochMs) {
    throw new Error("Время окончания должно быть позже времени начала.");
  }

  const nowDt = nowDateTime(tz);
  const startIso = toIso(startDt, tz);
  const endIso = toIso(endDt, tz);
  if (!payload.is_demo && parseIso(startIso, tz).epochMs < nowDt.epochMs) {
    throw new Error("Нельзя запланировать занятие в прошлом. Выберите будущее время.");
  }

  const nowS = toIso(nowDt, tz);
  const materials = Array.isArray(payload.materials) ? payload.materials : [];
  const title = String(payload.title || "").trim();
  let subjectId = payload.subject_id ?? null;
  if (subjectId == null && IN_PERSON_TYPES.has(eventType)) {
    subjectId = await linkSubjectForEvent(db, sid, title, eventType);
  }
  const changeGroupId = recordHistory ? `chg_${uuidHex(12)}` : null;

  const eventId = Number(
    await db.calendar_events.add({
      semester_id: sid,
      source_layer: String(payload.source_layer || "user_override"),
      subject_id: subjectId,
      title,
      event_type: eventType,
      is_demo: Boolean(payload.is_demo),
      attendance_mode: String(attendanceMode),
      start_at: startIso,
      end_at: endIso,
      building: String(payload.building || ""),
      room: String(payload.room || ""),
      teacher: String(payload.teacher || ""),
      topic: String(payload.topic || ""),
      materials,
      notes: String(payload.notes || ""),
      status: "active",
      attendance_status: "normal",
      moved_to_event_id: null,
      moved_from_event_id: null,
      pinned: Boolean(payload.pinned),
      series_id: payload.series_id ?? null,
      external_uid: payload.external_uid ?? null,
      change_group_id: changeGroupId,
      created_at: nowS,
      updated_at: nowS,
    })
  );

  if (recordHistory) {
    const afterEv = await db.calendar_events.get(eventId);
    await recordChange(
      db,
      "create_event",
      `Создание: ${title} (${startDt.dateStr} ${startDt.hhmm})`,
      { semester_id: sid, events: [], created_event_ids: [eventId], dates: [startDt.dateStr] },
      { events: [afterEv] },
      changeGroupId
    );
  }

  await refreshDay(db, startDt.dateStr, sid);
  return getEvent(db, eventId);
}

async function affectedTasksForEvent(db, eventId) {
  const rows = await db.tasks.where("linked_event_id").equals(Number(eventId)).toArray();
  return rows
    .filter((t) => t.status !== "done" && t.status !== "cancelled")
    .map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      scheduled_event_id: t.scheduled_event_id ?? null,
      remaining_min: t.remaining_min,
    }));
}

export async function moveEvent(
  db = defaultDb,
  eventId,
  newStartAt,
  newEndAt,
  { newRoom = null, newBuilding = null, force = false, recordHistory = true } = {}
) {
  const eid = Number(eventId);
  const old = await db.calendar_events.get(eid);
  if (!old) throw new Error(`Событие ${eid} не найдено.`);
  if (old.status !== "active") {
    throw new Error("Нельзя перенести уже перенесённое или отменённое событие.");
  }

  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = Number(old.semester_id || 1);
  const newStartDt = parseIso(newStartAt, tz);
  const newEndDt = parseIso(newEndAt, tz);
  if (newEndDt.epochMs <= newStartDt.epochMs) {
    throw new Error("Время окончания должно быть позже времени начала.");
  }

  const newSIso = toIso(newStartDt, tz);
  const newEIso = toIso(newEndDt, tz);
  const oldStartDt = parseIso(old.start_at, tz);
  const oldSIso = toIso(oldStartDt, tz);
  const oldEIso = toIso(parseIso(old.end_at, tz), tz);
  const nowDt = nowDateTime(tz);
  const nowS = toIso(nowDt, tz);
  const changeGroupId = `chg_${uuidHex(12)}`;

  // Room/building-only update: in-place (no ghost card)
  if (newSIso === oldSIso && newEIso === oldEIso) {
    const finalRoom = newRoom === null || newRoom === undefined ? old.room : String(newRoom);
    const finalBuilding = newBuilding === null || newBuilding === undefined ? old.building : String(newBuilding);
    await db.calendar_events.update(eid, {
      room: finalRoom,
      building: finalBuilding,
      updated_at: nowS,
      change_group_id: changeGroupId,
    });
    const after = await db.calendar_events.get(eid);
    const beforeSnap = {
      semester_id: sid,
      events: [{ ...old }],
      created_event_ids: [],
      dates: [oldStartDt.dateStr],
    };
    if (recordHistory) {
      await recordChange(
        db,
        "room_change",
        `Смена аудитории: ${old.title} → ${finalRoom || "без аудитории"}`,
        beforeSnap,
        { events: [after] },
        changeGroupId
      );
    }
    await syncRemindersForDay(db, newStartDt.dateStr, sid);
    const ev = await getEvent(db, eid);
    return {
      applied: true,
      in_place: true,
      change_group_id: recordHistory ? changeGroupId : null,
      before_snapshot: beforeSnap,
      event: ev,
      old_event: null,
      new_event: ev,
      conflicts: [],
      affected_tasks: [],
    };
  }

  if (parseIso(newSIso, tz).epochMs < nowDt.epochMs) {
    throw new Error("Нельзя перенести занятие в прошлое. Выберите будущее время.");
  }

  const conflicts = await findConflicts(db, newSIso, newEIso, eid, sid);
  if (conflicts.length && !force) {
    return {
      applied: false,
      requires_confirmation: true,
      conflicts,
      affected_tasks: await affectedTasksForEvent(db, eid),
    };
  }

  const affectedDates = [...new Set([oldStartDt.dateStr, newStartDt.dateStr])].sort();
  const finalRoom = newRoom === null || newRoom === undefined ? old.room : String(newRoom);
  const finalBuilding = newBuilding === null || newBuilding === undefined ? old.building : String(newBuilding);

  const newId = Number(
    await db.calendar_events.add({
      semester_id: sid,
      source_layer: "user_override",
      subject_id: old.subject_id ?? null,
      title: old.title,
      event_type: old.event_type,
      is_demo: Boolean(old.is_demo),
      attendance_mode: old.attendance_mode,
      start_at: newSIso,
      end_at: newEIso,
      building: finalBuilding,
      room: finalRoom,
      teacher: old.teacher || "",
      topic: old.topic || "",
      materials: Array.isArray(old.materials) ? [...old.materials] : [],
      notes: old.notes || "",
      status: "active",
      attendance_status: old.attendance_status || "normal",
      moved_from_event_id: eid,
      moved_to_event_id: null,
      pinned: true,
      series_id: old.series_id ?? null,
      external_uid: old.external_uid ?? null,
      change_group_id: changeGroupId,
      created_at: nowS,
      updated_at: nowS,
    })
  );

  await db.calendar_events.update(eid, {
    status: "moved_from",
    moved_to_event_id: newId,
    change_group_id: changeGroupId,
    updated_at: nowS,
  });

  // Update task foreign-key references only (preserve subsequent progress on undo)
  for (const field of ["scheduled_event_id", "reserve_event_id", "linked_event_id"]) {
    const linked = await db.tasks.where(field).equals(eid).toArray();
    for (const t of linked) await db.tasks.update(t.id, { [field]: newId });
  }
  await cancelRemindersForEvent(db, eid);

  const afterOld = await db.calendar_events.get(eid);
  const afterNew = await db.calendar_events.get(newId);
  const beforeSnap = {
    semester_id: sid,
    events: [{ ...old }],
    created_event_ids: [newId],
    moved_pairs: [[eid, newId]],
    dates: affectedDates,
  };
  if (recordHistory) {
    const desc = `Перенос «${old.title}»: ${oldStartDt.dateStr} ${oldStartDt.hhmm} → ${newStartDt.dateStr} ${newStartDt.hhmm}`;
    await recordChange(db, "move_event", desc, beforeSnap, { events: [afterOld, afterNew] }, changeGroupId);
  }

  for (const dStr of affectedDates) {
    await refreshDay(db, dStr, sid);
  }

  return {
    applied: true,
    in_place: false,
    change_group_id: recordHistory ? changeGroupId : null,
    before_snapshot: beforeSnap,
    old_event: await getEvent(db, eid),
    new_event: await getEvent(db, newId),
    conflicts,
    affected_tasks: await affectedTasksForEvent(db, eid),
  };
}

export async function cancelEvent(db = defaultDb, eventId, recordHistory = true) {
  const eid = Number(eventId);
  const old = await db.calendar_events.get(eid);
  if (!old) throw new Error(`Событие ${eid} не найдено.`);
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = Number(old.semester_id || 1);
  const nowS = nowIso(tz);
  const changeGroupId = `chg_${uuidHex(12)}`;
  const startDt = parseIso(old.start_at, tz);

  await db.calendar_events.update(eid, {
    status: "cancelled",
    change_group_id: changeGroupId,
    updated_at: nowS,
  });
  await cancelRemindersForEvent(db, eid);
  const after = await db.calendar_events.get(eid);
  const beforeSnap = {
    semester_id: sid,
    events: [{ ...old }],
    created_event_ids: [],
    dates: [startDt.dateStr],
  };
  if (recordHistory) {
    await recordChange(
      db,
      "cancel_event",
      `Отмена: ${old.title} (${startDt.dateStr} ${startDt.hhmm})`,
      beforeSnap,
      { events: [after] },
      changeGroupId
    );
  }
  await refreshDay(db, startDt.dateStr, sid);
  return {
    change_group_id: recordHistory ? changeGroupId : null,
    before_snapshot: beforeSnap,
    event: await getEvent(db, eid),
  };
}

export async function deleteEvent(db = defaultDb, eventId, recordHistory = true) {
  const eid = Number(eventId);
  const old = await db.calendar_events.get(eid);
  if (!old) throw new Error(`Событие ${eid} не найдено.`);
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = Number(old.semester_id || 1);
  const startDt = parseIso(old.start_at, tz);

  const allTasks = await db.tasks.toArray();
  let deletedTasks = [];
  if (
    old.status === "active" &&
    ["self_study", "review", "homework", "extra_course"].includes(old.event_type)
  ) {
    deletedTasks = allTasks.filter(
      (t) =>
        Number(t.scheduled_event_id) === eid &&
        Number(t.progress_pct || 0) === 0 &&
        !["done", "in_progress", "partial"].includes(t.status)
    );
  }
  const delTaskIds = new Set(deletedTasks.map((t) => Number(t.id)));
  const taskLinks = allTasks
    .filter(
      (t) =>
        !delTaskIds.has(Number(t.id)) &&
        (Number(t.linked_event_id) === eid ||
          Number(t.scheduled_event_id) === eid ||
          Number(t.reserve_event_id) === eid)
    )
    .map((t) => ({
      id: t.id,
      linked_event_id: t.linked_event_id ?? null,
      scheduled_event_id: t.scheduled_event_id ?? null,
      reserve_event_id: t.reserve_event_id ?? null,
    }));

  const allEvents = await db.calendar_events.toArray();
  for (const e of allEvents) {
    const patch = {};
    if (Number(e.moved_from_event_id) === eid) patch.moved_from_event_id = null;
    if (Number(e.moved_to_event_id) === eid) patch.moved_to_event_id = null;
    if (Object.keys(patch).length) await db.calendar_events.update(e.id, patch);
  }

  const rems = await db.reminders.where("event_id").equals(eid).toArray();
  for (const r of rems) await db.reminders.delete(r.id);

  for (const dt of deletedTasks) await db.tasks.delete(dt.id);
  for (const tl of taskLinks) {
    const patch = {};
    if (Number(tl.linked_event_id) === eid) patch.linked_event_id = null;
    if (Number(tl.scheduled_event_id) === eid) patch.scheduled_event_id = null;
    if (Number(tl.reserve_event_id) === eid) patch.reserve_event_id = null;
    if (Object.keys(patch).length) await db.tasks.update(tl.id, patch);
  }
  await db.calendar_events.delete(eid);

  let chgId = null;
  if (recordHistory) {
    chgId = await recordChange(
      db,
      "delete_event",
      `Удаление: ${old.title} (${startDt.dateStr} ${startDt.hhmm})`,
      {
        semester_id: sid,
        deleted_events: [{ ...old }],
        deleted_tasks: deletedTasks.map((t) => ({ ...t })),
        task_links: taskLinks,
        dates: [startDt.dateStr],
      },
      { deleted_event_id: eid }
    );
  }

  await refreshDay(db, startDt.dateStr, sid);
  return {
    deleted: true,
    id: eid,
    title: old.title,
    status: old.status,
    change_group_id: chgId,
  };
}

async function rowExists(db, tableName, id) {
  if (id == null) return false;
  return Boolean(await db[tableName].get(Number(id)));
}

export async function undoChange(db = defaultDb, changeGroupId) {
  const matches = (await db.change_history.where("change_group_id").equals(String(changeGroupId)).toArray())
    .filter((r) => !r.undone)
    .sort((a, b) => Number(b.id) - Number(a.id));
  const row = matches[0];
  if (!row) throw new Error("Изменение не найдено или уже отменено.");

  const settings = await getSettings(db);
  const tz = settings.timezone;
  const nowS = nowIso(tz);
  const before = JSON.parse(row.before_snapshot_json || "{}");
  const sid = Number(before.semester_id || (await resolveSemesterId(db, null)));
  const affectedDates = new Set(before.dates || []);

  const movedPairs = [...(before.moved_pairs || [])];
  if (
    row.action_type === "move_event" &&
    Array.isArray(before.events) && before.events.length &&
    Array.isArray(before.created_event_ids) && before.created_event_ids.length &&
    movedPairs.length === 0
  ) {
    movedPairs.push([before.events[0].id, before.created_event_ids[0]]);
  }
  for (const [oldId, movedId] of movedPairs) {
    for (const field of ["scheduled_event_id", "reserve_event_id", "linked_event_id"]) {
      const linked = await db.tasks.where(field).equals(Number(movedId)).toArray();
      for (const t of linked) await db.tasks.update(t.id, { [field]: Number(oldId) });
    }
  }

  for (const t of before.tasks || []) {
    const patch = {
      scheduled_event_id: t.scheduled_event_id ?? null,
      reserve_event_id: t.reserve_event_id ?? null,
      reschedule_count: Number(t.reschedule_count || 0),
      status: t.status || "not_started",
      progress_pct: Number(t.progress_pct || 0),
      remaining_min: t.remaining_min ?? t.estimated_min ?? 45,
      updated_at: nowS,
    };
    if ("estimated_min" in t && "due_at" in t) {
      patch.estimated_min = t.estimated_min;
      patch.due_at = t.due_at;
      patch.auto_plan_pending = t.auto_plan_pending ?? 0;
    }
    const existingTask = await db.tasks.get(Number(t.id));
    if (existingTask) await db.tasks.update(Number(t.id), patch);
  }

  for (const ev of before.events || []) {
    affectedDates.add(parseIso(ev.start_at, tz).dateStr);
    const existingEv = await db.calendar_events.get(Number(ev.id));
    if (existingEv) {
      await db.calendar_events.update(Number(ev.id), {
        status: ev.status,
        moved_to_event_id: ev.moved_to_event_id ?? null,
        moved_from_event_id: ev.moved_from_event_id ?? null,
        room: ev.room || "",
        building: ev.building || "",
        start_at: ev.start_at,
        end_at: ev.end_at,
        notes: ev.notes || "",
        updated_at: nowS,
      });
    }
  }

  for (const ev of before.deleted_events || []) {
    const existing = await db.calendar_events.get(Number(ev.id));
    if (!existing) {
      const subjId = (await rowExists(db, "subjects", ev.subject_id)) ? ev.subject_id : null;
      const movedTo = (await rowExists(db, "calendar_events", ev.moved_to_event_id)) ? ev.moved_to_event_id : null;
      const movedFrom = (await rowExists(db, "calendar_events", ev.moved_from_event_id)) ? ev.moved_from_event_id : null;
      await db.calendar_events.put({
        ...eventToDict(ev),
        id: Number(ev.id),
        semester_id: Number(ev.semester_id || sid),
        subject_id: subjId,
        moved_to_event_id: movedTo,
        moved_from_event_id: movedFrom,
        updated_at: nowS,
      });
    }
    affectedDates.add(parseIso(ev.start_at, tz).dateStr);
  }

  for (const t of before.deleted_tasks || []) {
    const existing = await db.tasks.get(Number(t.id));
    if (!existing) {
      const subjId = (await rowExists(db, "subjects", t.subject_id)) ? t.subject_id : null;
      const leId = (await rowExists(db, "calendar_events", t.linked_event_id)) ? t.linked_event_id : null;
      const seId = (await rowExists(db, "calendar_events", t.scheduled_event_id)) ? t.scheduled_event_id : null;
      const reId = (await rowExists(db, "calendar_events", t.reserve_event_id)) ? t.reserve_event_id : null;
      await db.tasks.put({
        ...t,
        id: Number(t.id),
        semester_id: Number(t.semester_id || sid),
        subject_id: subjId,
        linked_event_id: leId,
        scheduled_event_id: seId,
        reserve_event_id: reId,
        updated_at: nowS,
      });
    }
  }

  for (const tl of before.task_links || []) {
    const existingTask = await db.tasks.get(Number(tl.id));
    if (existingTask) {
      const leId = (await rowExists(db, "calendar_events", tl.linked_event_id)) ? tl.linked_event_id : null;
      const seId = (await rowExists(db, "calendar_events", tl.scheduled_event_id)) ? tl.scheduled_event_id : null;
      const reId = (await rowExists(db, "calendar_events", tl.reserve_event_id)) ? tl.reserve_event_id : null;
      await db.tasks.update(Number(tl.id), {
        linked_event_id: leId,
        scheduled_event_id: seId,
        reserve_event_id: reId,
        updated_at: nowS,
      });
    }
  }

  for (const createdId of before.created_event_ids || []) {
    const evRow = await db.calendar_events.get(Number(createdId));
    if (evRow) affectedDates.add(parseIso(evRow.start_at, tz).dateStr);
    await cancelRemindersForEvent(db, Number(createdId));
    for (const field of ["scheduled_event_id", "reserve_event_id"]) {
      const linked = await db.tasks.where(field).equals(Number(createdId)).toArray();
      for (const t of linked) await db.tasks.update(t.id, { [field]: null });
    }
    await db.calendar_events.delete(Number(createdId));
  }

  for (const createdTaskId of before.created_task_ids || []) {
    await db.tasks.delete(Number(createdTaskId));
  }

  for (const createdExamId of before.created_exam_ids || []) {
    await db.exams.delete(Number(createdExamId));
  }

  for (const ex of before.deleted_exams || []) {
    const existing = await db.exams.get(Number(ex.id));
    if (!existing) {
      const subjId = (await rowExists(db, "subjects", ex.subject_id)) ? ex.subject_id : null;
      await db.exams.put({ ...ex, id: Number(ex.id), semester_id: Number(ex.semester_id || sid), subject_id: subjId });
    }
    affectedDates.add(parseIso(ex.exam_at, tz).dateStr);
  }

  if (before.proposal_id) {
    const prop = await db.pending_proposals.get(Number(before.proposal_id));
    if (prop) await db.pending_proposals.update(Number(before.proposal_id), { status: "pending" });
  }

  let restoredSettings = null;
  if (before.settings && typeof before.settings === "object" && Object.keys(before.settings).length > 0) {
    await updateSettings(db, before.settings);
    restoredSettings = before.settings;
  }

  await db.change_history.update(row.id, { undone: true });

  if (restoredSettings !== null) {
    await syncSundayProgramming(db, nowDate(tz), sid);
  }
  const sortedDates = [...affectedDates].sort();
  for (const dStr of sortedDates) {
    await refreshDay(db, dStr, sid);
  }

  return {
    undone: true,
    change_group_id: changeGroupId,
    description: row.description,
    affected_dates: sortedDates,
    restored_settings: restoredSettings,
  };
}

export async function undoRecentChanges(db = defaultDb, changeGroupIds = null, count = 1) {
  let rows;
  if (Array.isArray(changeGroupIds) && changeGroupIds.length) {
    const uniqueIds = [];
    for (const rawId of changeGroupIds) {
      const gid = String(rawId || "").trim();
      if (gid && !uniqueIds.includes(gid)) uniqueIds.push(gid);
      if (uniqueIds.length >= 10) break;
    }
    if (!uniqueIds.length) return [];
    const allowed = new Set(uniqueIds);
    rows = (await db.change_history.toArray())
      .filter((r) => !r.undone && allowed.has(r.change_group_id))
      .sort((a, b) => Number(b.id) - Number(a.id));
  } else {
    const lim = Math.max(1, Math.min(10, Math.trunc(Number(count || 1))));
    rows = (await db.change_history.toArray())
      .filter((r) => !r.undone)
      .sort((a, b) => Number(b.id) - Number(a.id))
      .slice(0, lim);
  }

  const results = [];
  for (const r of rows) {
    results.push(await undoChange(db, r.change_group_id));
  }
  return results;
}

export async function listHistory(db = defaultDb, limit = 30) {
  const lim = Math.max(1, Math.trunc(Number(limit || 30)));
  const rows = await db.change_history.orderBy("id").reverse().limit(lim).toArray();
  return rows.map((r) => ({
    id: r.id,
    change_group_id: r.change_group_id,
    action_type: r.action_type,
    description: r.description,
    undone: Boolean(r.undone),
    created_at: r.created_at,
  }));
}

export async function clearHistory(db = defaultDb) {
  const cnt = await db.change_history.count();
  await db.change_history.clear();
  return { cleared: true, deleted: cnt };
}

export async function applyAttendanceDefaultsToSemester(db = defaultDb, modeByType = {}, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId);
  const nowS = nowIso(tz);
  const affectedDates = new Set();
  let updatedCount = 0;

  const events = await db.calendar_events.where("semester_id").equals(sid).toArray();
  for (const [etype, mode] of Object.entries(modeByType || {})) {
    if (!["CM", "TD", "TP"].includes(etype) || !["in_person", "self_study"].includes(mode)) continue;
    for (const ev of events) {
      if (ev.status === "active" && ev.event_type === etype && ev.attendance_mode !== mode) {
        await db.calendar_events.update(ev.id, { attendance_mode: mode, updated_at: nowS });
        updatedCount += 1;
        try {
          affectedDates.add(parseIso(ev.start_at, tz).dateStr);
        } catch {
          // Ignore malformed row
        }
      }
    }
  }

  const sortedDates = [...affectedDates].sort();
  if (updatedCount > 0) {
    for (const d of sortedDates) {
      await refreshDay(db, d, sid);
    }
  }
  return { updated_events: updatedCount, affected_dates: sortedDates };
}
