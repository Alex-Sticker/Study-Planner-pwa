/**
 * IndexedDB storage layer powered by Dexie.js.
 * Mirrors the 16 tables of reference/app/db.py plus isolated PWA metadata stores
 * (vault_keys and app_meta — never included in user JSON backups).
 */
import Dexie from "dexie";

export const DB_NAME = "StudyPlannerPWA";
export const DB_VERSION = 1;

export const DEFAULT_PALETTE = {
  university: "#5c8bb8",
  tp: "#3a9aa8",
  self_study: "#8a7aa8",
  review: "#4a9b7f",
  homework: "#c67d3b",
  exam: "#c23648",
  extra_course: "#c9a25e",
  cancelled: "#646d7a",
  commute: "#7d8a9c",
};

export const BACKUP_TABLES = [
  "semesters",
  "settings",
  "subjects",
  "calendar_events",
  "tasks",
  "exams",
  "grades",
  "materials",
  "material_files",
  "reminders",
  "change_history",
  "documents",
  "pending_proposals",
  "ai_usage_log",
  "checkin_sessions",
];

export function nowLocalIso(timeZone = "Europe/Paris") {
  const now = new Date();
  try {
    const parts = new Intl.DateTimeFormat("sv-SE", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    const hh = map.hour === "24" ? "00" : map.hour;
    return `${map.year}-${map.month}-${map.day}T${hh}:${map.minute}`;
  } catch {
    return now.toISOString().slice(0, 16);
  }
}

export function createDatabase(name = DB_NAME) {
  const db = new Dexie(name);
  db.version(DB_VERSION).stores({
    semesters: "++id, &code, status",
    settings: "id",
    subjects: "++id, semester_id, [semester_id+name], ue_code",
    calendar_events: "++id, semester_id, [semester_id+start_at], status, event_type, source_layer, external_uid",
    tasks: "++id, semester_id, [semester_id+status], due_at, scheduled_event_id, linked_event_id, reserve_event_id",
    exams: "++id, semester_id, exam_at, subject_id",
    grades: "++id, semester_id, [semester_id+graded_at], subject_id",
    materials: "++id, semester_id, subject_id",
    material_files: "++id, semester_id, [semester_id+subject_id], sha256",
    reminders: "++id, [status+fire_at], &dedup_key, event_id, task_id",
    change_history: "++id, change_group_id, undone",
    idempotency_keys: "key, scope",
    documents: "++id, semester_id, &sha256",
    pending_proposals: "++id, semester_id, status",
    ai_usage_log: "++id, created_at",
    checkin_sessions: "++id, &checkin_date",
    // Isolated stores — NEVER exported in user backups
    vault_keys: "id",
    app_meta: "key",
  });
  return db;
}

export const db = createDatabase();

export function defaultSettingsRow(activeSemesterId = 1, uiLang = "en", updatedAt = nowLocalIso()) {
  return {
    id: 1,
    timezone: "Europe/Paris",
    ui_lang: uiLang,
    normal_sleep_start: "00:00",
    normal_wake_time: "08:00",
    early_sleep_start: "23:15",
    early_wake_time: "07:15",
    commute_to_min: 40,
    commute_home_min: 30,
    weekday_study_limit_min: 240,
    saturday_study_limit_min: 360,
    sunday_soft_reserve_min: 120,
    sunday_exam_max_min: 480,
    sunday_programming_enabled: true,
    sunday_programming_min: 120,
    sunday_programming_start: "14:00",
    sunday_programming_default_lang: "SystemVerilog",
    sunday_programming_load_threshold_min: 240,
    absence_critical_threshold: 2,
    cm_attendance_default: "self_study",
    td_attendance_default: "in_person",
    tp_attendance_default: "in_person",
    evening_checkin_normal: "23:00",
    evening_checkin_early: "22:30",
    evening_digest_time: "18:00",
    student_groups: "",
    default_block_min: 50,
    default_break_min: 15,
    post_commute_rest_min: 60,
    quiet_start: "23:30",
    quiet_end: "08:00",
    early_quiet_start: "23:15",
    early_quiet_end: "07:15",
    morning_summary_time: "07:20",
    leave_home_lead_min: 10,
    study_start_lead_min: 5,
    palette: { ...DEFAULT_PALETTE },
    ai_enabled: false,
    ai_model: "",
    ai_thinking_level: "LOW",
    ai_monthly_budget_usd: 10.0,
    ai_spent_usd: 0.0,
    ai_daily_request_cap: 100,
    ai_requests_today: 0,
    ai_requests_date: "",
    theme: "auto",
    pet_persona: "vader",
    active_semester_id: activeSemesterId,
    updated_at: updatedAt,
  };
}

export async function requestPersistentStorage() {
  try {
    if (typeof navigator !== "undefined" && navigator.storage && typeof navigator.storage.persist === "function") {
      const already = typeof navigator.storage.persisted === "function" ? await navigator.storage.persisted() : false;
      if (already) return { supported: true, persisted: true };
      const granted = await navigator.storage.persist();
      return { supported: true, persisted: Boolean(granted) };
    }
  } catch {
    // Non-fatal
  }
  return { supported: false, persisted: false };
}

export async function initDatabase(targetDb = db, options = {}) {
  const defaultLang = options.defaultLang || "en";
  await targetDb.open();
  await targetDb.transaction("rw", targetDb.semesters, targetDb.settings, targetDb.app_meta, async () => {
    const nowS = nowLocalIso();
    let sem = await targetDb.semesters.orderBy("id").first();
    if (!sem) {
      const id = await targetDb.semesters.add({
        code: "S4",
        title: "L2 Physique-Chimie · S4",
        status: "active",
        final_grade: null,
        completed_at: null,
        created_at: nowS,
      });
      sem = await targetDb.semesters.get(id);
    }
    const existingSettings = await targetDb.settings.get(1);
    if (!existingSettings) {
      await targetDb.settings.put(defaultSettingsRow(sem.id, defaultLang, nowS));
    }
    const meta = await targetDb.app_meta.get("schema_version");
    if (!meta) {
      await targetDb.app_meta.put({ key: "schema_version", value: DB_VERSION, updated_at: nowS });
    }
  });
  if (options.requestPersist !== false) {
    requestPersistentStorage().catch(() => {});
  }
  return targetDb;
}
