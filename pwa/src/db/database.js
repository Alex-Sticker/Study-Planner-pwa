/**
 * IndexedDB storage layer powered by Dexie.js.
 * Mirrors the 16 tables of reference/app/db.py plus isolated PWA metadata stores
 * (vault_keys and app_meta — never included in user JSON backups).
 *
 * Schema v1: initial Stage 2 release.
 * Schema v2: idempotent upgrades matching reference/app/db.py init_db migrations
 *   (legacy rainbow palette -> DEFAULT_PALETTE, missing tp color, missing default fields).
 */
import Dexie from "dexie";
import { nowIso, setActiveTimeZone } from "../domain/timeUtils.js";

export const DB_NAME = "StudyPlannerPWA";
export const DB_VERSION = 2;

export const VALID_THINKING_LEVELS = ["OFF", "MINIMAL", "LOW", "MEDIUM", "HIGH", "XHIGH"];
export const VALID_PERSONAS = ["vader", "chewie", "eiffel_bot", "eiffel", "mando", "boba", "knight", "plague"];

export const LEGACY_RAINBOW_PALETTE = {
  university: "#3b82f6",
  self_study: "#8b5cf6",
  review: "#22c55e",
  homework: "#f97316",
  exam: "#ef4444",
  extra_course: "#eab308",
  cancelled: "#64748b",
  commute: "#94a3b8",
};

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

const V1_STORES = {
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
};

export function nowLocalIso(timeZone = "Europe/Paris") {
  return nowIso(timeZone).slice(0, 16);
}

function palettesEqual(a, b) {
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => String(a[k]) === String(b[k]));
}

export function normalizeHhmm(val, fallback = "14:00", fieldName = "time") {
  const s = String(val ?? "").trim();
  const parts = s.split(":");
  if (parts.length !== 2 || !/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) {
    throw new Error(`Invalid ${fieldName} time: ${val}`);
  }
  const hh = Number(parts[0]);
  const mm = Number(parts[1]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    throw new Error(`Invalid ${fieldName} time: ${val}`);
  }
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function normalizeAttendanceMode(val, fallback = "in_person") {
  const norm = String(val ?? "").trim().toLowerCase();
  if (norm === "in_person" || norm === "self_study") return norm;
  return fallback;
}

export function normalizeUiLang(val) {
  const norm = String(val ?? "").trim().toLowerCase();
  if (norm === "uk" || norm === "ua") return "uk";
  if (norm === "fr") return "fr";
  if (norm === "en") return "en";
  return "ru";
}

async function runV2Upgrade(tx) {
  const nowS = nowIso();
  const settingsTbl = tx.table("settings");
  const s = await settingsTbl.get(1);
  if (s) {
    let pal = s.palette && typeof s.palette === "object" ? { ...s.palette } : {};
    if (palettesEqual(pal, LEGACY_RAINBOW_PALETTE) || Object.keys(pal).length === 0) {
      pal = { ...DEFAULT_PALETTE };
    } else if (!pal.tp) {
      pal.tp = "#3a9aa8";
    }
    const patch = {
      palette: pal,
      evening_digest_time: s.evening_digest_time || "18:00",
      student_groups: s.student_groups ?? "",
      pet_persona: s.pet_persona || "vader",
      absence_critical_threshold: s.absence_critical_threshold ?? 2,
      cm_attendance_default: normalizeAttendanceMode(s.cm_attendance_default, "self_study"),
      td_attendance_default: normalizeAttendanceMode(s.td_attendance_default, "in_person"),
      tp_attendance_default: normalizeAttendanceMode(s.tp_attendance_default, "in_person"),
      sunday_programming_start: s.sunday_programming_start || "14:00",
      updated_at: nowS,
    };
    await settingsTbl.update(1, patch);
  }

  await tx.table("tasks").toCollection().modify((t) => {
    if (t.auto_plan_pending === undefined) t.auto_plan_pending = 0;
  });
  await tx.table("subjects").toCollection().modify((sub) => {
    if (sub.absence_count === undefined || sub.absence_count === null) sub.absence_count = 0;
  });
  await tx.table("calendar_events").toCollection().modify((ev) => {
    if (!ev.attendance_status) ev.attendance_status = "normal";
  });
  await tx.table("app_meta").put({ key: "schema_version", value: 2, updated_at: nowS });
}

export function createDatabase(name = DB_NAME) {
  const db = new Dexie(name);
  db.version(1).stores(V1_STORES);
  db.version(2).stores(V1_STORES).upgrade(runV2Upgrade);
  return db;
}

export const db = createDatabase();

export function defaultSettingsRow(activeSemesterId = 1, uiLang = "en", updatedAt = nowIso()) {
  return {
    id: 1,
    timezone: "Europe/Paris",
    ui_lang: normalizeUiLang(uiLang),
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
    const nowS = nowIso();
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
    } else {
      let pal = existingSettings.palette && typeof existingSettings.palette === "object" ? { ...existingSettings.palette } : {};
      let changed = false;
      if (palettesEqual(pal, LEGACY_RAINBOW_PALETTE) || Object.keys(pal).length === 0) {
        pal = { ...DEFAULT_PALETTE };
        changed = true;
      } else if (!pal.tp) {
        pal.tp = "#3a9aa8";
        changed = true;
      }
      if (changed) {
        await targetDb.settings.update(1, { palette: pal, updated_at: nowS });
      }
      if (existingSettings.timezone) setActiveTimeZone(existingSettings.timezone);
    }
    const meta = await targetDb.app_meta.get("schema_version");
    if (!meta || Number(meta.value) < DB_VERSION) {
      await targetDb.app_meta.put({ key: "schema_version", value: DB_VERSION, updated_at: nowS });
    }
  });
  if (options.requestPersist !== false) {
    requestPersistentStorage().catch(() => {});
  }
  return targetDb;
}

