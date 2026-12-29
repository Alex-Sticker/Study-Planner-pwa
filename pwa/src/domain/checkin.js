/**
 * Evening self-assessment, reserve auto-release/resize, slot finder, sick day, and minimum viable day.
 * Exact parity with reference/app/services/checkin.py.
 */
import { db as defaultDb, getCachedIdempotency, getSettings, saveIdempotency } from "../db/database.js";
import { getDayRegime, recomputeCommutesForDay } from "./commute.js";
import { formatCheckinFraming, normLang, resolveActivePersona } from "./personaVoice.js";
import { parseProgressInput } from "./progressParser.js";
import { cancelRemindersForEvent, syncRemindersForDay } from "./reminders.js";
import { resolveSemesterId } from "./semesters.js";
import { syncSundayProgramming } from "./sundayProgramming.js";
import {
  addDays,
  addMinutes,
  ceilingMinute,
  dayIso,
  dayRangeBounds,
  diffMinutes,
  formatShortDate,
  minutesOfDay,
  nowDate,
  nowDateTime,
  nowIso,
  parseDate,
  parseIso,
  roundHalfToEven,
  toIso,
  uuidHex,
  weekdayMon0,
} from "./timeUtils.js";

export const VALID_STATUSES = new Set([
  "unknown",
  "not_started",
  "in_progress",
  "done",
  "partial",
  "postponed",
  "repeat",
  "cancelled",
]);

export const STATUS_ICONS = {
  done: "✅",
  partial: "◐",
  in_progress: "◑",
  not_started: "☐",
  unknown: "☐",
  postponed: "⏭",
  repeat: "🔁",
  cancelled: "✖",
};

function taskToDict(row) {
  if (!row) return null;
  return {
    ...row,
    is_demo: Boolean(row.is_demo),
    remaining_min_manual: Boolean(row.remaining_min_manual),
  };
}

function invertDateStr(dStr) {
  return [...String(dStr || "0000-00-00")]
    .map((c) => String.fromCharCode(255 - c.charCodeAt(0)))
    .join("");
}

export async function createTask(db = defaultDb, payload = {}, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId != null ? semesterId : payload.semester_id);
  const nowS = nowIso(tz);
  const est = Math.max(5, Math.trunc(Number(payload.estimated_min || 45)));
  const rem = payload.remaining_min != null ? Math.trunc(Number(payload.remaining_min)) : est;
  const pct = Math.trunc(Number(payload.progress_pct ?? (payload.status === "done" ? 100 : 0)));
  const due = payload.due_at ? toIso(parseIso(payload.due_at, tz), tz) : null;

  const id = await db.tasks.add({
    semester_id: sid,
    subject_id: payload.subject_id ?? null,
    linked_event_id: payload.linked_event_id ?? null,
    scheduled_event_id: payload.scheduled_event_id ?? null,
    reserve_event_id: null,
    title: String(payload.title || "").trim(),
    action_text: String(payload.action_text || ""),
    material_ref: String(payload.material_ref || ""),
    done_criterion: String(payload.done_criterion || ""),
    category: String(payload.category || "self_study"),
    estimated_min: est,
    progress_pct: pct,
    completed_units: payload.completed_units ?? null,
    total_units: payload.total_units ?? null,
    remaining_min: Math.max(0, rem),
    remaining_min_manual: false,
    auto_plan_pending: 0,
    actual_min: 0,
    due_at: due,
    status: String(payload.status || "not_started"),
    reschedule_count: 0,
    priority_score: Number(payload.priority_score || 0),
    is_demo: Boolean(payload.is_demo),
    created_at: nowS,
    updated_at: nowS,
  });
  return getTask(db, id);
}

export async function getTask(db = defaultDb, taskId) {
  const row = await db.tasks.get(Number(taskId));
  if (!row) return null;
  const sub = row.subject_id != null ? await db.subjects.get(Number(row.subject_id)) : null;
  return taskToDict({
    ...row,
    subject_name: sub?.name ?? null,
    subject_official: sub ? (sub.is_in_official_schedule ? 1 : 0) : null,
  });
}

export async function listTasks(db = defaultDb, statusFilter = null, subjectId = null, semesterId = null) {
  const sid = await resolveSemesterId(db, semesterId);
  let rows = await db.tasks.where("semester_id").equals(sid).toArray();
  if (statusFilter) rows = rows.filter((t) => t.status === statusFilter);
  if (subjectId != null) rows = rows.filter((t) => Number(t.subject_id) === Number(subjectId));

  const subjects = await db.subjects.where("semester_id").equals(sid).toArray();
  const events = await db.calendar_events.where("semester_id").equals(sid).toArray();
  const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));
  const evMap = new Map(events.map((e) => [Number(e.id), e]));

  const items = rows.map((r) => {
    const sub = r.subject_id != null ? subjMap.get(Number(r.subject_id)) : null;
    const ce = r.scheduled_event_id != null ? evMap.get(Number(r.scheduled_event_id)) : null;
    const re = r.reserve_event_id != null ? evMap.get(Number(r.reserve_event_id)) : null;
    const le = r.linked_event_id != null ? evMap.get(Number(r.linked_event_id)) : null;
    const eff = ce?.start_at || r.due_at || le?.start_at || re?.start_at || "";
    return taskToDict({
      ...r,
      subject_name: sub?.name ?? null,
      subject_official: sub ? (sub.is_in_official_schedule ? 1 : 0) : null,
      scheduled_start_at: ce?.start_at ?? null,
      scheduled_end_at: ce?.end_at ?? null,
      reserve_start_at: re?.start_at ?? null,
      reserve_end_at: re?.end_at ?? null,
      linked_start_at: le?.start_at ?? null,
      effective_start: eff,
      task_date: eff.length >= 10 && eff[4] === "-" ? eff.slice(0, 10) : null,
    });
  });

  items.sort((a, b) => {
    const aFin = a.status === "done" || a.status === "cancelled";
    const bFin = b.status === "done" || b.status === "cancelled";
    const aTier = aFin ? 2 : a.task_date ? 0 : 1;
    const bTier = bFin ? 2 : b.task_date ? 0 : 1;
    if (aTier !== bTier) return aTier - bTier;

    if (aTier === 2) {
      const ia = invertDateStr(a.task_date || "0000-00-00");
      const ib = invertDateStr(b.task_date || "0000-00-00");
      if (ia !== ib) return ia < ib ? -1 : 1;
      return Number(b.id) - Number(a.id);
    }
    if (aTier === 0) {
      if (a.task_date !== b.task_date) return a.task_date < b.task_date ? -1 : 1;
      if (a.effective_start !== b.effective_start) return a.effective_start < b.effective_start ? -1 : 1;
    }
    const prioDiff = Number(b.priority_score || 0) - Number(a.priority_score || 0);
    if (prioDiff !== 0) return prioDiff;
    return Number(a.id) - Number(b.id);
  });

  return items;
}

