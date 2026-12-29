/**
 * Local AI budget guard, token/cost estimator, and explicit privacy consent store.
 * Exact pricing parity with reference/app/services/ai_guard.py.
 */
import { db as defaultDb, getSettings, updateSettings } from "../db/database.js";
import { nowDate, nowIso } from "../domain/timeUtils.js";

export const CONSENT_META_KEY = "ai_consent_v1";

// Approximate pricing (USD per 1M tokens). Output rate also covers reasoning/thinking tokens.
export const MODEL_PRICING_USD = {
  // Google Gemini
  "gemini-helium": [1.5, 7.5],
  "gemini-4-hydrogen": [1.5, 7.5],
  "gemini-4-neon": [3.0, 15.0],
  "gemini-4-carbon": [4.0, 20.0],
  "gemini-3.8-flash": [1.5, 7.5],
  "gemini-3.6-flash": [1.5, 7.5],
  "gemini-3.5-flash-lite": [0.3, 2.5],
  "gemini-3.1-flash-lite": [0.25, 1.5],
  "gemini-2.5-flash-lite": [0.1, 0.4],
  "gemini-transcribe-1": [1.25, 7.5],
  // OpenAI
  "gpt-5": [1.25, 10.0],
  "gpt-5-mini": [0.25, 2.0],
  "gpt-4.1": [2.0, 8.0],
  "gpt-4.1-mini": [0.4, 1.6],
  "gpt-4o": [2.5, 10.0],
  "gpt-4o-mini": [0.15, 0.6],
  o3: [2.0, 8.0],
  "o3-mini": [1.1, 4.4],
  "o4-mini": [1.1, 4.4],
  // Anthropic
  "claude-opus-4-6": [15.0, 75.0],
  "claude-sonnet-4-6": [3.0, 15.0],
  "claude-sonnet-4-5": [3.0, 15.0],
  "claude-3-7-sonnet-latest": [3.0, 15.0],
  "claude-3-5-sonnet-latest": [3.0, 15.0],
  "claude-3-5-haiku-latest": [0.8, 4.0],
  // DeepSeek
  "deepseek-chat": [0.27, 1.1],
  "deepseek-reasoner": [0.55, 2.19],
};

export function estimateCostUsd(model, inputTokens = 0, outputTokens = 0, thoughtsTokens = 0) {
  const [inRate, outRate] = MODEL_PRICING_USD[model] || [0.5, 3.0];
  const totalOut = Math.max(0, Math.trunc(Number(outputTokens || 0))) + Math.max(0, Math.trunc(Number(thoughtsTokens || 0)));
  const totalIn = Math.max(0, Math.trunc(Number(inputTokens || 0)));
  return Number(((totalIn * inRate + totalOut * outRate) / 1_000_000).toFixed(6));
}

export async function getAiBudgetStatus(db = defaultDb, keyVault) {
  const s = await getSettings(db);
  const vault = keyVault ? await keyVault.getPublicStatus() : {
    storage_mode: "none",
    has_stored_vault: false,
    unlocked: false,
    locked: false,
    personal: false,
    available: false,
    ai_user_enabled: false,
    provider: "",
    provider_label: "",
    base_url: "",
    model: "",
    level: s.ai_thinking_level || "LOW",
    idle_lock_min: 15,
  };
  const today = nowDate(s.timezone);
  const reqToday = s.ai_requests_date === today ? Math.trunc(Number(s.ai_requests_today || 0)) : 0;
  const budget = Number(s.ai_monthly_budget_usd || 0);
  const spent = Number(s.ai_spent_usd || 0);
  const remaining = Math.max(0, Number((budget - spent).toFixed(6)));
  const usedPct = budget > 0 ? Number(((spent / budget) * 100).toFixed(1)) : 100;
  const online = typeof navigator === "undefined" || typeof navigator.onLine !== "boolean" ? true : navigator.onLine;
  const hasKey = Boolean(vault.unlocked && vault.available);
  const aiEnabled = Boolean(hasKey && vault.ai_user_enabled && online);

  return {
    ai_enabled: aiEnabled,
    has_api_key: hasKey,
    needs_api_key: !vault.personal,
    needs_unlock: Boolean(vault.locked),
    offline: !online,
    ai_user_enabled: Boolean(vault.ai_user_enabled),
    vault_mode: vault.storage_mode,
    provider: hasKey ? vault.provider : vault.provider || "",
    provider_label: hasKey ? vault.provider_label : vault.provider_label || "",
    base_url: vault.base_url || "",
    model: hasKey ? vault.model : vault.model || "",
    thinking_level: vault.level || s.ai_thinking_level || "LOW",
    monthly_budget_usd: budget,
    spent_usd: Number(spent.toFixed(6)),
    remaining_usd: remaining,
    used_pct: usedPct,
    daily_request_cap: Math.max(0, Math.trunc(Number(s.ai_daily_request_cap || 0))),
    requests_today: reqToday,
    warning: usedPct >= 80,
    note: "Estimated cost using your personal API quota (includes reasoning tokens). Check your provider billing dashboard for exact totals.",
  };
}

