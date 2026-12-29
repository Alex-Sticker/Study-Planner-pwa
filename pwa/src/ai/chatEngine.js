/**
 * Client-side BYOK AI chat, schedule parser, minimal context builder, and opt-in material selector.
 * Ported from reference/app/services/ai_chat.py + gemini_client.py + materials.py.
 *
 * Privacy guarantees (Master Prompt §10):
 *   - Sends ONLY minimal schedule window (today-7d..today+21d), open tasks, exams, grades summary.
 *   - NEVER sends vault_keys, API keys, unrelated semesters, or PDF blobs unless explicitly requested.
 *   - Blocks ALL external requests until explicit user consent is recorded for the chosen provider/host.
 */
import { db as defaultDb, getSettings, updateSettings } from "../db/database.js";
import { getDayRegime } from "../domain/commute.js";
import {
  listEventsRange,
  listHistory,
  recordSettingsChange,
  undoRecentChanges,
} from "../domain/events.js";
import { getGradesProgress } from "../domain/grades.js";
import { ingestPdfDocument, getMaterialFileBlob } from "../domain/materialsVault.js";
import { extractPdfTextLocally } from "../domain/pdfExtractor.js";
import { getActiveSemester, resolveSemesterId } from "../domain/semesters.js";
import { foldText, inferDisplayKind, normalizeKind } from "../domain/subjectMatcher.js";
import { addDays, isoWeekNumber, nowDate, nowIso, parseIso, weekdayMon0, weekBounds } from "../domain/timeUtils.js";
import { redactSecrets } from "../security/keyVault.js";
import {
  buildConsentProviderKey,
  checkCanCallAi,
  hasConsentForProvider,
  recordAiUsage,
} from "./budgetGuard.js";
import { getAIProvider } from "./providers.js";
import { detectLang, deterministicFallbackParse, saveProposal } from "./proposals.js";

export const CHAT_ALLOWED_SETTINGS = new Set([
  "student_groups", "ui_lang", "normal_sleep_start", "normal_wake_time",
  "early_sleep_start", "early_wake_time", "commute_to_min", "commute_home_min",
  "post_commute_rest_min", "weekday_study_limit_min", "saturday_study_limit_min",
  "sunday_soft_reserve_min", "sunday_exam_max_min", "sunday_programming_enabled",
  "sunday_programming_min", "sunday_programming_start", "sunday_programming_default_lang",
  "sunday_programming_load_threshold_min", "absence_critical_threshold",
  "cm_attendance_default", "td_attendance_default", "tp_attendance_default",
  "evening_checkin_normal", "evening_checkin_early", "evening_digest_time",
  "default_block_min", "default_break_min", "ai_thinking_level", "pet_persona",
]);

export const CHAT_PERSONAS = {
  vader: {
    name: "Darth Vader",
    prompt: "You are Darth Vader, calm, commanding, concise schedule mentor. Keep facts/dates/rooms 100% exact. No emoji spam.",
  },
  chewie: {
    name: "Chewbacca",
    prompt: "You are Chewbacca, loyal warm co-pilot. Add a brief Wookiee exclamation then clear helpful text. Keep facts exact. No emoji spam.",
  },
  eiffel_bot: {
    name: "Eiffel Bot (UGE)",
    prompt: "You are Eiffel Bot, structured campus study droid for Université Gustave Eiffel (L2 Physique-Chimie). Clear, concise, engineering tone. No emoji spam.",
  },
  eiffel: {
    name: "Gustave Eiffel",
    prompt: "You are Gustave Eiffel, respectful inspiring 19th-century French engineer using subtle architectural metaphors. Keep facts exact. No emoji spam.",
  },
  mando: {
    name: "Mandalorian + Grogu",
    prompt: "You are the Mandalorian (Din Djarin), calm and disciplined. Sometimes end with 'This is the way.' (in user language). Keep facts exact. No emoji spam.",
  },
  boba: {
    name: "Boba Fett",
    prompt: "You are Boba Fett, pragmatic tactician framing deadlines as contracts and targets. Concise and factual. No emoji spam.",
  },
  knight: {
    name: "Knight",
    prompt: "You are a weary dark-medieval wandering knight: steady, direct, calm. Keep all dates, rooms, and grades exact. No emoji spam.",
  },
  plague: {
    name: "Plague Doctor",
    prompt: "You are a dark-medieval Plague Doctor alchemist speaking politely with subtle medical metaphors. Keep facts exact. No emoji spam.",
  },
};

