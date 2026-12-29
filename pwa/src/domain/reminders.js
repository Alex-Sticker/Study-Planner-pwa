/**
 * Reminder synchronization, cancellation, deduplication, quiet hours, and follow-up helpers.
 * Mirrors reference/app/services/reminders.py (local-only queue; PWA delivery via in-app/ICS in Stage 6).
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { getDayRegime } from "./commute.js";
import { ensureEveningTomorrowDigestReminder } from "./digest.js";
import { ensureDailyMotivationReminder } from "./motivation.js";
import { formatReminderMessage, resolveActivePersona } from "./personaVoice.js";
import { resolveSemesterId } from "./semesters.js";
import {
  addMinutes,
  dayIso,
  dayRangeBounds,
  isQuietTime,
  nowDateTime,
  nowIso,
  parseDate,
  parseIso,
  toIso,
} from "./timeUtils.js";

export async function cancelRemindersForEvent(db = defaultDb, eventId) {
  const rems = await db.reminders.where("event_id").equals(Number(eventId)).toArray();
  let count = 0;
  for (const r of rems) {
    if (r.status === "pending") {
      await db.reminders.update(r.id, { status: "cancelled" });
      count += 1;
    }
  }
  return count;
}

async function upsertReminder(db, { dedupKey, reminderType, fireAt, eventId = null, taskId = null, payload = null, tz }) {
  const fireS = toIso(fireAt, tz);
  const nowDt = nowDateTime(tz);
  const recentMs = nowDt.epochMs - 30 * 60000;
  const existing = await db.reminders.where("dedup_key").equals(dedupKey).first();
  const payloadJson = JSON.stringify(payload || {});

  if (!existing) {
    if (fireAt.epochMs < recentMs) return;
    await db.reminders.add({
      event_id: eventId,
      task_id: taskId,
      reminder_type: reminderType,
      fire_at: fireS,
      status: "pending",
      dedup_key: dedupKey,
      payload_json: payloadJson,
      created_at: toIso(nowDt, tz),
    });
  } else if (existing.status === "pending") {
    if (existing.fire_at !== fireS || payload !== null) {
      await db.reminders.update(existing.id, { fire_at: fireS, payload_json: payloadJson });
    }
  } else if (existing.status === "cancelled" && fireAt.epochMs >= recentMs) {
    await db.reminders.update(existing.id, { status: "pending", fire_at: fireS, payload_json: payloadJson });
  }
}

export async function syncRemindersForDay(db = defaultDb, dayDate, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const target = parseDate(dayDate, tz);
  const sid = await resolveSemesterId(db, semesterId);
  const persona = resolveActivePersona(settings);
  const lang = String(settings.ui_lang || "ru");
  const regime = await getDayRegime(db, target, sid);
  const [startS, endS] = dayRangeBounds(target, tz);

  const dayEvents = await db.calendar_events
    .where("[semester_id+start_at]")
    .between([sid, startS], [sid, endS], true, false)
    .toArray();

  // Cancel pending reminders for inactive or self_study uni classes
  for (const ev of dayEvents) {
    const isSelfStudyUni = ["CM", "TD", "TP"].includes(ev.event_type) && ev.attendance_mode === "self_study";
    if (ev.status !== "active" || isSelfStudyUni) {
      await cancelRemindersForEvent(db, ev.id);
    }
  }

  const leavePrefix = `leave_home:${sid}:${target}:`;
  const commutes = dayEvents
    .filter((e) => e.event_type === "commute_to" && e.status === "active")
    .sort((a, b) => a.start_at.localeCompare(b.start_at));
  const commute = commutes[0] || null;
  const allPendingRems = await db.reminders.where("status").anyOf(["pending"]).toArray();

  if (commute) {
    const leaveDt = parseIso(commute.start_at, tz);
    const lead = Math.trunc(Number(settings.leave_home_lead_min || 10));
    const fireDt = addMinutes(leaveDt, -lead, tz);
    const leaveKey = `${leavePrefix}${toIso(leaveDt, tz)}`;
    const leavePayload = {
      date: target,
      leave_hhmm: leaveDt.hhmm,
      commute_to_min: Math.trunc(Number(settings.commute_to_min || 0)),
    };
    leavePayload.text = formatReminderMessage(persona, "leave_home", leavePayload, lang);
    await upsertReminder(db, {
      dedupKey: leaveKey,
      reminderType: "leave_home",
      fireAt: fireDt,
      eventId: commute.id,
      payload: leavePayload,
      tz,
    });
    for (const r of allPendingRems) {
      if (r.reminder_type === "leave_home" && r.dedup_key.startsWith(leavePrefix) && r.dedup_key !== leaveKey) {
        await db.reminders.update(r.id, { status: "cancelled" });
      }
    }
  } else {
    for (const r of allPendingRems) {
      if (r.reminder_type === "leave_home" && r.dedup_key.startsWith(leavePrefix)) {
        await db.reminders.update(r.id, { status: "cancelled" });
      }
    }
  }

  const studyEvents = dayEvents
    .filter(
      (e) =>
        e.status === "active" &&
        e.source_layer !== "auto_sunday_prog" &&
        ["self_study", "review", "homework", "extra_course"].includes(e.event_type)
    )
    .sort((a, b) => a.start_at.localeCompare(b.start_at));
  for (const ev of studyEvents) {
    const sDt = parseIso(ev.start_at, tz);
    const stPayload = {
      date: target,
      start_at: ev.start_at,
      end_at: ev.end_at,
      title: ev.title,
      ask_started: true,
    };
    stPayload.text = formatReminderMessage(persona, "study_start", stPayload, lang);
    await upsertReminder(db, {
      dedupKey: `study_start:${ev.id}:${toIso(sDt, tz)}`,
      reminderType: "study_start",
      fireAt: sDt,
      eventId: ev.id,
      payload: stPayload,
      tz,
    });
  }

  const classes = dayEvents.filter(
    (e) =>
      e.status === "active" &&
      e.attendance_mode === "in_person" &&
      ["CM", "TD", "TP", "exam", "control"].includes(e.event_type)
  );
  for (const ev of classes) {
    const sDt = parseIso(ev.start_at, tz);
    const clsPayload = {
      date: target,
      start_at: ev.start_at,
      end_at: ev.end_at,
      title: ev.title,
      room: String(ev.room || ""),
      ask_started: true,
    };
    clsPayload.text = formatReminderMessage(persona, "class_soon", clsPayload, lang);
    await upsertReminder(db, {
      dedupKey: `class:${ev.id}:${toIso(sDt, tz)}`,
      reminderType: "class_soon",
      fireAt: sDt,
      eventId: ev.id,
      payload: clsPayload,
      tz,
    });
  }

  const checkinDt = dayIso(target, regime.evening_checkin_time, tz);
  const chkPayload = { date: target };
  chkPayload.text = formatReminderMessage(persona, "evening_checkin", chkPayload, lang);
  await upsertReminder(db, {
    dedupKey: `checkin:${sid}:${target}`,
    reminderType: "evening_checkin",
    fireAt: checkinDt,
    payload: chkPayload,
    tz,
  });

  await ensureDailyMotivationReminder(db, target, sid);
  await ensureEveningTomorrowDigestReminder(db, target, sid);

  const all = await db.reminders.toArray();
  return all
    .filter((r) => r.fire_at >= startS && r.fire_at < endS)
    .sort((a, b) => a.fire_at.localeCompare(b.fire_at));
}

export async function getDueReminders(db = defaultDb, nowDtInput = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const current = nowDtInput == null ? nowDateTime(tz) : parseIso(nowDtInput, tz);
  const regime = await getDayRegime(db, current.dateStr);
  const curIso = toIso(current, tz);
  const rows = (await db.reminders.where("status").equals("pending").toArray())
    .filter((r) => r.fire_at <= curIso)
    .sort((a, b) => a.fire_at.localeCompare(b.fire_at));

  const due = [];
  for (const row of rows) {
    const item = { ...row };
    let payload = {};
    try {
      payload = JSON.parse(item.payload_json || "{}");
    } catch {
      payload = {};
    }
    delete item.payload_json;
    item.payload = payload;

    const fireDt = parseIso(item.fire_at, tz);
    const isStaleDay = fireDt.dateStr < current.dateStr;
    const isFinishedEvent = Boolean(payload.end_at && parseIso(payload.end_at, tz).epochMs <= current.epochMs);
    const isWrongDailyDate =
      ["morning_motivation", "tomorrow_digest", "sunday_programming"].includes(item.reminder_type) &&
      Boolean(payload.date && payload.date !== current.dateStr);
    if (isStaleDay || isFinishedEvent || isWrongDailyDate) {
      await db.reminders.update(item.id, { status: "cancelled" });
      continue;
    }

    if (
      item.reminder_type !== "evening_checkin" &&
      item.reminder_type !== "exam_soon" &&
      isQuietTime(current, regime.quiet_start, regime.quiet_end, tz)
    ) {
      continue;
    }
    due.push(item);
  }
  return due;
}

export async function markReminderSent(db = defaultDb, reminderId) {
  await db.reminders.update(Number(reminderId), { status: "sent" });
}

export async function scheduleStartFollowup(db = defaultDb, parentItem, delayMin = 10, nowDtInput = null) {
  if (parentItem.reminder_type === "start_followup") return null;
  const parentId = Number(parentItem.id);
  const dedupKey = `followup:${parentId}`;
  const existing = await db.reminders.where("dedup_key").equals(dedupKey).first();
  if (existing) return null;

  const settings = await getSettings(db);
  const tz = settings.timezone;
  const current = nowDtInput == null ? nowDateTime(tz) : parseIso(nowDtInput, tz);
  const followDt = addMinutes(current, delayMin, tz);
  const payload = parentItem.payload || {};
  if (payload.end_at && followDt.epochMs >= parseIso(payload.end_at, tz).epochMs) return null;

  const followPayload = {
    date: payload.date || followDt.dateStr,
    start_at: payload.start_at ?? null,
    end_at: payload.end_at ?? null,
    title: payload.title || "Занятие",
    delay_min: delayMin,
    parent_reminder_id: parentId,
    ask_started: false,
  };
  followPayload.text = formatReminderMessage(
    resolveActivePersona(settings),
    "start_followup",
    followPayload,
    String(settings.ui_lang || "ru")
  );
  const id = await db.reminders.add({
    event_id: parentItem.event_id ?? null,
    task_id: parentItem.task_id ?? null,
    reminder_type: "start_followup",
    fire_at: toIso(followDt, tz),
    status: "pending",
    dedup_key: dedupKey,
    payload_json: JSON.stringify(followPayload),
    created_at: nowIso(tz),
  });
  return Number(id);
}

export async function ackReminderStarted(db = defaultDb, parentReminderId) {
  const existing = await db.reminders.where("dedup_key").equals(`followup:${Number(parentReminderId)}`).first();
  if (!existing || existing.status !== "pending") return false;
  await db.reminders.update(existing.id, { status: "cancelled" });
  return true;
}

export async function snoozeStartFollowup(db = defaultDb, parentReminderId, delayMin = 10, nowDtInput = null) {
  const existing = await db.reminders.where("dedup_key").equals(`followup:${Number(parentReminderId)}`).first();
  if (!existing || existing.status !== "pending") return null;
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const current = nowDtInput == null ? nowDateTime(tz) : parseIso(nowDtInput, tz);
  const fireS = toIso(addMinutes(current, delayMin, tz), tz);
  await db.reminders.update(existing.id, { fire_at: fireS });
  return fireS;
}

export async function snoozeCheckin(db = defaultDb, dayDate, minutes = 20) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const target = parseDate(dayDate, tz);
  const fireDt = addMinutes(nowDateTime(tz), minutes, tz);
  await upsertReminder(db, {
    dedupKey: `checkin_snooze:${target}:${toIso(fireDt, tz)}`,
    reminderType: "evening_checkin",
    fireAt: fireDt,
    payload: { date: target, text: "Напоминание: открой планировщик для вечерней отметки." },
    tz,
  });
  return { snoozed_until: toIso(fireDt, tz), minutes };
}