async function releaseReserveEvent(db, task, tz) {
  const revId = task.reserve_event_id;
  if (!revId) return null;
  const ev = await db.calendar_events.get(Number(revId));
  let freedDate = null;
  let sid = Number(task.semester_id || 1);
  if (ev) {
    freedDate = parseIso(ev.start_at, tz).dateStr;
    sid = Number(ev.semester_id || sid);
    await cancelRemindersForEvent(db, Number(ev.id));
    const patch = { reserve_event_id: null };
    if (Number(task.scheduled_event_id) === Number(ev.id)) patch.scheduled_event_id = null;
    await db.tasks.update(task.id, patch);
    await db.calendar_events.delete(ev.id);
  } else {
    await db.tasks.update(task.id, { reserve_event_id: null });
  }
  if (freedDate) {
    await syncRemindersForDay(db, freedDate, sid);
    if (weekdayMon0(freedDate) === 6) {
      await syncSundayProgramming(db, freedDate, sid);
    }
  }
  return freedDate;
}

async function resizeReserveEvent(db, task, remainingMin, tz) {
  const revId = task.reserve_event_id;
  if (!revId || remainingMin <= 0) return;
  const ev = await db.calendar_events.get(Number(revId));
  if (!ev) return;
  const startDt = parseIso(ev.start_at, tz);
  const newEnd = addMinutes(startDt, Math.trunc(remainingMin), tz);
  await db.calendar_events.update(ev.id, { end_at: toIso(newEnd, tz), updated_at: nowIso(tz) });
  if (weekdayMon0(startDt.dateStr) === 6) {
    await syncSundayProgramming(db, startDt.dateStr, Number(ev.semester_id || 1));
  }
}

export async function updateTaskProgress(
  db = defaultDb,
  taskId,
  { progressInput = null, manualRemainingMin = null, status = null, actualMin = null, idempotencyKey = null } = {}
) {
  const cached = await getCachedIdempotency(db, idempotencyKey);
  if (cached) return { ...cached, idempotent_replay: true };

  const task = await getTask(db, taskId);
  if (!task) throw new Error(`Задача ${taskId} не найдена.`);
  const settings = await getSettings(db);
  const tz = settings.timezone;

  const est = Math.trunc(Number(task.estimated_min));
  let completedUnits = task.completed_units ?? null;
  let totalUnits = task.total_units ?? null;
  let pct = Math.trunc(Number(task.progress_pct || 0));
  let rem = Math.trunc(Number(task.remaining_min ?? est));
  let isManual = task.remaining_min_manual ? 1 : 0;
  let approxRem = rem;

  if (progressInput !== null && progressInput !== undefined) {
    const parsed = parseProgressInput(progressInput, est, manualRemainingMin);
    pct = parsed.progress_pct;
    completedUnits = parsed.completed_units;
    totalUnits = parsed.total_units;
    approxRem = parsed.approx_remaining_min;
    rem = parsed.remaining_min;
    isManual = parsed.remaining_min_manual;
  } else if (manualRemainingMin !== null && manualRemainingMin !== undefined) {
    rem = Math.max(0, Math.trunc(Number(manualRemainingMin)));
    isManual = 1;
    if (rem === 0) pct = 100;
    else if (pct >= 100) pct = Math.max(0, Math.min(95, roundHalfToEven((1 - rem / Math.max(1, est)) * 100, 0)));
  }

  let finalStatus;
  if (status !== null && status !== undefined) {
    if (!VALID_STATUSES.has(status)) throw new Error(`Недопустимый статус: ${status}`);
    finalStatus = status;
    if (status === "done" && (progressInput === null || progressInput === undefined)) {
      pct = 100;
      rem = 0;
      approxRem = 0;
    } else if (status === "cancelled") {
      rem = 0;
    }
  } else {
    if (pct >= 100) {
      finalStatus = "done";
      rem = 0;
    } else if (pct > 0) {
      finalStatus = "partial";
    } else {
      finalStatus = "not_started";
    }
  }

  const newActual = actualMin == null ? Math.trunc(Number(task.actual_min || 0)) : Math.max(0, Math.trunc(Number(actualMin)));
  await db.tasks.update(Number(taskId), {
    status: finalStatus,
    progress_pct: pct,
    completed_units: completedUnits,
    total_units: totalUnits,
    remaining_min: rem,
    remaining_min_manual: Boolean(isManual),
    actual_min: newActual,
    updated_at: nowIso(tz),
  });

  let releasedReserveDate = null;
  const updatedTask = await getTask(db, taskId);
  if (finalStatus === "done" || finalStatus === "cancelled" || pct >= 100) {
    releasedReserveDate = await releaseReserveEvent(db, updatedTask, tz);
  } else if (updatedTask.reserve_event_id && rem > 0) {
    await resizeReserveEvent(db, updatedTask, rem, tz);
  }

  const result = {
    task: await getTask(db, taskId),
    approx_remaining_min: approxRem,
    released_reserve_date: releasedReserveDate,
    reserve_freed: releasedReserveDate !== null,
    idempotent_replay: false,
  };
  await saveIdempotency(db, idempotencyKey, "task_progress", result);
  return result;
}

export async function updateTaskStatus(
  db = defaultDb,
  taskId,
  status,
  { remainingMin = null, actualMin = null, idempotencyKey = null } = {}
) {
  return updateTaskProgress(db, taskId, {
    progressInput: status === "done" ? 100 : status === "not_started" ? 0 : null,
    manualRemainingMin: remainingMin,
    status,
    actualMin,
    idempotencyKey,
  });
}