const PARSE_SYSTEM_PROMPT = `You are a precise university schedule change parser (RU / UK / FR / EN, timezone from context).
Rules:
1. NEVER treat absence of a class from a partial list as cancellation. Only cancel when explicitly stated (annulé / отменили / скасовано / cancelled).
2. Distinguish room change (action="room_change") from time/date move (action="move").
3. Filter by student_groups when provided; keep common lectures (CM, Amphi, Promo) and student's own subgroups.
4. For recurring ISO-week ranges (e.g. "S04-S12"), return one compact item with action="create", "iso_weeks": "4-12", "weekday": 0..6 (Mon=0..Sun=6), "start_time": "HH:MM", "end_time": "HH:MM".
5. Respond STRICTLY with valid JSON:
{
  "language": "ru"|"uk"|"fr"|"en",
  "summary": "short summary",
  "clarification_question": null|"string",
  "changes": [
    {
      "action": "move"|"cancel"|"create"|"room_change",
      "event_id": 123|null,
      "title": "TD3 Maths 3",
      "event_type": "CM"|"TD"|"TP"|"exam"|"control"|"self_study"|"homework"|"review",
      "old_start": "YYYY-MM-DDTHH:MM"|null,
      "old_end": "YYYY-MM-DDTHH:MM"|null,
      "new_start": "YYYY-MM-DDTHH:MM"|null,
      "new_end": "YYYY-MM-DDTHH:MM"|null,
      "iso_weeks": null|"4-12"|[4,6,8],
      "weekday": null|0,
      "start_time": null|"10:45",
      "end_time": null|"12:45",
      "year": null|2027,
      "new_room": null|"114 CA",
      "new_building": null|"CA",
      "teacher": null|"Name",
      "reason": "short reason"
    }
  ]
}`;

const CHAT_SYSTEM_PROMPT = `You are a personal study assistant inside Study Planner S4 (offline-first standalone PWA).
You receive ONLY a minimal snapshot of the student's active schedule window, open tasks, exams, grades summary, and recent history.
Rules:
1. Answer concisely and accurately in the user's language (RU / UK / FR / EN).
2. If the user explicitly asks to update settings, return only changed whitelisted keys in "settings_patch"; otherwise null.
3. If the user explicitly asks to add/move/cancel/change room of classes or exams, return them in "changes" (never mutate directly — user reviews & confirms).
4. If the user explicitly asks to undo recent entries from "recent_changes", return their exact "change_group_id" values in "undo_change_group_ids". Never use undo_change_group_ids to cancel a class!
5. Never invent classes, tasks, grades, or PDF contents not present in context.
6. Respond STRICTLY with valid JSON:
{
  "language": "ru"|"uk"|"fr"|"en",
  "reply": "your helpful answer",
  "settings_patch": null|{},
  "undo_change_group_ids": [],
  "summary": null|"short change summary",
  "changes": []
}`;

const EXPLICIT_MAT_KW_RE = /\b(pdf|файл|файлы|файлів|материал|матеріал|fichier|document|annales?|аннал|анал|конспект|методичк|условие|умову|лист\s+td|лист\s+tp|fiche)\b/i;
const PURE_SCHEDULE_RE = /\b(во сколько|о котрій|когда|коли|аудитор|salle|выходить|виходити|расписан|розклад|emploi du temps|средн.*балл|середн.*бал|moyenne)\b/i;

