/**
 * Optional password-based AES-256-GCM encryption for portable JSON backups.
 * Uses Web Crypto API (PBKDF2-SHA256 + unique random 16-byte salt + unique random 12-byte IV).
 * Passwords and derived keys are NEVER stored, cached, or logged.
 */
import { base64ToBytes, bytesToBase64 } from "../domain/pdfExtractor.js";
import { nowIso } from "../domain/timeUtils.js";

export const BACKUP_ENCRYPTION_FORMAT = "study-planner-s4-backup-encrypted";
export const DEFAULT_PBKDF2_ITERATIONS = 310000;
export const MIN_BACKUP_PASSWORD_LEN = 6;

async function deriveAesKey(password, saltBytes, iterations, usages) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("Web Crypto API is unavailable in this browser.");
  }
  const enc = new TextEncoder();
  const baseKey = await subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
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

export function isEncryptedBackupEnvelope(obj) {
  return Boolean(
    obj &&
      typeof obj === "object" &&
      obj.format === BACKUP_ENCRYPTION_FORMAT &&
      typeof obj.ciphertext_b64 === "string" &&
      typeof obj.salt_b64 === "string" &&
      typeof obj.iv_b64 === "string"
  );
}

export async function encryptBackupPayload(
  backupObj,
  password,
  { iterations = DEFAULT_PBKDF2_ITERATIONS } = {}
) {
  if (typeof password !== "string" || password.length < MIN_BACKUP_PASSWORD_LEN) {
    throw new Error(`Password must be at least ${MIN_BACKUP_PASSWORD_LEN} characters long.`);
  }
  const iters = Math.max(100000, Math.trunc(Number(iterations) || DEFAULT_PBKDF2_ITERATIONS));
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);

  const key = await deriveAesKey(password, salt, iters, ["encrypt"]);
  const plaintext = new TextEncoder().encode(JSON.stringify(backupObj));
  const cipherBuf = await globalThis.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);

  return {
    format: BACKUP_ENCRYPTION_FORMAT,
    version: 1,
    kdf: "PBKDF2-SHA256",
    iterations: iters,
    cipher: "AES-GCM-256",
    salt_b64: bytesToBase64(salt),
    iv_b64: bytesToBase64(iv),
    ciphertext_b64: bytesToBase64(new Uint8Array(cipherBuf)),
    exported_at: nowIso(),
  };
}

export async function decryptBackupEnvelope(envelope, password) {
  if (!isEncryptedBackupEnvelope(envelope)) {
    throw new Error("Invalid encrypted backup format.");
  }
  if (envelope.kdf !== "PBKDF2-SHA256" || envelope.cipher !== "AES-GCM-256") {
    throw new Error("Unsupported backup encryption algorithm.");
  }
  if (typeof password !== "string" || !password.length) {
    throw new Error("Password is required to decrypt this backup.");
  }
  const iterations = Math.trunc(Number(envelope.iterations));
  if (!Number.isFinite(iterations) || iterations < 10000) {
    throw new Error("Invalid encryption parameters in backup file.");
  }

  let salt;
  let iv;
  let ciphertext;
  try {
    salt = base64ToBytes(envelope.salt_b64);
    iv = base64ToBytes(envelope.iv_b64);
    ciphertext = base64ToBytes(envelope.ciphertext_b64);
  } catch {
    throw new Error("Encrypted backup file is corrupted (invalid Base64).");
  }
  if (salt.length < 8 || iv.length !== 12 || ciphertext.length === 0) {
    throw new Error("Encrypted backup file is corrupted.");
  }

  try {
    const key = await deriveAesKey(password, salt, iterations, ["decrypt"]);
    const plainBuf = await globalThis.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
    const jsonText = new TextDecoder().decode(plainBuf);
    return JSON.parse(jsonText);
  } catch {
    throw new Error("Wrong password or corrupted encrypted backup file.");
  }
}
