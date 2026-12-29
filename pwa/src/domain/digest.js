/**
 * Daily evening 'Tomorrow Digest' builder and deduplicated reminder scheduler.
 * Mirrors reference/app/services/digest.py (RU/UK/FR exact parity + EN).
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { getDayRegime } from "./commute.js";
import { formatDigestFraming, normLang, resolveActivePersona } from "./personaVoice.js";
import { resolveSemesterId } from "./semesters.js";
import {
  addDays,
  addMinutes,
  dayIso,
  dayRangeBounds,
  formatShortDate,
  nowDate,
  nowIso,
  parseDate,
  parseIso,
  toIso,
  weekdayMon0,
} from "./timeUtils.js";

const WEEKDAYS = {
  ru: ["пн", "вт", "ср", "чт", "пт", "сб", "вс"],
  uk: ["пн", "вт", "ср", "чт", "пт", "сб", "нд"],
  fr: ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

function parseHhmmSafe(raw, fallback = "18:00") {
  const txt = String(raw || "").trim();
  const parts = txt.split(":");
  if (parts.length === 2 && /^\d+$/.test(parts[0]) && /^\d+$/.test(parts[1])) {
    const hh = Number(parts[0]);
    const mm = Number(parts[1]);
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
      return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
    }
  }
  return fallback;
}

async function listDayEvents(db, dayStr, sid, tz) {
  const [startS, endS] = dayRangeBounds(dayStr, tz);
  const subjects = await db.subjects.where("semester_id").equals(sid).toArray();
  const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));
  const rows = await db.calendar_events
    .where("[semester_id+start_at]")
    .between([sid, startS], [sid, endS], true, false)
    .toArray();
  return rows
    .sort((a, b) => a.start_at.localeCompare(b.start_at) || Number(a.id) - Number(b.id))
    .map((ev) => {
      const sub = ev.subject_id != null ? subjMap.get(Number(ev.subject_id)) : null;
      return {
        ...ev,
        subject_name: sub?.name || null,
      };
    });
}

async function examRowsForDay(db, dayStr, sid, tz) {
  const startIso = `${dayStr}T00:00`;
  const endIso = `${addDays(dayStr, 1)}T00:00`;
  const exams = await db.exams.where("semester_id").equals(sid).toArray();
  return exams
    .filter((e) => e.exam_at >= startIso && e.exam_at < endIso)
    .sort((a, b) => a.exam_at.localeCompare(b.exam_at))
    .map((r) => {
      const startDt = parseIso(r.exam_at, tz);
      const dur = Math.trunc(Number(r.duration_min || 120));
      return {
        id: -Number(r.id),
        title: `★ ${r.title}`,
        event_type: "exam",
        attendance_mode: "in_person",
        start_at: toIso(startDt, tz),
        end_at: toIso(addMinutes(startDt, dur, tz), tz),
        room: r.room || "",
        status: "active",
        is_exam_record: true,
      };
    });
}

async function collectTasksForTomorrow(db, tomorrow, sid, tomEventIds) {
  const tomStart = `${tomorrow}T00:00`;
  const tomEnd = `${addDays(tomorrow, 1)}T00:00`;
  const allTasks = await db.tasks.where("semester_id").equals(sid).toArray();
  const events = await db.calendar_events.where("semester_id").equals(sid).toArray();
  const evMap = new Map(events.map((e) => [Number(e.id), e]));

  const candidates = allTasks
    .filter(
      (t) =>
        t.status !== "done" &&
        t.status !== "cancelled" &&
        Number(t.progress_pct || 0) < 100 &&
        Number(t.remaining_min || 0) > 0
    )
    .map((t) => {
      const ce = t.scheduled_event_id != null ? evMap.get(Number(t.scheduled_event_id)) : null;
      return { ...t, scheduled_start_at: ce?.start_at || null };
    })
    .sort((a, b) => {
      const ka = a.scheduled_start_at || a.due_at;
      const kb = b.scheduled_start_at || b.due_at;
      if (!ka && kb) return 1;
      if (ka && !kb) return -1;
      if (ka && kb && ka !== kb) return ka.localeCompare(kb);
      const prioDiff = Number(b.priority_score || 0) - Number(a.priority_score || 0);
      if (prioDiff !== 0) return prioDiff;
      return Number(a.id) - Number(b.id);
    });

  const tomorrowTasks = [];
  const overdueTasks = [];
  const seen = new Set();

  for (const t of candidates) {
    const tid = Number(t.id);
    if (seen.has(tid)) continue;
    const dueAt = String(t.due_at || "");
    const schedAt = String(t.scheduled_start_at || "");
    const isTomorrow =
      (t.scheduled_event_id != null && tomEventIds.has(Number(t.scheduled_event_id))) ||
      (t.linked_event_id != null && tomEventIds.has(Number(t.linked_event_id))) ||
      (dueAt >= tomStart && dueAt < tomEnd) ||
      (schedAt >= tomStart && schedAt < tomEnd);
    if (isTomorrow) {
      tomorrowTasks.push(t);
      seen.add(tid);
      continue;
    }
    const isOverdue = (schedAt && schedAt < tomStart) || (dueAt && dueAt < tomStart);
    if (isOverdue) {
      overdueTasks.push(t);
      seen.add(tid);
    }
  }
  return [tomorrowTasks, overdueTasks];
}

export async function buildTomorrowDigest(db = defaultDb, dayDate = null, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const today = dayDate != null ? parseDate(dayDate, tz) : nowDate(tz);
  const tomorrow = addDays(today, 1);
  const sid = await resolveSemesterId(db, semesterId);
  const lang = normLang(settings.ui_lang);
  const persona = resolveActivePersona(settings);

  const todayRegime = await getDayRegime(db, today, sid);
  const tomRegime = await getDayRegime(db, tomorrow, sid);

  let events = await listDayEvents(db, tomorrow, sid, tz);
  const examEvs = await examRowsForDay(db, tomorrow, sid, tz);
  if (examEvs.length) {
    events = [...events, ...examEvs].sort((a, b) => a.start_at.localeCompare(b.start_at));
  }

  const uniClasses = events.filter(
    (e) => e.status === "active" && ["CM", "TD", "TP", "exam", "control"].includes(e.event_type)
  );
  const inPersonClasses = uniClasses.filter((e) => e.attendance_mode === "in_person");
  const studyBlocks = events.filter(
    (e) => e.status === "active" && ["self_study", "review", "homework", "extra_course"].includes(e.event_type)
  );
  const tomEvIds = new Set([...uniClasses, ...studyBlocks].filter((e) => Number(e.id) > 0).map((e) => Number(e.id)));
  const [tomorrowTasks, overdueTasks] = await collectTasksForTomorrow(db, tomorrow, sid, tomEvIds);

  const wdLbl = WEEKDAYS[lang][weekdayMon0(tomorrow)];
  const dateShort = formatShortDate(tomorrow);
  const leaveHhmm = tomRegime.leave_home_at ? parseIso(tomRegime.leave_home_at, tz).hhmm : null;
  const wakeHhmm = String(tomRegime.wake_time || "08:00");
  const bedtimeHhmm = String(todayRegime.recommended_sleep_start || "00:00");
  const checkinHhmm = String(todayRegime.evening_checkin_time || "23:00");

  const [digestHeader, digestFooter] = formatDigestFraming(
    persona,
    lang,
    wdLbl,
    dateShort,
    uniClasses.length > 0,
    overdueTasks.length > 0
  );

  const lines = [digestHeader];
  const hm = (iso) => parseIso(iso, tz).hhmm;

  if (lang === "uk") {
    if (uniClasses.length) {
      lines.push(`📚 Пар завтра: ${uniClasses.length} (очних: ${inPersonClasses.length})`);
      for (const e of uniClasses) {
        const tag = e.attendance_mode === "self_study" ? " [сам]" : e.room ? ` [ауд. ${e.room}]` : "";
        lines.push(`• ${hm(e.start_at)}–${hm(e.end_at)} ${e.title}${tag}`);
      }
    } else lines.push("🏠 Завтра пар в університеті немає.");
    if (leaveHhmm) {
      lines.push(`🚶 Вихід: ${leaveHhmm} (підйом ${wakeHhmm})`);
      if (tomRegime.is_early_morning) lines.push(`🌙 Рання пара! Відбій сьогодні о ${bedtimeHhmm}, відмітка о ${checkinHhmm}.`);
    } else lines.push(`⏰ Підйом: ${wakeHhmm} · відбій сьогодні о ${bedtimeHhmm}`);
    if (studyBlocks.length) {
      lines.push("📖 Блоки самопідготовки:");
      for (const b of studyBlocks) lines.push(`• ${hm(b.start_at)}–${hm(b.end_at)} ${b.title}`);
    }
    if (tomorrowTasks.length) {
      lines.push("📌 Що потрібно зробити:");
      for (const t of tomorrowTasks.slice(0, 6)) lines.push(`• ${t.title} (~${Math.trunc(t.remaining_min)} хв)`);
      if (tomorrowTasks.length > 6) lines.push(`  …і ще ${tomorrowTasks.length - 6}`);
    }
    if (overdueTasks.length) {
      lines.push(`⚠️ Незакриті з минулих днів (${overdueTasks.length}):`);
      for (const t of overdueTasks.slice(0, 4)) lines.push(`• ${t.title} (~${Math.trunc(t.remaining_min)} хв)`);
      if (overdueTasks.length > 4) lines.push(`  …і ще ${overdueTasks.length - 4}`);
    }
    if (!tomorrowTasks.length && !overdueTasks.length) lines.push("✨ Незакритих задач на завтра немає.");
  } else if (lang === "fr") {
    if (uniClasses.length) {
      lines.push(`📚 Cours demain : ${uniClasses.length} (présentiel : ${inPersonClasses.length})`);
      for (const e of uniClasses) {
        const tag = e.attendance_mode === "self_study" ? " [perso]" : e.room ? ` [salle ${e.room}]` : "";
        lines.push(`• ${hm(e.start_at)}–${hm(e.end_at)} ${e.title}${tag}`);
      }
    } else lines.push("🏠 Aucun cours à l'université demain.");
    if (leaveHhmm) {
      lines.push(`🚶 Départ : ${leaveHhmm} (réveil ${wakeHhmm})`);
      if (tomRegime.is_early_morning) lines.push(`🌙 Cours tôt ! Coucher ce soir à ${bedtimeHhmm}, bilan à ${checkinHhmm}.`);
    } else lines.push(`⏰ Réveil : ${wakeHhmm} · coucher ce soir à ${bedtimeHhmm}`);
    if (studyBlocks.length) {
      lines.push("📖 Blocs d'étude :");
      for (const b of studyBlocks) lines.push(`• ${hm(b.start_at)}–${hm(b.end_at)} ${b.title}`);
    }
    if (tomorrowTasks.length) {
      lines.push("📌 À faire :");
      for (const t of tomorrowTasks.slice(0, 6)) lines.push(`• ${t.title} (~${Math.trunc(t.remaining_min)} min)`);
      if (tomorrowTasks.length > 6) lines.push(`  …et ${tomorrowTasks.length - 6} de plus`);
    }
    if (overdueTasks.length) {
      lines.push(`⚠️ En retard (${overdueTasks.length}) :`);
      for (const t of overdueTasks.slice(0, 4)) lines.push(`• ${t.title} (~${Math.trunc(t.remaining_min)} min)`);
      if (overdueTasks.length > 4) lines.push(`  …et ${overdueTasks.length - 4} de plus`);
    }
    if (!tomorrowTasks.length && !overdueTasks.length) lines.push("✨ Aucune tâche en attente pour demain.");
  } else if (lang === "en") {
    if (uniClasses.length) {
      lines.push(`📚 Classes tomorrow: ${uniClasses.length} (in-person: ${inPersonClasses.length})`);
      for (const e of uniClasses) {
        const tag = e.attendance_mode === "self_study" ? " [self]" : e.room ? ` [room ${e.room}]` : "";
        lines.push(`• ${hm(e.start_at)}–${hm(e.end_at)} ${e.title}${tag}`);
      }
    } else lines.push("🏠 No university classes tomorrow.");
    if (leaveHhmm) {
      lines.push(`🚶 Departure: ${leaveHhmm} (wake-up ${wakeHhmm})`);
      if (tomRegime.is_early_morning) lines.push(`🌙 Early class! Bedtime tonight ${bedtimeHhmm}, check-in ${checkinHhmm}.`);
    } else lines.push(`⏰ Wake-up: ${wakeHhmm} · bedtime tonight ${bedtimeHhmm}`);
    if (studyBlocks.length) {
      lines.push("📖 Study blocks:");
      for (const b of studyBlocks) lines.push(`• ${hm(b.start_at)}–${hm(b.end_at)} ${b.title}`);
    }
    if (tomorrowTasks.length) {
      lines.push("📌 To do:");
      for (const t of tomorrowTasks.slice(0, 6)) lines.push(`• ${t.title} (~${Math.trunc(t.remaining_min)} min)`);
      if (tomorrowTasks.length > 6) lines.push(`  …and ${tomorrowTasks.length - 6} more`);
    }
    if (overdueTasks.length) {
      lines.push(`⚠️ Overdue (${overdueTasks.length}):`);
      for (const t of overdueTasks.slice(0, 4)) lines.push(`• ${t.title} (~${Math.trunc(t.remaining_min)} min)`);
      if (overdueTasks.length > 4) lines.push(`  …and ${overdueTasks.length - 4} more`);
    }
    if (!tomorrowTasks.length && !overdueTasks.length) lines.push("✨ No open tasks for tomorrow.");
  } else {
    if (uniClasses.length) {
      lines.push(`📚 Пар завтра: ${uniClasses.length} (очных: ${inPersonClasses.length})`);
      for (const e of uniClasses) {
        const tag = e.attendance_mode === "self_study" ? " [Изучаю сам]" : e.room ? ` [ауд. ${e.room}]` : "";
        lines.push(`• ${hm(e.start_at)}–${hm(e.end_at)} ${e.title}${tag}`);
      }
    } else lines.push("🏠 Завтра пар в университете нет.");
    if (leaveHhmm) {
      lines.push(`🚶 Выход: ${leaveHhmm} (подъём ${wakeHhmm})`);
      if (tomRegime.is_early_morning) lines.push(`🌙 Ранняя пара! Отбой сегодня в ${bedtimeHhmm}, отметка в ${checkinHhmm}.`);
    } else lines.push(`⏰ Подъём: ${wakeHhmm} · отбой сегодня в ${bedtimeHhmm}`);
    if (studyBlocks.length) {
      lines.push("📖 Блоки самоподготовки:");
      for (const b of studyBlocks) lines.push(`• ${hm(b.start_at)}–${hm(b.end_at)} ${b.title}`);
    }
    if (tomorrowTasks.length) {
      lines.push("📌 Что нужно сделать:");
      for (const t of tomorrowTasks.slice(0, 6)) lines.push(`• ${t.title} (~${Math.trunc(t.remaining_min)} мин)`);
      if (tomorrowTasks.length > 6) lines.push(`  …и ещё ${tomorrowTasks.length - 6}`);
    }
    if (overdueTasks.length) {
      lines.push(`⚠️ Незакрытые с прошлых дней (${overdueTasks.length}):`);
      for (const t of overdueTasks.slice(0, 4)) lines.push(`• ${t.title} (~${Math.trunc(t.remaining_min)} мин)`);
      if (overdueTasks.length > 4) lines.push(`  …и ещё ${overdueTasks.length - 4}`);
    }
    if (!tomorrowTasks.length && !overdueTasks.length) lines.push("✨ Незакрытых задач на завтра нет.");
  }

  lines.push("");
  lines.push(digestFooter);

  return {
    date: today,
    tomorrow,
    lang,
    persona,
    classes_count: uniClasses.length,
    in_person_count: inPersonClasses.length,
    study_blocks_count: studyBlocks.length,
    tasks_count: tomorrowTasks.length,
    overdue_count: overdueTasks.length,
    is_early_tomorrow: Boolean(tomRegime.is_early_morning),
    message_text: lines.join("\n"),
  };
}

export async function ensureEveningTomorrowDigestReminder(db = defaultDb, dayDate = null, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const target = dayDate != null ? parseDate(dayDate, tz) : nowDate(tz);
  const sid = await resolveSemesterId(db, semesterId);
  const digestHhmm = parseHhmmSafe(settings.evening_digest_time, "18:00");
  const fireS = toIso(dayIso(target, digestHhmm, tz), tz);

  const digest = await buildTomorrowDigest(db, target, sid);
  const dedupKey = `tomorrow_digest:${sid}:${target}`;
  const payloadJson = JSON.stringify({
    date: target,
    tomorrow: digest.tomorrow,
    lang: digest.lang,
    text: digest.message_text,
  });

  const existing = await db.reminders.where("dedup_key").equals(dedupKey).first();
  if (!existing) {
    await db.reminders.add({
      event_id: null,
      task_id: null,
      reminder_type: "tomorrow_digest",
      fire_at: fireS,
      status: "pending",
      dedup_key: dedupKey,
      payload_json: payloadJson,
      created_at: nowIso(tz),
    });
  } else if (existing.status === "pending" && (existing.fire_at !== fireS || existing.payload_json !== payloadJson)) {
    await db.reminders.update(existing.id, { fire_at: fireS, payload_json: payloadJson });
  }

  return {
    dedup_key: dedupKey,
    fire_at: fireS,
    digest,
  };
}