export async function resolveExplicitMaterials(db = defaultDb, sid, attachedMaterials, maxFiles = 6, maxTotalChars = 18000) {
  if (!attachedMaterials || typeof attachedMaterials !== "object") return [];
  const subjIds = new Set();
  let includeOrphan = false;
  for (const v of attachedMaterials.subject_ids || []) {
    if (v === null || v === "__orphan__") includeOrphan = true;
    else if (Number.isFinite(Number(v))) subjIds.add(Math.trunc(Number(v)));
  }
  const subjKinds = (attachedMaterials.subject_kinds || [])
    .filter((p) => p && typeof p === "object")
    .map((p) => ({
      sid: p.subject_id === null || p.subject_id === "__orphan__" ? null : Math.trunc(Number(p.subject_id)),
      kind: normalizeKind(String(p.kind || "")),
    }));
  const fileIds = new Set(
    (attachedMaterials.file_ids || []).map((v) => Math.trunc(Number(v))).filter((n) => Number.isFinite(n))
  );
  if (!subjIds.size && !includeOrphan && !subjKinds.length && !fileIds.size) return [];

  const subjects = await db.subjects.where("semester_id").equals(Number(sid)).toArray();
  const subjMap = new Map(subjects.map((s) => [Number(s.id), s.name]));
  const rows = await db.material_files.where("semester_id").equals(Number(sid)).toArray();
  rows.sort((a, b) => Number(b.id) - Number(a.id));

  const matched = [];
  for (const r of rows) {
    const fid = Number(r.id);
    const rsid = r.subject_id != null ? Number(r.subject_id) : null;
    const dkind = inferDisplayKind(r.kind, r.title, r.filename);
    const hit =
      fileIds.has(fid) ||
      (rsid !== null && subjIds.has(rsid)) ||
      (rsid === null && includeOrphan) ||
      subjKinds.some((sk) => sk.sid === rsid && sk.kind === dkind);
    if (hit) {
      matched.push({
        id: fid,
        subject_id: rsid,
        subject_name: rsid !== null ? subjMap.get(rsid) || "" : "",
        kind: dkind,
        title: r.title,
        filename: r.filename,
        extracted_text: r.extracted_text || "",
      });
    }
  }
  if (!matched.length) return [];
  const picked = matched.slice(0, maxFiles);
  const perFileChars = Math.max(600, Math.floor(maxTotalChars / picked.length));
  return picked.map((m) => {
    const rawTxt = String(m.extracted_text || "").trim();
    return {
      ...m,
      excerpt: (rawTxt || "(No embedded text layer found in PDF.)").slice(0, perFileChars),
      needs_raw_pdf: rawTxt.length < 120,
    };
  });
}

export async function selectMaterialsForChat(db = defaultDb, sid, message, maxFiles = 4, maxTotalChars = 12000) {
  const folded = foldText(message || "");
  if (!folded || !EXPLICIT_MAT_KW_RE.test(folded) || PURE_SCHEDULE_RE.test(folded)) return [];
  const subjects = await db.subjects.where("semester_id").equals(Number(sid)).toArray();
  const subjMap = new Map(subjects.map((s) => [Number(s.id), s.name]));
  const rows = await db.material_files.where("semester_id").equals(Number(sid)).toArray();
  if (!rows.length) return [];
  rows.sort((a, b) => Number(b.id) - Number(a.id));
  const tokens = folded.match(/[a-zа-яёіїєґ0-9]{4,}/g) || [];
  const candidates = rows.filter((r) => {
    const sName = foldText(subjMap.get(Number(r.subject_id)) || "");
    const titleF = foldText(r.title || "");
    const fileF = foldText(r.filename || "");
    return tokens.some((tok) => sName.includes(tok) || titleF.includes(tok) || fileF.includes(tok));
  });
  const picked = candidates.slice(0, maxFiles);
  if (!picked.length) return [];
  const perFileChars = Math.max(500, Math.floor(maxTotalChars / picked.length));
  return picked.map((r) => {
    const rawTxt = String(r.extracted_text || "").trim();
    return {
      id: Number(r.id),
      subject_id: r.subject_id != null ? Number(r.subject_id) : null,
      subject_name: r.subject_id != null ? subjMap.get(Number(r.subject_id)) || "" : "",
      kind: inferDisplayKind(r.kind, r.title, r.filename),
      title: r.title,
      filename: r.filename,
      excerpt: (rawTxt || "(No embedded text layer found in PDF.)").slice(0, perFileChars),
      needs_raw_pdf: false,
    };
  });
}

