/**
 * Automatic Sunday 2-hour extra programming rule (official language priority over SystemVerilog, <4h threshold).
 * Exact parity with reference/app/services/sunday_programming.py.
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { formatReminderMessage, resolveActivePersona } from "./personaVoice.js";
import { resolveSemesterId } from "./semesters.js";
import {
  addDays,
  addMinutes,
  dayIso,
  dayRangeBounds,
  diffMinutes,
  nowDateTime,
  nowIso,
  parseDate,
  parseIso,
  toIso,
  weekdayMon0,
} from "./timeUtils.js";

function targetSunday(refDate, tz) {
  const d = parseDate(refDate, tz);
  const wd = weekdayMon0(d);
  return wd === 6 ? d : addDays(d, 6 - wd);
}

export async function resolveSundayProgrammingLanguage(db = defaultDb, semesterId) {
  const sid = Number(semesterId);
  const settings = await getSettings(db);
  const subjects = (await db.subjects.where("semester_id").equals(sid).toArray()).sort(
    (a, b) => Number(a.id) - Number(b.id)
  );

  const official = subjects.find((s) => Boolean(s.is_programming) && Boolean(s.is_in_official_schedule));
  if (official) {
    return [String(official.name), Number(official.id), true];
  }

  const defaultLang = String(settings.sunday_programming_default_lang || "SystemVerilog");
  const lowerDef = defaultLang.toLowerCase();
  const exact = subjects.find((s) => String(s.name || "").toLowerCase() === lowerDef);
  if (exact) return [String(exact.name), Number(exact.id), false];
  const anyProg = subjects.find((s) => Boolean(s.is_programming));
  if (anyProg) return [String(anyProg.name), Number(anyProg.id), false];
  return [defaultLang, null, false];
}

function isBlockingSundayEvent(e) {
  if (e.status !== "active") return false;
  if (e.source_layer === "auto_sunday_prog") return false;
  if (e.event_type === "commute_to" || e.event_type === "commute_home") return false;
  if (["CM", "TD", "TP"].includes(e.event_type) && e.attendance_mode === "self_study") return false;
  return true;
}

export async function getSundayOtherLoadMin(db = defaultDb, sundayDate, semesterId) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const [startS, endS] = dayRangeBounds(sundayDate, tz);
  const rows = await db.calendar_events
    .where("[semester_id+start_at]")
    .between([Number(semesterId), startS], [Number(semesterId), endS], true, false)
    .toArray();
  let total = 0;
  for (const r of rows) {
    if (!isBlockingSundayEvent(r)) continue;
    total += Math.max(0, diffMinutes(r.end_at, r.start_at, tz));
  }
  return total;
}

async function findSundaySlot(db, sundayDate, semesterId, durationMin, preferredStart, tz) {
  const [startS, endS] = dayRangeBounds(sundayDate, tz);
  const rows = await db.calendar_events
    .where("[semester_id+start_at]")
    .between([Number(semesterId), startS], [Number(semesterId), endS], true, false)
    .toArray();
  const busy = rows
    .filter(isBlockingSundayEvent)
    .sort((a, b) => a.start_at.localeCompare(b.start_at))
    .map((r) => [parseIso(r.start_at, tz), parseIso(r.end_at, tz)]);

  const pref = String(preferredStart || "14:00").trim();
  const rawStarts = [pref, "14:00", "10:00", "16:30", "18:30"];
  const seen = new Set();
  for (const st of rawStarts) {
    if (seen.has(st)) continue;
    seen.add(st);
    let cs;
    try {
      cs = dayIso(sundayDate, st, tz);
    } catch {
      continue;
    }
    const ce = addMinutes(cs, durationMin, tz);
    if (busy.every(([bs, be]) => be.epochMs <= cs.epochMs || bs.epochMs >= ce.epochMs)) {
      return [toIso(cs, tz), toIso(ce, tz)];
    }
  }

  let cursor = dayIso(sundayDate, "09:30", tz);
  const limit = dayIso(sundayDate, "21:30", tz);
  for (const [bs, be] of busy) {
    if (be.epochMs <= cursor.epochMs) continue;
    const candEnd = addMinutes(cursor, durationMin, tz);
    if (bs.epochMs >= candEnd.epochMs) {
      return [toIso(cursor, tz), toIso(candEnd, tz)];
    }
    const nextCur = addMinutes(be, 15, tz);
    if (nextCur.epochMs > cursor.epochMs) cursor = nextCur;
  }
  const finalEnd = addMinutes(cursor, durationMin, tz);
  if (finalEnd.epochMs <= limit.epochMs) {
    return [toIso(cursor, tz), toIso(finalEnd, tz)];
  }
  return null;
}

function formatDurationLabel(minutes) {
  const mins = Math.max(1, Math.trunc(Number(minutes)));
  if (mins % 60 === 0) return `${mins / 60} ч`;
  if (mins >= 60 && mins % 30 === 0) return `${(mins / 60).toFixed(1)} ч`;
  return `${mins} мин`;
}

export async function syncSundayProgramming(db = defaultDb, refDate, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId);
  const sunday = targetSunday(refDate, tz);
  const [startS, endS] = dayRangeBounds(sunday, tz);
  const dedupKey = `sunday_prog:${sid}:${sunday}`;

  const dayRows = await db.calendar_events
    .where("[semester_id+start_at]")
    .between([sid, startS], [sid, endS], true, false)
    .toArray();
  const existingRows = dayRows
    .filter((e) => e.source_layer === "auto_sunday_prog")
    .sort((a, b) => Number(a.id) - Number(b.id));

  async function clearAll() {
    for (const row of existingRows) {
      const rems = await db.reminders.where("event_id").equals(row.id).toArray();
      for (const r of rems) await db.reminders.update(r.id, { status: "cancelled" });
      await db.calendar_events.delete(row.id);
    }
    const rem = await db.reminders.where("dedup_key").equals(dedupKey).first();
    if (rem) await db.reminders.update(rem.id, { status: "cancelled" });
  }

  const [lang, subjId, isOfficial] = await resolveSundayProgrammingLanguage(db, sid);
  const otherLoad = await getSundayOtherLoadMin(db, sunday, sid);
  const threshold = Math.trunc(Number(settings.sunday_programming_load_threshold_min || 240));
  const duration = Math.trunc(Number(settings.sunday_programming_min || 120));
  const preferredStart = String(settings.sunday_programming_start || "14:00");
  const durLbl = formatDurationLabel(duration);
  const thrLbl = formatDurationLabel(threshold);

  if (!settings.sunday_programming_enabled) {
    await clearAll();
    return {
      sunday_date: sunday,
      active: false,
      reason: "disabled",
      language: lang,
      other_load_min: otherLoad,
      threshold_min: threshold,
      preferred_start: preferredStart,
      duration_min: duration,
      becomes_debt: false,
    };
  }

  if (otherLoad >= threshold) {
    await clearAll();
    return {
      sunday_date: sunday,
      active: false,
      reason: "load_gte_4h",
      language: lang,
      is_official_priority: isOfficial,
      other_load_min: otherLoad,
      threshold_min: threshold,
      preferred_start: preferredStart,
      duration_min: duration,
      becomes_debt: false,
    };
  }

  const slot = await findSundaySlot(db, sunday, sid, duration, preferredStart, tz);
  if (!slot) {
    await clearAll();
    return {
      sunday_date: sunday,
      active: false,
      reason: "no_free_slot",
      language: lang,
      is_official_priority: isOfficial,
      other_load_min: otherLoad,
      threshold_min: threshold,
      preferred_start: preferredStart,
      duration_min: duration,
      becomes_debt: false,
    };
  }

  const [sIso, eIso] = slot;
  const title = `Доп. программирование: ${lang} (${durLbl})`;
  const note = isOfficial
    ? `Приоритетный язык из программы (${lang}). При загрузке воскресенья ≥ ${thrLbl} скрывается автоматически; пропуск не создаёт задолженности.`
    : `Дополнительный блок ${lang}. При загрузке воскресенья ≥ ${thrLbl} скрывается автоматически; пропуск не создаёт задолженности.`;
  const nowS = nowIso(tz);
  let evId;

  if (existingRows.length > 0) {
    evId = Number(existingRows[0].id);
    for (const extra of existingRows.slice(1)) {
      const rems = await db.reminders.where("event_id").equals(extra.id).toArray();
      for (const r of rems) await db.reminders.update(r.id, { status: "cancelled" });
      await db.calendar_events.delete(extra.id);
    }
    await db.calendar_events.update(evId, {
      subject_id: subjId,
      title,
      start_at: sIso,
      end_at: eIso,
      topic: lang,
      notes: note,
      status: "active",
      updated_at: nowS,
    });
  } else {
    evId = Number(
      await db.calendar_events.add({
        semester_id: sid,
        source_layer: "auto_sunday_prog",
        subject_id: subjId,
        title,
        event_type: "extra_course",
        is_demo: false,
        attendance_mode: "self_study",
        start_at: sIso,
        end_at: eIso,
        building: "",
        room: "",
        teacher: "",
        topic: lang,
        materials: [],
        notes: note,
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
      })
    );
  }

  const nowDt = nowDateTime(tz);
  const startDt = parseIso(sIso, tz);
  const endDt = parseIso(eIso, tz);
  const persona = resolveActivePersona(settings);
  const uiLang = String(settings.ui_lang || "ru");
  const spPayload = {
    date: sunday,
    start_at: sIso,
    end_at: eIso,
    lang_name: lang,
    duration_min: duration,
    title: `Воскресное программирование: ${lang} (${durLbl})`,
    ask_started: true,
  };
  spPayload.text = formatReminderMessage(persona, "sunday_programming", spPayload, uiLang);
  const payloadS = JSON.stringify(spPayload);
  const rem = await db.reminders.where("dedup_key").equals(dedupKey).first();
  const recentThresholdMs = nowDt.epochMs - 30 * 60000;

  if (endDt.epochMs <= nowDt.epochMs) {
    if (rem && rem.status === "pending") {
      await db.reminders.update(rem.id, { status: "cancelled" });
    }
  } else if (!rem) {
    if (startDt.epochMs >= recentThresholdMs) {
      await db.reminders.add({
        event_id: evId,
        task_id: null,
        reminder_type: "sunday_programming",
        fire_at: toIso(startDt, tz),
        status: "pending",
        dedup_key: dedupKey,
        payload_json: payloadS,
        created_at: nowS,
      });
    }
  } else if (rem.status === "pending") {
    await db.reminders.update(rem.id, {
      event_id: evId,
      fire_at: toIso(startDt, tz),
      payload_json: payloadS,
    });
  } else if (rem.status === "cancelled" && startDt.epochMs >= recentThresholdMs) {
    await db.reminders.update(rem.id, {
      event_id: evId,
      fire_at: toIso(startDt, tz),
      status: "pending",
      payload_json: payloadS,
    });
  }

  return {
    sunday_date: sunday,
    active: true,
    event_id: evId,
    reason: "scheduled",
    language: lang,
    is_official_priority: isOfficial,
    start_at: sIso,
    end_at: eIso,
    other_load_min: otherLoad,
    threshold_min: threshold,
    duration_min: duration,
    becomes_debt: false,
  };
}