export async function getSettings(targetDb = db) {
  let row = await targetDb.settings.get(1);
  if (!row) {
    await initDatabase(targetDb, { requestPersist: false });
    row = await targetDb.settings.get(1);
  }
  const data = { ...row };
  data.palette = data.palette && typeof data.palette === "object" ? { ...data.palette } : { ...DEFAULT_PALETTE };
  // Strict BYOK: never silently enable AI without an active session key (Stage 5).
  data.ai_enabled = false;
  const lvl = String(data.ai_thinking_level || "").toUpperCase();
  data.ai_thinking_level = VALID_THINKING_LEVELS.includes(lvl) ? lvl : "LOW";
  data.sunday_programming_enabled = Boolean(data.sunday_programming_enabled ?? true);
  const thr = Number(data.absence_critical_threshold ?? 2);
  data.absence_critical_threshold = Number.isFinite(thr) ? Math.max(1, Math.min(20, Math.trunc(thr))) : 2;
  data.cm_attendance_default = normalizeAttendanceMode(data.cm_attendance_default, "self_study");
  data.td_attendance_default = normalizeAttendanceMode(data.td_attendance_default, "in_person");
  data.tp_attendance_default = normalizeAttendanceMode(data.tp_attendance_default, "in_person");
  try {
    data.sunday_programming_start = normalizeHhmm(data.sunday_programming_start || "14:00", "14:00", "sunday_programming_start");
  } catch {
    data.sunday_programming_start = "14:00";
  }
  data.ui_lang = normalizeUiLang(data.ui_lang);
  return data;
}

const ALLOWED_TIME_KEYS = new Set([
  "normal_sleep_start",
  "normal_wake_time",
  "early_sleep_start",
  "early_wake_time",
  "evening_checkin_normal",
  "evening_checkin_early",
  "evening_digest_time",
  "quiet_start",
  "quiet_end",
  "early_quiet_start",
  "early_quiet_end",
  "morning_summary_time",
  "sunday_programming_start",
]);

const ALLOWED_NON_NEG_INT_KEYS = new Set([
  "commute_to_min",
  "commute_home_min",
  "post_commute_rest_min",
  "weekday_study_limit_min",
  "saturday_study_limit_min",
  "sunday_soft_reserve_min",
  "sunday_exam_max_min",
  "sunday_programming_min",
  "sunday_programming_load_threshold_min",
  "default_block_min",
  "default_break_min",
  "leave_home_lead_min",
  "study_start_lead_min",
]);