export async function countStudyMinutesForDay(db, dayDate, semesterId, extraReserved = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const [startS, endS] = dayRangeBounds(dayDate, tz);
  const subjects = await db.subjects.where("semester_id").equals(Number(semesterId)).toArray();
  const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));
  const rows = await db.calendar_events
    .where("[semester_id+start_at]")
    .between([Number(semesterId), startS], [Number(semesterId), endS], true, false)
    .toArray();

  let total = 0;
  for (const r of rows) {
    if (r.status !== "active" || r.source_layer === "auto_sunday_prog") continue;
    if (!["self_study", "review", "homework", "extra_course"].includes(r.event_type)) continue;
    const sub = r.subject_id != null ? subjMap.get(Number(r.subject_id)) : null;
    if (r.event_type === "extra_course" && sub && !sub.is_in_official_schedule) continue;
    total += Math.max(0, diffMinutes(r.end_at, r.start_at, tz));
  }
  const dk = parseDate(dayDate, tz);
  if (extraReserved && extraReserved[dk]) total += extraReserved[dk];
  return total;
}

async function busyIntervalsForDay(db, dayDate, semesterId, extraBusy = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const dStr = parseDate(dayDate, tz);
  const [startS, endS] = dayRangeBounds(dStr, tz);
  const rows = await db.calendar_events
    .where("[semester_id+start_at]")
    .between([Number(semesterId), startS], [Number(semesterId), endS], true, false)
    .toArray();

  const intervals = [];
  for (const r of rows) {
    if (r.status !== "active" || r.source_layer === "auto_sunday_prog") continue;
    if (["CM", "TD", "TP"].includes(r.event_type) && r.attendance_mode === "self_study") continue;
    const sDt = parseIso(r.start_at, tz);
    let eDt = parseIso(r.end_at, tz);
    if (r.event_type === "commute_home") {
      eDt = addMinutes(eDt, Math.trunc(Number(settings.post_commute_rest_min || 60)), tz);
    }
    intervals.push([sDt, eDt]);
  }
  if (extraBusy) {
    for (const [sDt, eDt] of extraBusy) {
      if (sDt.dateStr === dStr) intervals.push([sDt, eDt]);
    }
  }
  intervals.sort((a, b) => a[0].epochMs - b[0].epochMs);
  return intervals;
}

export async function findSlotOnDay(
  db,
  dayDate,
  semesterId,
  durationMin,
  countsTowardCap,
  dailyCapMin,
  extraReserved = {},
  extraBusy = [],
  { latestDt = null, earliestDt = null, minimumMin = null } = {}
) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const dStr = parseDate(dayDate, tz);
  const rawNow = nowDateTime(tz);
  if (dStr < rawNow.dateStr) return null;
  const now = ceilingMinute(rawNow, tz);

  let dur = durationMin;
  const minimum = minimumMin == null ? dur : minimumMin;
  if (countsTowardCap) {
    const used = await countStudyMinutesForDay(db, dStr, semesterId, extraReserved);
    dur = Math.min(dur, dailyCapMin - used);
    if (dur < minimum) return null;
  }

  const regime = await getDayRegime(db, dStr, semesterId);
  const wd = weekdayMon0(dStr);
  const startHhmm = wd >= 5 ? "10:00" : regime.is_early_morning ? "08:30" : "09:00";
  const baseStart = dayIso(dStr, startHhmm, tz);
  let dayStart = now.epochMs > baseStart.epochMs ? now : baseStart;
  if (earliestDt && earliestDt.epochMs > dayStart.epochMs) dayStart = earliestDt;

  let sleepLimit = dayIso(dStr, regime.recommended_sleep_start, tz);
  if (minutesOfDay(regime.recommended_sleep_start, tz) < 12 * 60) {
    sleepLimit = dayIso(dStr, "22:30", tz);
  }
  const windowEnd = latestDt && latestDt.epochMs < sleepLimit.epochMs ? latestDt : sleepLimit;
  if (windowEnd.epochMs <= dayStart.epochMs) return null;

  const busy = await busyIntervalsForDay(db, dStr, semesterId, extraBusy);
  const pauseMin = Math.max(0, Math.trunc(Number(settings.default_break_min || 15)));
  let cursor = dayStart;

  for (const [bs, be] of busy) {
    const bePlusPause = addMinutes(be, pauseMin, tz);
    if (bePlusPause.epochMs <= cursor.epochMs) continue;
    const bsMinusPause = addMinutes(bs, -pauseMin, tz);
    const curPlusDur = addMinutes(cursor, dur, tz);
    const endMs = Math.min(windowEnd.epochMs, bsMinusPause.epochMs, curPlusDur.epochMs);
    if (endMs >= addMinutes(cursor, minimum, tz).epochMs) {
      return [cursor, parseIso(new Date(endMs), tz)];
    }
    if (bePlusPause.epochMs > cursor.epochMs) cursor = bePlusPause;
    if (cursor.epochMs >= windowEnd.epochMs) return null;
  }

  const endMs = Math.min(windowEnd.epochMs, addMinutes(cursor, dur, tz).epochMs);
  return endMs >= addMinutes(cursor, minimum, tz).epochMs ? [cursor, parseIso(new Date(endMs), tz)] : null;
}

function nearestSunday(dStr) {
  const wd = weekdayMon0(dStr);
  return wd === 6 ? dStr : addDays(dStr, 6 - wd);
}