export async function checkCanCallAi(db = defaultDb, keyVault, estimatedCostUsd = 0.005) {
  const st = await getAiBudgetStatus(db, keyVault);
  if (st.needs_unlock) {
    return {
      ok: false,
      code: "VAULT_LOCKED",
      status: st,
      error: "Encrypted API key is locked. Enter your vault password in AI settings to unlock it.",
    };
  }
  if (st.needs_api_key || !st.has_api_key) {
    return {
      ok: false,
      code: "NO_API_KEY",
      status: st,
      error: "AI is off: connect your personal API key in AI settings. Calendar and manual planning work offline.",
    };
  }
  if (!st.ai_user_enabled) {
    return {
      ok: false,
      code: "AI_DISABLED",
      status: st,
      error: "AI assistant is disabled in settings. Enable it when you want to send requests.",
    };
  }
  if (st.offline) {
    return {
      ok: false,
      code: "OFFLINE",
      status: st,
      error: "No internet connection. Cloud AI is unavailable offline; all local features continue to work.",
    };
  }
  if (st.daily_request_cap > 0 && st.requests_today >= st.daily_request_cap) {
    return {
      ok: false,
      code: "DAILY_CAP",
      status: st,
      error: `Daily AI request limit reached (${st.daily_request_cap}). Local planner features continue to work.`,
    };
  }
  if (st.monthly_budget_usd <= 0 || st.spent_usd + Math.max(0, estimatedCostUsd) > st.monthly_budget_usd) {
    return {
      ok: false,
      code: "BUDGET_EXCEEDED",
      status: st,
      error: `Request blocked: monthly budget limit reached ($${st.monthly_budget_usd.toFixed(2)}).`,
    };
  }
  return { ok: true, code: "OK", status: st };
}

export async function recordAiUsage(
  db = defaultDb,
  keyVault,
  { model = "", thinkingLevel = "LOW", operation = "ai_chat", inputTokens = 0, outputTokens = 0, thoughtsTokens = 0 } = {}
) {
  const s = await getSettings(db);
  const cost = estimateCostUsd(model, inputTokens, outputTokens, thoughtsTokens);
  const today = nowDate(s.timezone);
  const reqToday = s.ai_requests_date === today ? Math.trunc(Number(s.ai_requests_today || 0)) + 1 : 1;
  const nextSpent = Number((Number(s.ai_spent_usd || 0) + cost).toFixed(6));

  await db.transaction("rw", db.settings, db.ai_usage_log, async () => {
    await updateSettings(db, {
      ai_spent_usd: nextSpent,
      ai_requests_today: reqToday,
      ai_requests_date: today,
    });
    await db.ai_usage_log.add({
      model: String(model || ""),
      thinking_level: String(thinkingLevel || "LOW"),
      operation: String(operation || "ai_chat"),
      input_tokens: Math.max(0, Math.trunc(Number(inputTokens || 0))),
      output_tokens: Math.max(0, Math.trunc(Number(outputTokens || 0))),
      thoughts_tokens: Math.max(0, Math.trunc(Number(thoughtsTokens || 0))),
      cost_usd: cost,
      created_at: nowIso(s.timezone),
    });
  });

  return {
    cost_usd: cost,
    status: await getAiBudgetStatus(db, keyVault),
  };
}

export function buildConsentProviderKey(provider, host = "") {
  const p = String(provider || "google").toLowerCase();
  return host ? `${p}:${String(host).toLowerCase()}` : p;
}

export async function getAiConsent(db = defaultDb) {
  try {
    const row = await db.app_meta.get(CONSENT_META_KEY);
    if (row && row.value && typeof row.value === "object") {
      return {
        accepted_providers:
          row.value.accepted_providers && typeof row.value.accepted_providers === "object"
            ? { ...row.value.accepted_providers }
            : {},
      };
    }
  } catch {
    // Non-fatal
  }
  return { accepted_providers: {} };
}

export async function hasConsentForProvider(db = defaultDb, providerKey) {
  const consent = await getAiConsent(db);
  return Boolean(consent.accepted_providers && consent.accepted_providers[providerKey]);
}

export async function recordAiConsent(db = defaultDb, { providerKey, host = "" } = {}) {
  if (!providerKey) throw new Error("providerKey is required.");
  const consent = await getAiConsent(db);
  consent.accepted_providers[providerKey] = {
    accepted_at: nowIso(),
    host: String(host || ""),
  };
  await db.app_meta.put({
    key: CONSENT_META_KEY,
    value: consent,
    updated_at: nowIso(),
  });
  return consent;
}

export async function revokeAiConsent(db = defaultDb) {
  await db.app_meta.delete(CONSENT_META_KEY);
  return { accepted_providers: {} };
}
