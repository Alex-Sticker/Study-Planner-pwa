/**
 * Client-side BYOK API Key Vault with two explicit modes:
 *   - "session" (DEFAULT): key lives strictly in an unexported RAM closure (wiped on reload/lock/pagehide).
 *   - "encrypted" (OPT-IN): key is encrypted under a user password with Web Crypto AES-256-GCM +
 *     PBKDF2-SHA256 (310,000 iterations, random 16-byte salt, random 12-byte IV) and stored in the
 *     isolated IndexedDB `vault_keys` table (NEVER exported in backups).
 *
 * Passwords and derived CryptoKeys are NEVER stored, cached, or logged.
 */
import { db as defaultDb } from "../db/database.js";
import { base64ToBytes, bytesToBase64 } from "../domain/pdfExtractor.js";
import { nowIso } from "../domain/timeUtils.js";

export const VAULT_ROW_ID = "ai_primary";
export const VAULT_FORMAT = "sp-keyvault-v1";
export const VAULT_PBKDF2_ITERATIONS = 310000;
export const MIN_VAULT_PASSWORD_LEN = 6;
export const DEFAULT_IDLE_LOCK_MIN = 15;
export const AI_ENABLED_META_KEY = "ai_user_enabled";

const SECRET_PATTERNS = [
  /AIza[0-9A-Za-z_-]{20,}/g,
  /sk-ant-[A-Za-z0-9_-]{16,}/g,
  /sk-or-[A-Za-z0-9_-]{16,}/g,
  /sk-proj-[A-Za-z0-9_-]{16,}/g,
  /sk-[A-Za-z0-9_-]{16,}/g,
  /gsk_[A-Za-z0-9_-]{16,}/g,
  /xai-[A-Za-z0-9_-]{16,}/g,
];

export function redactSecrets(text, extraSecret = "") {
  let out = String(text ?? "");
  if (!out) return "";
  const exact = String(extraSecret || "").trim();
  if (exact.length >= 8 && out.includes(exact)) {
    out = out.split(exact).join("[redacted]");
  }
  for (const re of SECRET_PATTERNS) {
    re.lastIndex = 0;
    out = out.replace(re, "[redacted]");
  }
  return out;
}

function clampIdleLockMin(val) {
  const n = Math.trunc(Number(val));
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_IDLE_LOCK_MIN;
  return Math.max(1, Math.min(120, n));
}

async function deriveVaultKey(password, saltBytes, iterations, usages) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("Web Crypto API is unavailable in this browser.");
  }
  const baseKey = await subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    usages
  );
}

async function encryptSecretPayload(payloadObj, password, iterations = VAULT_PBKDF2_ITERATIONS) {
  if (typeof password !== "string" || password.length < MIN_VAULT_PASSWORD_LEN) {
    throw new Error(`Vault password must be at least ${MIN_VAULT_PASSWORD_LEN} characters long.`);
  }
  const iters = Math.max(100000, Math.trunc(Number(iterations) || VAULT_PBKDF2_ITERATIONS));
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);

  const key = await deriveVaultKey(password, salt, iters, ["encrypt"]);
  const plaintext = new TextEncoder().encode(JSON.stringify(payloadObj));
  const cipherBuf = await globalThis.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  return {
    format: VAULT_FORMAT,
    kdf: "PBKDF2-SHA256",
    iterations: iters,
    cipher: "AES-256-GCM",
    salt_b64: bytesToBase64(salt),
    iv_b64: bytesToBase64(iv),
    ciphertext_b64: bytesToBase64(new Uint8Array(cipherBuf)),
  };
}

async function decryptSecretPayload(row, password) {
  if (!row || row.format !== VAULT_FORMAT || !row.salt_b64 || !row.iv_b64 || !row.ciphertext_b64) {
    throw new Error("Stored encrypted vault record is corrupted.");
  }
  if (typeof password !== "string" || !password.length) {
    throw new Error("Password is required to unlock the encrypted API key.");
  }
  const iterations = Math.trunc(Number(row.iterations));
  if (!Number.isFinite(iterations) || iterations < 10000) {
    throw new Error("Invalid encryption parameters in vault record.");
  }
  let salt;
  let iv;
  let ciphertext;
  try {
    salt = base64ToBytes(row.salt_b64);
    iv = base64ToBytes(row.iv_b64);
    ciphertext = base64ToBytes(row.ciphertext_b64);
  } catch {
    throw new Error("Stored encrypted vault record is corrupted.");
  }
  if (salt.length < 8 || iv.length !== 12 || ciphertext.length === 0) {
    throw new Error("Stored encrypted vault record is corrupted.");
  }
  try {
    const key = await deriveVaultKey(password, salt, iterations, ["decrypt"]);
    const plainBuf = await globalThis.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
    const parsed = JSON.parse(new TextDecoder().decode(plainBuf));
    if (!parsed || typeof parsed !== "object" || !String(parsed.apiKey || "").trim()) {
      throw new Error("Empty secret payload.");
    }
    return parsed;
  } catch {
    throw new Error("Wrong vault password or corrupted encrypted key.");
  }
}