function formatMinutes(mins) {
  const total = Math.max(0, Math.trunc(Number(mins)));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h} ч ${m} мин`;
  if (h) return `${h} ч`;
  return `${m} мин`;
}

export async function ensureTasksForDayStudyEvents(db = defaultDb, dayDate, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const target = parseDate(dayDate, tz);
  const sid = await resolveSemesterId(db, semesterId);
  const [startS, endS] = dayRangeBounds(target, tz);

  const dayEvents = (
    await db.calendar_events
      .where("[semester_id+start_at]")
      .between([sid, startS], [sid, endS], true, false)
      .toArray()
  )
    .filter(
      (ev) =>
        ev.status === "active" &&
        ev.source_layer !== "auto_sunday_prog" &&
        ["self_study", "review", "homework", "extra_course"].includes(ev.event_type)
    )
    .sort((a, b) => a.start_at.localeCompare(b.start_at));

  const tasks = await db.tasks.where("semester_id").equals(sid).toArray();
  const scheduledIds = new Set(tasks.filter((t) => t.scheduled_event_id != null).map((t) => Number(t.scheduled_event_id)));

  let created = 0;
  for (const ev of dayEvents) {
    if (scheduledIds.has(Number(ev.id))) continue;
    const durMin = Math.max(5, Math.round(diffMinutes(ev.end_at, ev.start_at, tz)));
    await createTask(
      db,
      {
        subject_id: ev.subject_id ?? null,
        scheduled_event_id: Number(ev.id),
        title: ev.title,
        action_text: ev.notes || "",
        category: ev.event_type,
        estimated_min: durMin,
        remaining_min: durMin,
        due_at: toIso(parseIso(ev.end_at, tz), tz),
        is_demo: Boolean(ev.is_demo),
      },
      sid
    );
    created += 1;
  }
  return created;
}

export async function tasksForCheckinDay(db, dayDate, semesterId) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const [startS, endS] = dayRangeBounds(dayDate, tz);
  const sid = Number(semesterId);

  const tasks = await db.tasks.where("semester_id").equals(sid).toArray();
  const subjects = await db.subjects.where("semester_id").equals(sid).toArray();
  const events = await db.calendar_events.where("semester_id").equals(sid).toArray();
  const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));
  const evMap = new Map(events.map((e) => [Number(e.id), e]));

  const out = [];
  for (const t of tasks) {
    const ce = t.scheduled_event_id != null ? evMap.get(Number(t.scheduled_event_id)) : null;
    const le = t.linked_event_id != null ? evMap.get(Number(t.linked_event_id)) : null;
    const onDayViaEvent = ce && ce.status === "active" && ce.start_at >= startS && ce.start_at < endS;
    const onDayViaDue =
      t.scheduled_event_id == null &&
      !t.auto_plan_pending &&
      t.status !== "done" &&
      t.status !== "cancelled" &&
      t.due_at &&
      t.due_at >= startS &&
      t.due_at < endS;
    if (!onDayViaEvent && !onDayViaDue) continue;
    const sub = t.subject_id != null ? subjMap.get(Number(t.subject_id)) : null;
    out.push(
      taskToDict({
        ...t,
        subject_name: sub?.name ?? null,
        subject_official: sub ? (sub.is_in_official_schedule ? 1 : 0) : null,
        scheduled_start_at: ce?.start_at ?? null,
        scheduled_end_at: ce?.end_at ?? null,
        linked_event_start_at: le?.start_at ?? null,
        linked_event_type: le?.event_type ?? null,
      })
    );
  }

  out.sort((a, b) => {
    if (!a.due_at && b.due_at) return 1;
    if (a.due_at && !b.due_at) return -1;
    if (a.due_at && b.due_at && a.due_at !== b.due_at) return a.due_at.localeCompare(b.due_at);
    const prio = Number(b.priority_score || 0) - Number(a.priority_score || 0);
    if (prio !== 0) return prio;
    return Number(a.id) - Number(b.id);
  });
  return out;
}

export async function buildEveningCheckin(db = defaultDb, dayDate, { allowExtendedSunday = false, semesterId = null } = {}) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const target = parseDate(dayDate, tz);
  const sid = await resolveSemesterId(db, semesterId);
  const persona = resolveActivePersona(settings);
  const lang = String(settings.ui_lang || "ru");

  await ensureTasksForDayStudyEvents(db, target, sid);
  const tasks = await tasksForCheckinDay(db, target, sid);
  const incomplete = tasks.filter(
    (t) =>
      t.status !== "done" &&
      t.status !== "cancelled" &&
      Number(t.progress_pct || 0) < 100 &&
      Number(t.remaining_min ?? t.estimated_min) > 0
  );

  const totalRemainingMin = incomplete.reduce(
    (acc, t) => acc + Math.trunc(Number(t.remaining_min ?? t.estimated_min)),
    0
  );
  const todayD = nowDate(tz);
  const tomorrowD = addDays(target, 1);
  const firstDay = tomorrowD > todayD ? tomorrowD : todayD;
  const sunday = nearestSunday(firstDay);

  const sundayAlreadyMin = await countStudyMinutesForDay(db, sunday, sid);
  const softCap = Math.trunc(Number(settings.sunday_soft_reserve_min || 120));
  const examCap = Math.trunc(Number(settings.sunday_exam_max_min || 480));
  const activeSundayCap = allowExtendedSunday ? examCap : softCap;

  const sortedIncomplete = [...incomplete].sort((a, b) => {
    const da = a.due_at || a.linked_event_start_at || "";
    const dbStr = b.due_at || b.linked_event_start_at || "";
    const aBefore = da && parseIso(da, tz).dateStr < sunday ? 0 : 1;
    const bBefore = dbStr && parseIso(dbStr, tz).dateStr < sunday ? 0 : 1;
    if (aBefore !== bBefore) return aBefore - bBefore;
    const ka = da || "9999-12-31";
    const kb = dbStr || "9999-12-31";
    if (ka !== kb) return ka < kb ? -1 : 1;
    return Number(b.priority_score || 0) - Number(a.priority_score || 0);
  });

  const proposals = [];
  const overflow = [];
  const deadlineWarnings = [];
  const repeatWarnings = [];
  const extraReserved = {};
  const extraBusy = [];
  let sundayAddedMin = 0;
  let sundayLastEnd = null;

  for (const t of sortedIncomplete) {
    const dur = Math.max(5, Math.trunc(Number(t.remaining_min ?? t.estimated_min)));
    if (Number(t.reschedule_count || 0) >= 2) {
      repeatWarnings.push(
        `«${t.title}» переносится уже ${Math.trunc(t.reschedule_count) + 1}-й раз — уточни причину и при необходимости разбей задачу.`
      );
    }
    const countsTowardCap = !(t.category === "extra_course" && t.subject_official === 0);

    let deadlineDt = null;
    let deadlineReason = "";
    if (t.due_at) {
      deadlineDt = parseIso(t.due_at, tz);
      deadlineReason = `срок ${formatShortDate(deadlineDt.dateStr)} ${deadlineDt.hhmm}`;
    }
    if (t.linked_event_start_at) {
      const leDt = parseIso(t.linked_event_start_at, tz);
      if (leDt.dateStr > target && (!deadlineDt || leDt.epochMs < deadlineDt.epochMs)) {
        deadlineDt = leDt;
        deadlineReason = `до ${t.linked_event_type || "пары"} ${formatShortDate(leDt.dateStr)} ${leDt.hhmm}`;
      }
    }

    let placed = null;
    let placementKind = "";

    if (deadlineDt && deadlineDt.dateStr < sunday) {
      let curDay = firstDay;
      const satBeforeSun = addDays(sunday, -1);
      const lastDay = deadlineDt.dateStr < satBeforeSun ? deadlineDt.dateStr : satBeforeSun;
      while (curDay <= lastDay) {
        const cap = weekdayMon0(curDay) === 5
          ? Math.trunc(Number(settings.saturday_study_limit_min || 360))
          : Math.trunc(Number(settings.weekday_study_limit_min || 240));
        const latest = curDay === deadlineDt.dateStr ? deadlineDt : null;
        const slot = await findSlotOnDay(db, curDay, sid, dur, countsTowardCap, cap, extraReserved, extraBusy, {
          latestDt: latest,
        });
        if (slot) {
          placed = slot;
          placementKind = "before_deadline";
          break;
        }
        curDay = addDays(curDay, 1);
      }
      if (!placed) {
        deadlineWarnings.push(
          `До срока «${t.title}» (${deadlineReason}) нет свободного окна в пределах лимита — на воскресенье задача НЕ перенесена автоматически.`
        );
        overflow.push({
          task_id: t.id,
          title: t.title,
          subject_name: t.subject_name || "",
          duration_min: dur,
          reason: `Нет окна до ${deadlineReason}`,
        });
        continue;
      }
    } else {
      if (sundayAlreadyMin + sundayAddedMin + dur <= activeSundayCap) {
        const slot = await findSlotOnDay(db, sunday, sid, dur, countsTowardCap, activeSundayCap, extraReserved, extraBusy, {
          latestDt: deadlineDt,
        });
        if (slot) {
          placed = slot;
          placementKind = "sunday_reserve";
        }
      }
      if (!placed) {
        let reason;
        if (deadlineDt && deadlineDt.dateStr === sunday) {
          reason = `Нет окна до ${deadlineReason}`;
          deadlineWarnings.push(`«${t.title}»: ${reason}`);
        } else {
          reason = `Нет окна в воскресенье или исчерпан резерв воскресенья (${Math.floor(activeSundayCap / 60)} ч)`;
        }
        overflow.push({
          task_id: t.id,
          title: t.title,
          subject_name: t.subject_name || "",
          duration_min: dur,
          reason,
        });
        continue;
      }
    }

    const [sDt, eDt] = placed;
    extraBusy.push([sDt, eDt]);
    if (countsTowardCap) {
      extraReserved[sDt.dateStr] = (extraReserved[sDt.dateStr] || 0) + dur;
    }
    if (sDt.dateStr === sunday) {
      sundayAddedMin += dur;
      if (!sundayLastEnd || eDt.epochMs > sundayLastEnd.epochMs) sundayLastEnd = eDt;
    }

    proposals.push({
      task_id: t.id,
      title: t.title,
      subject_id: t.subject_id ?? null,
      subject_name: t.subject_name || "",
      category: t.category || "self_study",
      progress_pct: Math.trunc(Number(t.progress_pct || 0)),
      duration_min: dur,
      proposed_start: toIso(sDt, tz),
      proposed_end: toIso(eDt, tz),
      placement: placementKind,
      reason: deadlineReason || (sDt.dateStr === sunday ? "воскресный резерв" : "ближайшее окно"),
    });
  }

  const sundayFree = totalRemainingMin === 0 && sundayAlreadyMin === 0;
  const sundayRemaining = Math.max(0, softCap - (sundayAlreadyMin + sundayAddedMin));
  const canExtendSunday = !allowExtendedSunday && overflow.some((o) => o.reason.includes("резерв воскресенья"));
  const sundayProg = await syncSundayProgramming(db, sunday, sid);

  const [chkHeader, chkFooter] = formatCheckinFraming(persona, lang, totalRemainingMin);
  const nl = normLang(lang);
  const lines = [chkHeader, ""];
  if (!tasks.length) {
    lines.push(
      nl === "uk"
        ? "На сьогодні задач не було — можна спокійно відпочивати."
        : nl === "fr"
          ? "Aucune tâche aujourd’hui — tu peux te reposer sereinement."
          : nl === "en"
            ? "No tasks scheduled today — you can rest calmly."
            : "На сегодня задач не было — можно спокойно отдыхать."
    );
  } else {
    const remWord = nl === "uk" ? "залишилось" : nl === "fr" ? "reste" : nl === "en" ? "left" : "осталось";
    for (const t of tasks) {
      const icon = STATUS_ICONS[t.status] || "☐";
      const pct = Math.trunc(Number(t.progress_pct || (t.status === "done" ? 100 : 0)));
      const subj = t.subject_name ? `${t.subject_name} — ` : "";
      if (pct >= 100 || t.status === "done") lines.push(`${icon} ${subj}${t.title} (100%)`);
      else lines.push(`${icon} ${subj}${t.title} — ${pct}% (${remWord} ~${formatMinutes(t.remaining_min)})`);
    }
  }
  lines.push("");
  if (totalRemainingMin === 0) {
    lines.push(
      nl === "uk"
        ? "Усі задачі закрито! Неділя вільна від боргів."
        : nl === "fr"
          ? "Toutes les tâches sont terminées ! Le dimanche reste libre."
          : nl === "en"
            ? "All tasks closed! Sunday stays free of backlog."
            : "Все задачи закрыты! Воскресенье свободно от долгов."
    );
  } else {
    if (nl === "uk") lines.push(`Залишилось приблизно **${formatMinutes(totalRemainingMin)}** (можна підправити вручну в Mini App).`);
    else if (nl === "fr") lines.push(`Reste environ **${formatMinutes(totalRemainingMin)}** (ajustable manuellement dans la Mini App).`);
    else if (nl === "en") lines.push(`About **${formatMinutes(totalRemainingMin)}** remaining (adjustable manually in the app).`);
    else lines.push(`Осталось приблизительно **${formatMinutes(totalRemainingMin)}** (можно подправить вручную в Mini App).`);

    if (proposals.length) {
      lines.push(
        nl === "uk" ? "Пропоную перенести:" : nl === "fr" ? "Je propose de reporter :" : nl === "en" ? "Suggested reschedule:" : "Предлагаю перенести:"
      );
      const dayLbls =
        nl === "uk"
          ? ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"]
          : nl === "fr"
            ? ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]
            : nl === "en"
              ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
              : ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
      for (const p of proposals) {
        const sd = parseIso(p.proposed_start, tz);
        lines.push(`• ${p.title} (~${formatMinutes(p.duration_min)}) → **${dayLbls[sd.weekday]} ${formatShortDate(sd.dateStr)}, ${sd.hhmm}** (${p.reason})`);
      }
    }
    for (const w of deadlineWarnings) lines.push(`⚠️ ${w}`);
    for (const w of repeatWarnings) lines.push(`🔁 ${w}`);
    if (canExtendSunday) {
      if (nl === "uk") lines.push(`ℹ️ Частина задач не вміщається у м'який резерв (${Math.floor(softCap / 60)} год). Можна вручну увімкнути посилений режим (до ${Math.floor(examCap / 60)} год).`);
      else if (nl === "fr") lines.push(`ℹ️ Certaines tâches dépassent la réserve douce (${Math.floor(softCap / 60)} h). Tu peux activer manuellement le mode renforcé (jusqu’à ${Math.floor(examCap / 60)} h).`);
      else if (nl === "en") lines.push(`ℹ️ Some tasks exceed the soft Sunday reserve (${Math.floor(softCap / 60)} h). You can manually enable extended mode (up to ${Math.floor(examCap / 60)} h).`);
      else lines.push(`ℹ️ Часть задач не помещается в мягкий резерв (${Math.floor(softCap / 60)} ч). Можно вручную включить усиленный режим (до ${Math.floor(examCap / 60)} ч).`);
    }
  }
  lines.push("");
  lines.push(chkFooter);

  const result = {
    date: target,
    sunday_date: sunday,
    persona,
    tasks,
    total_remaining_min: totalRemainingMin,
    proposals,
    overflow,
    sunday_free: sundayFree,
    sunday_already_min: sundayAlreadyMin,
    sunday_added_min: sundayAddedMin,
    sunday_remaining_reserve_min: sundayRemaining,
    sunday_soft_cap_min: softCap,
    sunday_exam_max_min: examCap,
    sunday_estimated_finish: sundayLastEnd ? toIso(sundayLastEnd, tz) : null,
    sunday_programming: sundayProg,
    can_request_extended_sunday: canExtendSunday,
    deadline_warnings: deadlineWarnings,
    repeat_warnings: repeatWarnings,
    message_text: lines.join("\n"),
  };

  const nowS = nowIso(tz);
  const existing = await db.checkin_sessions.where("checkin_date").equals(target).first();
  if (existing) {
    await db.checkin_sessions.update(existing.id, {
      proposal_json: JSON.stringify(result),
      updated_at: nowS,
    });
  } else {
    await db.checkin_sessions.add({
      checkin_date: target,
      proposal_json: JSON.stringify(result),
      status: "open",
      created_at: nowS,
      updated_at: nowS,
    });
  }
  return result;
}