const ALLOWED_SETTINGS_KEYS = new Set([
  "timezone",
  "ui_lang",
  ...ALLOWED_TIME_KEYS,
  ...ALLOWED_NON_NEG_INT_KEYS,
  "sunday_programming_enabled",
  "sunday_programming_default_lang",
  "absence_critical_threshold",
  "cm_attendance_default",
  "td_attendance_default",
  "tp_attendance_default",
  "student_groups",
  "ai_thinking_level",
  "ai_monthly_budget_usd",
  "ai_daily_request_cap",
  "theme",
  "pet_persona",
  "active_semester_id",
]);

export async function updateSettings(targetDb = db, patch = {}) {
  const current = await getSettings(targetDb);
  const updates = {};

  for (const [k, raw] of Object.entries(patch || {})) {
    if (raw === null || raw === undefined) continue;
    if (k === "palette" && typeof raw === "object" && !Array.isArray(raw)) {
      const nextPal = { ...current.palette };
      for (const [pk, pv] of Object.entries(raw)) nextPal[String(pk)] = String(pv);
      updates.palette = nextPal;
      continue;
    }
    if (!ALLOWED_SETTINGS_KEYS.has(k)) continue;
    let v = raw;
    if (k === "sunday_programming_enabled") {
      v = Boolean(v);
    } else if (k === "ai_daily_request_cap") {
      v = Math.trunc(Number(v));
      if (!Number.isFinite(v) || v < 0) throw new Error("Daily request cap cannot be negative.");
    } else if (k === "ai_monthly_budget_usd") {
      v = Number(v);
      if (!Number.isFinite(v) || v < 0) throw new Error("Monthly budget must be a non-negative number.");
    } else if (k === "ai_thinking_level") {
      v = String(v).trim().toUpperCase();
      if (!VALID_THINKING_LEVELS.includes(v)) throw new Error(`Invalid thinking_level: ${v}`);
    } else if (k === "ui_lang") {
      v = normalizeUiLang(v);
    } else if (ALLOWED_TIME_KEYS.has(k)) {
      v = normalizeHhmm(v, k === "evening_digest_time" ? "18:00" : "14:00", k);
    } else if (ALLOWED_NON_NEG_INT_KEYS.has(k)) {
      v = Math.trunc(Number(v));
      if (!Number.isFinite(v) || v < 0) throw new Error(`Setting ${k} cannot be negative.`);
    } else if (k === "absence_critical_threshold") {
      v = Math.trunc(Number(v));
      if (!Number.isFinite(v) || v < 1 || v > 20) throw new Error("Critical absence threshold must be between 1 and 20.");
    } else if (k === "cm_attendance_default" || k === "td_attendance_default" || k === "tp_attendance_default") {
      const norm = String(v).trim().toLowerCase();
      if (norm !== "in_person" && norm !== "self_study") throw new Error(`Invalid attendance mode ${k}: ${v}`);
      v = norm;
    } else if (k === "student_groups") {
      v = String(v).trim().slice(0, 200);
    } else if (k === "pet_persona") {
      const normP = String(v).trim().toLowerCase();
      if (!VALID_PERSONAS.includes(normP)) throw new Error(`Invalid pet_persona: ${v}`);
      v = normP;
    } else if (k === "timezone") {
      const tz = String(v).trim();
      if (!tz) throw new Error("Timezone cannot be empty.");
      v = tz;
      setActiveTimeZone(tz);
    }
    updates[k] = v;
  }

  if (Object.keys(updates).length > 0) {
    updates.updated_at = nowIso(updates.timezone || current.timezone);
    await targetDb.settings.update(1, updates);
  }
  return getSettings(targetDb);
}

export async function getCachedIdempotency(targetDb = db, key = null) {
  if (!key) return null;
  const row = await targetDb.idempotency_keys.get(String(key));
  if (!row || !row.response_json) return null;
  return JSON.parse(row.response_json);
}

export async function saveIdempotency(targetDb = db, key = null, scope = "", response = {}) {
  if (!key) return;
  const existing = await targetDb.idempotency_keys.get(String(key));
  if (existing) return;
  await targetDb.idempotency_keys.put({
    key: String(key),
    scope: String(scope),
    response_json: JSON.stringify(response),
    created_at: nowIso(),
  });
}