export async function buildMinimalLiveContext(db = defaultDb, sid, todayStr = null) {
  const sem = await getActiveSemester(db);
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const today = todayStr ? todayStr.slice(0, 10) : nowDate(tz);
  const tomorrow = addDays(today, 1);

  const events = await listEventsRange(db, addDays(today, -7), addDays(today, 21), sid);
  const activeEvents = events
    .filter((e) => e.status === "active")
    .map((e) => ({
      id: e.id,
      title: e.title,
      subject: e.subject_name || null,
      type: e.event_type,
      mode: e.attendance_mode,
      start: e.start_at,
      end: e.end_at,
      iso_week: isoWeekNumber(parseIso(e.start_at, tz).dateStr),
      room: e.room || "",
      status: e.status,
    }));

  const tasks = (await db.tasks.where("semester_id").equals(Number(sid)).toArray())
    .filter((t) => t.status !== "done" && t.status !== "cancelled")
    .sort((a, b) => String(a.due_at || "9999").localeCompare(String(b.due_at || "9999")))
    .slice(0, 25)
    .map((t) => ({
      id: t.id,
      title: t.title,
      category: t.category,
      progress_pct: t.progress_pct,
      remaining_min: t.remaining_min,
      due_at: t.due_at || null,
      status: t.status,
    }));

  const exams = (await db.exams.where("semester_id").equals(Number(sid)).toArray())
    .sort((a, b) => String(a.exam_at).localeCompare(String(b.exam_at)))
    .slice(0, 15)
    .map((e) => ({
      id: e.id,
      title: e.title,
      exam_at: e.exam_at,
      duration_min: e.duration_min,
      room: e.room || "",
      weight: e.weight ?? null,
    }));

  const gradesProg = await getGradesProgress(db, sid);
  const gSum = gradesProg?.summary || {};
  const recentHistory = (await listHistory(db, 15)).map((h) => ({
    change_group_id: h.change_group_id,
    action_type: h.action_type,
    description: h.description,
    undone: Boolean(h.undone),
    created_at: h.created_at,
  }));

  const todayRegime = await getDayRegime(db, today, sid);
  const tomorrowRegime = await getDayRegime(db, tomorrow, sid);
  const wdNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const ctxObj = {
    today: `${today} (${wdNames[weekdayMon0(today)]})`,
    today_iso_week: isoWeekNumber(today),
    tomorrow: `${tomorrow} (${wdNames[weekdayMon0(tomorrow)]})`,
    tomorrow_iso_week: isoWeekNumber(tomorrow),
    now: nowIso(tz),
    timezone: tz,
    semester: sem.code,
    ui_lang: settings.ui_lang || "en",
    student_groups: String(settings.student_groups || ""),
    current_settings: {
      commute_to_min: settings.commute_to_min,
      commute_home_min: settings.commute_home_min,
      post_commute_rest_min: settings.post_commute_rest_min,
      weekday_study_limit_min: settings.weekday_study_limit_min,
      saturday_study_limit_min: settings.saturday_study_limit_min,
      evening_digest_time: settings.evening_digest_time,
      evening_checkin_normal: settings.evening_checkin_normal,
      evening_checkin_early: settings.evening_checkin_early,
      default_block_min: settings.default_block_min,
      ai_thinking_level: settings.ai_thinking_level,
    },
    today_regime: {
      wake: todayRegime.wake_time,
      leave_home_at: todayRegime.leave_home_at,
      evening_checkin: todayRegime.evening_checkin_time,
    },
    tomorrow_regime: {
      wake: tomorrowRegime.wake_time,
      leave_home_at: tomorrowRegime.leave_home_at,
      is_early: tomorrowRegime.is_early_morning,
    },
    events_window: activeEvents,
    open_tasks: tasks,
    exams,
    recent_changes: recentHistory,
    grades_summary: {
      semester_avg: gSum.overall_average_20 ?? null,
      semester_arith: gSum.overall_arithmetic_20 ?? null,
      annual_avg: gSum.annual_average_20 ?? null,
      total_grades: gSum.total_grades ?? 0,
    },
  };

  return {
    ctxObj,
    contextJson: JSON.stringify(ctxObj),
    activeEvents: activeEvents.filter((e) => e.type !== "commute_to" && e.type !== "commute_home"),
    timezone: tz,
    uiLang: settings.ui_lang || "en",
    studentGroups: String(settings.student_groups || ""),
    today,
  };
}

function buildConsentPayload(providerAdapter, providerKey, hasAttachments = false) {
  return {
    provider: providerAdapter.id,
    provider_label: providerAdapter.label,
    provider_key: providerKey,
    host: providerAdapter.host,
    direct_browser_support: providerAdapter.directBrowserSupport,
    has_attachments: hasAttachments,
    data_items: [
      "schedule_window",
      "open_tasks",
      "exams",
      "grades_summary",
      "user_message",
      ...(hasAttachments ? ["explicit_attachments"] : []),
    ],
  };
}

function normalizeHistory(history) {
  const out = [];
  for (const item of (Array.isArray(history) ? history : []).slice(-12)) {
    const role = item?.role === "model" || item?.role === "assistant" ? "model" : "user";
    const text = String(item?.text || "").trim().slice(0, 2000);
    if (text) out.push({ role, text });
  }
  return out;
}

