/**
 * Local PDF materials vault & SHA-256 deduplicated document ingestion.
 * Mirrors reference/app/services/materials.py (L536-850) and document_ingest.py,
 * executing 100% offline with zero server dependencies.
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { runSafeWrite } from "../db/storageHealth.js";
import { base64ToBytes, bytesToBase64, extractPdfTextLocally, sha256Hex, toUint8Array } from "./pdfExtractor.js";
import { resolveSemesterId } from "./semesters.js";
import { SCHEDULE_FOLDER_NAME, foldText, inferDisplayKind, normalizeKind } from "./subjectMatcher.js";
import { nowIso } from "./timeUtils.js";

export const MAX_MATERIAL_FILE_BYTES = 15 * 1024 * 1024;

function stripExtension(filename) {
  const name = String(filename || "document.pdf").replace(/^.*[\\/]/, "").trim();
  const idx = name.lastIndexOf(".");
  return idx > 0 ? name.slice(0, idx) : name;
}

function cleanFileName(filename) {
  const base = String(filename || "material.pdf").replace(/^.*[\\/]/, "").trim();
  return (base || "material.pdf").slice(0, 200);
}

function isPdfPayload(bytes, cleanName, mimeType) {
  const cleanMime = String(mimeType || "").split(";")[0].trim().toLowerCase();
  if (cleanMime === "application/pdf") return true;
  if (cleanName.toLowerCase().endsWith(".pdf")) return true;
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d    // -
  );
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function metaFromRow(row, subjectName = "") {
  const dispKind = inferDisplayKind(row.kind || "PDF", row.title, row.filename);
  return {
    id: Number(row.id),
    semester_id: Number(row.semester_id),
    subject_id: row.subject_id != null ? Number(row.subject_id) : null,
    subject_name: subjectName || row.subject_name || "",
    filename: row.filename,
    mime_type: row.mime_type || "application/pdf",
    file_size: Number(row.file_size || 0),
    kind: dispKind,
    title: row.title,
    ai_named: Boolean(row.ai_named),
    has_text: Boolean(row.extracted_text && String(row.extracted_text).length > 0),
    created_at: row.created_at,
  };
}

export function heuristicNameMaterial(filename, extractedText = "", subjectName = "") {
  const stem = stripExtension(filename || "document.pdf");
  const stemClean = stem.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  const probe = `${stemClean}\n${String(extractedText || "").slice(0, 600)}`;
  const foldedProbe = foldText(probe);

  let kind = "PDF";
  let numTag = "";
  const isSchedFolder = foldText(subjectName) === foldText(SCHEDULE_FOLDER_NAME);

  let m;
  if (
    /(?:^|\W)(?:changement|modification|modif|annulation|report|deplace|изменен\w*|перенос\w*|отмен\w*|змін\w*|скасуван\w*)(?:\W|$)/i.test(
      foldedProbe
    ) &&
    (isSchedFolder ||
      /(?:emploi du temps|\bedt\b|расписан\w*|розклад\w*|cours|пар[ыа]|salle|ауд)/i.test(foldedProbe))
  ) {
    kind = "Modif";
  } else if (
    /(?:emploi du temps|\bedt\b|расписан\w*|розклад\w*|schedule|planning)/i.test(foldedProbe) ||
    isSchedFolder
  ) {
    kind = "EDT";
    const mYr = /\b(20\d{2})\b/.exec(probe);
    if (mYr) numTag = mYr[1];
  } else if (/(?:^|\W)(?:annales?|анал\w*|аннал\w*)(?:\W|$)/i.test(foldedProbe)) {
    kind = "Annales";
    const mYr = /\b(20\d{2})\b/.exec(probe);
    if (mYr) numTag = mYr[1];
  } else if (
    (m = /(?:^|\W)(?:partiels?|ds|cc|controle|colle|парсел\w*|парсьел\w*|контрольн\w*)\s*[-_#]?\s*(\d{1,4})?(?:\W|$)/i.exec(
      foldedProbe
    ))
  ) {
    kind = "Partiel";
    if (m[1]) numTag = m[1];
    else {
      const mYr = /\b(20\d{2})\b/.exec(probe);
      if (mYr) numTag = mYr[1];
    }
  } else if (/(?:^|\W)(?:examens?|exams?|экзамен\w*|іспит\w*)(?:\W|$)/i.test(foldedProbe)) {
    kind = "Examen";
    const mYr = /\b(20\d{2})\b/.exec(probe);
    if (mYr) numTag = mYr[1];
  } else if ((m = /\btp\s*[-_#]?\s*(\d+)\b/i.exec(foldedProbe))) {
    kind = "TP";
    numTag = m[1];
  } else if ((m = /\btd\s*[-_#]?\s*(\d+)\b/i.exec(foldedProbe))) {
    kind = "TD";
    numTag = m[1];
  } else if ((m = /\bcm\s*[-_#]?\s*(\d+)\b/i.exec(foldedProbe))) {
    kind = "CM";
    numTag = m[1];
  } else if (/\btp\b/i.test(foldedProbe)) {
    kind = "TP";
  } else if (/\btd\b/i.test(foldedProbe)) {
    kind = "TD";
  } else if (/\bcm\b/i.test(foldedProbe)) {
    kind = "CM";
  } else if (/\bfiche\b/i.test(foldedProbe)) {
    kind = "Fiche";
  } else if (/\bcours\b/i.test(foldedProbe)) {
    kind = "Cours";
  }

  let topic = "";
  if (extractedText) {
    for (const ln of String(extractedText).split(/\r?\n/)) {
      const cand = ln.trim().replace(/^---\s*Page\s*\d+\s*---$/i, "").trim();
      if (cand.length < 4) continue;
      const candF = foldText(cand);
      if (
        candF === "universite" ||
        candF === "universite gustave eiffel" ||
        candF === "licence" ||
        candF === "l2 physique chimie"
      ) {
        continue;
      }
      topic = cand.replace(/\s+/g, " ").replace(/^[\s\-–—:;,.]+|[\s\-–—:;,.]+$/g, "");
      break;
    }
  }
  if (!topic) topic = stemClean;
  topic = topic
    .replace(/^(?:annales?|partiel|examen|exam|td|tp|cm|cours|fiche)\s*(?:\d{1,4})?\s*[:\-–—]?\s*/i, "")
    .replace(/^[\s\-–—:;,.]+|[\s\-–—:;,.]+$/g, "");
  if (subjectName) {
    const firstWord = String(subjectName).trim().split(/\s+/)[0];
    if (firstWord) {
      topic = topic
        .replace(new RegExp(`^${escapeRegExp(firstWord)}\\w*\\s*[:\\-–—]?\\s*`, "i"), "")
        .replace(/^[\s\-–—:;,.]+|[\s\-–—:;,.]+$/g, "");
    }
  }
  if (topic.length > 54) {
    const cut = topic.slice(0, 54);
    const sp = cut.lastIndexOf(" ");
    topic = (sp > 0 ? cut.slice(0, sp) : cut).trim();
  }

  const head = `${kind} ${numTag}`.trim();
  const parts = [head];
  if (topic && foldText(topic) !== foldText(subjectName)) {
    parts.push(topic);
  }
  let baseTitle = parts.filter(Boolean).join(" — ");
  if (subjectName && !foldText(baseTitle).includes(foldText(subjectName))) {
    baseTitle = `${baseTitle} · ${subjectName}`;
  }
  return { kind, title: baseTitle.slice(0, 110).trim() };
}

