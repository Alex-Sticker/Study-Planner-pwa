/**
 * Unified BYOK AIProvider interface for browser-native direct calls.
 * Ported from reference/app/services/llm_providers.py with strict security & CORS honesty:
 *   - NEVER embeds API keys in URLs (Google Gemini uses x-goog-api-key header only).
 *   - ALWAYS passes cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer".
 *   - NEVER bypasses provider CORS restrictions; honestly flags restricted endpoints (DeepSeek).
 *   - Strictly redacts API keys from all errors and responses.
 */
import { bytesToBase64 } from "../domain/pdfExtractor.js";
import { redactSecrets } from "../security/keyVault.js";

export const VALID_PROVIDERS = ["google", "openai", "anthropic", "deepseek", "custom"];

export const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
export const OPENAI_API_BASE = "https://api.openai.com/v1";
export const ANTHROPIC_API_BASE = "https://api.anthropic.com/v1";
export const DEEPSEEK_API_BASE = "https://api.deepseek.com/v1";

export const PROVIDER_SPECS = {
  google: {
    id: "google",
    label: "Google Gemini",
    apiBase: GEMINI_API_BASE,
    host: "generativelanguage.googleapis.com",
    directBrowserSupport: "direct_with_caveats",
    corsNoteKey: "provCorsGoogle",
  },
  anthropic: {
    id: "anthropic",
    label: "Anthropic (Claude)",
    apiBase: ANTHROPIC_API_BASE,
    host: "api.anthropic.com",
    directBrowserSupport: "cors_header",
    corsNoteKey: "provCorsAnthropic",
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    apiBase: OPENAI_API_BASE,
    host: "api.openai.com",
    directBrowserSupport: "direct_with_caveats",
    corsNoteKey: "provCorsOpenai",
  },
  deepseek: {
    id: "deepseek",
    label: "DeepSeek",
    apiBase: DEEPSEEK_API_BASE,
    host: "api.deepseek.com",
    directBrowserSupport: "cors_restricted",
    corsNoteKey: "provCorsDeepseek",
  },
  custom: {
    id: "custom",
    label: "OpenAI-compatible",
    apiBase: "",
    host: "",
    directBrowserSupport: "custom",
    corsNoteKey: "provCorsCustom",
  },
};

export const PROVIDER_LABELS = Object.fromEntries(
  Object.values(PROVIDER_SPECS).map((spec) => [spec.id, spec.label])
);

export const GEMINI_LEVELS = {
  "gemini-helium": ["MINIMAL", "LOW", "MEDIUM", "HIGH", "XHIGH"],
  "gemini-4-neon": ["LOW", "MEDIUM", "HIGH", "XHIGH"],
  "gemini-4-hydrogen": ["LOW", "MEDIUM", "HIGH", "XHIGH"],
  "gemini-4-carbon": ["LOW", "MEDIUM", "HIGH"],
  "gemini-3.8-flash": ["LOW", "MEDIUM", "HIGH"],
  "gemini-3.6-flash": ["MINIMAL", "LOW", "MEDIUM", "HIGH"],
  "gemini-3.5-flash-lite": ["MINIMAL", "LOW", "MEDIUM", "HIGH"],
  "gemini-3.1-flash-lite": ["MINIMAL", "LOW", "MEDIUM", "HIGH"],
  "gemini-3.1-pro-preview": ["LOW", "MEDIUM", "HIGH"],
  "gemini-3-flash-preview": ["MINIMAL", "LOW", "MEDIUM", "HIGH"],
  "gemini-3-pro-preview": ["LOW", "HIGH"],
};

export const OPENAI_FALLBACK_MODELS = {
  "gpt-5": ["LOW", "MEDIUM", "HIGH"],
  "gpt-5-mini": ["LOW", "MEDIUM", "HIGH"],
  "gpt-4.1": ["OFF"],
  "gpt-4.1-mini": ["OFF"],
  "gpt-4o": ["OFF"],
  "gpt-4o-mini": ["OFF"],
  "o4-mini": ["LOW", "MEDIUM", "HIGH"],
  o3: ["LOW", "MEDIUM", "HIGH"],
  "o3-mini": ["LOW", "MEDIUM", "HIGH"],
};

export const ANTHROPIC_FALLBACK_MODELS = {
  "claude-opus-4-6": ["OFF", "LOW", "MEDIUM", "HIGH"],
  "claude-sonnet-4-6": ["OFF", "LOW", "MEDIUM", "HIGH"],
  "claude-sonnet-4-5": ["OFF", "LOW", "MEDIUM", "HIGH"],
  "claude-3-7-sonnet-latest": ["OFF", "LOW", "MEDIUM", "HIGH"],
  "claude-3-5-sonnet-latest": ["OFF"],
  "claude-3-5-haiku-latest": ["OFF"],
};