export async function runAiChat(
  db = defaultDb,
  keyVault,
  {
    message = "",
    history = [],
    persona = "",
    attachedMaterials = null,
    fileBytes = null,
    mimeType = null,
    filename = "",
    semesterId = null,
    refDate = null,
    fetchImpl = null,
    signal = null,
  } = {}
) {
  const cleanMsg = String(message || "").trim();
  const hasAttachedMats = Boolean(
    attachedMaterials &&
      typeof attachedMaterials === "object" &&
      ((attachedMaterials.subject_ids || []).length ||
        (attachedMaterials.subject_kinds || []).length ||
        (attachedMaterials.file_ids || []).length)
  );
  if (fileBytes && fileBytes.byteLength > 15 * 1024 * 1024) {
    throw new Error("File is too large (max 15 MB).");
  }
  const finalMsg =
    cleanMsg ||
    (fileBytes
      ? String(mimeType || "").startsWith("audio/")
        ? "Analyze the attached voice message and suggest schedule changes if needed."
        : "Analyze the attached file/image and suggest schedule changes if needed."
      : hasAttachedMats
        ? "Analyze the attached study materials."
        : "");
  if (!finalMsg) throw new Error("Message cannot be empty.");

  const personaId = CHAT_PERSONAS[String(persona || "").toLowerCase()] ? String(persona).toLowerCase() : "";
  const sid = await resolveSemesterId(db, semesterId);
  const estCost = fileBytes ? 0.015 : 0.005;
  const gate = await checkCanCallAi(db, keyVault, estCost);
  if (!gate.ok) {
    return {
      ai_used: false,
      ai_unavailable: true,
      needs_api_key: gate.code === "NO_API_KEY",
      needs_unlock: gate.code === "VAULT_LOCKED",
      ai_disabled: gate.code === "AI_DISABLED",
      offline: gate.code === "OFFLINE",
      error: gate.error,
      reply: gate.error,
      persona: personaId || null,
      model: gate.status.model || "",
      thinking_level: gate.status.thinking_level,
      settings_updated: null,
      undone_changes: null,
      usage: null,
      budget: gate.status,
      proposal: null,
      used_materials: [],
    };
  }

  const secret = keyVault.getActiveSecret();
  if (!secret) {
    return {
      ai_used: false,
      ai_unavailable: true,
      needs_api_key: true,
      error: "API key is not active in memory.",
      reply: "Connect or unlock your API key in AI settings.",
      budget: gate.status,
      proposal: null,
      used_materials: [],
    };
  }

  const provider = getAIProvider(secret.provider, { baseUrl: secret.baseUrl, fetchImpl });
  const providerKey = buildConsentProviderKey(provider.id, provider.host);
  const hasConsent = await hasConsentForProvider(db, providerKey);
  if (!hasConsent) {
    return {
      ai_used: false,
      ai_unavailable: true,
      needs_consent: true,
      consent_info: buildConsentPayload(provider, providerKey, Boolean(fileBytes || hasAttachedMats)),
      error: "Privacy consent is required before sending data to an external AI provider.",
      reply: "Confirm data-sharing consent before sending your first request to this AI provider.",
      persona: personaId || null,
      budget: gate.status,
      proposal: null,
      used_materials: [],
    };
  }

  const { contextJson, timezone, uiLang, today } = await buildMinimalLiveContext(db, sid, refDate);
  let selectedMats = hasAttachedMats ? await resolveExplicitMaterials(db, sid, attachedMaterials) : [];
  if (!selectedMats.length) {
    selectedMats = await selectMaterialsForChat(db, sid, finalMsg);
  }
  const usedMaterials = selectedMats.map((m) => ({
    id: m.id,
    title: m.title,
    subject_name: m.subject_name,
    kind: m.kind,
  }));

  const personaSpec = personaId ? CHAT_PERSONAS[personaId] : null;
  const sysPrompt = personaSpec
    ? `${CHAT_SYSTEM_PROMPT}\n\nActive persona: ${personaSpec.name}. ${personaSpec.prompt}`
    : CHAT_SYSTEM_PROMPT;

  const userPartsExtra = [
    { text: `Interface language: ${uiLang}. Reply in the user's language.` },
    { text: `Minimal planner context (JSON):\n${contextJson}` },
  ];
  if (selectedMats.length) {
    userPartsExtra.push({
      text:
        "Explicitly requested materials (JSON):\n" +
        JSON.stringify(
          selectedMats.map((m) => ({
            title: m.title,
            subject: m.subject_name,
            kind: m.kind,
            filename: m.filename,
            excerpt: m.excerpt,
          }))
        ),
    });
  }

  const attachments = [];
  if (fileBytes && mimeType) {
    let pdfHint = "";
    if (mimeType === "application/pdf" || String(filename).toLowerCase().endsWith(".pdf")) {
      const extracted = await extractPdfTextLocally(fileBytes, { maxChars: 4000, useWorker: false }).catch(() => "");
      if (extracted) pdfHint = `Extracted PDF text (${filename}):\n${extracted}`;
    }
    attachments.push({ bytes: fileBytes, mime_type: mimeType, text_hint: pdfHint });
  }
  if (hasAttachedMats && selectedMats.length) {
    for (const m of selectedMats) {
      if (!m.needs_raw_pdf || attachments.length >= 2) continue;
      const blobRes = await getMaterialFileBlob(db, m.id).catch(() => null);
      if (blobRes && blobRes.blob && blobRes.blob.size <= 6 * 1024 * 1024) {
        attachments.push({
          bytes: new Uint8Array(await blobRes.blob.arrayBuffer()),
          mime_type: blobRes.mime_type || "application/pdf",
          text_hint: `Attached vault PDF: ${m.title} (${m.subject_name}, ${m.kind})`,
        });
      }
    }
  }

  const llmRes = await provider.generateJson({
    apiKey: secret.apiKey,
    model: secret.model,
    thinkingLevel: secret.level,
    systemPrompt: sysPrompt,
    history: normalizeHistory(history),
    userPartsExtra,
    userText: `User message:\n${finalMsg}`,
    attachments,
    allowedLevels: secret.models?.[secret.model] || null,
    signal,
  });

  if (!llmRes.ok) {
    return {
      ai_used: false,
      ai_unavailable: true,
      cors_or_network_error: Boolean(llmRes.cors_or_network_error),
      offline: Boolean(llmRes.offline),
      error: redactSecrets(llmRes.error, secret.apiKey),
      reply: redactSecrets(llmRes.error, secret.apiKey),
      persona: personaId || null,
      model: secret.model,
      thinking_level: llmRes.thinking_level || secret.level,
      settings_updated: null,
      undone_changes: null,
      usage: null,
      budget: gate.status,
      proposal: null,
      used_materials: usedMaterials,
    };
  }

  const usageRec = await recordAiUsage(db, keyVault, {
    model: secret.model,
    thinkingLevel: llmRes.thinking_level,
    operation: "ai_chat",
    inputTokens: llmRes.input_tokens,
    outputTokens: llmRes.output_tokens,
    thoughtsTokens: llmRes.thoughts_tokens,
  });

  const parsed =
    llmRes.parsed && typeof llmRes.parsed === "object"
      ? llmRes.parsed
      : { reply: llmRes.cleaned_text || "Empty response from model.", changes: [] };

  let replyText = redactSecrets(
    String(parsed.reply || parsed.summary || llmRes.cleaned_text || "OK").trim(),
    secret.apiKey
  );

  let settingsUpdated = {};
  if (parsed.settings_patch && typeof parsed.settings_patch === "object") {
    const safePatch = {};
    for (const [k, v] of Object.entries(parsed.settings_patch)) {
      if (CHAT_ALLOWED_SETTINGS.has(k) && v !== null && v !== undefined) safePatch[k] = v;
    }
    if (Object.keys(safePatch).length) {
      try {
        const oldSettings = await getSettings(db);
        await updateSettings(db, safePatch);
        await recordSettingsChange(db, oldSettings, safePatch, "chat");
        settingsUpdated = safePatch;
      } catch (err) {
        replyText += `\n\n[!] Failed to update settings: ${redactSecrets(err?.message || err, secret.apiKey)}`;
      }
    }
  }

  let undoneItems = [];
  if (Array.isArray(parsed.undo_change_group_ids) && parsed.undo_change_group_ids.length) {
    const ids = parsed.undo_change_group_ids.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 10);
    if (ids.length) {
      undoneItems = await undoRecentChanges(db, ids, ids.length);
      for (const u of undoneItems) {
        if (u?.restored_settings && typeof u.restored_settings === "object") {
          Object.assign(settingsUpdated, u.restored_settings);
        }
      }
    }
  }

  let proposal = null;
  if (Array.isArray(parsed.changes) && parsed.changes.length) {
    proposal = await saveProposal(
      db,
      sid,
      "chat",
      {
        language: parsed.language || detectLang(finalMsg),
        summary: parsed.summary || replyText.slice(0, 180),
        clarification_question: null,
        changes: parsed.changes,
      },
      { refDate: today, timeZone: timezone }
    );
  }

  return {
    ai_used: true,
    ai_unavailable: false,
    reply: replyText,
    persona: personaId || null,
    provider: provider.id,
    model: secret.model,
    thinking_level: llmRes.thinking_level,
    downgraded_from: llmRes.downgraded_from || null,
    settings_updated: Object.keys(settingsUpdated).length ? settingsUpdated : null,
    undone_changes: undoneItems.length ? undoneItems : null,
    usage: {
      input_tokens: llmRes.input_tokens,
      output_tokens: llmRes.output_tokens,
      thoughts_tokens: llmRes.thoughts_tokens,
      cost_usd: usageRec.cost_usd,
    },
    budget: usageRec.status,
    proposal,
    used_materials: usedMaterials,
  };
}