export async function confirmRescheduleProposal(
  db = defaultDb,
  dayDate,
  { selectedTaskIds = null, allowExtendedSunday = false, idempotencyKey = null, semesterId = null } = {}
) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const target = parseDate(dayDate, tz);
  const sid = await resolveSemesterId(db, semesterId);

  const cached = await getCachedIdempotency(db, idempotencyKey);
  if (cached) return { ...cached, already_applied: true };

  const plan = await buildEveningCheckin(db, target, { allowExtendedSunday, semesterId: sid });
  let proposals = plan.proposals;
  if (selectedTaskIds !== null && selectedTaskIds !== undefined) {
    const allowed = new Set(selectedTaskIds.map(Number));
    proposals = proposals.filter((p) => allowed.has(Number(p.task_id)));
  }

  if (!proposals.length) {
    const res = { applied: false, already_applied: false, created_event_ids: [], change_group_id: null, message: "Нет задач для переноса." };
    await saveIdempotency(db, idempotencyKey, "checkin_confirm", res);
    return res;
  }

  const changeGroupId = `chk_${uuidHex(12)}`;
  const nowS = nowIso(tz);
  const beforeTasks = [];
  const beforeEvents = [];
  const createdIds = [];
  const affectedDates = new Set([target]);

  for (const p of proposals) {
    const t = await db.tasks.get(Number(p.task_id));
    if (!t) continue;
    beforeTasks.push({ ...t });
    const previous = t.scheduled_event_id != null ? await db.calendar_events.get(Number(t.scheduled_event_id)) : null;

    const category = ["self_study", "review", "homework", "extra_course"].includes(t.category) ? t.category : "self_study";
    const newEvId = Number(
      await db.calendar_events.add({
        semester_id: sid,
        source_layer: "user_override",
        subject_id: t.subject_id ?? null,
        title: t.title,
        event_type: category,
        is_demo: Boolean(t.is_demo),
        attendance_mode: "self_study",
        start_at: p.proposed_start,
        end_at: p.proposed_end,
        building: "",
        room: "",
        teacher: "",
        topic: t.action_text || "",
        materials: [],
        notes: `Резерв остатка из вечерней отметки ${target} (~${formatMinutes(p.duration_min)})`,
        status: "active",
        attendance_status: "normal",
        moved_to_event_id: null,
        moved_from_event_id: previous ? previous.id : null,
        pinned: false,
        series_id: null,
        external_uid: null,
        change_group_id: changeGroupId,
        created_at: nowS,
        updated_at: nowS,
      })
    );
    createdIds.push(newEvId);
    affectedDates.add(parseIso(p.proposed_start, tz).dateStr);

    if (previous) {
      beforeEvents.push({ ...previous });
      affectedDates.add(parseIso(previous.start_at, tz).dateStr);
      await cancelRemindersForEvent(db, previous.id);
      await db.calendar_events.update(previous.id, { status: "moved_from", moved_to_event_id: newEvId });
    }

    await db.tasks.update(t.id, {
      scheduled_event_id: newEvId,
      reserve_event_id: newEvId,
      reschedule_count: Number(t.reschedule_count || 0) + 1,
      status: t.status === "partial" ? "partial" : "postponed",
      updated_at: nowS,
    });
  }

  await db.change_history.add({
    change_group_id: changeGroupId,
    action_type: "evening_reschedule",
    description: `Вечерний перенос (${target}): ${createdIds.length} задач(и)`,
    before_snapshot_json: JSON.stringify({
      semester_id: sid,
      events: beforeEvents,
      tasks: beforeTasks,
      created_event_ids: createdIds,
      dates: [...affectedDates].sort(),
    }),
    after_snapshot_json: JSON.stringify({ created_event_ids: createdIds }),
    undone: false,
    created_at: nowS,
  });

  const session = await db.checkin_sessions.where("checkin_date").equals(target).first();
  if (session) await db.checkin_sessions.update(session.id, { status: "confirmed", updated_at: nowS });

  const sortedDates = [...affectedDates].sort();
  for (const dStr of sortedDates) {
    await recomputeCommutesForDay(db, dStr, sid);
    await syncRemindersForDay(db, dStr, sid);
    if (weekdayMon0(dStr) === 6) await syncSundayProgramming(db, dStr, sid);
  }

  const result = {
    applied: true,
    already_applied: false,
    change_group_id: changeGroupId,
    created_event_ids: createdIds,
    moved_count: createdIds.length,
    affected_dates: sortedDates,
  };
  await saveIdempotency(db, idempotencyKey, "checkin_confirm", result);
  return result;
}

