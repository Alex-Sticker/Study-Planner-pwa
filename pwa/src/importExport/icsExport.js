/**
 * RFC 5545 .ics calendar exporter with VALARM reminders for Android, Apple Calendar, and Google Calendar.
 * Exports university classes, exams, study blocks, and open task deadlines (strictly one-way export,
 * NOT automatic bidirectional sync).
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { resolveSemesterId } from "../domain/semesters.js";
import { addMinutes, nowIso, parseIso } from "../domain/timeUtils.js";

function escapeIcsText(val) {
  return String(val ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function foldIcsLine(line) {
  // RFC 5545 max line length 75 octets; fold safely on UTF-8 code points
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const parts = [];
  let current = "";
  let currentBytes = 0;
  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation line begins with single space
    if (currentBytes + chBytes > limit) {
      parts.push(parts.length === 0 ? current : ` ${current}`);
      current = ch;
      currentBytes = chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current) parts.push(parts.length === 0 ? current : ` ${current}`);
  return parts.join("\r\n");
}

function formatUtcStamp(ms) {
  const d = new Date(ms);
  const y = String(d.getUTCFullYear()).padStart(4, "0");
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  const ss = String(d.getUTCSeconds()).padStart(2, "0");
  return `${y}${mo}${day}T${hh}${mm}${ss}Z`;
}

function buildValarm(triggerMin, summary) {
  const mins = Math.max(1, Math.trunc(Number(triggerMin || 15)));
  const dur =
    mins >= 1440 && mins % 1440 === 0
      ? `-P${mins / 1440}D`
      : mins >= 60 && mins % 60 === 0
        ? `-PT${mins / 60}H`
        : `-PT${mins}M`;
  return [
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `TRIGGER:${dur}`,
    foldIcsLine(`DESCRIPTION:${escapeIcsText(summary)}`),
    "END:VALARM",
  ];
}

export async function exportCalendarToIcs(
  db = defaultDb,
  {
    semesterId = null,
    includeClasses = true,
    includeStudyBlocks = true,
    includeExams = true,
    includeDeadlines = true,
    classReminderMin = null,
    studyReminderMin = null,
    examReminderMin = 1440,
    deadlineReminderMin = 120,
  } = {}
) {
  const sid = await resolveSemesterId(db, semesterId);
  const settings = await getSettings(db);
  const tz = settings.timezone || "Europe/Paris";
  const dtStamp = formatUtcStamp(parseIso(nowIso(tz), tz).epochMs);
  const leaveLead = classReminderMin ?? Math.max(5, Number(settings.commute_to_min || 40) + Number(settings.leave_home_lead_min || 10));
  const studyLead = studyReminderMin ?? Math.max(5, Number(settings.study_start_lead_min || 10));

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Study Planner S4 PWA//Standalone Offline//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    foldIcsLine(`X-WR-CALNAME:${escapeIcsText("Study Planner S4")}`),
    foldIcsLine(`X-WR-TIMEZONE:${escapeIcsText(tz)}`),
  ];

  let exportedCount = 0;

  if (includeClasses || includeStudyBlocks) {
    const events = await db.calendar_events.where("semester_id").equals(sid).toArray();
    const uniTypes = new Set(["CM", "TD", "TP", "control", "exam"]);
    const studyTypes = new Set(["self_study", "review", "homework", "extra_course"]);
    for (const ev of events) {
      if (ev.status !== "active") continue;
      if (ev.event_type === "commute_to" || ev.event_type === "commute_home") continue;
      const isUni = uniTypes.has(ev.event_type);
      const isStudy = studyTypes.has(ev.event_type);
      if ((isUni && !includeClasses) || (isStudy && !includeStudyBlocks)) continue;
      if (!isUni && !isStudy) continue;

      let sDt;
      let eDt;
      try {
        sDt = parseIso(ev.start_at, tz);
        eDt = parseIso(ev.end_at, tz);
      } catch {
        continue;
      }
      if (eDt.epochMs <= sDt.epochMs) continue;
      const summary = `[${ev.event_type}] ${ev.title || "Class"}`;
      const location = [ev.room, ev.building].filter(Boolean).join(" ").trim();
      const descParts = [];
      if (ev.teacher) descParts.push(`Teacher: ${ev.teacher}`);
      if (ev.notes) descParts.push(ev.notes);
      descParts.push(`Mode: ${ev.attendance_mode || "in_person"}`);

      lines.push(
        "BEGIN:VEVENT",
        foldIcsLine(`UID:sp-ev-${ev.id}-${sid}@study-planner.local`),
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${formatUtcStamp(sDt.epochMs)}`,
        `DTEND:${formatUtcStamp(eDt.epochMs)}`,
        foldIcsLine(`SUMMARY:${escapeIcsText(summary)}`),
        ...(location ? [foldIcsLine(`LOCATION:${escapeIcsText(location)}`)] : []),
        foldIcsLine(`DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`),
        foldIcsLine(`CATEGORIES:${escapeIcsText(ev.event_type)}`),
        ...buildValarm(isUni ? leaveLead : studyLead, summary),
        "END:VEVENT"
      );
      exportedCount += 1;
    }
  }

  if (includeExams) {
    const exams = await db.exams.where("semester_id").equals(sid).toArray();
    for (const ex of exams) {
      let sDt;
      try {
        sDt = parseIso(ex.exam_at, tz);
      } catch {
        continue;
      }
      const durMin = Math.max(15, Math.trunc(Number(ex.duration_min || 120)));
      const eDt = addMinutes(sDt, durMin, tz);
      const summary = `★ EXAM: ${ex.title || "Exam"}`;
      lines.push(
        "BEGIN:VEVENT",
        foldIcsLine(`UID:sp-exam-${ex.id}-${sid}@study-planner.local`),
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${formatUtcStamp(sDt.epochMs)}`,
        `DTEND:${formatUtcStamp(eDt.epochMs)}`,
        foldIcsLine(`SUMMARY:${escapeIcsText(summary)}`),
        ...(ex.room ? [foldIcsLine(`LOCATION:${escapeIcsText(ex.room)}`)] : []),
        foldIcsLine(`DESCRIPTION:${escapeIcsText(`Exam · Weight: ${ex.weight ?? 1} · Buffer: ${ex.buffer_days ?? 3}d`)}`),
        "CATEGORIES:EXAM",
        ...buildValarm(examReminderMin, summary),
        "END:VEVENT"
      );
      exportedCount += 1;
    }
  }

  if (includeDeadlines) {
    const tasks = await db.tasks.where("semester_id").equals(sid).toArray();
    for (const t of tasks) {
      if (t.status === "done" || t.status === "cancelled" || !t.due_at) continue;
      let dueDt;
      try {
        const rawDue = /^\d{4}-\d{2}-\d{2}$/.test(String(t.due_at)) ? `${t.due_at}T23:00` : String(t.due_at);
        dueDt = parseIso(rawDue, tz);
      } catch {
        continue;
      }
      const startDt = addMinutes(dueDt, -30, tz);
      const summary = `⏰ Deadline: ${t.title || "Task"}`;
      lines.push(
        "BEGIN:VEVENT",
        foldIcsLine(`UID:sp-task-${t.id}-${sid}@study-planner.local`),
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${formatUtcStamp(startDt.epochMs)}`,
        `DTEND:${formatUtcStamp(dueDt.epochMs)}`,
        foldIcsLine(`SUMMARY:${escapeIcsText(summary)}`),
        foldIcsLine(`DESCRIPTION:${escapeIcsText(`Remaining: ${t.remaining_min ?? 0} min · Progress: ${t.progress_pct ?? 0}%`)}`),
        "CATEGORIES:DEADLINE",
        ...buildValarm(deadlineReminderMin, summary),
        "END:VEVENT"
      );
      exportedCount += 1;
    }
  }

  lines.push("END:VCALENDAR");
  return {
    filename: `StudyPlanner_S${sid}_${nowIso(tz).slice(0, 10)}.ics`,
    count: exportedCount,
    content: `${lines.join("\r\n")}\r\n`,
    mime_type: "text/calendar;charset=utf-8",
  };
}

/**
 * Honest platform notification capability matrix for zero-server standalone PWAs.
 */
export const PLATFORM_NOTIFICATION_MATRIX = [
  {
    platform: "Android Chrome",
    localOpenApp: "yes",
    closedAppPush: "no_server",
    icsExport: "yes",
    noteKey: "notifNoteAndroid",
  },
  {
    platform: "iOS Safari (tab)",
    localOpenApp: "limited",
    closedAppPush: "no",
    icsExport: "yes",
    noteKey: "notifNoteIosSafari",
  },
  {
    platform: "iOS Installed PWA (16.4+)",
    localOpenApp: "yes",
    closedAppPush: "no_server",
    icsExport: "yes",
    noteKey: "notifNoteIosPwa",
  },
  {
    platform: "Desktop Chrome / Edge",
    localOpenApp: "yes",
    closedAppPush: "no_server",
    icsExport: "yes",
    noteKey: "notifNoteDesktopChromium",
  },
  {
    platform: "Desktop Firefox",
    localOpenApp: "yes",
    closedAppPush: "no_server",
    icsExport: "yes",
    noteKey: "notifNoteDesktopFirefox",
  },
  {
    platform: "Desktop Safari",
    localOpenApp: "limited",
    closedAppPush: "no_server",
    icsExport: "yes",
    noteKey: "notifNoteDesktopSafari",
  },
];