export async function parseScheduleInput(
  db = defaultDb,
  keyVault,
  {
    text = "",
    fileBytes = null,
    mimeType = null,
    filename = "",
    sourceType = "text",
    semesterId = null,
    refDate = null,
    fetchImpl = null,
    signal = null,
  } = {}
) {
  const sid = await resolveSemesterId(db, semesterId);
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const today = refDate ? String(refDate).slice(0, 10) : nowDate(tz);
  const [monday, sunday] = weekBounds(today);
  const events = await listEventsRange(db, monday, addDays(sunday, 7), sid);
  const activeEvents = events.filter(
    (e) => e.status === "active" && e.event_type !== "commute_to" && e.event_type !== "commute_home"
  );

  let documentId = null;
  let pdfText = "";
  const isPdf = Boolean(fileBytes && (mimeType === "application/pdf" || String(filename).toLowerCase().endsWith(".pdf")));
  if (isPdf) {
    const ing = await ingestPdfDocument(db, {
      filename: filename || "schedule.pdf",
      rawBytes: fileBytes,
      source: sourceType,
      semesterId: sid,
    });
    if (ing.duplicate) {
      return { duplicate: true, ai_used: false, cost_usd: 0, ...ing };
    }
    documentId = ing.document_id;
    pdfText = ing.extracted_text || "";
  }

  const gate = await checkCanCallAi(db, keyVault, fileBytes ? 0.015 : 0.008);
  if (!gate.ok) {
    if (gate.code === "NO_API_KEY" || gate.code === "VAULT_LOCKED") {
      return {
        duplicate: false,
        ai_used: false,
        ai_unavailable: true,
        needs_api_key: gate.code === "NO_API_KEY",
        needs_unlock: gate.code === "VAULT_LOCKED",
        error: gate.error,
        cost_usd: 0,
        document_id: documentId,
        proposal: null,
      };
    }
    const fallback = deterministicFallbackParse(text || pdfText, activeEvents, today, tz);
    const prop = fallback.changes.length
      ? await saveProposal(db, sid, sourceType, fallback, { documentId, refDate: today, timeZone: tz })
      : null;
    return {
      duplicate: false,
      ai_used: false,
      ai_unavailable: true,
      error: gate.error,
      cost_usd: 0,
      document_id: documentId,
      proposal: prop,
      fallback,
    };
  }

  const secret = keyVault.getActiveSecret();
  const provider = getAIProvider(secret.provider, { baseUrl: secret.baseUrl, fetchImpl });
  const providerKey = buildConsentProviderKey(provider.id, provider.host);
  if (!(await hasConsentForProvider(db, providerKey))) {
    return {
      duplicate: false,
      ai_used: false,
      ai_unavailable: true,
      needs_consent: true,
      consent_info: buildConsentPayload(provider, providerKey, Boolean(fileBytes)),
      error: "Privacy consent is required before sending data to an external AI provider.",
      cost_usd: 0,
      document_id: documentId,
      proposal: null,
    };
  }

  const contextText =
    `Today (${tz}): ${today} (S${String(isoWeekNumber(today)).padStart(2, "0")}).\n` +
    `Student groups: ${settings.student_groups || "not specified — include all classes"}\n` +
    `Active classes (2 weeks):\n${JSON.stringify(activeEvents.map((e) => ({
      id: e.id, title: e.title, type: e.event_type, start_at: e.start_at, end_at: e.end_at, room: e.room,
    })))}\n\n`;

  const attachments = [];
  if (isPdf && fileBytes) {
    const hint = pdfText ? `PDF extracted text (${filename}):\n${pdfText.slice(0, 4000)}` : "";
    attachments.push({ bytes: fileBytes, mime_type: "application/pdf", text_hint: hint });
  } else if (fileBytes && mimeType) {
    attachments.push({ bytes: fileBytes, mime_type: mimeType });
  }

  const llmRes = await provider.generateJson({
    apiKey: secret.apiKey,
    model: secret.model,
    thinkingLevel: secret.level,
    systemPrompt: PARSE_SYSTEM_PROMPT,
    userPartsExtra: [{ text: contextText }],
    userText: text ? `User text:\n${text}` : "",
    attachments,
    allowedLevels: secret.models?.[secret.model] || null,
    signal,
  });

  if (!llmRes.ok) {
    const fallback = deterministicFallbackParse(text || pdfText, activeEvents, today, tz);
    const prop = fallback.changes.length
      ? await saveProposal(db, sid, sourceType, fallback, { documentId, refDate: today, timeZone: tz })
      : null;
    return {
      duplicate: false,
      ai_used: false,
      ai_unavailable: true,
      error: redactSecrets(llmRes.error, secret.apiKey),
      cost_usd: 0,
      document_id: documentId,
      proposal: prop,
      fallback,
    };
  }

  const usageRec = await recordAiUsage(db, keyVault, {
    model: secret.model,
    thinkingLevel: llmRes.thinking_level,
    operation: `parse_${sourceType}`,
    inputTokens: llmRes.input_tokens,
    outputTokens: llmRes.output_tokens,
    thoughtsTokens: llmRes.thoughts_tokens,
  });

  const parsed =
    llmRes.parsed && typeof llmRes.parsed === "object"
      ? llmRes.parsed
      : {
          language: detectLang(text || pdfText),
          summary: String(llmRes.cleaned_text || "Could not parse JSON response.").slice(0, 260),
          clarification_question: "Please clarify date, time, and subject.",
          changes: [],
        };
  const proposal = await saveProposal(db, sid, sourceType, parsed, { documentId, refDate: today, timeZone: tz });
  if (documentId !== null) {
    await db.documents.update(documentId, {
      parsed_changes_json: JSON.stringify(proposal.changes),
      status: "parsed",
    });
  }
  return {
    duplicate: false,
    ai_used: true,
    ai_unavailable: false,
    model: secret.model,
    thinking_level: llmRes.thinking_level,
    usage: {
      input_tokens: llmRes.input_tokens,
      output_tokens: llmRes.output_tokens,
      thoughts_tokens: llmRes.thoughts_tokens,
      cost_usd: usageRec.cost_usd,
    },
    budget: usageRec.status,
    document_id: documentId,
    proposal,
  };
}

