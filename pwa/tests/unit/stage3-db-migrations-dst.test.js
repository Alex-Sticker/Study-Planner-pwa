import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import {
  DB_VERSION,
  DEFAULT_PALETTE,
  LEGACY_RAINBOW_PALETTE,
  createDatabase,
  defaultSettingsRow,
  getSettings,
  initDatabase,
  updateSettings,
} from "../../src/db/database.js";
import {
  StorageQuotaError,
  checkDatabaseIntegrity,
  isQuotaExceededError,
  runSafeWrite,
} from "../../src/db/storageHealth.js";
import { consolidateFragmentedAutoPlanBlocks } from "../../src/domain/autoPlan.js";
import { createTask } from "../../src/domain/checkin.js";
import { createEvent, listEventsRange } from "../../src/domain/events.js";
import {
  dayIso,
  dayRangeBounds,
  diffMinutes,
  isQuietTime,
  parseIso,
  resetNowProvider,
  setActiveTimeZone,
  setNowProvider,
  toIso,
} from "../../src/domain/timeUtils.js";
import { createLocalApi } from "../../src/localApi.js";

const openDbs = [];

afterEach(async () => {
  resetNowProvider();
  setActiveTimeZone("Europe/Paris");
  while (openDbs.length) {
    const d = openDbs.pop();
    try {
      d.close();
      await Dexie.delete(d.name);
    } catch {
      // Ignore cleanup errors
    }
  }
});

