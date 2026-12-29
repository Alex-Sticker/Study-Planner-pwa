/**
 * Versioned JSON backup, validation, preview, optional password encryption, restore, and reminder helpers.
 * STRICT SECURITY RULE: vault_keys and any API keys/tokens/passwords NEVER enter backups.
 */
import { BACKUP_TABLES, db as defaultDb, initDatabase } from "../db/database.js";
import { checkDatabaseIntegrity, runSafeWrite } from "../db/storageHealth.js";
import { nowIso } from "../domain/timeUtils.js";
import {
  decryptBackupEnvelope,
  encryptBackupPayload,
  isEncryptedBackupEnvelope,
} from "../security/cryptoBackup.js";

export const BACKUP_FORMAT = "study-planner-s4-backup";
export const BACKUP_SCHEMA_VERSION = 3;
export const SUPPORTED_BACKUP_VERSIONS = new Set([1, 2, 3]);

const FORBIDDEN_SECRET_KEYS = new Set([
  "api_key",
  "apikey",
  "token",
  "secret",
  "password",
  "passphrase",
  "gemini_api_key",
  "openai_api_key",
  "deepseek_api_key",
  "anthropic_api_key",
  "telegram_bot_token",
  "vault_keys",
]);

function stripSecretsDeep(value) {
  if (Array.isArray(value)) {
    return value.map(stripSecretsDeep);
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (FORBIDDEN_SECRET_KEYS.has(String(k).toLowerCase())) continue;
      out[k] = stripSecretsDeep(v);
    }
    return out;
  }
  return value;
}

function parseRawInput(rawInput) {
  if (typeof rawInput === "string") {
    try {
      return JSON.parse(rawInput);
    } catch {
      throw new Error("Invalid JSON backup file.");
    }
  }
  if (!rawInput || typeof rawInput !== "object") {
    throw new Error("Invalid backup file format.");
  }
  return rawInput;
}

export async function exportBackupData(db = defaultDb, { password = null, iterations } = {}) {
  const settings = await db.settings.get(1);
  const tz = settings?.timezone || "Europe/Paris";
  const tables = {};
  for (const tbl of BACKUP_TABLES) {
    const rows = await db[tbl].toArray();
    const cleaned = stripSecretsDeep(rows);
    if (tbl === "settings") {
      tables[tbl] = cleaned.map((row) => ({ ...row, ai_enabled: false }));
    } else {
      tables[tbl] = cleaned;
    }
  }
  const exportedAt = nowIso(tz);
  const payload = {
    format: BACKUP_FORMAT,
    version: BACKUP_SCHEMA_VERSION,
    exported_at: exportedAt,
    tables,
  };

  await db.app_meta.put({ key: "last_backup_at", value: exportedAt, updated_at: exportedAt });

  if (password !== null && password !== undefined && String(password).length > 0) {
    return encryptBackupPayload(payload, String(password), iterations ? { iterations } : {});
  }
  return payload;
}

export async function validateAndPreviewBackup(rawInput, { password = null } = {}) {
  const parsed = parseRawInput(rawInput);

  if (isEncryptedBackupEnvelope(parsed)) {
    if (!password) {
      return {
        encrypted: true,
        requires_password: true,
        version: Number(parsed.version || 1),
        exported_at: parsed.exported_at || null,
        counts: {},
        total_records: 0,
        backup: null,
      };
    }
    const decrypted = await decryptBackupEnvelope(parsed, String(password));
    const inner = await validateAndPreviewBackup(decrypted);
    return { ...inner, encrypted: true, requires_password: false };
  }

  if (parsed.format !== BACKUP_FORMAT || !parsed.tables || typeof parsed.tables !== "object" || Array.isArray(parsed.tables)) {
    throw new Error("Invalid backup file format.");
  }

  const version = Number(parsed.version ?? 2);
  if (!SUPPORTED_BACKUP_VERSIONS.has(version)) {
    throw new Error(`Unsupported backup version: ${version}.`);
  }

  const safeTables = {};
  const counts = {};
  let total = 0;
  for (const tbl of BACKUP_TABLES) {
    const rawRows = parsed.tables[tbl];
    if (rawRows !== undefined && !Array.isArray(rawRows)) {
      throw new Error(`Corrupted backup table: ${tbl}.`);
    }
    const arr = Array.isArray(rawRows) ? stripSecretsDeep(rawRows) : [];
    safeTables[tbl] = tbl === "settings" ? arr.map((r) => ({ ...r, ai_enabled: false })) : arr;
    counts[tbl] = arr.length;
    total += arr.length;
  }

  return {
    encrypted: false,
    requires_password: false,
    version,
    exported_at: parsed.exported_at || null,
    counts,
    total_records: total,
    backup: {
      format: BACKUP_FORMAT,
      version,
      exported_at: parsed.exported_at || null,
      tables: safeTables,
    },
  };
}

export async function restoreBackupData(db = defaultDb, rawInput, { password = null } = {}) {
  const preview = await validateAndPreviewBackup(rawInput, { password });
  if (preview.requires_password || !preview.backup) {
    const err = new Error("Password is required to decrypt this backup.");
    err.code = "BACKUP_PASSWORD_REQUIRED";
    err.status = 401;
    throw err;
  }

  const { tables } = preview.backup;
  const counts = {};
  const stores = BACKUP_TABLES.map((t) => db[t]).concat([db.idempotency_keys]);

  await runSafeWrite(() =>
    db.transaction("rw", stores, async () => {
      for (const tbl of BACKUP_TABLES) await db[tbl].clear();
      await db.idempotency_keys.clear();
      for (const tbl of BACKUP_TABLES) {
        const rows = Array.isArray(tables[tbl]) ? tables[tbl] : [];
        if (rows.length) await db[tbl].bulkPut(rows);
        counts[tbl] = rows.length;
      }
    })
  );

  await initDatabase(db, { requestPersist: false });
  await checkDatabaseIntegrity(db, { repair: true });
  const nowS = nowIso();
  await db.app_meta.put({ key: "last_backup_restore_at", value: nowS, updated_at: nowS });

  return {
    restored: true,
    encrypted: preview.encrypted,
    version: preview.version,
    counts,
  };
}

export async function getBackupReminderStatus(db = defaultDb, { maxDays = 14 } = {}) {
  const meta = await db.app_meta.get("last_backup_at");
  const lastBackupAt = meta?.value ? String(meta.value) : null;

  const events = await db.calendar_events.toArray();
  const tasks = await db.tasks.toArray();
  const grades = await db.grades.toArray();
  const exams = await db.exams.toArray();
  const files = await db.material_files.toArray();
  const userRecords =
    events.filter((e) => !e.is_demo).length +
    tasks.filter((t) => !t.is_demo).length +
    grades.length +
    exams.filter((x) => !x.is_demo).length +
    files.length;
  const hasUserData = userRecords > 0;

  let daysSince = null;
  if (lastBackupAt) {
    const ms = Date.parse(lastBackupAt);
    if (Number.isFinite(ms)) {
      const nowMs = Date.parse(nowIso());
      daysSince = Math.max(0, Math.floor((nowMs - ms) / 86400000));
    }
  }

  const shouldRemind = hasUserData && (lastBackupAt === null || (daysSince !== null && daysSince >= maxDays));
  return {
    should_remind: shouldRemind,
    last_backup_at: lastBackupAt,
    days_since_backup: daysSince,
    max_days: maxDays,
    has_user_data: hasUserData,
    user_records: userRecords,
  };
}