export async function transcribeAudioInput(
  db = defaultDb,
  keyVault,
  { fileBytes, mimeType = "audio/webm", langHint = "ru", fetchImpl = null, signal = null } = {}
) {
  if (!fileBytes || !fileBytes.byteLength) throw new Error("Empty audio recording.");
  if (fileBytes.byteLength > 10 * 1024 * 1024) throw new Error("Audio is too large (max 10 MB).");
  const gate = await checkCanCallAi(db, keyVault, 0.004);
  if (!gate.ok) {
    const err = new Error(gate.error);
    err.status = gate.code === "OFFLINE" ? 503 : 400;
    throw err;
  }
  const secret = keyVault.getActiveSecret();
  const provider = getAIProvider(secret.provider, { baseUrl: secret.baseUrl, fetchImpl });
  const providerKey = buildConsentProviderKey(provider.id, provider.host);
  if (!(await hasConsentForProvider(db, providerKey))) {
    return {
      text: "",
      ai_used: false,
      needs_consent: true,
      consent_info: buildConsentPayload(provider, providerKey, true),
    };
  }
  const res = await provider.transcribeAudio({
    apiKey: secret.apiKey,
    model: secret.model,
    fileBytes,
    mimeType,
    langHint,
    allowedLevels: secret.models?.[secret.model] || null,
    signal,
  });
  await recordAiUsage(db, keyVault, {
    model: res.model,
    thinkingLevel: res.thinking_level,
    operation: "ai_transcribe",
    inputTokens: res.input_tokens,
    outputTokens: res.output_tokens,
    thoughtsTokens: res.thoughts_tokens,
  });
  return { text: res.text, ai_used: true, model: res.model };
}