export async function uploadMaterialFile(
  db = defaultDb,
  {
    subjectId,
    filename,
    rawBytes,
    mimeType = "application/pdf",
    kind = null,
    title = null,
    semesterId = null,
    useWorker = true,
  } = {}
) {
  const bytes = toUint8Array(rawBytes || new Uint8Array(0));
  if (!bytes.length) throw new Error("Файл пустой.");
  if (bytes.length > MAX_MATERIAL_FILE_BYTES) {
    throw new Error("Файл слишком большой (максимум 15 МБ).");
  }

  const cleanName = cleanFileName(filename);
  if (!isPdfPayload(bytes, cleanName, mimeType)) {
    throw new Error("Поддерживаются только PDF-файлы.");
  }

  const sid = await resolveSemesterId(db, semesterId);
  const subjId = Number(subjectId);
  const subjRow = await db.subjects.get(subjId);
  if (!subjRow || Number(subjRow.semester_id) !== sid) {
    throw new Error("Папка предмета не найдена.");
  }
  const subjectName = String(subjRow.name || "");

  const digest = await sha256Hex(bytes);
  const folderFiles = await db.material_files
    .where("[semester_id+subject_id]")
    .equals([sid, subjId])
    .toArray();
  const existing = folderFiles.find((r) => r.sha256 === digest);
  if (existing) {
    return {
      duplicate: true,
      file: metaFromRow(existing, subjectName),
      message: "Этот PDF уже есть в папке предмета.",
    };
  }

  const extractedText = await extractPdfTextLocally(bytes, { maxChars: 24000, useWorker });
  const heuristic = heuristicNameMaterial(cleanName, extractedText, subjectName);
  const explicitTitle = String(title || "").replace(/\s+/g, " ").trim().slice(0, 110);
  const finalKind = kind && String(kind).trim() ? normalizeKind(kind) : heuristic.kind;
  const finalTitle = explicitTitle || heuristic.title;

  const settings = await getSettings(db);
  const nowS = nowIso(settings.timezone);
  const b64 = bytesToBase64(bytes);

  const id = await runSafeWrite(() =>
    db.material_files.add({
      semester_id: sid,
      subject_id: subjId,
      sha256: digest,
      filename: cleanName,
      mime_type: "application/pdf",
      file_size: bytes.length,
      kind: finalKind,
      title: finalTitle,
      file_b64: b64,
      extracted_text: extractedText,
      ai_named: false,
      created_at: nowS,
    })
  );

  const created = await db.material_files.get(id);
  return {
    duplicate: false,
    file: metaFromRow(created, subjectName),
    message: "PDF добавлен.",
  };
}

