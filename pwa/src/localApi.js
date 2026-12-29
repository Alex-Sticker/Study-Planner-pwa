/**
 * Local IndexedDB API adapter for Study Planner PWA (Stage 3: 1:1 Python domain parity).
 * Delegates all business logic, scheduling, auto-plan, check-in, vacation, undo, grades,
 * exam priorities, commute, Sunday programming, motivation, and digest to pwa/src/domain/*.
 */
import {
  BACKUP_TABLES,
  db as defaultDb,
  getSettings,
  initDatabase,
  updateSettings,
} from "./db/database.js";
import { checkDatabaseIntegrity, getStorageEstimate, runSafeWrite } from "./db/storageHealth.js";
import { autoPlanWeek } from "./domain/autoPlan.js";
import {
  activateSickDay,
  buildEveningCheckin,
  confirmRescheduleProposal,
  createTask,
  ensureTasksForDayStudyEvents,
  getMinimumViableDay,
  listTasks,
  updateTaskProgress,
  updateTaskStatus,
} from "./domain/checkin.js";
import { getDayRegime } from "./domain/commute.js";
import { buildTomorrowDigest, ensureEveningTomorrowDigestReminder } from "./domain/digest.js";
import {
  applyAttendanceDefaultsToSemester,
  cancelEvent,
  clearHistory,
  createEvent,
  deleteEvent,
  findConflicts,
  listEventsRange,
  listHistory,
  moveEvent,
  recordChange,
  recordSettingsChange,
  undoChange,
} from "./domain/events.js";
import { computeExamPriorities } from "./domain/examPriority.js";
import { createGrade, deleteGrade, getGradesProgress, updateGrade } from "./domain/grades.js";
import {
  deleteMaterialFile,
  getMaterialFileBlob,
  ingestPdfDocument,
  uploadMaterialFile,
} from "./domain/materialsVault.js";
import { readBlobBytes } from "./domain/pdfExtractor.js";
import { ensureDailyMotivationReminder, getDailyQuote } from "./domain/motivation.js";
import { clearDemoData, seedDemoGrades, seedDemoWeek } from "./domain/seedDemo.js";
import {
  completeSemester,
  createSemester,
  getActiveSemester,
  listSemesters,
  reopenSemester,
  switchSemester,
} from "./domain/semesters.js";
import { SCHEDULE_UE_CODE, syncSubjectFoldersFromSchedule } from "./domain/subjectMatcher.js";
import { syncSundayProgramming } from "./domain/sundayProgramming.js";
import {
  exportBackupData,
  getBackupReminderStatus,
  restoreBackupData,
  validateAndPreviewBackup,
} from "./importExport/backup.js";
import { exportCalendarToIcs, PLATFORM_NOTIFICATION_MATRIX } from "./importExport/icsExport.js";
import {
  getAiBudgetStatus,
  getAiConsent,
  recordAiConsent,
  revokeAiConsent,
} from "./ai/budgetGuard.js";
import { parseScheduleInput, runAiChat, transcribeAudioInput } from "./ai/chatEngine.js";
import { applyProposal, listProposals, rejectProposal } from "./ai/proposals.js";
import {
  detectProviderFromKey,
  getAIProvider,
  getFallbackModelsForProvider,
  listProviderSpecs,
} from "./ai/providers.js";
import { createKeyVault, defaultKeyVault, redactSecrets } from "./security/keyVault.js";
import {
  applyScheduleImport,
  exportShareableSchedule,
  parseScheduleFile,
  previewScheduleImport,
  readScheduleInputFromPayload,
} from "./importExport/scheduleShare.js";
import {
  addDays,
  addMinutes,
  daysInMonth,
  isoWeekNumber,
  nowDate,
  nowIso,
  parseDate,
  parseIso,
  toIso,
  weekBounds,
  weekdayMon0,
} from "./domain/timeUtils.js";
import { fillVacationDays } from "./domain/vacation.js";

function httpError(status, detail) {
  const err = new Error(detail);
  err.status = status;
  return err;
}

function mapDomainError(err, notFoundHint = false) {
  if (err && typeof err.status === "number") return err;
  const msg = String(err?.message || err || "Operation failed.");
  const lower = msg.toLowerCase();
  const isNotFound = notFoundHint || lower.includes("не найден") || lower.includes("not found");
  return httpError(isNotFound ? 404 : 400, msg);
}