export async function activateSickDay(db = defaultDb, dayDate, { idempotencyKey = null, semesterId = null } = {}) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const target = parseDate(dayDate, tz);
  const sid = await resolveSemesterId(db, semesterId);

  const cached = await getCachedIdempotency(db, idempotencyKey);
  if (cached) return { ...cached, already_applied: true };

  if (target < nowDate(tz)) {
    throw new Error("Нельзя заморозить прошедший день. Используйте вечернюю отметку для переноса остатка.");
  }
  await ensureTasksForDayStudyEvents(db, target, sid);

  const [startS, endS] = dayRangeBounds(target, tz);
  const nowS = nowIso(tz);
  const changeGroupId = `sick_${uuidHex(10)}`;
  const studyEvs = (
    await db.calendar_events
      .where("[semester_id+start_at]")
      .between([sid, startS], [sid, endS], true, false)
      .toArray()
  )
    .filter(
      (ev) =>
        ev.status === "active" &&
        ev.source_layer !== "auto_sunday_prog" &&
        ["self_study", "review", "homework", "extra_course"].includes(ev.event_type)
    )
    .sort((a, b) => a.start_at.localeCompare(b.start_at));

  const beforeTasks = [];
  const frozen = [];
  const createdIds = [];
  const movedDetails = [];
  const unplaced = [];
  const affectedDates = new Set([target]);
  const dayNames = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

  for (const ev of studyEvs) {
    let dur = Math.max(15, Math.round(diffMinutes(ev.end_at, ev.start_at, tz)));
    const linkedTasks = await db.tasks.where("scheduled_event_id").equals(ev.id).toArray();
    const tRow = linkedTasks[0] || null;
    if (tRow && (tRow.status === "done" || tRow.status === "cancelled")) continue;

    frozen.push({ ...ev });
    let deadline = null;
    let subOfficial = null;
    if (tRow) {
      dur = Math.max(1, Math.trunc(Number(tRow.remaining_min)));
      if (tRow.due_at && tRow.due_at !== ev.end_at) deadline = parseIso(tRow.due_at, tz);
      beforeTasks.push({ ...tRow });
      if (tRow.subject_id != null) {
        const sub = await db.subjects.get(Number(tRow.subject_id));
        subOfficial = sub ? (sub.is_in_official_schedule ? 1 : 0) : null;
      }
    }

    const countsTowardCap = !(ev.event_type === "extra_course" && tRow && subOfficial === 0);
    let placed = null;
    for (let offset = 1; offset <= 7; offset += 1) {
      const candDay = addDays(target, offset);
      const wd = weekdayMon0(candDay);
      const cap =
        wd < 5
          ? Math.trunc(Number(settings.weekday_study_limit_min || 240))
          : wd === 5
            ? Math.trunc(Number(settings.saturday_study_limit_min || 360))
            : Math.trunc(Number(settings.sunday_soft_reserve_min || 120));
      const slot = await findSlotOnDay(db, candDay, sid, dur, countsTowardCap, cap, {}, [], { latestDt: deadline });
      if (slot) {
        placed = slot;
        break;
      }
    }

    await cancelRemindersForEvent(db, ev.id);
    if (placed) {
      const [sDt, eDt] = placed;
      const sIso = toIso(sDt, tz);
      const eIso = toIso(eDt, tz);
      affectedDates.add(sDt.dateStr);
      const newEvId = Number(
        await db.calendar_events.add({
          semester_id: sid,
          source_layer: "user_override",
          subject_id: ev.subject_id ?? null,
          title: ev.title,
          event_type: ev.event_type,
          is_demo: Boolean(ev.is_demo),
          attendance_mode: "self_study",
          start_at: sIso,
          end_at: eIso,
          building: "",
          room: "",
          teacher: "",
          topic: ev.topic || "",
          materials: [],
          notes: `Перенесено из режима «Болею / форс-мажор» (${target})`,
          status: "active",
          attendance_status: "normal",
          moved_from_event_id: ev.id,
          moved_to_event_id: null,
          pinned: false,
          series_id: null,
          external_uid: null,
          change_group_id: changeGroupId,
          created_at: nowS,
          updated_at: nowS,
        })
      );
      createdIds.push(newEvId);
      await db.calendar_events.update(ev.id, {
        status: "moved_from",
        moved_to_event_id: newEvId,
        notes: "Заморожено: болею / форс-мажор",
        change_group_id: changeGroupId,
        updated_at: nowS,
      });
      if (tRow) {
        const patch = {
          scheduled_event_id: newEvId,
          reserve_event_id: newEvId,
          status: tRow.status === "partial" ? "partial" : "postponed",
          updated_at: nowS,
        };
        if (tRow.due_at === ev.end_at) patch.due_at = eIso;
        await db.tasks.update(tRow.id, patch);
      }
      movedDetails.push({
        event_id: newEvId,
        title: ev.title,
        start_at: sIso,
        end_at: eIso,
        label: `«${ev.title}» → ${dayNames[sDt.weekday]} ${formatShortDate(sDt.dateStr)}, ${sDt.hhmm}`,
      });
    } else {
      await db.calendar_events.update(ev.id, {
        status: "cancelled",
        notes: "Заморожено: болею / форс-мажор (нет свободного окна на 7 дн.)",
        change_group_id: changeGroupId,
        updated_at: nowS,
      });
      if (tRow) {
        await db.tasks.update(tRow.id, {
          scheduled_event_id: null,
          reserve_event_id: null,
          status: "postponed",
          updated_at: nowS,
        });
      }
      unplaced.push({ title: ev.title, duration_min: dur });
    }
  }

  await db.change_history.add({
    change_group_id: changeGroupId,
    action_type: "sick_day",
    description: `Режим «Болею / форс-мажор» на ${target} (перенесено: ${movedDetails.length}, без окна: ${unplaced.length})`,
    before_snapshot_json: JSON.stringify({
      semester_id: sid,
      events: frozen,
      tasks: beforeTasks,
      created_event_ids: createdIds,
      dates: [...affectedDates].sort(),
    }),
    after_snapshot_json: JSON.stringify({ frozen_count: frozen.length, moved_count: movedDetails.length }),
    undone: false,
    created_at: nowS,
  });

  for (const dStr of [...affectedDates].sort()) {
    await recomputeCommutesForDay(db, dStr, sid);
    await syncRemindersForDay(db, dStr, sid);
    if (weekdayMon0(dStr) === 6) await syncSundayProgramming(db, dStr, sid);
  }

  const nl = normLang(settings.ui_lang);
  let msg;
  if (movedDetails.length) {
    const shown = movedDetails.slice(0, 3).map((m) => m.label).join(", ");
    if (nl === "uk") msg = `День ${target} заморожено без штрафів. Перенесено: ${shown}${movedDetails.length > 3 ? ` …і ще ${movedDetails.length - 3}` : ""}.`;
    else if (nl === "fr") msg = `Journée du ${target} gelée sans pénalité. Reporté : ${shown}${movedDetails.length > 3 ? ` …et ${movedDetails.length - 3} de plus` : ""}.`;
    else if (nl === "en") msg = `Day ${target} frozen with no penalties. Moved: ${shown}${movedDetails.length > 3 ? ` …and ${movedDetails.length - 3} more` : ""}.`;
    else msg = `День ${target} заморожен без штрафов. Перенесено: ${shown}${movedDetails.length > 3 ? ` …и ещё ${movedDetails.length - 3}` : ""}.`;
  } else if (!frozen.length) {
    msg =
      nl === "uk"
        ? `День ${target} заморожено: активних блоків самопідготовки не було. Одужуй!`
        : nl === "fr"
          ? `Journée du ${target} gelée : aucun bloc d’étude active prévu. Bon rétablissement !`
          : nl === "en"
            ? `Day ${target} frozen: no active study blocks were scheduled. Get well soon!`
            : `День ${target} заморожен: активных блоков самоподготовки не было. Выздоравливай!`;
  } else {
    msg =
      nl === "uk"
        ? `День ${target} заморожено без штрафів.`
        : nl === "fr"
          ? `Journée du ${target} gelée sans pénalité.`
          : nl === "en"
            ? `Day ${target} frozen with no penalties.`
            : `День ${target} заморожен без штрафов.`;
  }
  if (unplaced.length) {
    const uNames = unplaced.slice(0, 3).map((u) => `«${u.title}»`).join(", ");
    if (nl === "uk") msg += ` Не вмістилось у ліміти найближчого тижня (залишено в «Задачі»): ${uNames}.`;
    else if (nl === "fr") msg += ` Hors limites cette semaine (laissé dans « Tâches ») : ${uNames}.`;
    else if (nl === "en") msg += ` Outside this week's limits (kept in Tasks): ${uNames}.`;
    else msg += ` Не поместилось в лимиты ближайшей недели (оставлено в «Задачи»): ${uNames}.`;
  }

  const result = {
    applied: true,
    already_applied: false,
    date: target,
    frozen_blocks: frozen.length,
    moved_blocks: movedDetails.length,
    moved: movedDetails,
    unplaced,
    change_group_id: changeGroupId,
    message: msg,
  };
  await saveIdempotency(db, idempotencyKey, "sick_day", result);
  return result;
}