export const DEEPSEEK_FALLBACK_MODELS = {
  "deepseek-chat": ["OFF"],
  "deepseek-reasoner": ["MEDIUM", "HIGH"],
};

const GEMINI_EXCLUDED_TOKENS = [
  "embedding", "imagen", "veo", "tts", "aqa", "robotics", "bison", "gecko", "learnlm",
];
const OPENAI_EXCLUDED_TOKENS = [
  "embedding", "whisper", "tts", "dall-e", "moderation", "realtime", "audio",
  "transcribe", "image", "search", "babbage", "davinci",
];

const THINK_TAG_RE = /<think>[\s\S]*?<\/think>/gi;
const CODE_FENCE_RE = /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/i;

function isPrivateIpv4(host) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const nums = m.slice(1).map(Number);
  if (nums.some((n) => n < 0 || n > 255)) return true;
  const [a, b] = nums;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a >= 224) return true;
  return false;
}

export function validateCustomBaseUrl(rawUrl) {
  const url = String(rawUrl || "").trim().replace(/\/+$/, "");
  if (!url) {
    throw new Error("Custom provider requires a Base URL (e.g. https://openrouter.ai/api/v1).");
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Invalid Base URL.");
  }
  const scheme = parsed.protocol.toLowerCase();
  const host = parsed.hostname.trim().toLowerCase();
  if (!host) throw new Error("Invalid Base URL.");
  if (parsed.username || parsed.password) {
    throw new Error("Credentials inside Base URL are forbidden.");
  }
  const isLocalhost = host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
  if (scheme !== "https:" && !(scheme === "http:" && isLocalhost)) {
    throw new Error("Base URL must start with https:// (http:// is allowed only for localhost).");
  }
  if (host === "metadata.google.internal" || host === "metadata" || host === "0.0.0.0") {
    throw new Error("This host is blocked for security reasons.");
  }
  if (!isLocalhost && isPrivateIpv4(host)) {
    throw new Error("Private and link-local IP addresses are blocked.");
  }
  return url;
}

export function normalizeProvider(provider) {
  const p = String(provider || "auto").trim().toLowerCase();
  return VALID_PROVIDERS.includes(p) ? p : "auto";
}

export function detectProviderFromKey(apiKey, requestedProvider = "auto", baseUrl = "") {
  const req = normalizeProvider(requestedProvider);
  const cleanUrl = String(baseUrl || "").trim();
  if (req === "custom") {
    return { provider: "custom", baseUrl: validateCustomBaseUrl(cleanUrl) };
  }
  if (["google", "openai", "anthropic", "deepseek"].includes(req)) {
    return { provider: req, baseUrl: "" };
  }
  if (cleanUrl) {
    return { provider: "custom", baseUrl: validateCustomBaseUrl(cleanUrl) };
  }
  const key = String(apiKey || "").trim();
  if (key.startsWith("AIza")) return { provider: "google", baseUrl: "" };
  if (key.startsWith("sk-ant-")) return { provider: "anthropic", baseUrl: "" };
  if (key.startsWith("sk-or-")) return { provider: "custom", baseUrl: "https://openrouter.ai/api/v1" };
  if (key.startsWith("gsk_")) return { provider: "custom", baseUrl: "https://api.groq.com/openai/v1" };
  if (key.startsWith("xai-")) return { provider: "custom", baseUrl: "https://api.x.ai/v1" };
  if (key.startsWith("sk-")) return { provider: "openai", baseUrl: "" };
  return { provider: "google", baseUrl: "" };
}

export function getFallbackModelsForProvider(provider) {
  const p = normalizeProvider(provider);
  if (p === "google") {
    return {
      "gemini-2.5-flash-lite": ["MINIMAL", "LOW", "MEDIUM", "HIGH"],
      "gemini-3.5-flash-lite": ["MINIMAL", "LOW", "MEDIUM", "HIGH"],
      "gemini-3.8-flash": ["LOW", "MEDIUM", "HIGH"],
      "gemini-helium": ["MINIMAL", "LOW", "MEDIUM", "HIGH", "XHIGH"],
    };
  }
  if (p === "openai") return { ...OPENAI_FALLBACK_MODELS };
  if (p === "anthropic") return { ...ANTHROPIC_FALLBACK_MODELS };
  if (p === "deepseek") return { ...DEEPSEEK_FALLBACK_MODELS };
  return { "custom-model": ["OFF", "LOW", "MEDIUM", "HIGH"] };
}

export function listProviderSpecs() {
  return VALID_PROVIDERS.map((id) => ({
    id,
    label: PROVIDER_SPECS[id].label,
    host: PROVIDER_SPECS[id].host,
    direct_browser_support: PROVIDER_SPECS[id].directBrowserSupport,
    cors_note_key: PROVIDER_SPECS[id].corsNoteKey,
  }));
}