export async function getMaterialFileBlob(db = defaultDb, fileId) {
  const row = await db.material_files.get(Number(fileId));
  if (!row || !row.file_b64) return null;
  const rawBytes = base64ToBytes(row.file_b64);
  const mime = row.mime_type || "application/pdf";
  return {
    id: Number(row.id),
    subject_id: row.subject_id != null ? Number(row.subject_id) : null,
    filename: row.filename,
    mime_type: mime,
    file_size: rawBytes.length,
    title: row.title,
    raw_bytes: rawBytes,
    blob: new Blob([rawBytes], { type: mime }),
  };
}

export async function deleteMaterialFile(db = defaultDb, fileId) {
  const id = Number(fileId);
  const row = await db.material_files.get(id);
  if (!row) throw new Error("Файл не найден.");
  await db.material_files.delete(id);
  return { deleted: true, id };
}

export async function ingestPdfDocument(
  db = defaultDb,
  { filename, rawBytes, source = "webapp", extractedText = null, semesterId = null, useWorker = true } = {}
) {
  const bytes = toUint8Array(rawBytes || new Uint8Array(0));
  if (!bytes.length) throw new Error("Пустой файл.");
  const sid = await resolveSemesterId(db, semesterId);
  const digest = await sha256Hex(bytes);

  const existing = await db.documents.where("sha256").equals(digest).first();
  if (existing) {
    return {
      duplicate: true,
      document_id: Number(existing.id),
      sha256: digest,
      filename: existing.filename,
      extracted_text: existing.extracted_text || "",
      created_at: existing.created_at,
      message: "Этот PDF уже загружен ранее — дубликаты не созданы и токены не потрачены.",
    };
  }

  const text =
    extractedText !== null && extractedText !== undefined
      ? String(extractedText)
      : await extractPdfTextLocally(bytes, { maxChars: 18000, useWorker });
  const settings = await getSettings(db);
  const nowS = nowIso(settings.timezone);
  const cleanName = cleanFileName(filename || "document.pdf");

  const docId = await runSafeWrite(() =>
    db.documents.add({
      semester_id: sid,
      sha256: digest,
      filename: cleanName,
      source: String(source || "webapp"),
      extracted_text: text,
      parsed_changes_json: "[]",
      status: "ingested",
      created_at: nowS,
    })
  );

  return {
    duplicate: false,
    document_id: Number(docId),
    sha256: digest,
    filename: cleanName,
    size_bytes: bytes.length,
    extracted_text: text,
    created_at: nowS,
    message: "Файл сохранён.",
  };
}
