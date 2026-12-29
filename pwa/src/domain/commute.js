/**
 * Smart commute computation and early-morning sleep/check-in regime.
 * Mirrors reference/app/services/commute.py.
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { resolveSemesterId } from "./semesters.js";
import {
  addDays,
  addMinutes,
  dayRangeBounds,
  minutesOfDay,
  nowIso,
  parseDate,
  parseIso,
  toIso,
} from "./timeUtils.js";

const IN_PERSON_UNI_TYPES = new Set(["CM", "TD", "TP", "exam", "control"]);

export async function getInPersonUniEvents(db = defaultDb, dayDate, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const target = parseDate(dayDate, tz);
  const sid = await resolveSemesterId(db, semesterId);
  const [startS, endS] = dayRangeBounds(target, tz);

  const rows = await db.calendar_events
    .where("[semester_id+start_at]")
    .between([sid, startS], [sid, endS], true, false)
    .toArray();

  return rows
    .filter(
      (e) =>
        e.status === "active" &&
        e.attendance_mode === "in_person" &&
        IN_PERSON_UNI_TYPES.has(e.event_type)
    )
    .sort((a, b) => a.start_at.localeCompare(b.start_at) || Number(a.id) - Number(b.id));
}

export async function getDayRegime(db = defaultDb, dayDate, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId);
  const target = parseDate(dayDate, tz);
  const classes = await getInPersonUniEvents(db, target, sid);

  let isEarly = false;
  let firstClassStart = null;
  let lastClassEnd = null;
  let leaveHomeAt = null;
  const earlyThreshold = minutesOfDay("08:45", tz);

  if (classes.length > 0) {
    const firstDt = parseIso(classes[0].start_at, tz);
    const lastDt = classes.reduce((acc, c) => {
      const endDt = parseIso(c.end_at, tz);
      return endDt.epochMs > acc.epochMs ? endDt : acc;
    }, parseIso(classes[0].end_at, tz));
    firstClassStart = toIso(firstDt, tz);
    lastClassEnd = toIso(lastDt, tz);
    leaveHomeAt = toIso(addMinutes(firstDt, -Math.trunc(Number(settings.commute_to_min || 0)), tz), tz);
    if (minutesOfDay(firstDt, tz) <= earlyThreshold) {
      isEarly = true;
    }
  }

  const nextClasses = await getInPersonUniEvents(db, addDays(target, 1), sid);
  let nextIsEarly = false;
  if (nextClasses.length > 0) {
    const nextFirst = parseIso(nextClasses[0].start_at, tz);
    nextIsEarly = minutesOfDay(nextFirst, tz) <= earlyThreshold;
  }

  return {
    date: target,
    is_early_morning: isEarly,
    wake_time: isEarly ? settings.early_wake_time : settings.normal_wake_time,
    recommended_sleep_start: nextIsEarly ? settings.early_sleep_start : settings.normal_sleep_start,
    evening_checkin_time: nextIsEarly ? settings.evening_checkin_early : settings.evening_checkin_normal,
    quiet_start: nextIsEarly ? settings.early_quiet_start || "23:15" : settings.quiet_start || "23:30",
    quiet_end: nextIsEarly ? settings.early_quiet_end || "07:15" : settings.quiet_end || "08:00",
    first_class_start: firstClassStart,
    last_class_end: lastClassEnd,
    leave_home_at: leaveHomeAt,
    next_day_early_morning: nextIsEarly,
    in_person_count: classes.length,
  };
}

export async function recomputeCommutesForDay(db = defaultDb, dayDate, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const target = parseDate(dayDate, tz);
  const sid = await resolveSemesterId(db, semesterId);
  const [startS, endS] = dayRangeBounds(target, tz);

  const dayRows = await db.calendar_events
    .where("[semester_id+start_at]")
    .between([sid, startS], [sid, endS], true, false)
    .toArray();
  const oldCommutes = dayRows.filter(
    (e) =>
      (e.event_type === "commute_to" || e.event_type === "commute_home") &&
      e.source_layer === "auto_commute"
  );

  for (const row of oldCommutes) {
    const rems = await db.reminders.where("event_id").equals(row.id).toArray();
    for (const r of rems) {
      if (r.status === "pending") {
        await db.reminders.update(r.id, { status: "cancelled" });
      }
    }
    await db.calendar_events.delete(row.id);
  }

  const classes = await getInPersonUniEvents(db, target, sid);
  if (classes.length === 0) return [];

  const firstStart = parseIso(classes[0].start_at, tz);
  const lastEnd = classes.reduce((acc, c) => {
    const endDt = parseIso(c.end_at, tz);
    return endDt.epochMs > acc.epochMs ? endDt : acc;
  }, parseIso(classes[0].end_at, tz));
  const isDemo = classes.some((c) => Boolean(c.is_demo));
  const nowS = nowIso(tz);
  const created = [];

  const toMin = Math.trunc(Number(settings.commute_to_min || 0));
  const homeMin = Math.trunc(Number(settings.commute_home_min || 0));

  if (toMin > 0) {
    const cStart = addMinutes(firstStart, -toMin, tz);
    const id = await db.calendar_events.add({
      semester_id: sid,
      source_layer: "auto_commute",
      subject_id: null,
      title: `Дорога в университет (${toMin} мин)`,
      event_type: "commute_to",
      is_demo: isDemo,
      attendance_mode: "in_person",
      start_at: toIso(cStart, tz),
      end_at: toIso(firstStart, tz),
      building: "",
      room: "",
      teacher: "",
      topic: "Запас включён — только перед первой очной парой",
      materials: [],
      notes: "",
      status: "active",
      attendance_status: "normal",
      moved_to_event_id: null,
      moved_from_event_id: null,
      pinned: false,
      series_id: null,
      external_uid: null,
      change_group_id: null,
      created_at: nowS,
      updated_at: nowS,
    });
    created.push(await db.calendar_events.get(id));
  }

  if (homeMin > 0) {
    const cEnd = addMinutes(lastEnd, homeMin, tz);
    const id = await db.calendar_events.add({
      semester_id: sid,
      source_layer: "auto_commute",
      subject_id: null,
      title: `Дорога домой (${homeMin} мин)`,
      event_type: "commute_home",
      is_demo: isDemo,
      attendance_mode: "in_person",
      start_at: toIso(lastEnd, tz),
      end_at: toIso(cEnd, tz),
      building: "",
      room: "",
      teacher: "",
      topic: "Один раз — после последней очной пары",
      materials: [],
      notes: "",
      status: "active",
      attendance_status: "normal",
      moved_to_event_id: null,
      moved_from_event_id: null,
      pinned: false,
      series_id: null,
      external_uid: null,
      change_group_id: null,
      created_at: nowS,
      updated_at: nowS,
    });
    created.push(await db.calendar_events.get(id));
  }

  return created;
}