function levelsForGoogleModel(name, methods = null) {
  if (Array.isArray(methods) && !methods.includes("generateContent")) return null;
  if (GEMINI_LEVELS[name]) return [...GEMINI_LEVELS[name]];
  const low = String(name || "").toLowerCase();
  if (GEMINI_EXCLUDED_TOKENS.some((tok) => low.includes(tok))) return null;
  if (/^gemini-(2|3|4)(\.|-|$)/.test(low)) {
    return low.includes("lite") ? ["MINIMAL", "LOW", "MEDIUM", "HIGH"] : ["LOW", "MEDIUM", "HIGH"];
  }
  return null;
}

function levelsForOpenaiModel(modelId) {
  const low = String(modelId || "").toLowerCase();
  if (OPENAI_EXCLUDED_TOKENS.some((tok) => low.includes(tok))) return null;
  if (/^(o1|o3|o4|gpt-5)/.test(low)) return ["LOW", "MEDIUM", "HIGH"];
  if (/^(gpt-4\.1|gpt-4o|chatgpt-)/.test(low)) return ["OFF"];
  return null;
}

function levelsForAnthropicModel(modelId) {
  const low = String(modelId || "").toLowerCase();
  if (!low.startsWith("claude-")) return null;
  if (/claude-(opus-4|sonnet-4|3-7-sonnet|4-)/.test(low)) return ["OFF", "LOW", "MEDIUM", "HIGH"];
  return ["OFF"];
}

function isOpenaiReasoningModel(modelId) {
  return /^(o1|o3|o4|gpt-5)/.test(String(modelId || "").toLowerCase());
}

function isDeepseekReasoner(modelId) {
  const low = String(modelId || "").toLowerCase();
  return low.includes("reasoner") || low.includes("r1");
}

function resolveProviderBase(provider, customBaseUrl) {
  if (provider === "openai") return OPENAI_API_BASE;
  if (provider === "deepseek") return DEEPSEEK_API_BASE;
  if (provider === "anthropic") return ANTHROPIC_API_BASE;
  if (provider === "google") return GEMINI_API_BASE;
  return validateCustomBaseUrl(customBaseUrl);
}

export function extractJsonObject(rawText) {
  let cleaned = String(rawText || "").replace(THINK_TAG_RE, "").trim();
  const fence = CODE_FENCE_RE.exec(cleaned);
  if (fence) cleaned = fence[1].trim();
  if (!cleaned) return { parsed: null, cleanedText: "" };
  try {
    const obj = JSON.parse(cleaned);
    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      return { parsed: obj, cleanedText: cleaned };
    }
  } catch {
    // Fall through to balanced scan
  }
  const start = cleaned.indexOf("{");
  if (start !== -1) {
    let depth = 0;
    let inStr = false;
    let escaped = false;
    for (let i = start; i < cleaned.length; i += 1) {
      const ch = cleaned[i];
      if (inStr) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inStr = false;
      } else if (ch === '"') {
        inStr = true;
      } else if (ch === "{") {
        depth += 1;
      } else if (ch === "}") {
        depth -= 1;
        if (depth === 0) {
          try {
            const obj = JSON.parse(cleaned.slice(start, i + 1));
            if (obj && typeof obj === "object" && !Array.isArray(obj)) {
              return { parsed: obj, cleanedText: cleaned };
            }
          } catch {
            break;
          }
        }
      }
    }
  }
  return { parsed: null, cleanedText: cleaned };
}

function downgradeLevel(level, allowedLevels) {
  const lvl = String(level || "LOW").toUpperCase();
  if (!["XHIGH", "HIGH", "MEDIUM"].includes(lvl)) return null;
  if (Array.isArray(allowedLevels) && allowedLevels.length) {
    for (const pref of ["LOW", "MINIMAL", "OFF"]) {
      if (allowedLevels.includes(pref) && pref !== lvl) return pref;
    }
    return null;
  }
  return "LOW";
}

function friendlyHttpError(provider, statusCode, apiKey = "", rawDetail = "") {
  const label = PROVIDER_LABELS[provider] || provider;
  if (statusCode === 401 || statusCode === 403) {
    return `API key rejected by ${label} (HTTP ${statusCode}). Check your key in AI settings.`;
  }
  if (statusCode === 429) {
    return `Rate limit or quota exceeded at ${label} (HTTP 429). Please retry later.`;
  }
  if (statusCode === 404) {
    return `Selected model is unavailable for this key at ${label} (HTTP 404). Re-check model settings.`;
  }
  if (statusCode === 400) {
    const safe = redactSecrets(rawDetail, apiKey).slice(0, 180);
    return `${label} rejected the request (HTTP 400).${safe ? ` ${safe}` : ""}`;
  }
  return `${label} is temporarily unavailable (HTTP ${statusCode}).`;
}