export async function getMinimumViableDay(db = defaultDb, dayDate, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const target = parseDate(dayDate, tz);
  const sid = await resolveSemesterId(db, semesterId);
  const nl = normLang(settings.ui_lang);
  const tasks = await tasksForCheckinDay(db, target, sid);
  const incomplete = tasks.filter((t) => t.status !== "done" && t.status !== "cancelled" && Number(t.progress_pct || 0) < 100);
  if (!incomplete.length) {
    return {
      date: target,
      task: null,
      message:
        nl === "uk"
          ? "На сьогодні все закрито — можна відпочивати."
          : nl === "fr"
            ? "Tout est bouclé pour aujourd’hui — tu peux te reposer."
            : nl === "en"
              ? "Everything is done for today — you can rest."
              : "На сегодня всё закрыто — можно отдыхать.",
    };
  }
  incomplete.sort((a, b) => {
    if (a.due_at && !b.due_at) return -1;
    if (!a.due_at && b.due_at) return 1;
    const da = a.due_at || "9999-12-31";
    const dbStr = b.due_at || "9999-12-31";
    if (da !== dbStr) return da < dbStr ? -1 : 1;
    return Number(b.priority_score || 0) - Number(a.priority_score || 0);
  });
  const top = incomplete[0];
  const suggestedMin = Math.min(30, Math.max(20, Math.trunc(Number(top.remaining_min || top.estimated_min || 25))));
  const minMsg =
    nl === "uk"
      ? `План-мінімум: «${top.title}» (${suggestedMin} хв). Решту перенесемо без штрафів.`
      : nl === "fr"
        ? `Plan minimum : « ${top.title} » (${suggestedMin} min). Le reste sera reporté sans pénalité.`
        : nl === "en"
          ? `Minimum plan: "${top.title}" (${suggestedMin} min). The rest will shift without penalty.`
          : `План-минимум: «${top.title}» (${suggestedMin} мин). Остальное перенесём без штрафов.`;
  return { date: target, task: top, suggested_min: suggestedMin, message: minMsg };
}
