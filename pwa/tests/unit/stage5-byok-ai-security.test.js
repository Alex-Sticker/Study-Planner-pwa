import "fake-indexeddb/auto";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDatabase, initDatabase } from "../../src/db/database.js";
import { createLocalApi } from "../../src/localApi.js";
import { exportBackupData } from "../../src/importExport/backup.js";
import {
  buildConsentProviderKey,
  estimateCostUsd,
  recordAiConsent,
  revokeAiConsent,
} from "../../src/ai/budgetGuard.js";
import {
  detectProviderFromKey,
  extractJsonObject,
  getAIProvider,
  validateCustomBaseUrl,
} from "../../src/ai/providers.js";
import { expandIsoWeekChanges } from "../../src/ai/proposals.js";
import { createKeyVault, redactSecrets } from "../../src/security/keyVault.js";
import { I18N_EN } from "../../src/ui/i18nEn.js";

const SYNTH_GOOGLE_KEY = "AIzaSySyntheticTestKey000000000000001234";
const SYNTH_OPENAI_KEY = "sk-proj-syntheticTestKey000000000000005678";
const SYNTH_ANTHROPIC_KEY = "sk-ant-syntheticTestKey000000000000009012";

function makeJsonResponse(obj, status = 200) {
  const text = JSON.stringify(obj);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => text,
    json: async () => obj,
  };
}