function makeCorsOrNetworkError(provider, err, apiKey) {
  const spec = PROVIDER_SPECS[provider] || PROVIDER_SPECS.custom;
  const msg = redactSecrets(err?.message || String(err || ""), apiKey);
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      message: "No internet connection. AI is unavailable while offline; all local planner features continue to work.",
      offline: true,
      corsOrNetwork: true,
    };
  }
  if (spec.directBrowserSupport === "cors_restricted") {
    return {
      message:
        `Direct browser request to ${spec.label} was blocked by CORS/network rules. ` +
        `Use a CORS-enabled OpenAI-compatible endpoint (e.g. OpenRouter or local Ollama) under Custom instead.`,
      offline: false,
      corsOrNetwork: true,
    };
  }
  return {
    message:
      `Network or CORS error contacting ${spec.label}. ` +
      `Browser extensions, firewalls, or provider CORS rules may block direct calls.${msg ? ` (${msg.slice(0, 80)})` : ""}`,
    offline: false,
    corsOrNetwork: true,
  };
}

function createTimeoutSignal(timeoutMs, externalSignal) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error("timeout"));
  }, timeoutMs);
  if (timer && typeof timer.unref === "function") timer.unref();
  let onExtAbort = null;
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      onExtAbort = () => controller.abort(externalSignal.reason);
      externalSignal.addEventListener("abort", onExtAbort, { once: true });
    }
  }
  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timer);
      if (externalSignal && onExtAbort) {
        externalSignal.removeEventListener("abort", onExtAbort);
      }
    },
  };
}

function safeBytesToB64(data) {
  if (!data) return "";
  if (typeof data === "string") return data;
  return bytesToBase64(data);
}