export function createKeyVault(targetDb = defaultDb, options = {}) {
  let sessionSecret = null; // Strictly unexported closure state (RAM only)
  let idleLockMin = clampIdleLockMin(options.defaultIdleLockMin ?? DEFAULT_IDLE_LOCK_MIN);
  let lastActivityAt = 0;
  let idleTimer = null;
  let pageHideHandler = null;
  const nowFn = typeof options.nowFn === "function" ? options.nowFn : () => Date.now();
  const iterations = options.pbkdf2Iterations ?? VAULT_PBKDF2_ITERATIONS;

  function clearIdleTimer() {
    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  function scheduleIdleTimer() {
    clearIdleTimer();
    if (!sessionSecret) return;
    const ms = idleLockMin * 60 * 1000;
    idleTimer = setTimeout(() => {
      checkIdleLock();
    }, ms);
    if (idleTimer && typeof idleTimer.unref === "function") {
      idleTimer.unref();
    }
  }

  function clearRamSecret() {
    sessionSecret = null;
    lastActivityAt = 0;
    clearIdleTimer();
  }

  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    pageHideHandler = () => {
      clearRamSecret();
    };
    window.addEventListener("pagehide", pageHideHandler);
  }

  function touchActivity(ts = nowFn()) {
    if (!sessionSecret) return;
    lastActivityAt = ts;
    scheduleIdleTimer();
  }

  function checkIdleLock(ts = nowFn()) {
    if (!sessionSecret) return false;
    const elapsed = ts - lastActivityAt;
    if (lastActivityAt > 0 && elapsed >= idleLockMin * 60 * 1000) {
      clearRamSecret();
      return true;
    }
    return false;
  }

  async function readStoredRow() {
    try {
      return (await targetDb.vault_keys.get(VAULT_ROW_ID)) || null;
    } catch {
      return null;
    }
  }

  async function isAiUserEnabled() {
    try {
      const meta = await targetDb.app_meta.get(AI_ENABLED_META_KEY);
      if (!meta || meta.value === undefined) return true;
      return Boolean(meta.value);
    } catch {
      return true;
    }
  }

  async function setAiUserEnabled(enabled) {
    const val = Boolean(enabled);
    await targetDb.app_meta.put({
      key: AI_ENABLED_META_KEY,
      value: val,
      updated_at: nowIso(),
    });
    return val;
  }

  async function saveSessionProfile({
    apiKey,
    provider,
    providerLabel = "",
    baseUrl = "",
    model = "",
    level = "LOW",
    models = {},
    idleLockMin: reqIdle = undefined,
  }) {
    const cleanKey = String(apiKey || "").trim();
    if (!cleanKey || cleanKey.length < 8) {
      throw new Error("API key is required.");
    }
    idleLockMin = clampIdleLockMin(reqIdle ?? idleLockMin);
    sessionSecret = {
      mode: "session",
      apiKey: cleanKey,
      provider: String(provider || "google"),
      providerLabel: String(providerLabel || provider || "AI"),
      baseUrl: String(baseUrl || ""),
      model: String(model || ""),
      level: String(level || "LOW").toUpperCase(),
      models: models && typeof models === "object" ? { ...models } : {},
    };
    await targetDb.vault_keys.delete(VAULT_ROW_ID);
    await setAiUserEnabled(true);
    touchActivity();
    return getPublicStatus();
  }

  async function saveEncryptedProfile({
    apiKey,
    provider,
    providerLabel = "",
    baseUrl = "",
    model = "",
    level = "LOW",
    models = {},
    password,
    idleLockMin: reqIdle = undefined,
  }) {
    const cleanKey = String(apiKey || "").trim();
    if (!cleanKey || cleanKey.length < 8) {
      throw new Error("API key is required.");
    }
    const nextIdle = clampIdleLockMin(reqIdle ?? idleLockMin);
    const cleanModels = models && typeof models === "object" ? { ...models } : {};
    const secretObj = {
      apiKey: cleanKey,
      provider: String(provider || "google"),
      providerLabel: String(providerLabel || provider || "AI"),
      baseUrl: String(baseUrl || ""),
      model: String(model || ""),
      level: String(level || "LOW").toUpperCase(),
      models: cleanModels,
    };
    const envelope = await encryptSecretPayload(secretObj, password, iterations);
    await targetDb.vault_keys.put({
      id: VAULT_ROW_ID,
      ...envelope,
      // Non-secret display metadata so locked UI knows which provider/model is saved
      provider: secretObj.provider,
      provider_label: secretObj.providerLabel,
      base_url: secretObj.baseUrl,
      model: secretObj.model,
      level: secretObj.level,
      idle_lock_min: nextIdle,
      updated_at: nowIso(),
    });
    idleLockMin = nextIdle;
    sessionSecret = { mode: "encrypted", ...secretObj };
    await setAiUserEnabled(true);
    touchActivity();
    return getPublicStatus();
  }

  async function unlockEncrypted(password) {
    const row = await readStoredRow();
    if (!row) {
      throw new Error("No encrypted API key stored.");
    }
    const secretObj = await decryptSecretPayload(row, password);
    idleLockMin = clampIdleLockMin(row.idle_lock_min ?? idleLockMin);
    sessionSecret = {
      mode: "encrypted",
      apiKey: String(secretObj.apiKey).trim(),
      provider: String(secretObj.provider || row.provider || "google"),
      providerLabel: String(secretObj.providerLabel || row.provider_label || secretObj.provider || "AI"),
      baseUrl: String(secretObj.baseUrl || row.base_url || ""),
      model: String(secretObj.model || row.model || ""),
      level: String(secretObj.level || row.level || "LOW").toUpperCase(),
      models: secretObj.models && typeof secretObj.models === "object" ? { ...secretObj.models } : {},
    };
    touchActivity();
    return getPublicStatus();
  }

  function lock() {
    clearRamSecret();
  }

  async function deleteKey() {
    clearRamSecret();
    await targetDb.vault_keys.delete(VAULT_ROW_ID);
    return getPublicStatus();
  }

  async function resetEncryptedVault() {
    return deleteKey();
  }

  function getActiveSecret() {
    checkIdleLock();
    if (!sessionSecret) return null;
    touchActivity();
    return { ...sessionSecret, models: { ...sessionSecret.models } };
  }

  async function updatePreferences({ model, level, idleLockMin: reqIdle } = {}) {
    checkIdleLock();
    const nextIdle = reqIdle !== undefined ? clampIdleLockMin(reqIdle) : idleLockMin;
    idleLockMin = nextIdle;
    if (sessionSecret) {
      if (model) sessionSecret.model = String(model);
      if (level) sessionSecret.level = String(level).toUpperCase();
      touchActivity();
    }
    const row = await readStoredRow();
    if (row) {
      const patch = { idle_lock_min: nextIdle, updated_at: nowIso() };
      if (model) patch.model = String(model);
      if (level) patch.level = String(level).toUpperCase();
      await targetDb.vault_keys.update(VAULT_ROW_ID, patch);
    }
    return getPublicStatus();
  }

  async function getPublicStatus() {
    checkIdleLock();
    const row = await readStoredRow();
    const enabled = await isAiUserEnabled();
    const hasStoredVault = Boolean(row && row.format === VAULT_FORMAT && row.ciphertext_b64);
    const unlocked = Boolean(sessionSecret);
    const locked = Boolean(hasStoredVault && !unlocked);
    const mode = unlocked ? sessionSecret.mode : hasStoredVault ? "encrypted" : "none";
    const src = unlocked ? sessionSecret : row;
    return {
      storage_mode: mode,
      has_stored_vault: hasStoredVault,
      unlocked,
      locked,
      personal: unlocked || hasStoredVault,
      available: unlocked,
      corrupted: Boolean(row && !hasStoredVault),
      ai_user_enabled: enabled,
      provider: src ? String(src.provider || "") : "",
      provider_label: src ? String(src.providerLabel || src.provider_label || src.provider || "") : "",
      base_url: src ? String(src.baseUrl || src.base_url || "") : "",
      model: src ? String(src.model || "") : "",
      level: src ? String(src.level || "LOW") : "LOW",
      models: unlocked && sessionSecret.models ? { ...sessionSecret.models } : {},
      idle_lock_min: hasStoredVault && !unlocked ? clampIdleLockMin(row.idle_lock_min) : idleLockMin,
    };
  }

  function destroy() {
    clearRamSecret();
    if (pageHideHandler && typeof window !== "undefined" && typeof window.removeEventListener === "function") {
      window.removeEventListener("pagehide", pageHideHandler);
      pageHideHandler = null;
    }
  }

  return {
    saveSessionProfile,
    saveEncryptedProfile,
    unlockEncrypted,
    lock,
    deleteKey,
    resetEncryptedVault,
    getActiveSecret,
    getPublicStatus,
    setAiUserEnabled,
    isAiUserEnabled,
    updatePreferences,
    touchActivity,
    checkIdleLock,
    destroy,
  };
}

export const defaultKeyVault = createKeyVault(defaultDb);