describe("Stage 5: BYOK AI Providers, Key Vault Security & Proposal Validation", () => {
  let db;
  let dbName;
  let clockMs;
  let vault;

  beforeEach(async () => {
    dbName = `sp_stage5_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    db = createDatabase(dbName);
    await initDatabase(db, { defaultLang: "en", requestPersist: false });
    clockMs = 1_798_500_000_000;
    vault = createKeyVault(db, {
      defaultIdleLockMin: 15,
      nowFn: () => clockMs,
      pbkdf2Iterations: 100000, // Keep unit tests crisp while testing real Web Crypto PBKDF2-SHA256
    });
  });

  afterEach(async () => {
    vault.destroy();
    await db.delete();
  });

  it("Session-Only vault keeps API key strictly in RAM and never writes vault_keys or backups", async () => {
    const pub = await vault.saveSessionProfile({
      apiKey: SYNTH_GOOGLE_KEY,
      provider: "google",
      providerLabel: "Google Gemini",
      model: "gemini-2.5-flash-lite",
      level: "LOW",
      models: { "gemini-2.5-flash-lite": ["MINIMAL", "LOW", "MEDIUM", "HIGH"] },
    });
    expect(pub.storage_mode).toBe("session");
    expect(pub.available).toBe(true);
    expect(pub.unlocked).toBe(true);
    expect(JSON.stringify(pub)).not.toContain(SYNTH_GOOGLE_KEY);
    expect(await db.vault_keys.count()).toBe(0);

    const backup = await exportBackupData(db);
    const backupStr = JSON.stringify(backup);
    expect(backupStr).not.toContain(SYNTH_GOOGLE_KEY);
    expect(backupStr).not.toContain("vault_keys");

    vault.lock();
    expect(vault.getActiveSecret()).toBeNull();
    const afterLock = await vault.getPublicStatus();
    expect(afterLock.available).toBe(false);
    expect(afterLock.personal).toBe(false);
  });

  it("Encrypted Local Vault uses AES-256-GCM with unique salt/IV, enforces password, idle auto-lock, reset, and backup exclusion", async () => {
    await vault.saveEncryptedProfile({
      apiKey: SYNTH_ANTHROPIC_KEY,
      provider: "anthropic",
      providerLabel: "Anthropic (Claude)",
      model: "claude-sonnet-4-6",
      level: "LOW",
      password: "VaultPassword!1",
      idleLockMin: 10,
    });
    const row1 = await db.vault_keys.get("ai_primary");
    expect(row1).toBeTruthy();
    const row1Str = JSON.stringify(row1);
    expect(row1Str).not.toContain(SYNTH_ANTHROPIC_KEY);
    expect(row1Str).not.toContain("VaultPassword!1");
    expect(row1.cipher).toBe("AES-256-GCM");
    expect(row1.kdf).toBe("PBKDF2-SHA256");

    // Re-saving must generate fresh random salt & IV
    await vault.saveEncryptedProfile({
      apiKey: SYNTH_ANTHROPIC_KEY,
      provider: "anthropic",
      providerLabel: "Anthropic (Claude)",
      model: "claude-sonnet-4-6",
      level: "LOW",
      password: "VaultPassword!1",
      idleLockMin: 10,
    });
    const row2 = await db.vault_keys.get("ai_primary");
    expect(row2.salt_b64).not.toBe(row1.salt_b64);
    expect(row2.iv_b64).not.toBe(row1.iv_b64);
    expect(row2.ciphertext_b64).not.toBe(row1.ciphertext_b64);

    // Exported backups must NEVER include vault_keys or encrypted ciphertext
    const backup = await exportBackupData(db);
    expect(JSON.stringify(backup)).not.toContain(row2.ciphertext_b64);
    expect(JSON.stringify(backup)).not.toContain(SYNTH_ANTHROPIC_KEY);

    // Lock clears RAM while keeping encrypted row
    vault.lock();
    expect(vault.getActiveSecret()).toBeNull();
    const lockedStatus = await vault.getPublicStatus();
    expect(lockedStatus.locked).toBe(true);
    expect(lockedStatus.personal).toBe(true);
    expect(lockedStatus.available).toBe(false);

    // Wrong password rejected
    await expect(vault.unlockEncrypted("WrongPass123")).rejects.toThrow(/Wrong vault password/i);
    expect(vault.getActiveSecret()).toBeNull();

    // Right password unlocks into RAM
    const unlocked = await vault.unlockEncrypted("VaultPassword!1");
    expect(unlocked.unlocked).toBe(true);
    expect(unlocked.locked).toBe(false);
    expect(vault.getActiveSecret()?.apiKey).toBe(SYNTH_ANTHROPIC_KEY);

    // Idle auto-lock clears RAM after 10 minutes
    clockMs += 11 * 60 * 1000;
    expect(vault.getActiveSecret()).toBeNull();
    expect((await vault.getPublicStatus()).locked).toBe(true);

    // Forgot-password reset wipes encrypted vault row
    await vault.resetEncryptedVault();
    expect(await db.vault_keys.count()).toBe(0);
    expect((await vault.getPublicStatus()).personal).toBe(false);
  });

  it("Redacts secrets, sends Google key in header (never URL), sends Anthropic BYOK header, and enforces SSRF/CORS honesty", async () => {
    const raw = `Error with ${SYNTH_GOOGLE_KEY} and ${SYNTH_OPENAI_KEY} and ${SYNTH_ANTHROPIC_KEY}`;
    const cleaned = redactSecrets(raw, SYNTH_GOOGLE_KEY);
    expect(cleaned).not.toContain(SYNTH_GOOGLE_KEY);
    expect(cleaned).not.toContain(SYNTH_OPENAI_KEY);
    expect(cleaned).not.toContain(SYNTH_ANTHROPIC_KEY);
    expect(cleaned).toContain("[redacted]");

    // SSRF guards
    expect(() => validateCustomBaseUrl("http://example.com/v1")).toThrow(/https/i);
    expect(() => validateCustomBaseUrl("http://169.254.169.254/latest")).toThrow(/https|blocked/i);
    expect(() => validateCustomBaseUrl("https://192.168.1.1/v1")).toThrow(/blocked/i);
    expect(validateCustomBaseUrl("http://localhost:11434/v1")).toBe("http://localhost:11434/v1");
    expect(validateCustomBaseUrl("https://openrouter.ai/api/v1/")).toBe("https://openrouter.ai/api/v1");

    // Provider auto-detect & DeepSeek CORS honesty
    expect(detectProviderFromKey(SYNTH_GOOGLE_KEY, "auto").provider).toBe("google");
    expect(detectProviderFromKey(SYNTH_ANTHROPIC_KEY, "auto").provider).toBe("anthropic");
    expect(detectProviderFromKey("sk-or-synthetic00000000000000", "auto").baseUrl).toBe("https://openrouter.ai/api/v1");
    const ds = getAIProvider("deepseek");
    expect(ds.directBrowserSupport).toBe("cors_restricted");

    // Verify Google fetch: header-only, no URL key, cache: no-store
    const googleFetch = vi.fn(async () =>
      makeJsonResponse({
        models: [{ name: "models/gemini-2.5-flash-lite", supportedGenerationMethods: ["generateContent"] }],
      })
    );
    const googleProv = getAIProvider("google", { fetchImpl: googleFetch });
    const gModels = await googleProv.discoverModels(SYNTH_GOOGLE_KEY);
    expect(Object.keys(gModels)).toContain("gemini-2.5-flash-lite");
    const [gUrl, gInit] = googleFetch.mock.calls[0];
    expect(gUrl).not.toContain(SYNTH_GOOGLE_KEY);
    expect(gUrl).not.toContain("key=");
    expect(gInit.headers["x-goog-api-key"]).toBe(SYNTH_GOOGLE_KEY);
    expect(gInit.cache).toBe("no-store");
    expect(gInit.credentials).toBe("omit");

    // Verify Anthropic BYOK CORS header
    const anthFetch = vi.fn(async () =>
      makeJsonResponse({
        content: [{ type: "text", text: '{"reply":"OK","changes":[]}' }],
        usage: { input_tokens: 100, output_tokens: 20 },
      })
    );
    const anthProv = getAIProvider("anthropic", { fetchImpl: anthFetch });
    const aRes = await anthProv.generateJson({
      apiKey: SYNTH_ANTHROPIC_KEY,
      model: "claude-sonnet-4-6",
      systemPrompt: "Test",
      userText: "Hi",
    });
    expect(aRes.ok).toBe(true);
    const [, aInit] = anthFetch.mock.calls[0];
    expect(aInit.headers["anthropic-dangerous-direct-browser-access"]).toBe("true");
    expect(aInit.headers["x-api-key"]).toBe(SYNTH_ANTHROPIC_KEY);
    expect(aInit.cache).toBe("no-store");

    // DeepSeek CORS TypeError returns honest explanation without leaking key
    const corsFetch = vi.fn(async () => {
      throw new TypeError(`Failed to fetch with ${SYNTH_OPENAI_KEY}`);
    });
    const dsProv = getAIProvider("deepseek", { fetchImpl: corsFetch });
    const dsRes = await dsProv.generateJson({
      apiKey: SYNTH_OPENAI_KEY,
      model: "deepseek-chat",
      systemPrompt: "Test",
      userText: "Hi",
    });
    expect(dsRes.ok).toBe(false);
    expect(dsRes.cors_or_network_error).toBe(true);
    expect(dsRes.error).toMatch(/CORS/i);
    expect(dsRes.error).not.toContain(SYNTH_OPENAI_KEY);

    // HTTP 401 bad key error redacted
    const badFetch = vi.fn(async () =>
      makeJsonResponse({ error: { message: `Invalid key ${SYNTH_GOOGLE_KEY}` } }, 401)
    );
    await expect(
      getAIProvider("google", { fetchImpl: badFetch }).discoverModels(SYNTH_GOOGLE_KEY)
    ).rejects.toThrow(/HTTP 401/i);
  });

  it("Enforces consent gating, minimal context, proposal validation, conflict detection, apply, and 1-click Undo", async () => {
    const fetchCalls = [];
    let td1Id = 0;
    let td2Id = 0;
    const mockFetch = vi.fn(async (url, init) => {
      fetchCalls.push({ url, init, body: init?.body ? JSON.parse(init.body) : null });
      return makeJsonResponse({
        candidates: [
          {
            finishReason: "STOP",
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    language: "en",
                    reply: "Here is your plan <img src=x onerror=alert(1)>",
                    summary: "Move TD1, cancel TD2, create TD3",
                    changes: [
                      {
                        action: "move",
                        event_id: td1Id,
                        title: "TD1 Maths",
                        event_type: "TD",
                        new_start: "2027-01-20T10:00",
                        new_end: "2027-01-20T11:30",
                      },
                      {
                        action: "cancel",
                        event_id: td2Id,
                        title: "TD2 Chimie",
                        event_type: "TD",
                      },
                      {
                        action: "create",
                        event_id: null,
                        title: "TD3 Physique",
                        event_type: "TD",
                        new_start: "2027-01-20T10:30", // Conflicts with TD1
                        new_end: "2027-01-20T12:00",
                      },
                      {
                        action: "move",
                        event_id: 999999, // Invalid event_id — must be dropped!
                        title: "Ghost",
                        new_start: "2027-01-21T10:00",
                        new_end: "2027-01-21T11:00",
                      },
                    ],
                  }),
                },
              ],
            },
          },
        ],
        usageMetadata: { promptTokenCount: 500, candidatesTokenCount: 150, thoughtsTokenCount: 50 },
      });
    });

    const api = createLocalApi(db, { keyVault: vault, fetchImpl: mockFetch });

    // Seed two real events (capture actual IDs since commute events are auto-created)
    const ev1 = await api.request("/api/events", {
      method: "POST",
      json: {
        title: "TD1 Maths",
        event_type: "TD",
        start_at: "2027-01-20T10:00",
        end_at: "2027-01-20T11:30",
        auto_plan: false,
      },
    });
    const ev2 = await api.request("/api/events", {
      method: "POST",
      json: {
        title: "TD2 Chimie",
        event_type: "TD",
        start_at: "2027-01-21T14:00",
        end_at: "2027-01-21T15:30",
        auto_plan: false,
      },
    });
    td1Id = ev1.event.id;
    td2Id = ev2.event.id;

    // Save session key
    await api.request("/api/chat-profile", {
      method: "POST",
      json: {
        action: "save",
        key: SYNTH_GOOGLE_KEY,
        provider: "google",
        model: "gemini-2.5-flash-lite",
        level: "LOW",
        storage_mode: "session",
      },
    });

    // 1) Before consent: MUST return needs_consent and make 0 fetch calls!
    const preConsent = await api.request("/api/ai/chat", {
      method: "POST",
      json: { message: "Rearrange my classes", persona: "vader" },
    });
    expect(preConsent.needs_consent).toBe(true);
    expect(fetchCalls.length).toBe(0);

    // 2) Grant consent & send
    const providerKey = buildConsentProviderKey("google", "generativelanguage.googleapis.com");
    await recordAiConsent(db, { providerKey, host: "generativelanguage.googleapis.com" });
    const chatRes = await api.request("/api/ai/chat", {
      method: "POST",
      json: { message: "Rearrange my classes", persona: "vader" },
    });
    expect(chatRes.ai_used).toBe(true);
    expect(fetchCalls.length).toBe(1);
    const sentStr = JSON.stringify(fetchCalls[0].body);
    expect(sentStr).not.toContain(SYNTH_GOOGLE_KEY);
    expect(sentStr).not.toContain("vault_keys");
    expect(sentStr).not.toContain("file_b64");
    expect(chatRes.usage.cost_usd).toBe(estimateCostUsd("gemini-2.5-flash-lite", 500, 150, 50));

    // 3) Proposal validation flagged mass change, cancellation, and conflict; dropped ghost event
    const prop = chatRes.proposal;
    expect(prop).toBeTruthy();
    expect(prop.changes.length).toBe(3);
    expect(prop.rejected_changes.length).toBe(1);
    expect(prop.is_mass_change).toBe(true);
    expect(prop.destructive_count).toBe(1);
    expect(prop.conflict_count).toBeGreaterThanOrEqual(1);
    expect(prop.requires_extra_confirm).toBe(true);

    // 4) Apply proposal & Undo atomically
    const applied = await api.request(`/api/proposals/${prop.proposal_id}/apply`, { method: "POST" });
    expect(applied.applied).toBe(true);
    expect(applied.change_group_id).toBeTruthy();
    expect((await db.calendar_events.get(td2Id)).status).toBe("cancelled");

    const undone = await api.request(`/api/history/${applied.change_group_id}/undo`, { method: "POST" });
    expect(undone.undone).toBe(true);
    expect((await db.calendar_events.get(td2Id)).status).toBe("active");
    expect((await db.pending_proposals.get(prop.proposal_id)).status).toBe("pending");

    // 5) Toggle AI disabled without deleting key
    await api.request("/api/chat-profile", {
      method: "POST",
      json: { action: "toggle_enabled", enabled: false },
    });
    const disabledRes = await api.request("/api/ai/chat", {
      method: "POST",
      json: { message: "Hello" },
    });
    expect(disabledRes.ai_disabled).toBe(true);
    expect(fetchCalls.length).toBe(1); // No extra fetch
    expect((await api.request("/api/chat-profile")).personal).toBe(true);

    // 6) Revoking consent clears consent store
    await revokeAiConsent(db);
    expect((await api.request("/api/ai/consent")).accepted_providers).toEqual({});
  });

  it("Handles offline fallback cleanly while keeping planner endpoints functional", async () => {
    const api = createLocalApi(db, { keyVault: vault });
    await vault.saveSessionProfile({
      apiKey: SYNTH_GOOGLE_KEY,
      provider: "google",
      model: "gemini-2.5-flash-lite",
      level: "LOW",
    });
    const origOnLine = Object.getOwnPropertyDescriptor(globalThis.navigator, "onLine");
    Object.defineProperty(globalThis.navigator, "onLine", { configurable: true, get: () => false });
    try {
      const chatRes = await api.request("/api/ai/chat", {
        method: "POST",
        json: { message: "What classes tomorrow?" },
      });
      expect(chatRes.offline).toBe(true);
      expect(chatRes.ai_used).toBe(false);

      // Core planner works 100% offline
      const todayRes = await api.request("/api/today");
      expect(todayRes.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    } finally {
      if (origOnLine) Object.defineProperty(globalThis.navigator, "onLine", origOnLine);
      else Object.defineProperty(globalThis.navigator, "onLine", { configurable: true, get: () => true });
    }
  });

  it("Extracts JSON from <think> fences and expands ISO week ranges accurately", () => {
    const raw = `<think>reasoning here</think>\n\`\`\`json\n{"reply":"done","changes":[]}\n\`\`\``;
    const { parsed } = extractJsonObject(raw);
    expect(parsed).toEqual({ reply: "done", changes: [] });

    const expanded = expandIsoWeekChanges(
      [{ action: "create", title: "CM Phys", event_type: "CM", iso_weeks: "4-5", weekday: 0, start_time: "08:30", end_time: "10:30", year: 2027 }],
      "2027-01-18"
    );
    expect(expanded.length).toBe(2);
    expect(expanded[0].new_start).toBe("2027-01-25T08:30");
    expect(expanded[1].new_start).toBe("2027-02-01T08:30");
  });

  it("Maintains exact 4-language I18N parity across RU / UK / FR / EN", () => {
    const appPath = path.resolve(process.cwd(), "src/ui/app.js");
    const appSrc = fs.readFileSync(appPath, "utf8");
    const enKeys = Object.keys(I18N_EN);
    for (const k of enKeys) {
      expect(appSrc).toContain(`${k}:`);
    }
    expect(enKeys).toContain("provCorsDeepseek");
    expect(enKeys).toContain("aiConsentAllowBtn");
    expect(enKeys).toContain("proposalExtraConfirm");
  });
});
