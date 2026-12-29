/**
 * Storage health, quota detection, safe transactional writes, and DB integrity checks.
 * Protects student data against QuotaExceededError and orphaned references.
 */
import { db as defaultDb, defaultSettingsRow, DB_VERSION } from "./database.js";
import { nowIso } from "../domain/timeUtils.js";

export class StorageQuotaError extends Error {
  constructor(message = "Local browser storage is full. Export a backup and free space.", cause = null) {
    super(message);
    this.name = "StorageQuotaError";
    this.status = 507;
    this.code = "STORAGE_QUOTA_EXCEEDED";
    if (cause) this.cause = cause;
  }
}

export function isQuotaExceededError(err) {
  if (!err) return false;
  if (err instanceof StorageQuotaError) return true;
  const name = String(err.name || "");
  const code = err.code;
  const msg = String(err.message || "");
  return (
    name === "QuotaExceededError" ||
    name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    code === 22 ||
    code === 1014 ||
    /quota\s*exceeded|storage\s*full|insufficient\s*storage/i.test(msg)
  );
}

export async function getStorageEstimate() {
  try {
    if (typeof navigator !== "undefined" && navigator.storage && typeof navigator.storage.estimate === "function") {
      const est = await navigator.storage.estimate();
      const usage = Number(est.usage || 0);
      const quota = Number(est.quota || 0);
      const pct = quota > 0 ? Number(((usage / quota) * 100).toFixed(1)) : 0;
      const persisted = typeof navigator.storage.persisted === "function" ? await navigator.storage.persisted() : false;
      return {
        supported: true,
        usage_bytes: usage,
        quota_bytes: quota,
        used_pct: pct,
        persisted: Boolean(persisted),
        low_space: quota > 0 && usage / quota >= 0.85,
      };
    }
  } catch {
    // Non-fatal
  }
  return {
    supported: false,
    usage_bytes: 0,
    quota_bytes: 0,
    used_pct: 0,
    persisted: false,
    low_space: false,
  };
}

export async function runSafeWrite(fn, opts = {}) {
  try {
    return await fn();
  } catch (err) {
    if (isQuotaExceededError(err)) {
      if (typeof opts.onQuotaError === "function") {
        try {
          opts.onQuotaError(err);
        } catch {
          // Ignore UI callback error
        }
      }
      throw new StorageQuotaError(opts.message, err);
    }
    throw err;
  }
}

export async function checkDatabaseIntegrity(targetDb = defaultDb, opts = {}) {
  const repair = Boolean(opts.repair !== false);
  const issues = [];
  const repaired = [];

  await targetDb.open();
  await targetDb.transaction(
    "rw",
    [targetDb.semesters, targetDb.settings, targetDb.calendar_events, targetDb.tasks, targetDb.reminders, targetDb.app_meta],
    async () => {
      const nowS = nowIso();
      let semesters = await targetDb.semesters.toArray();
      if (semesters.length === 0) {
        issues.push("missing_semester");
        if (repair) {
          const sid = await targetDb.semesters.add({
            code: "S4",
            title: "L2 Physique-Chimie · S4",
            status: "active",
            final_grade: null,
            completed_at: null,
            created_at: nowS,
          });
          semesters = [await targetDb.semesters.get(sid)];
          repaired.push("created_default_semester");
        }
      }

      const semIds = new Set(semesters.map((s) => s.id));
      let settings = await targetDb.settings.get(1);
      if (!settings) {
        issues.push("missing_settings");
        if (repair && semesters.length) {
          settings = defaultSettingsRow(semesters[0].id, opts.defaultLang || "en", nowS);
          await targetDb.settings.put(settings);
          repaired.push("created_default_settings");
        }
      } else if (settings.active_semester_id == null || !semIds.has(Number(settings.active_semester_id))) {
        issues.push("invalid_active_semester_id");
        if (repair && semesters.length) {
          const active = semesters.find((s) => s.status === "active") || semesters[semesters.length - 1];
          await targetDb.settings.update(1, { active_semester_id: active.id, updated_at: nowS });
          repaired.push("repointed_active_semester");
        }
      }

      const events = await targetDb.calendar_events.toArray();
      const eventIds = new Set(events.map((e) => e.id));

      const tasks = await targetDb.tasks.toArray();
      for (const t of tasks) {
        const patch = {};
        if (t.scheduled_event_id != null && !eventIds.has(Number(t.scheduled_event_id))) {
          issues.push(`orphan_task_scheduled_event:${t.id}`);
          if (repair) patch.scheduled_event_id = null;
        }
        if (t.linked_event_id != null && !eventIds.has(Number(t.linked_event_id))) {
          issues.push(`orphan_task_linked_event:${t.id}`);
          if (repair) patch.linked_event_id = null;
        }
        if (t.reserve_event_id != null && !eventIds.has(Number(t.reserve_event_id))) {
          issues.push(`orphan_task_reserve_event:${t.id}`);
          if (repair) patch.reserve_event_id = null;
        }
        if (repair && Object.keys(patch).length > 0) {
          patch.updated_at = nowS;
          await targetDb.tasks.update(t.id, patch);
          repaired.push(`cleared_orphan_links_task:${t.id}`);
        }
      }

      const reminders = await targetDb.reminders.toArray();
      for (const r of reminders) {
        if (r.event_id != null && !eventIds.has(Number(r.event_id)) && r.status === "pending") {
          issues.push(`orphan_reminder_event:${r.id}`);
          if (repair) {
            await targetDb.reminders.update(r.id, { status: "cancelled" });
            repaired.push(`cancelled_orphan_reminder:${r.id}`);
          }
        }
      }

      const meta = await targetDb.app_meta.get("schema_version");
      if (!meta || Number(meta.value) !== DB_VERSION) {
        if (repair) {
          await targetDb.app_meta.put({ key: "schema_version", value: DB_VERSION, updated_at: nowS });
        }
      }
    }
  );

  return {
    ok: issues.length === 0,
    schema_version: DB_VERSION,
    issues,
    repaired,
  };
}