export function getAIProvider(providerId, { baseUrl = "", fetchImpl = null } = {}) {
  const prov = normalizeProvider(providerId) === "auto" ? "google" : normalizeProvider(providerId);
  const spec = PROVIDER_SPECS[prov] || PROVIDER_SPECS.custom;
  const doFetch = fetchImpl || ((...args) => globalThis.fetch(...args));
  const resolvedBase = prov === "custom" ? validateCustomBaseUrl(baseUrl) : spec.apiBase;
  let host = spec.host;
  if (prov === "custom") {
    try {
      host = new URL(resolvedBase).host;
    } catch {
      host = "";
    }
  }

  async function safeFetch(url, init, apiKey, timeoutMs, externalSignal) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      const err = new Error("Offline");
      err.isOffline = true;
      throw err;
    }
    if (apiKey && apiKey.length >= 8 && url.includes(apiKey)) {
      throw new Error("Refusing to send API key inside request URL.");
    }
    const { signal, cleanup } = createTimeoutSignal(timeoutMs, externalSignal);
    try {
      const resp = await doFetch(url, {
        ...init,
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal,
      });
      return resp;
    } finally {
      cleanup();
    }
  }

  async function discoverModels(apiKey, { signal, timeoutMs = 15000 } = {}) {
    const cleanKey = String(apiKey || "").trim();
    if (!cleanKey || cleanKey.length < 8 || cleanKey.length > 512 || /\s/.test(cleanKey)) {
      throw new Error("Check your API key format (no spaces, min 8 characters).");
    }

    try {
      if (prov === "google") {
        // Key strictly in x-goog-api-key header — NEVER in ?key= URL parameter!
        const found = {};
        let pageToken = "";
        for (let pageIdx = 0; pageIdx < 4; pageIdx += 1) {
          const qs = pageToken
            ? `?pageSize=1000&pageToken=${encodeURIComponent(pageToken)}`
            : "?pageSize=1000";
          const resp = await safeFetch(
            `${GEMINI_API_BASE}/models${qs}`,
            { method: "GET", headers: { "x-goog-api-key": cleanKey } },
            cleanKey,
            timeoutMs,
            signal
          );
          if (!resp.ok) {
            const raw = await resp.text().catch(() => "");
            throw new Error(friendlyHttpError(prov, resp.status, cleanKey, raw));
          }
          const data = await resp.json();
          for (const item of data?.models || []) {
            const name = String(item?.name || "").replace(/^models\//, "");
            const lvls = levelsForGoogleModel(name, item?.supportedGenerationMethods || null);
            if (lvls) found[name] = lvls;
          }
          pageToken = data?.nextPageToken || "";
          if (!pageToken) break;
        }
        return Object.keys(found).length ? found : getFallbackModelsForProvider("google");
      }

      if (prov === "anthropic") {
        const resp = await safeFetch(
          `${ANTHROPIC_API_BASE}/models?limit=100`,
          {
            method: "GET",
            headers: {
              "x-api-key": cleanKey,
              "anthropic-version": "2023-06-01",
              "anthropic-dangerous-direct-browser-access": "true",
            },
          },
          cleanKey,
          timeoutMs,
          signal
        );
        if (!resp.ok) {
          const raw = await resp.text().catch(() => "");
          throw new Error(friendlyHttpError(prov, resp.status, cleanKey, raw));
        }
        const data = await resp.json();
        const found = {};
        for (const item of data?.data || []) {
          const mid = String(item?.id || "");
          const lvls = levelsForAnthropicModel(mid);
          if (lvls) found[mid] = lvls;
        }
        return Object.keys(found).length ? found : { ...ANTHROPIC_FALLBACK_MODELS };
      }

      // OpenAI, DeepSeek, Custom (OpenAI-compatible GET /models)
      const resp = await safeFetch(
        `${resolvedBase}/models`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${cleanKey}` },
        },
        cleanKey,
        timeoutMs,
        signal
      );
      if ((resp.status === 404 || resp.status === 405) && prov === "custom") {
        return { "custom-model": ["OFF", "LOW", "MEDIUM", "HIGH"] };
      }
      if (!resp.ok) {
        const raw = await resp.text().catch(() => "");
        throw new Error(friendlyHttpError(prov, resp.status, cleanKey, raw));
      }
      const data = await resp.json();
      const items = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
      const found = {};
      if (prov === "openai") {
        for (const item of items) {
          const mid = String(item?.id || "");
          const lvls = levelsForOpenaiModel(mid);
          if (lvls) found[mid] = lvls;
        }
        return Object.keys(found).length ? found : { ...OPENAI_FALLBACK_MODELS };
      }
      if (prov === "deepseek") {
        for (const item of items) {
          const mid = String(item?.id || "");
          if (!mid) continue;
          found[mid] = isDeepseekReasoner(mid) ? ["MEDIUM", "HIGH"] : ["OFF"];
        }
        for (const [k, v] of Object.entries(DEEPSEEK_FALLBACK_MODELS)) {
          if (!found[k]) found[k] = [...v];
        }
        return found;
      }
      const ids = Array.from(
        new Set(items.map((it) => String(it?.id || "").trim()).filter(Boolean))
      ).sort();
      for (const mid of ids.slice(0, 80)) {
        found[mid] = ["OFF", "LOW", "MEDIUM", "HIGH"];
      }
      return Object.keys(found).length ? found : { "custom-model": ["OFF", "LOW", "MEDIUM", "HIGH"] };
    } catch (err) {
      if (err?.isOffline || err instanceof TypeError) {
        const mapped = makeCorsOrNetworkError(prov, err, cleanKey);
        const wrapped = new Error(mapped.message);
        wrapped.corsOrNetwork = mapped.corsOrNetwork;
        wrapped.offline = mapped.offline;
        throw wrapped;
      }
      throw new Error(redactSecrets(err?.message || `Failed to test ${spec.label}.`, cleanKey));
    }
  }

  async function invokeSingle({
    apiKey,
    model,
    thinkingLevel,
    systemPrompt,
    history,
    userPartsExtra,
    userText,
    attachments,
    maxTokens,
    timeoutMs,
    signal,
  }) {
    if (prov === "google") {
      const contents = [];
      for (const h of history) {
        const role = h.role === "model" || h.role === "assistant" ? "model" : "user";
        const txt = String(h.text || "").trim();
        if (txt) contents.push({ role, parts: [{ text: txt }] });
      }
      const parts = [...userPartsExtra];
      if (userText) parts.push({ text: userText });
      for (const att of attachments) {
        if (att.text_hint) parts.push({ text: String(att.text_hint) });
        if (att.bytes && att.mime_type) {
          parts.push({
            inlineData: {
              mimeType: String(att.mime_type),
              data: safeBytesToB64(att.bytes),
            },
          });
        }
      }
      contents.push({ role: "user", parts });
      const genCfg = {
        responseMimeType: "application/json",
        maxOutputTokens: maxTokens,
      };
      if (thinkingLevel && thinkingLevel !== "OFF") {
        genCfg.thinkingConfig = { thinkingLevel };
      }
      const resp = await safeFetch(
        `${GEMINI_API_BASE}/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "x-goog-api-key": apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: genCfg,
          }),
        },
        apiKey,
        timeoutMs,
        signal
      );
      const rawBody = await resp.text();
      if (!resp.ok) throw new Error(friendlyHttpError(prov, resp.status, apiKey, rawBody));
      if (apiKey.length >= 12 && rawBody.includes(apiKey)) {
        throw new Error("Rejected invalid response from Google Gemini.");
      }
      const body = JSON.parse(rawBody);
      const cand = Array.isArray(body?.candidates) ? body.candidates[0] || {} : {};
      const candParts = cand?.content?.parts || [];
      const rawText = candParts
        .filter((p) => p && typeof p === "object" && !p.thought)
        .map((p) => String(p.text || ""))
        .join("");
      const usage = body?.usageMetadata || {};
      return {
        rawText,
        finishReason: String(cand.finishReason || ""),
        inputTokens: Math.trunc(Number(usage.promptTokenCount || 0)),
        outputTokens: Math.trunc(Number(usage.candidatesTokenCount || 0)),
        thoughtsTokens: Math.trunc(Number(usage.thoughtsTokenCount || 0)),
      };
    }

    if (prov === "anthropic") {
      const messages = [];
      for (const h of history) {
        const role = h.role === "model" || h.role === "assistant" ? "assistant" : "user";
        const txt = String(h.text || "").trim();
        if (!txt) continue;
        if (messages.length && messages[messages.length - 1].role === role) {
          messages[messages.length - 1].content = `${messages[messages.length - 1].content}\n\n${txt}`;
        } else {
          messages.push({ role, content: txt });
        }
      }
      if (messages.length && messages[0].role !== "user") messages.shift();

      const contentBlocks = [];
      for (const p of userPartsExtra) {
        if (p?.text) contentBlocks.push({ type: "text", text: String(p.text) });
      }
      if (userText) contentBlocks.push({ type: "text", text: userText });
      for (const att of attachments) {
        if (att.text_hint) contentBlocks.push({ type: "text", text: String(att.text_hint) });
        const mime = String(att.mime_type || "").toLowerCase();
        if (att.bytes && ["image/jpeg", "image/png", "image/gif", "image/webp"].includes(mime)) {
          contentBlocks.push({
            type: "image",
            source: { type: "base64", media_type: mime, data: safeBytesToB64(att.bytes) },
          });
        } else if (att.bytes && mime === "application/pdf") {
          contentBlocks.push({
            type: "document",
            source: { type: "base64", media_type: "application/pdf", data: safeBytesToB64(att.bytes) },
          });
        } else if (att.bytes && mime.startsWith("audio/")) {
          contentBlocks.push({
            type: "text",
            text: "[Audio attached — Anthropic does not process audio directly; use browser voice dictation.]",
          });
        }
      }
      if (messages.length && messages[messages.length - 1].role === "user") {
        const prev = messages[messages.length - 1].content;
        const prevBlocks = typeof prev === "string" ? [{ type: "text", text: prev }] : [...prev];
        messages[messages.length - 1].content = [...prevBlocks, ...contentBlocks];
      } else {
        messages.push({ role: "user", content: contentBlocks });
      }

      const payload = {
        model,
        system: systemPrompt,
        messages,
        max_tokens: maxTokens,
      };
      const budgets = { LOW: 1500, MEDIUM: 4000, HIGH: 8000, XHIGH: 12000 };
      if (budgets[thinkingLevel] && /claude-(opus-4|sonnet-4|3-7-sonnet|4-)/.test(model.toLowerCase())) {
        const budget = budgets[thinkingLevel];
        payload.thinking = { type: "enabled", budget_tokens: budget };
        payload.max_tokens = Math.max(maxTokens, budget + 4096);
      }

      const resp = await safeFetch(
        `${ANTHROPIC_API_BASE}/messages`,
        {
          method: "POST",
          headers: {
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
            "anthropic-dangerous-direct-browser-access": "true",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
        apiKey,
        timeoutMs,
        signal
      );
      const rawBody = await resp.text();
      if (!resp.ok) throw new Error(friendlyHttpError(prov, resp.status, apiKey, rawBody));
      if (apiKey.length >= 12 && rawBody.includes(apiKey)) {
        throw new Error("Rejected invalid response from Anthropic.");
      }
      const body = JSON.parse(rawBody);
      const blocks = Array.isArray(body?.content) ? body.content : [];
      const rawText = blocks
        .filter((b) => b && typeof b === "object" && b.type === "text")
        .map((b) => String(b.text || ""))
        .join("");
      const usage = body?.usage || {};
      return {
        rawText,
        finishReason: String(body?.stop_reason || ""),
        inputTokens: Math.trunc(Number(usage.input_tokens || 0)),
        outputTokens: Math.trunc(Number(usage.output_tokens || 0)),
        thoughtsTokens: 0,
      };
    }

    // OpenAI / DeepSeek / Custom OpenAI-compatible
    const messages = [{ role: "system", content: systemPrompt }];
    for (const h of history) {
      const role = h.role === "model" || h.role === "assistant" ? "assistant" : "user";
      const txt = String(h.text || "").trim();
      if (txt) messages.push({ role, content: txt });
    }
    const textChunks = userPartsExtra.filter((p) => p?.text).map((p) => String(p.text));
    if (userText) textChunks.push(userText);
    const imageBlocks = [];
    for (const att of attachments) {
      if (att.text_hint) textChunks.push(String(att.text_hint));
      const mime = String(att.mime_type || "").toLowerCase();
      if (att.bytes && mime.startsWith("image/")) {
        imageBlocks.push({
          type: "image_url",
          image_url: { url: `data:${mime};base64,${safeBytesToB64(att.bytes)}` },
        });
      } else if (att.bytes && mime.startsWith("audio/")) {
        textChunks.push("[Audio attached — this provider does not read audio files in chat; use browser voice dictation.]");
      } else if (att.bytes && mime === "application/pdf" && !att.text_hint) {
        textChunks.push("[PDF attached without embedded text layer.]");
      }
    }
    const combinedText = textChunks.filter((c) => c.trim()).join("\n\n");
    messages.push({
      role: "user",
      content: imageBlocks.length ? [{ type: "text", text: combinedText }, ...imageBlocks] : combinedText,
    });

    const payload = { model, messages };
    const isOaiReason = prov === "openai" && isOpenaiReasoningModel(model);
    const isDsReason = prov === "deepseek" && isDeepseekReasoner(model);
    if (isOaiReason) {
      payload.max_completion_tokens = maxTokens;
      if (["LOW", "MEDIUM", "HIGH", "XHIGH"].includes(thinkingLevel)) {
        payload.reasoning_effort = thinkingLevel === "XHIGH" ? "high" : thinkingLevel.toLowerCase();
      }
      payload.response_format = { type: "json_object" };
    } else if (isDsReason) {
      payload.max_tokens = maxTokens;
    } else {
      payload.max_tokens = maxTokens;
      if (prov === "openai" || prov === "deepseek") {
        payload.response_format = { type: "json_object" };
      }
    }

    const resp = await safeFetch(
      `${resolvedBase}/chat/completions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
      apiKey,
      timeoutMs,
      signal
    );
    const rawBody = await resp.text();
    if (!resp.ok) throw new Error(friendlyHttpError(prov, resp.status, apiKey, rawBody));
    if (apiKey.length >= 12 && rawBody.includes(apiKey)) {
      throw new Error(`Rejected invalid response from ${spec.label}.`);
    }
    const body = JSON.parse(rawBody);
    const choice = Array.isArray(body?.choices) ? body.choices[0] || {} : {};
    const msgContent = choice?.message?.content;
    const rawText = Array.isArray(msgContent)
      ? msgContent.filter((b) => b && b.type === "text").map((b) => String(b.text || "")).join("")
      : String(msgContent || "");
    const usage = body?.usage || {};
    return {
      rawText,
      finishReason: String(choice.finish_reason || ""),
      inputTokens: Math.trunc(Number(usage.prompt_tokens || 0)),
      outputTokens: Math.trunc(Number(usage.completion_tokens || 0)),
      thoughtsTokens: Math.trunc(Number(usage?.completion_tokens_details?.reasoning_tokens || 0)),
    };
  }

  async function generateJson({
    apiKey,
    model,
    thinkingLevel = "LOW",
    systemPrompt = "",
    history = [],
    userPartsExtra = [],
    userText = "",
    attachments = [],
    allowedLevels = null,
    maxTokens = 8192,
    timeoutMs = 95000,
    allowDowngradeRetry = true,
    signal = null,
  }) {
    const cleanKey = String(apiKey || "").trim();
    const lvl = String(thinkingLevel || "LOW").toUpperCase();
    const attempts = [{ level: lvl, timeoutMs }];
    const fallback = allowDowngradeRetry ? downgradeLevel(lvl, allowedLevels) : null;
    if (fallback) attempts.push({ level: fallback, timeoutMs: Math.min(60000, timeoutMs) });

    let lastError = null;
    let lastCors = false;
    let lastOffline = false;
    let usedLevel = lvl;

    for (let i = 0; i < attempts.length; i += 1) {
      const attempt = attempts[i];
      try {
        const res = await invokeSingle({
          apiKey: cleanKey,
          model,
          thinkingLevel: attempt.level,
          systemPrompt,
          history,
          userPartsExtra,
          userText,
          attachments,
          maxTokens,
          timeoutMs: attempt.timeoutMs,
          signal,
        });
        const { parsed, cleanedText } = extractJsonObject(res.rawText);
        usedLevel = attempt.level;
        const finish = String(res.finishReason || "").toUpperCase();
        const truncated = finish === "MAX_TOKENS" || finish === "LENGTH";
        if (!parsed && truncated && !cleanedText && i + 1 < attempts.length) {
          continue;
        }
        return {
          ok: true,
          provider: prov,
          model,
          thinking_level: usedLevel,
          downgraded_from: i > 0 ? lvl : null,
          parsed,
          cleaned_text: redactSecrets(cleanedText, cleanKey),
          input_tokens: res.inputTokens,
          output_tokens: res.outputTokens,
          thoughts_tokens: res.thoughtsTokens,
          finish_reason: res.finishReason,
        };
      } catch (err) {
        if (signal?.aborted) {
          return { ok: false, provider: prov, thinking_level: usedLevel, error: "Request cancelled.", aborted: true };
        }
        if (err?.isOffline || err instanceof TypeError) {
          const mapped = makeCorsOrNetworkError(prov, err, cleanKey);
          lastError = mapped.message;
          lastCors = mapped.corsOrNetwork;
          lastOffline = mapped.offline;
          break;
        }
        const isTimeout = err?.name === "AbortError" || String(err?.message || "").toLowerCase().includes("timeout");
        if (isTimeout && i + 1 < attempts.length) continue;
        lastError = isTimeout
          ? `Model (${spec.label}) timed out. Try lowering thinking depth (LOW/OFF).`
          : redactSecrets(err?.message || `${spec.label} is temporarily unavailable.`, cleanKey);
        break;
      }
    }

    return {
      ok: false,
      provider: prov,
      thinking_level: usedLevel,
      error: lastError || `${spec.label} returned no response.`,
      cors_or_network_error: lastCors,
      offline: lastOffline,
    };
  }

  async function transcribeAudio({
    apiKey,
    model,
    fileBytes,
    mimeType = "audio/webm",
    langHint = "ru",
    allowedLevels = null,
    signal = null,
    timeoutMs = 60000,
  }) {
    const cleanKey = String(apiKey || "").trim();
    const cleanMime = String(mimeType || "audio/webm").split(";")[0].trim() || "audio/webm";
    if (prov === "anthropic" || prov === "deepseek") {
      throw new Error(
        "This provider does not support audio transcription. Use browser voice dictation or Google Gemini / OpenAI."
      );
    }
    try {
      if (prov === "google") {
        const lvls = Array.isArray(allowedLevels) && allowedLevels.length ? allowedLevels : ["LOW"];
        const transcribeLevel = lvls.includes("MINIMAL") ? "MINIMAL" : lvls.includes("LOW") ? "LOW" : lvls[0];
        const resp = await safeFetch(
          `${GEMINI_API_BASE}/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: { "x-goog-api-key": cleanKey, "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text:
                      "Transcribe the audio verbatim with punctuation in the spoken language (RU/UK/FR/EN). " +
                      "Return ONLY the recognized text without labels or quotes. Return empty string if silent.",
                  },
                ],
              },
              contents: [
                {
                  role: "user",
                  parts: [
                    { text: `Interface language hint: ${langHint || "ru"}. Transcribe verbatim.` },
                    { inlineData: { mimeType: cleanMime, data: safeBytesToB64(fileBytes) } },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0,
                thinkingConfig: { thinkingLevel: transcribeLevel },
              },
            }),
          },
          cleanKey,
          timeoutMs,
          signal
        );
        const rawBody = await resp.text();
        if (!resp.ok) throw new Error(friendlyHttpError(prov, resp.status, cleanKey, rawBody));
        if (cleanKey.length >= 12 && rawBody.includes(cleanKey)) {
          throw new Error("Rejected invalid response from Google Gemini.");
        }
        const body = JSON.parse(rawBody);
        const parts = body?.candidates?.[0]?.content?.parts || [];
        const text = parts.filter((p) => p && !p.thought).map((p) => String(p.text || "")).join("").trim();
        const usage = body?.usageMetadata || {};
        return {
          text,
          model,
          thinking_level: transcribeLevel,
          input_tokens: Math.trunc(Number(usage.promptTokenCount || 0)),
          output_tokens: Math.trunc(Number(usage.candidatesTokenCount || 0)),
          thoughts_tokens: Math.trunc(Number(usage.thoughtsTokenCount || 0)),
        };
      }

      // OpenAI / Custom Whisper
      const ext = cleanMime.includes("mp4") ? "m4a" : cleanMime.includes("ogg") ? "ogg" : cleanMime.includes("wav") ? "wav" : "webm";
      const code = String(langHint || "ru").split("-")[0].toLowerCase();
      const langCode = ["ru", "uk", "fr", "en"].includes(code) ? code : "ru";
      const fd = new FormData();
      fd.append("file", new Blob([fileBytes], { type: cleanMime }), `dictation.${ext}`);
      fd.append("model", "whisper-1");
      fd.append("language", langCode);
      const resp = await safeFetch(
        `${resolvedBase}/audio/transcriptions`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${cleanKey}` },
          body: fd,
        },
        cleanKey,
        timeoutMs,
        signal
      );
      const rawBody = await resp.text();
      if (!resp.ok) throw new Error(friendlyHttpError(prov, resp.status, cleanKey, rawBody));
      const body = JSON.parse(rawBody);
      return {
        text: String(body?.text || "").trim(),
        model: "whisper-1",
        thinking_level: "OFF",
        input_tokens: 0,
        output_tokens: 0,
        thoughts_tokens: 0,
      };
    } catch (err) {
      if (err?.isOffline || err instanceof TypeError) {
        const mapped = makeCorsOrNetworkError(prov, err, cleanKey);
        throw new Error(mapped.message);
      }
      throw new Error(redactSecrets(err?.message || "Transcription failed.", cleanKey));
    }
  }

  return {
    id: prov,
    label: spec.label,
    host,
    directBrowserSupport: spec.directBrowserSupport,
    corsNoteKey: spec.corsNoteKey,
    baseUrl: resolvedBase,
    discoverModels,
    testConnection: discoverModels,
    generateJson,
    transcribeAudio,
  };
}