describe("Stage 3: Dexie v1 -> v2 migration, storage health, quota handling, and DST", () => {
  it("migrates a Dexie v1 database with legacy rainbow palette and missing columns to v2", async () => {
    const name = `sp_mig_${Date.now()}_${Math.random()}`;
    const v1 = new Dexie(name);
    v1.version(1).stores({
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
      vault_keys: "id",
      app_meta: "key",
    });
    await v1.open();
    await v1.semesters.add({ code: "S4", title: "Old S4", status: "active", created_at: "2027-01-01T08:00" });
    await v1.settings.put({ id: 1, timezone: "Europe/Paris", ui_lang: "fr", palette: { ...LEGACY_RAINBOW_PALETTE }, active_semester_id: 1 });
    await v1.subjects.add({ semester_id: 1, name: "Physique", ue_code: "UE1" });
    await v1.calendar_events.add({
      semester_id: 1,
      title: "TD Physique",
      event_type: "TD",
      start_at: "2027-01-20T10:00+01:00",
      end_at: "2027-01-20T12:00+01:00",
      status: "active",
    });
    await v1.tasks.add({ semester_id: 1, title: "Old task", status: "not_started", estimated_min: 45, remaining_min: 45 });
    v1.close();

    const v2 = createDatabase(name);
    openDbs.push(v2);
    await initDatabase(v2, { requestPersist: false });

    const settings = await getSettings(v2);
    expect(settings.palette).toEqual(DEFAULT_PALETTE);
    expect(settings.palette.tp).toBe("#3a9aa8");
    expect(settings.absence_critical_threshold).toBe(2);
    expect(settings.cm_attendance_default).toBe("self_study");
    expect(settings.td_attendance_default).toBe("in_person");
    expect(settings.tp_attendance_default).toBe("in_person");
    expect(settings.sunday_programming_start).toBe("14:00");
    expect(settings.ui_lang).toBe("fr");

    const sub = await v2.subjects.toCollection().first();
    expect(sub.absence_count).toBe(0);
    const ev = await v2.calendar_events.toCollection().first();
    expect(ev.attendance_status).toBe("normal");
    const task = await v2.tasks.toCollection().first();
    expect(task.auto_plan_pending).toBe(0);
    const meta = await v2.app_meta.get("schema_version");
    expect(meta.value).toBe(DB_VERSION);
  });

  it("validates settings updates and preserves en/ru/uk/fr ui_lang", async () => {
    const db = createDatabase(`sp_set_${Date.now()}_${Math.random()}`);
    openDbs.push(db);
    await initDatabase(db, { requestPersist: false, defaultLang: "en" });

    const s1 = await updateSettings(db, { ui_lang: "en", sunday_programming_start: "15:30", absence_critical_threshold: 4 });
    expect(s1.ui_lang).toBe("en");
    expect(s1.sunday_programming_start).toBe("15:30");
    expect(s1.absence_critical_threshold).toBe(4);

    await expect(updateSettings(db, { normal_wake_time: "25:99" })).rejects.toThrow();
    await expect(updateSettings(db, { commute_to_min: -10 })).rejects.toThrow();
    await expect(updateSettings(db, { absence_critical_threshold: 99 })).rejects.toThrow();
    await expect(updateSettings(db, { cm_attendance_default: "zoom" })).rejects.toThrow();
  });

  it("detects and repairs orphaned references during checkDatabaseIntegrity", async () => {
    const db = createDatabase(`sp_int_${Date.now()}_${Math.random()}`);
    openDbs.push(db);
    await initDatabase(db, { requestPersist: false });
    await db.settings.put({ ...defaultSettingsRow(999, "en"), id: 1 });
    const tid = await db.tasks.add({
      semester_id: 1,
      scheduled_event_id: 12345,
      linked_event_id: 67890,
      reserve_event_id: 11111,
      title: "Orphan task",
      status: "not_started",
      estimated_min: 30,
      remaining_min: 30,
    });
    const rid = await db.reminders.add({
      event_id: 12345,
      reminder_type: "study_start",
      fire_at: "2027-01-20T10:00+01:00",
      status: "pending",
      dedup_key: "orphan-rem",
      payload_json: "{}",
      created_at: "2027-01-18T08:00+01:00",
    });

    const report = await checkDatabaseIntegrity(db, { repair: true });
    expect(report.ok).toBe(false);
    expect(report.issues).toContain("invalid_active_semester_id");
    expect(report.repaired.length).toBeGreaterThanOrEqual(3);

    const fixedTask = await db.tasks.get(tid);
    expect(fixedTask.scheduled_event_id).toBeNull();
    expect(fixedTask.linked_event_id).toBeNull();
    expect(fixedTask.reserve_event_id).toBeNull();
    const fixedRem = await db.reminders.get(rid);
    expect(fixedRem.status).toBe("cancelled");
    const check2 = await checkDatabaseIntegrity(db, { repair: false });
    expect(check2.ok).toBe(true);
  });

  it("wraps QuotaExceededError into StorageQuotaError inside runSafeWrite", async () => {
    const quotaErr = new Error("Quota exceeded");
    quotaErr.name = "QuotaExceededError";
    expect(isQuotaExceededError(quotaErr)).toBe(true);
    let callbackHit = false;
    await expect(
      runSafeWrite(
        async () => {
          throw quotaErr;
        },
        { onQuotaError: () => { callbackHit = true; } }
      )
    ).rejects.toBeInstanceOf(StorageQuotaError);
    expect(callbackHit).toBe(true);
  });

  it("handles EU DST spring-forward, fall-back, and timezone switching cleanly", () => {
    // Spring forward 2027-03-28 (02:00 CET -> 03:00 CEST)
    const [spStart, spEnd] = dayRangeBounds("2027-03-28", "Europe/Paris");
    expect(spStart).toBe("2027-03-28T00:00+01:00");
    expect(spEnd).toBe("2027-03-29T00:00+02:00");
    expect(diffMinutes(spEnd, spStart, "Europe/Paris")).toBe(23 * 60);

    // Fall back 2027-10-31 (03:00 CEST -> 02:00 CET)
    const [faStart, faEnd] = dayRangeBounds("2027-10-31", "Europe/Paris");
    expect(faStart).toBe("2027-10-31T00:00+02:00");
    expect(faEnd).toBe("2027-11-01T00:00+01:00");
    expect(diffMinutes(faEnd, faStart, "Europe/Paris")).toBe(25 * 60);

    // Quiet time wrapping midnight
    expect(isQuietTime(dayIso("2027-01-18", "23:30", "Europe/Paris"), "23:30", "08:00", "Europe/Paris")).toBe(true);
    expect(isQuietTime(dayIso("2027-01-18", "08:00", "Europe/Paris"), "23:30", "08:00", "Europe/Paris")).toBe(false);

    // Alternate IANA timezone conversion
    const ny = parseIso("2027-01-18T15:00+01:00", "America/New_York");
    expect(toIso(ny, "America/New_York")).toBe("2027-01-18T09:00-05:00");
    const utc = parseIso("2027-07-15T12:00+02:00", "UTC");
    expect(toIso(utc, "UTC")).toBe("2027-07-15T10:00+00:00");
  });

  it("localApi delegates auto-week, vacation, demo, undo, and backup excluding vault_keys", async () => {
    const db = createDatabase(`sp_api_${Date.now()}_${Math.random()}`);
    openDbs.push(db);
    await initDatabase(db, { requestPersist: false, defaultLang: "ru" });
    await db.vault_keys.put({ id: "secret", ciphertext: "do-not-export" });
    const api = createLocalApi(db);

    const health = await api.request("/health");
    expect(health.db_backend).toBe("indexeddb");

    const seeded = await api.request("/api/demo/seed", { method: "POST", json: { reference_monday: "2027-01-18" } });
    expect(seeded.already_seeded).toBe(false);

    const todayRes = await api.request("/api/today?target_date=2027-01-18");
    expect(todayRes.regime.leave_home_at).toBe("2027-01-18T10:05+01:00");
    expect(todayRes.sunday_programming.language).toBe("Python");

    const vac = await api.request("/api/plan/vacation", {
      method: "POST",
      json: { start_date: "2027-02-01", end_date: "2027-02-07", hours_per_day: 6, rest_sunday: true, block_min: 60 },
    });
    expect(vac.days_filled).toBe(6);
    expect(vac.skipped_sundays).toBe(1);
    await api.request(`/api/history/${vac.change_group_id}/undo`, { method: "POST" });

    const exp = await api.request("/api/backup/export");
    expect(exp.tables.vault_keys).toBeUndefined();
    expect(JSON.stringify(exp)).not.toContain("do-not-export");
  });

  it("consolidates cross-day <120m auto_plan stumps linked to the same CM (Pass B)", async () => {
    setNowProvider(() => Date.parse("2027-01-18T08:00:00+01:00"));
    const db = createDatabase(`sp_passb_${Date.now()}_${Math.random()}`);
    openDbs.push(db);
    await initDatabase(db, { requestPersist: false, defaultLang: "ru" });

    const cm = await createEvent(db, {
      title: "CM Chimie",
      event_type: "CM",
      attendance_mode: "self_study",
      start_at: "2027-01-18T08:30+01:00",
      end_at: "2027-01-18T10:30+01:00",
    });
    const s1 = await createEvent(db, {
      source_layer: "auto_plan",
      title: "Chimie: разбор конспекта CM",
      event_type: "self_study",
      start_at: "2027-01-18T14:00+01:00",
      end_at: "2027-01-18T14:50+01:00",
    });
    const s2 = await createEvent(db, {
      source_layer: "auto_plan",
      title: "Chimie: разбор конспекта CM",
      event_type: "self_study",
      start_at: "2027-01-19T14:00+01:00",
      end_at: "2027-01-19T15:10+01:00",
    });
    await createTask(db, { linked_event_id: cm.id, scheduled_event_id: s1.id, title: "Chimie: разбор конспекта CM", estimated_min: 50, remaining_min: 50 });
    await createTask(db, { linked_event_id: cm.id, scheduled_event_id: s2.id, title: "Chimie: разбор конспекта CM", estimated_min: 70, remaining_min: 70 });

    const res = await consolidateFragmentedAutoPlanBlocks(db);
    expect(res.healed_groups).toBe(1);
    expect(res.removed_events).toBe(2);
    expect(res.removed_tasks).toBe(1);

    const healed = (await listEventsRange(db, "2027-01-18", "2027-01-24")).filter((e) => e.source_layer === "auto_plan");
    expect(healed.length).toBe(1);
    expect(diffMinutes(healed[0].end_at, healed[0].start_at, "Europe/Paris")).toBe(120);
  });
});