export function createLocalApi(targetDb = defaultDb, options = {}) {
  const vault = options.keyVault || (targetDb === defaultDb ? defaultKeyVault : createKeyVault(targetDb));
  const fetchImpl = options.fetchImpl || null;
  const CHAT_HISTORY_META_KEY = "ai_chat_history_enabled";

  async function isChatHistoryEnabled() {
    try {
      const row = await targetDb.app_meta.get(CHAT_HISTORY_META_KEY);
      return Boolean(row && row.value === true);
    } catch {
      return false;
    }
  }

  async function getAiStatus() {
    return getAiBudgetStatus(targetDb, vault);
  }

  async function getChatProfile() {
    const [s, v, histEnabled] = await Promise.all([
      getSettings(targetDb),
      vault.getPublicStatus(),
      isChatHistoryEnabled(),
    ]);
    return {
      personal: v.personal,
      available: v.available,
      needs_api_key: !v.personal,
      locked: v.locked,
      unlocked: v.unlocked,
      corrupted: v.corrupted,
      has_stored_vault: v.has_stored_vault,
      storage_mode: v.storage_mode,
      idle_lock_min: v.idle_lock_min,
      ai_user_enabled: v.ai_user_enabled,
      chat_history_enabled: histEnabled,
      demo: false,
      provider: v.provider || "",
      provider_label: v.provider_label || "",
      base_url: v.base_url || "",
      model: v.model || "",
      level: v.level || s.ai_thinking_level || "LOW",
      models: v.models || {},
      providers: listProviderSpecs(),
    };
  }

  async function examRowsAsEvents(sid, startDate, endDateInclusive, tz) {
    const startIso = `${startDate}T00:00`;
    const endIso = `${addDays(endDateInclusive, 1)}T00:00`;
    const subjects = await targetDb.subjects.where("semester_id").equals(sid).toArray();
    const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));
    const exams = await targetDb.exams.where("semester_id").equals(sid).toArray();
    return exams
      .filter((e) => e.exam_at >= startIso && e.exam_at < endIso)
      .sort((a, b) => a.exam_at.localeCompare(b.exam_at))
      .map((e) => {
        const sub = e.subject_id != null ? subjMap.get(Number(e.subject_id)) : null;
        const startDt = parseIso(e.exam_at, tz);
        const dur = Math.trunc(Number(e.duration_min || 120));
        return {
          id: -Number(e.id),
          exam_id: Number(e.id),
          is_exam_record: true,
          semester_id: sid,
          source_layer: "exam",
          subject_id: e.subject_id ?? null,
          subject_name: sub?.name ?? null,
          subject_absences: sub ? Number(sub.absence_count || 0) : 0,
          title: `★ ${e.title}`,
          event_type: "exam",
          attendance_mode: "in_person",
          start_at: toIso(startDt, tz),
          end_at: toIso(addMinutes(startDt, dur, tz), tz),
          room: e.room || "",
          building: "",
          status: "active",
          attendance_status: "normal",
          is_demo: Boolean(e.is_demo),
          pinned: true,
          weight: e.weight ?? null,
          buffer_days: e.buffer_days ?? 3,
        };
      });
  }

  async function request(rawPath, opts = {}) {
    const method = String(opts.method || "GET").toUpperCase();
    const url = new URL(rawPath, "http://local.pwa");
    const pathname = url.pathname;
    const qp = url.searchParams;
    const body =
      opts.json !== undefined
        ? opts.json
        : typeof opts.body === "string"
          ? JSON.parse(opts.body)
          : opts.body;

    const sem = await getActiveSemester(targetDb);
    const sid = Number(sem.id);
    const settings = await getSettings(targetDb);
    const tz = settings.timezone;
    const today = nowDate(tz);

    // Health & Storage status
    if (pathname === "/health" && method === "GET") {
      return { status: "ok", timezone: tz, db_backend: "indexeddb", now: nowIso(tz) };
    }
    if (pathname === "/api/storage/status" && method === "GET") {
      return {
        estimate: await getStorageEstimate(),
        integrity: await checkDatabaseIntegrity(targetDb, { repair: false }),
      };
    }

    // Settings
    if (pathname === "/api/settings" && method === "GET") {
      return { settings, chat: await getChatProfile() };
    }
    if (pathname === "/api/settings" && method === "PUT") {
      return await runSafeWrite(async () => {
        try {
          const patch = body && typeof body === "object" ? { ...body } : {};
          delete patch.ai_enabled;
          delete patch.ai_model;
          const oldSettings = settings;
          const updated = await updateSettings(targetDb, patch);
          await recordSettingsChange(targetDb, oldSettings, patch, "ui");

          const changedModes = {};
          for (const [etype, keyName] of [
            ["CM", "cm_attendance_default"],
            ["TD", "td_attendance_default"],
            ["TP", "tp_attendance_default"],
          ]) {
            if (keyName in patch && updated[keyName] !== oldSettings[keyName]) {
              changedModes[etype] = String(updated[keyName]);
            }
          }
          if (Object.keys(changedModes).length) {
            await applyAttendanceDefaultsToSemester(targetDb, changedModes, sid);
          }
          await syncSundayProgramming(targetDb, nowDate(updated.timezone), sid);
          if ("pet_persona" in patch || "ui_lang" in patch) {
            await ensureDailyMotivationReminder(targetDb, null, sid);
            await ensureEveningTomorrowDigestReminder(targetDb, null, sid);
          }
          return { settings: updated };
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }

    // Semesters
    if (pathname === "/api/semesters" && method === "GET") {
      return { semesters: await listSemesters(targetDb), active: sem };
    }
    if (pathname === "/api/semesters" && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          const created = await createSemester(targetDb, body?.code, body?.title || "", body?.activate !== false);
          return { semester: created, semesters: await listSemesters(targetDb) };
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    let m;
    if ((m = /^\/api\/semesters\/(\d+)\/activate$/.exec(pathname)) && method === "POST") {
      try {
        const active = await switchSemester(targetDb, Number(m[1]));
        return { active, semesters: await listSemesters(targetDb) };
      } catch (err) {
        throw mapDomainError(err, true);
      }
    }
    if ((m = /^\/api\/semesters\/(\d+)\/complete$/.exec(pathname)) && method === "POST") {
      try {
        const completed = await completeSemester(targetDb, Number(m[1]), body?.final_grade ?? null);
        return { semester: completed, semesters: await listSemesters(targetDb) };
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if ((m = /^\/api\/semesters\/(\d+)\/reopen$/.exec(pathname)) && method === "POST") {
      try {
        const reopened = await reopenSemester(targetDb, Number(m[1]));
        return { semester: reopened, semesters: await listSemesters(targetDb) };
      } catch (err) {
        throw mapDomainError(err, true);
      }
    }

    // Today / Week / Month
    if (pathname === "/api/today" && method === "GET") {
      const d = qp.get("target_date") ? parseDate(qp.get("target_date"), tz) : today;
      const [, sunday] = weekBounds(d);
      const dayEvents = await listEventsRange(targetDb, d, d, sid);
      const examEvents = await examRowsAsEvents(sid, d, d, tz);
      const events = examEvents.length
        ? [...dayEvents, ...examEvents].sort((a, b) => a.start_at.localeCompare(b.start_at))
        : dayEvents;
      const regime = await getDayRegime(targetDb, d, sid);
      const checkin = await buildEveningCheckin(targetDb, d, { semesterId: sid });
      const sundayProg = await syncSundayProgramming(targetDb, sunday, sid);
      const exams = await computeExamPriorities(targetDb, d, sid);

      const uniClasses = events.filter(
        (e) => ["CM", "TD", "TP", "exam", "control"].includes(e.event_type) && e.status === "active"
      );
      const studyBlocks = events.filter(
        (e) => ["self_study", "review", "homework", "extra_course"].includes(e.event_type) && e.status === "active"
      );
      const allSemEvents = await targetDb.calendar_events.where("semester_id").equals(sid).toArray();
      const hasDemo = events.some((e) => e.is_demo) || allSemEvents.some((e) => Boolean(e.is_demo));

      const dayStartIso = `${d}T00:00`;
      const nextDayStartIso = `${addDays(d, 1)}T00:00`;
      const todayTaskIds = new Set((checkin.tasks || []).map((t) => Number(t.id)));
      const subjects = await targetDb.subjects.where("semester_id").equals(sid).toArray();
      const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));
      const evMap = new Map(allSemEvents.map((e) => [Number(e.id), e]));
      const allTasks = await targetDb.tasks.where("semester_id").equals(sid).toArray();

      const overdueTasks = allTasks
        .filter((t) => {
          if (todayTaskIds.has(Number(t.id))) return false;
          if (t.status === "done" || t.status === "cancelled") return false;
          if (Number(t.progress_pct || 0) >= 100 || Number(t.remaining_min || 0) <= 0) return false;
          const ce = t.scheduled_event_id != null ? evMap.get(Number(t.scheduled_event_id)) : null;
          return (
            (ce?.start_at && ce.start_at < dayStartIso) ||
            (t.due_at && t.due_at < dayStartIso) ||
            (t.scheduled_event_id == null && (!t.due_at || t.due_at < nextDayStartIso))
          );
        })
        .map((t) => {
          const sub = t.subject_id != null ? subjMap.get(Number(t.subject_id)) : null;
          const ce = t.scheduled_event_id != null ? evMap.get(Number(t.scheduled_event_id)) : null;
          const le = t.linked_event_id != null ? evMap.get(Number(t.linked_event_id)) : null;
          return {
            ...t,
            is_demo: Boolean(t.is_demo),
            remaining_min_manual: Boolean(t.remaining_min_manual),
            subject_name: sub?.name ?? null,
            subject_official: sub ? (sub.is_in_official_schedule ? 1 : 0) : null,
            scheduled_start_at: ce?.start_at ?? null,
            scheduled_end_at: ce?.end_at ?? null,
            linked_start_at: le?.start_at ?? null,
          };
        })
        .sort((a, b) => {
          const ka = a.scheduled_start_at || a.due_at || a.linked_start_at || "9999";
          const kb = b.scheduled_start_at || b.due_at || b.linked_start_at || "9999";
          if (ka !== kb) return ka.localeCompare(kb);
          const pd = Number(b.priority_score || 0) - Number(a.priority_score || 0);
          return pd !== 0 ? pd : Number(a.id) - Number(b.id);
        });

      return {
        date: d,
        semester: sem,
        semesters: await listSemesters(targetDb),
        has_demo_data: hasDemo,
        regime,
        uni_classes: uniClasses,
        study_blocks: studyBlocks,
        events,
        checkin,
        overdue_tasks: overdueTasks,
        sunday_programming: sundayProg,
        next_exam: exams.items[0] || null,
        ai_status: await getAiStatus(),
      };
    }

    if (pathname === "/api/week" && method === "GET") {
      const span = Math.max(1, Math.min(42, Math.trunc(Number(qp.get("days") || 7))));
      const startParam = qp.get("start_date");
      const targetParam = qp.get("target_date");
      let monday;
      let sunday;
      let rolling = false;
      if (startParam) {
        monday = parseDate(startParam, tz);
        sunday = addDays(monday, span - 1);
        rolling = true;
      } else {
        const d = targetParam ? parseDate(targetParam, tz) : today;
        [monday, sunday] = weekBounds(d);
        if (span !== 7) sunday = addDays(monday, span - 1);
      }
      let sunInWindow = sunday;
      for (let i = 0; i < span; i += 1) {
        const cand = addDays(monday, i);
        if (weekdayMon0(cand) === 6) {
          sunInWindow = cand;
          break;
        }
      }
      const sundayProg = await syncSundayProgramming(targetDb, sunInWindow, sid);
      const baseEvents = await listEventsRange(targetDb, monday, sunday, sid);
      const examEvents = await examRowsAsEvents(sid, monday, sunday, tz);
      const events = examEvents.length
        ? [...baseEvents, ...examEvents].sort((a, b) => a.start_at.localeCompare(b.start_at))
        : baseEvents;

      const days = [];
      for (let i = 0; i < span; i += 1) {
        const cur = addDays(monday, i);
        days.push({
          date: cur,
          weekday: weekdayMon0(cur),
          iso_week: isoWeekNumber(cur),
          regime: await getDayRegime(targetDb, cur, sid),
          events: events.filter((e) => parseIso(e.start_at, tz).dateStr === cur),
        });
      }
      const hasDemo = (await targetDb.calendar_events.where("semester_id").equals(sid).toArray()).some((e) =>
        Boolean(e.is_demo)
      );
      return {
        monday,
        sunday,
        iso_week: isoWeekNumber(monday),
        rolling,
        semester: sem,
        has_demo_data: hasDemo,
        sunday_programming: sundayProg,
        days,
        events,
        palette: settings.palette,
      };
    }

    if (pathname === "/api/month" && method === "GET") {
      const y = Number(qp.get("year") || today.slice(0, 4));
      const mo = Number(qp.get("month") || today.slice(5, 7));
      const lastDay = daysInMonth(y, mo);
      const startD = `${String(y).padStart(4, "0")}-${String(mo).padStart(2, "0")}-01`;
      const endD = `${String(y).padStart(4, "0")}-${String(mo).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      const events = (await listEventsRange(targetDb, startD, endD, sid)).filter(
        (e) => e.event_type !== "commute_to" && e.event_type !== "commute_home"
      );
      const subjects = await targetDb.subjects.where("semester_id").equals(sid).toArray();
      const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));
      const startIso = `${startD}T00:00`;
      const endIso = `${addDays(endD, 1)}T00:00`;
      const exams = (await targetDb.exams.where("semester_id").equals(sid).toArray())
        .filter((e) => e.exam_at >= startIso && e.exam_at < endIso)
        .sort((a, b) => a.exam_at.localeCompare(b.exam_at))
        .map((e) => ({
          ...e,
          subject_name: e.subject_id != null ? subjMap.get(Number(e.subject_id))?.name ?? null : null,
          is_demo: Boolean(e.is_demo),
        }));
      return { year: y, month: mo, start_date: startD, end_date: endD, events, exams, palette: settings.palette };
    }

    // Planners: auto-week & vacation
    if (pathname === "/api/plan/auto-week" && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          const targetDate = qp.get("target_date") || today;
          const focus = Array.isArray(body?.extra_focus) ? body.extra_focus : null;
          return await autoPlanWeek(targetDb, targetDate, { semesterId: sid, extraFocus: focus });
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    if (pathname === "/api/plan/vacation" && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          return await fillVacationDays(targetDb, body?.start_date, body?.end_date, {
            hoursPerDay: body?.hours_per_day ?? 6.0,
            restSunday: body?.rest_sunday !== false,
            blockMin: body?.block_min ?? 60,
            semesterId: sid,
          });
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }

    // Subjects
    if (pathname === "/api/subjects" && method === "GET") {
      const rows = (await targetDb.subjects.where("semester_id").equals(sid).toArray())
        .filter((s) => (s.ue_code || "") !== SCHEDULE_UE_CODE)
        .sort((a, b) => String(a.name).localeCompare(String(b.name)))
        .map((s) => ({
          ...s,
          weak_topics: Array.isArray(s.weak_topics) ? s.weak_topics : [],
          is_in_official_schedule: Boolean(s.is_in_official_schedule),
          is_programming: Boolean(s.is_programming),
        }));
      return { subjects: rows };
    }
    if (pathname === "/api/subjects" && method === "POST") {
      return await runSafeWrite(async () => {
        const name = String(body?.name || "").trim();
        if (!name) throw httpError(400, "Subject name is required.");
        const id = await targetDb.subjects.add({
          semester_id: sid,
          name,
          ue_code: String(body?.ue_code || "").trim(),
          coefficient: body?.coefficient ?? null,
          ects: body?.ects ?? null,
          is_in_official_schedule: body?.is_in_official_schedule !== false ? 1 : 0,
          is_programming: body?.is_programming ? 1 : 0,
          cm_attendance_default: "self_study",
          difficulty: Number(body?.difficulty || 3),
          weak_topics: [],
          absence_count: 0,
        });
        await syncSundayProgramming(targetDb, today, sid);
        return await targetDb.subjects.get(id);
      });
    }
    if ((m = /^\/api\/subjects\/(\d+)\/absences$/.exec(pathname)) && method === "POST") {
      const id = Number(m[1]);
      const row = await targetDb.subjects.get(id);
      if (!row) throw httpError(404, "Subject not found.");
      const newCnt =
        body?.count != null
          ? Math.max(0, Math.trunc(Number(body.count)))
          : Math.max(0, Math.trunc(Number(row.absence_count || 0)) + Math.trunc(Number(body?.delta || 0)));
      await targetDb.subjects.update(id, { absence_count: newCnt });
      const threshold = Number(settings.absence_critical_threshold || 2);
      return { subject_id: id, name: row.name, absence_count: newCnt, is_danger: newCnt >= threshold };
    }

    // Events
    if (pathname === "/api/events/conflicts" && method === "GET") {
      const conflicts = await findConflicts(
        targetDb,
        qp.get("start_at") || "",
        qp.get("end_at") || "",
        qp.get("exclude_event_id") ? Number(qp.get("exclude_event_id")) : null,
        sid
      );
      return { conflicts, has_conflict: conflicts.length > 0 };
    }
    if (pathname === "/api/events" && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          const payload = body && typeof body === "object" ? { ...body } : {};
          const shouldAutoPlan = payload.auto_plan !== false;
          delete payload.auto_plan;
          const ev = await createEvent(targetDb, payload, sid, true);
          let plan = null;
          if (shouldAutoPlan && (ev.event_type === "CM" || ev.event_type === "TD")) {
            plan = await autoPlanWeek(targetDb, ev.start_at, { semesterId: ev.semester_id });
          } else if (
            ["self_study", "review", "homework", "extra_course"].includes(ev.event_type) &&
            ev.source_layer !== "auto_sunday_prog"
          ) {
            await ensureTasksForDayStudyEvents(targetDb, parseIso(ev.start_at, tz).dateStr, ev.semester_id);
          }
          return { event: ev, auto_plan: plan };
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    if ((m = /^\/api\/events\/(\d+)\/move$/.exec(pathname)) && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          return await moveEvent(targetDb, Number(m[1]), body?.new_start_at, body?.new_end_at, {
            newRoom: body?.new_room ?? null,
            newBuilding: body?.new_building ?? null,
            force: Boolean(body?.force),
            recordHistory: true,
          });
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    if ((m = /^\/api\/events\/(\d+)\/cancel$/.exec(pathname)) && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          return await cancelEvent(targetDb, Number(m[1]), true);
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    if ((m = /^\/api\/events\/(\d+)$/.exec(pathname)) && method === "DELETE") {
      return await runSafeWrite(async () => {
        try {
          return await deleteEvent(targetDb, Number(m[1]), true);
        } catch (err) {
          throw mapDomainError(err, true);
        }
      });
    }
    if ((m = /^\/api\/events\/(\d+)\/absence$/.exec(pathname)) && method === "POST") {
      const id = Number(m[1]);
      const ev = await targetDb.calendar_events.get(id);
      if (!ev) throw httpError(404, "Event not found.");
      const curAbsent = (ev.attendance_status || "normal") === "absent";
      const targetAbsent = body?.absent == null ? !curAbsent : Boolean(body.absent);
      const newStatus = targetAbsent ? "absent" : "normal";
      if (targetAbsent !== curAbsent) {
        await targetDb.calendar_events.update(id, { attendance_status: newStatus, updated_at: nowIso(tz) });
        if (ev.subject_id != null) {
          const sub = await targetDb.subjects.get(Number(ev.subject_id));
          if (sub) {
            const nextAbs = Math.max(0, Math.trunc(Number(sub.absence_count || 0)) + (targetAbsent ? 1 : -1));
            await targetDb.subjects.update(Number(ev.subject_id), { absence_count: nextAbs });
          }
        }
      }
      let absences = 0;
      if (ev.subject_id != null) {
        const sub = await targetDb.subjects.get(Number(ev.subject_id));
        absences = sub ? Math.trunc(Number(sub.absence_count || 0)) : 0;
      }
      const threshold = Number(settings.absence_critical_threshold || 2);
      return {
        event_id: id,
        subject_id: ev.subject_id ?? null,
        attendance_status: newStatus,
        subject_absences: absences,
        is_danger: absences >= threshold,
      };
    }

    // Tasks
    if (pathname === "/api/tasks" && method === "GET") {
      const status = qp.get("status") || null;
      const subjectId = qp.get("subject_id") ? Number(qp.get("subject_id")) : null;
      return { tasks: await listTasks(targetDb, status, subjectId, sid), today_date: today };
    }
    if (pathname === "/api/tasks" && method === "POST") {
      return await runSafeWrite(async () => ({ task: await createTask(targetDb, body || {}, sid) }));
    }
    if ((m = /^\/api\/tasks\/(\d+)\/progress$/.exec(pathname)) && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          return await updateTaskProgress(targetDb, Number(m[1]), {
            progressInput: body?.progress_input ?? null,
            manualRemainingMin: body?.manual_remaining_min ?? null,
            status: body?.status ?? null,
            actualMin: body?.actual_min ?? null,
            idempotencyKey: body?.idempotency_key ?? null,
          });
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    if ((m = /^\/api\/tasks\/(\d+)\/status$/.exec(pathname)) && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          return await updateTaskStatus(targetDb, Number(m[1]), body?.status, {
            remainingMin: body?.remaining_min ?? null,
            actualMin: body?.actual_min ?? null,
            idempotencyKey: body?.idempotency_key ?? null,
          });
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }

    // Check-in & Sunday programming
    if ((m = /^\/api\/checkin\/([^/]+)\/confirm$/.exec(pathname)) && method === "POST") {
      return await runSafeWrite(async () =>
        confirmRescheduleProposal(targetDb, decodeURIComponent(m[1]), {
          selectedTaskIds: body?.selected_task_ids ?? null,
          allowExtendedSunday: Boolean(body?.allow_extended_sunday),
          idempotencyKey: body?.idempotency_key ?? null,
          semesterId: sid,
        })
      );
    }
    if ((m = /^\/api\/checkin\/([^/]+)\/sick-day$/.exec(pathname)) && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          return await activateSickDay(targetDb, decodeURIComponent(m[1]), {
            idempotencyKey: qp.get("idempotency_key") || body?.idempotency_key || null,
            semesterId: sid,
          });
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    if ((m = /^\/api\/checkin\/([^/]+)\/minimum-day$/.exec(pathname)) && method === "GET") {
      return await getMinimumViableDay(targetDb, decodeURIComponent(m[1]), sid);
    }
    if ((m = /^\/api\/checkin\/([^/]+)$/.exec(pathname)) && method === "GET") {
      return await buildEveningCheckin(targetDb, decodeURIComponent(m[1]), {
        allowExtendedSunday: qp.get("allow_extended_sunday") === "true" || qp.get("allow_extended_sunday") === "1",
        semesterId: sid,
      });
    }
    if ((m = /^\/api\/sunday-programming\/([^/]+)(?:\/sync)?$/.exec(pathname))) {
      return await syncSundayProgramming(targetDb, decodeURIComponent(m[1]), sid);
    }

    // Grades
    if (pathname === "/api/grades" && method === "GET") return await getGradesProgress(targetDb, sid);
    if (pathname === "/api/grades" && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          return await createGrade(targetDb, body || {}, sid);
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    if ((m = /^\/api\/grades\/(\d+)$/.exec(pathname)) && method === "PUT") {
      return await runSafeWrite(async () => {
        try {
          return await updateGrade(targetDb, Number(m[1]), body || {});
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    if ((m = /^\/api\/grades\/(\d+)$/.exec(pathname)) && method === "DELETE") {
      return await runSafeWrite(async () => {
        try {
          return await deleteGrade(targetDb, Number(m[1]));
        } catch (err) {
          throw mapDomainError(err, true);
        }
      });
    }

    // Exams
    if (pathname === "/api/exams/priorities" && method === "GET") {
      return await computeExamPriorities(targetDb, qp.get("ref_date") || null, sid);
    }
    if (pathname === "/api/exams" && method === "GET") {
      const subjects = await targetDb.subjects.where("semester_id").equals(sid).toArray();
      const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));
      const exams = (await targetDb.exams.where("semester_id").equals(sid).toArray())
        .sort((a, b) => a.exam_at.localeCompare(b.exam_at))
        .map((e) => {
          const sub = e.subject_id != null ? subjMap.get(Number(e.subject_id)) : null;
          return { ...e, subject_name: sub?.name ?? null, ue_code: sub?.ue_code ?? "", is_demo: Boolean(e.is_demo) };
        });
      return { exams };
    }
    if (pathname === "/api/exams" && method === "POST") {
      return await runSafeWrite(async () => {
        const examAt = toIso(parseIso(body?.exam_at, tz), tz);
        const title = String(body?.title || "").trim();
        const id = await targetDb.exams.add({
          semester_id: sid,
          subject_id: body?.subject_id ?? null,
          title,
          exam_at: examAt,
          duration_min: Math.trunc(Number(body?.duration_min || 120)),
          room: String(body?.room || ""),
          weight: body?.weight ?? null,
          buffer_days: Math.trunc(Number(body?.buffer_days ?? 3)),
          is_demo: false,
        });
        const ex = await targetDb.exams.get(id);
        await recordChange(
          targetDb,
          "create_exam",
          `Экзамен: ${ex.title} (${String(ex.exam_at).slice(0, 10)})`,
          { semester_id: sid, created_exam_ids: [Number(ex.id)], dates: [String(ex.exam_at).slice(0, 10)] },
          { exam: ex }
        );
        return ex;
      });
    }
    if ((m = /^\/api\/exams\/(\d+)$/.exec(pathname)) && method === "DELETE") {
      return await runSafeWrite(async () => {
        const id = Number(m[1]);
        const oldEx = await targetDb.exams.get(id);
        await targetDb.exams.delete(id);
        if (oldEx) {
          await recordChange(
            targetDb,
            "delete_exam",
            `Удаление экзамена: ${oldEx.title} (${String(oldEx.exam_at).slice(0, 10)})`,
            {
              semester_id: Number(oldEx.semester_id || sid),
              deleted_exams: [oldEx],
              dates: [String(oldEx.exam_at).slice(0, 10)],
            },
            { deleted_exam_id: id }
          );
        }
        return { deleted: true, id };
      });
    }

    // Materials & Local PDF Vault (Stage 4: Web Worker extraction + SHA-256 dedup)
    if (pathname === "/api/materials" && method === "GET") {
      const subjects = await targetDb.subjects.where("semester_id").equals(sid).toArray();
      const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));
      const filterSubj = qp.get("subject_id") ? Number(qp.get("subject_id")) : null;
      const rows = (await targetDb.materials.where("semester_id").equals(sid).toArray())
        .filter((mat) => filterSubj == null || Number(mat.subject_id) === filterSubj)
        .sort((a, b) => Number(b.id) - Number(a.id))
        .map((mat) => ({
          ...mat,
          subject_name: mat.subject_id != null ? subjMap.get(Number(mat.subject_id))?.name ?? null : null,
          is_demo: Boolean(mat.is_demo),
        }));
      return { materials: rows };
    }
    if (pathname === "/api/materials" && method === "POST") {
      return await runSafeWrite(async () => {
        const id = await targetDb.materials.add({
          semester_id: sid,
          subject_id: body?.subject_id ?? null,
          kind: String(body?.kind || "TD"),
          title: String(body?.title || "").trim(),
          url_or_ref: String(body?.url_or_ref || ""),
          notes: String(body?.notes || ""),
          done_exercises: Math.trunc(Number(body?.done_exercises || 0)),
          total_exercises: Math.trunc(Number(body?.total_exercises || 0)),
          is_demo: false,
          created_at: nowIso(tz),
        });
        return await targetDb.materials.get(id);
      });
    }
    if ((m = /^\/api\/materials\/(\d+)$/.exec(pathname)) && method === "DELETE") {
      const id = Number(m[1]);
      await targetDb.materials.delete(id);
      return { deleted: true, id };
    }
    if (pathname === "/api/materials/folders" && method === "GET") {
      return { folders: await syncSubjectFoldersFromSchedule(targetDb, sid) };
    }
    if (pathname === "/api/materials/files" && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          if (typeof FormData !== "undefined" && body instanceof FormData) {
            const file = body.get("file");
            if (!file) throw httpError(400, "No PDF file provided.");
            const rawBytes = await readBlobBytes(file);
            return await uploadMaterialFile(targetDb, {
              subjectId: Number(body.get("subject_id")),
              filename: file.name || "material.pdf",
              rawBytes,
              mimeType: file.type || "application/pdf",
              kind: body.get("kind") || null,
              title: body.get("title") || null,
              semesterId: sid,
            });
          }
          throw httpError(400, "Expected multipart FormData with PDF file.");
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    if ((m = /^\/api\/materials\/files\/(\d+)\/link$/.exec(pathname)) && method === "POST") {
      return { file_id: Number(m[1]), view_url: "", download_url: "" };
    }
    if ((m = /^\/api\/materials\/files\/(\d+)$/.exec(pathname)) && method === "DELETE") {
      try {
        return await deleteMaterialFile(targetDb, Number(m[1]));
      } catch (err) {
        throw mapDomainError(err, true);
      }
    }
    if (pathname === "/api/documents/upload" && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          if (typeof FormData !== "undefined" && body instanceof FormData) {
            const file = body.get("file");
            if (!file) throw httpError(400, "No file provided.");
            const rawBytes = await readBlobBytes(file);
            return await ingestPdfDocument(targetDb, {
              filename: file.name || "document.pdf",
              rawBytes,
              source: "webapp",
              semesterId: sid,
            });
          }
          throw httpError(400, "Expected multipart FormData.");
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }

    // Shareable group schedule export / multi-format import (JSON / ICS / CSV / PDF) + .ics calendar export
    if (pathname === "/api/schedule/export-ics" && method === "GET") {
      try {
        return await exportCalendarToIcs(targetDb, {
          semesterId: sid,
          includeClasses: qp.get("classes") !== "false",
          includeStudyBlocks: qp.get("study") !== "false",
          includeExams: qp.get("exams") !== "false",
          includeDeadlines: qp.get("deadlines") !== "false",
        });
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if (pathname === "/api/notifications/capabilities" && method === "GET") {
      return { platforms: PLATFORM_NOTIFICATION_MATRIX };
    }
    if (pathname === "/api/schedule/export" && method === "GET") {
      return await exportShareableSchedule(targetDb, {
        semesterId: sid,
        groupLabel: qp.get("group") || "",
        includeExams: qp.get("include_exams") !== "false",
      });
    }
    if (pathname === "/api/schedule/import/preview" && method === "POST") {
      try {
        const input = await readScheduleInputFromPayload(body);
        const parsed = await parseScheduleFile({ ...input, timeZone: tz });
        return await previewScheduleImport(targetDb, parsed, { semesterId: sid });
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if (pathname === "/api/schedule/import/apply" && method === "POST") {
      try {
        if (!body || !body.preview) throw httpError(400, "Missing import preview.");
        return await applyScheduleImport(targetDb, body.preview, {
          selectedKeys: Array.isArray(body.selected_keys) ? body.selected_keys : null,
          semesterId: sid,
        });
      } catch (err) {
        throw mapDomainError(err);
      }
    }

    // History & Undo
    if (pathname === "/api/history" && method === "GET") {
      return { history: await listHistory(targetDb, Number(qp.get("limit") || 30)) };
    }
    if (pathname === "/api/history/clear" && method === "POST") {
      return await clearHistory(targetDb);
    }
    if ((m = /^\/api\/history\/([^/]+)\/undo$/.exec(pathname)) && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          return await undoChange(targetDb, decodeURIComponent(m[1]));
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }

    // Proposals / AI BYOK / Consent / Motivation / Digest
    if (pathname === "/api/proposals" && method === "GET") {
      const rawStatus = qp.get("status");
      const status = rawStatus === null ? "pending" : rawStatus || null;
      return { proposals: await listProposals(targetDb, sid, status) };
    }
    if ((m = /^\/api\/proposals\/(\d+)\/apply$/.exec(pathname)) && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          return await applyProposal(targetDb, Number(m[1]));
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    if ((m = /^\/api\/proposals\/(\d+)\/reject$/.exec(pathname)) && method === "POST") {
      return await runSafeWrite(async () => {
        try {
          return await rejectProposal(targetDb, Number(m[1]));
        } catch (err) {
          throw mapDomainError(err);
        }
      });
    }
    if (pathname === "/api/ai/status" && method === "GET") {
      return {
        status: await getAiStatus(),
        recent_usage: await targetDb.ai_usage_log.orderBy("id").reverse().limit(15).toArray(),
        consent: await getAiConsent(targetDb),
      };
    }
    if (pathname === "/api/ai/consent" && method === "GET") {
      return await getAiConsent(targetDb);
    }
    if (pathname === "/api/ai/consent" && method === "POST") {
      try {
        if (body?.revoke) {
          return { consent: await revokeAiConsent(targetDb), revoked: true };
        }
        const consent = await recordAiConsent(targetDb, {
          providerKey: String(body?.provider_key || ""),
          host: String(body?.host || ""),
        });
        return { consent, accepted: true };
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if (pathname === "/api/chat-profile" && method === "GET") {
      return await getChatProfile();
    }
    if (pathname === "/api/chat-profile" && method === "POST") {
      try {
        const action = String(body?.action || "").toLowerCase();
        if (action === "delete" || action === "reset_vault") {
          await vault.deleteKey();
          return await getChatProfile();
        }
        if (action === "lock") {
          vault.lock();
          return await getChatProfile();
        }
        if (action === "unlock") {
          await vault.unlockEncrypted(String(body?.password || ""));
          return await getChatProfile();
        }
        if (action === "toggle_enabled") {
          await vault.setAiUserEnabled(Boolean(body?.enabled));
          return await getChatProfile();
        }
        if (action === "toggle_history") {
          await targetDb.app_meta.put({
            key: CHAT_HISTORY_META_KEY,
            value: Boolean(body?.enabled),
            updated_at: nowIso(tz),
          });
          return await getChatProfile();
        }
        if (action === "check") {
          const active = vault.getActiveSecret();
          const rawKey = String(body?.key || "").trim() || active?.apiKey || "";
          if (!rawKey) throw httpError(400, "Enter your API key first.");
          const { provider: resolvedProv, baseUrl: resolvedBase } = detectProviderFromKey(
            rawKey,
            body?.provider || active?.provider || "auto",
            body?.base_url || active?.baseUrl || ""
          );
          const adapter = getAIProvider(resolvedProv, { baseUrl: resolvedBase, fetchImpl });
          const models = await adapter.discoverModels(rawKey, { signal: opts.signal || null });
          const modelNames = Object.keys(models);
          const curModel = modelNames.includes(body?.model) ? body.model : modelNames[0] || "";
          const lvls = (curModel && models[curModel]) || ["OFF", "LOW", "MEDIUM", "HIGH"];
          const curLevel = lvls.includes(String(body?.level || "").toUpperCase())
            ? String(body.level).toUpperCase()
            : lvls[0];
          const curStatus = await getChatProfile();
          return {
            ...curStatus,
            provider: adapter.id,
            provider_label: adapter.label,
            base_url: resolvedBase,
            models,
            model: curModel,
            level: curLevel,
            checked: true,
          };
        }
        if (action === "save") {
          const active = vault.getActiveSecret();
          const rawKey = String(body?.key || "").trim() || active?.apiKey || "";
          const storageMode = body?.storage_mode === "encrypted" ? "encrypted" : "session";
          const idleMin = body?.idle_lock_min;
          if (!rawKey) {
            if (body?.model || body?.level || idleMin !== undefined) {
              await vault.updatePreferences({
                model: body?.model || undefined,
                level: body?.level || undefined,
                idleLockMin: idleMin,
              });
              if (body?.level) await updateSettings(targetDb, { ai_thinking_level: String(body.level).toUpperCase() });
              return await getChatProfile();
            }
            throw httpError(400, "Enter your API key before saving.");
          }
          const { provider: resolvedProv, baseUrl: resolvedBase } = detectProviderFromKey(
            rawKey,
            body?.provider || active?.provider || "auto",
            body?.base_url || active?.baseUrl || ""
          );
          const adapter = getAIProvider(resolvedProv, { baseUrl: resolvedBase, fetchImpl });
          let modelsMap =
            body?.models && typeof body.models === "object" && Object.keys(body.models).length
              ? body.models
              : active && active.provider === adapter.id && Object.keys(active.models || {}).length
                ? active.models
                : getFallbackModelsForProvider(adapter.id);
          const modelNames = Object.keys(modelsMap);
          const reqModel = String(body?.model || "").trim();
          const finalModel = reqModel || modelNames[0] || "";
          if (reqModel && !modelsMap[reqModel]) {
            modelsMap = { [reqModel]: ["OFF", "LOW", "MEDIUM", "HIGH"], ...modelsMap };
          }
          const lvls = modelsMap[finalModel] || ["OFF", "LOW", "MEDIUM", "HIGH"];
          const reqLevel = String(body?.level || settings.ai_thinking_level || "LOW").toUpperCase();
          const finalLevel = lvls.includes(reqLevel) ? reqLevel : lvls[0];

          if (storageMode === "encrypted") {
            await vault.saveEncryptedProfile({
              apiKey: rawKey,
              provider: adapter.id,
              providerLabel: adapter.label,
              baseUrl: resolvedBase,
              model: finalModel,
              level: finalLevel,
              models: modelsMap,
              password: String(body?.password || ""),
              idleLockMin: idleMin,
            });
          } else {
            await vault.saveSessionProfile({
              apiKey: rawKey,
              provider: adapter.id,
              providerLabel: adapter.label,
              baseUrl: resolvedBase,
              model: finalModel,
              level: finalLevel,
              models: modelsMap,
              idleLockMin: idleMin,
            });
          }
          await updateSettings(targetDb, { ai_thinking_level: finalLevel });
          return await getChatProfile();
        }
        return await getChatProfile();
      } catch (err) {
        const active = vault.getActiveSecret();
        throw mapDomainError(new Error(redactSecrets(err?.message || err, active?.apiKey || "")));
      }
    }
    if (pathname === "/api/ai/chat" && method === "POST") {
      try {
        return await runAiChat(targetDb, vault, {
          message: body?.message || "",
          history: Array.isArray(body?.history) ? body.history : [],
          persona: body?.persona || "",
          attachedMaterials: body?.attached_materials || null,
          semesterId: sid,
          fetchImpl,
          signal: opts.signal || null,
        });
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if (pathname === "/api/ai/chat/upload" && method === "POST") {
      try {
        if (typeof FormData === "undefined" || !(body instanceof FormData)) {
          throw httpError(400, "Expected multipart FormData.");
        }
        const file = body.get("file");
        const fileBytes = file ? await readBlobBytes(file) : null;
        let history = [];
        try {
          history = JSON.parse(String(body.get("history_json") || "[]"));
        } catch {
          history = [];
        }
        let attachedMaterials = null;
        try {
          const rawM = body.get("attached_materials_json");
          if (rawM) attachedMaterials = JSON.parse(String(rawM));
        } catch {
          attachedMaterials = null;
        }
        return await runAiChat(targetDb, vault, {
          message: String(body.get("message") || ""),
          history,
          persona: String(body.get("persona") || ""),
          attachedMaterials,
          fileBytes,
          mimeType: file?.type || "application/octet-stream",
          filename: file?.name || "attachment",
          semesterId: sid,
          fetchImpl,
          signal: opts.signal || null,
        });
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if (pathname === "/api/ai/parse-text" && method === "POST") {
      try {
        return await parseScheduleInput(targetDb, vault, {
          text: body?.text || "",
          sourceType: body?.source_type || "text",
          semesterId: sid,
          fetchImpl,
          signal: opts.signal || null,
        });
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if (pathname === "/api/ai/parse-file" && method === "POST") {
      try {
        if (typeof FormData === "undefined" || !(body instanceof FormData)) {
          throw httpError(400, "Expected multipart FormData.");
        }
        const file = body.get("file");
        if (!file) throw httpError(400, "No file provided.");
        const fileBytes = await readBlobBytes(file);
        return await parseScheduleInput(targetDb, vault, {
          text: String(body.get("note") || ""),
          fileBytes,
          mimeType: file.type || "application/octet-stream",
          filename: file.name || "attachment",
          sourceType: "upload",
          semesterId: sid,
          fetchImpl,
          signal: opts.signal || null,
        });
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if (pathname === "/api/ai/transcribe" && method === "POST") {
      try {
        if (typeof FormData === "undefined" || !(body instanceof FormData)) {
          throw httpError(400, "Expected multipart FormData.");
        }
        const file = body.get("file");
        if (!file) throw httpError(400, "No audio file provided.");
        const fileBytes = await readBlobBytes(file);
        return await transcribeAudioInput(targetDb, vault, {
          fileBytes,
          mimeType: file.type || "audio/webm",
          langHint: String(body.get("lang") || settings.ui_lang || "ru"),
          fetchImpl,
          signal: opts.signal || null,
        });
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if ((m = /^\/api\/digest\/([^/]+)$/.exec(pathname)) && method === "GET") {
      return await buildTomorrowDigest(targetDb, decodeURIComponent(m[1]), sid);
    }
    if ((m = /^\/api\/motivation\/([^/]+)$/.exec(pathname)) && method === "GET") {
      return getDailyQuote(decodeURIComponent(m[1]), settings.ui_lang, Number(qp.get("offset") || 0), settings.pet_persona);
    }

    // Demo
    if (pathname === "/api/demo/seed" && method === "POST") {
      return await runSafeWrite(async () => {
        const res = await seedDemoWeek(targetDb, body?.reference_monday || null, sid);
        if (body?.include_grades !== false) {
          const gr = await seedDemoGrades(targetDb, body?.reference_monday || null, sid);
          return { ...res, grades_created: gr.grades_created };
        }
        return res;
      });
    }
    if (pathname === "/api/demo/clear" && method === "POST") {
      return await clearDemoData(targetDb, sid);
    }

    // Backup export / preview / restore / reminder / wipe (NEVER includes vault_keys or API keys)
    if (pathname === "/api/backup/reminder" && method === "GET") {
      return await getBackupReminderStatus(targetDb);
    }
    if (pathname === "/api/backup/export" && (method === "GET" || method === "POST")) {
      try {
        return await exportBackupData(targetDb, {
          password: method === "POST" ? body?.password ?? null : null,
        });
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if (pathname === "/api/backup/preview" && method === "POST") {
      try {
        const raw = body && typeof body === "object" && "backup" in body ? body.backup : body;
        const password = body && typeof body === "object" && "password" in body ? body.password : null;
        return await validateAndPreviewBackup(raw, { password });
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if (pathname === "/api/backup/restore" && method === "POST") {
      try {
        const raw = body && typeof body === "object" && "backup" in body ? body.backup : body;
        const password = body && typeof body === "object" && "password" in body ? body.password : null;
        return await restoreBackupData(targetDb, raw, { password });
      } catch (err) {
        throw mapDomainError(err);
      }
    }
    if (pathname === "/api/backup/wipe" && method === "POST") {
      await vault.deleteKey();
      const stores = BACKUP_TABLES.map((t) => targetDb[t]).concat([targetDb.idempotency_keys]);
      await targetDb.transaction("rw", stores, async () => {
        for (const tbl of BACKUP_TABLES) await targetDb[tbl].clear();
        await targetDb.idempotency_keys.clear();
      });
      await initDatabase(targetDb, { defaultLang: settings.ui_lang || "en", requestPersist: false });
      return { wiped: true };
    }

    throw httpError(404, `Endpoint not yet implemented locally: ${method} ${pathname}`);
  }

  async function fetchMaterialBlob(fileId) {
    const res = await getMaterialFileBlob(targetDb, fileId);
    if (!res) throw httpError(404, "Material file not found.");
    return res.blob;
  }

  return { request, fetchMaterialBlob, db: targetDb, keyVault: vault };
}

export const localApi = createLocalApi(defaultDb);
