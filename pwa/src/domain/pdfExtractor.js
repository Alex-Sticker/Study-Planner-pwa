/**
 * Local PDF utilities: Web Crypto SHA-256 hashing, chunked Base64 encoding/decoding,
 * and offline PDF text extraction via Web Worker (pdfjs-dist) with safe fallbacks.
 */

const BASE64_CHUNK_SIZE = 0x8000;

let _worker = null;
let _workerSeq = 0;
const _pending = new Map();

export function toUint8Array(rawBytes) {
  if (rawBytes instanceof Uint8Array) return rawBytes;
  if (rawBytes instanceof ArrayBuffer) return new Uint8Array(rawBytes);
  if (ArrayBuffer.isView(rawBytes)) {
    return new Uint8Array(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
  }
  throw new TypeError("Expected Uint8Array or ArrayBuffer.");
}

export async function readBlobBytes(fileOrBlob) {
  if (fileOrBlob && typeof fileOrBlob.arrayBuffer === "function") {
    return new Uint8Array(await fileOrBlob.arrayBuffer());
  }
  if (typeof FileReader !== "undefined") {
    const ab = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error || new Error("Failed to read file."));
      reader.readAsArrayBuffer(fileOrBlob);
    });
    return new Uint8Array(ab);
  }
  if (typeof Response !== "undefined") {
    return new Uint8Array(await new Response(fileOrBlob).arrayBuffer());
  }
  throw new Error("Cannot read binary file bytes in this environment.");
}

export async function sha256Hex(rawBytes) {
  const bytes = toUint8Array(rawBytes);
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || typeof subtle.digest !== "function") {
    throw new Error("Web Crypto API (SHA-256) is unavailable in this environment.");
  }
  const digest = await subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function bytesToBase64(rawBytes) {
  const bytes = toUint8Array(rawBytes);
  const parts = [];
  for (let i = 0; i < bytes.length; i += BASE64_CHUNK_SIZE) {
    const slice = bytes.subarray(i, Math.min(i + BASE64_CHUNK_SIZE, bytes.length));
    let chunk = "";
    for (let j = 0; j < slice.length; j += 1) {
      chunk += String.fromCharCode(slice[j]);
    }
    parts.push(chunk);
  }
  return btoa(parts.join(""));
}

export function base64ToBytes(b64) {
  const clean = String(b64 || "").replace(/\s+/g, "");
  if (!clean) return new Uint8Array(0);
  const binary = atob(clean);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function getExtractWorker() {
  if (_worker) return _worker;
  if (typeof Worker === "undefined") return null;
  try {
    const w = new Worker(new URL("../workers/pdfExtractWorker.js", import.meta.url), {
      type: "module",
    });
    w.onmessage = (event) => {
      const { id, ok, text, pageCount, error } = event.data || {};
      const entry = _pending.get(id);
      if (!entry) return;
      clearTimeout(entry.timer);
      _pending.delete(id);
      if (ok) entry.resolve({ text: String(text || ""), pageCount: Number(pageCount || 0) });
      else entry.reject(new Error(error || "PDF worker error"));
    };
    w.onerror = () => {
      for (const entry of _pending.values()) {
        clearTimeout(entry.timer);
        entry.reject(new Error("PDF worker crashed"));
      }
      _pending.clear();
      try {
        w.terminate();
      } catch {
        // Ignore
      }
      _worker = null;
    };
    _worker = w;
    return _worker;
  } catch {
    return null;
  }
}

function runInWorker(bytes, maxChars, timeoutMs) {
  const worker = getExtractWorker();
  if (!worker) return Promise.reject(new Error("Worker unavailable"));
  const copy = bytes.slice().buffer;
  const id = ++_workerSeq;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      _pending.delete(id);
      reject(new Error("PDF extraction timed out"));
    }, timeoutMs);
    _pending.set(id, { resolve, reject, timer });
    try {
      worker.postMessage({ id, buffer: copy, maxChars }, [copy]);
    } catch (err) {
      clearTimeout(timer);
      _pending.delete(id);
      reject(err);
    }
  });
}

async function extractWithPdfJsFallback(bytes, maxChars) {
  let loadingTask = null;
  try {
    const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
    loadingTask = pdfjsLib.getDocument({
      data: bytes.slice(),
      useWorkerFetch: false,
      isEvalSupported: false,
      disableFontFace: true,
      verbosity: 0,
    });
    const doc = await loadingTask.promise;
    const chunks = [];
    let total = 0;
    for (let pageNum = 1; pageNum <= doc.numPages; pageNum += 1) {
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const txt = (content.items || [])
        .map((it) => (typeof it?.str === "string" ? it.str : ""))
        .join(" ")
        .replace(/[ \t]{2,}/g, " ")
        .trim();
      if (!txt) continue;
      const block = `--- Page ${pageNum} ---\n${txt}`;
      chunks.push(block);
      total += block.length;
      if (total >= maxChars) break;
    }
    await doc.destroy();
    return chunks.join("\n\n").slice(0, maxChars);
  } catch {
    try {
      if (loadingTask && typeof loadingTask.destroy === "function") {
        await loadingTask.destroy();
      }
    } catch {
      // Ignore
    }
    return null;
  }
}

function unescapePdfLiteral(str) {
  return str
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\n")
    .replace(/\\t/g, " ")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\");
}

function extractMinimalPdfStrings(bytes, maxChars) {
  try {
    const raw = new TextDecoder("latin1").decode(bytes);
    if (!raw.startsWith("%PDF-")) return "";
    const lines = [];
    let streamMatch;
    const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    while ((streamMatch = streamRe.exec(raw)) !== null) {
      const body = streamMatch[1];
      const tjRe = /\(((?:\\.|[^\\()])*)\)\s*Tj/g;
      let m;
      while ((m = tjRe.exec(body)) !== null) {
        const cleaned = unescapePdfLiteral(m[1]).trim();
        if (cleaned) lines.push(cleaned);
      }
      const tjArrRe = /\[([\s\S]*?)\]\s*TJ/g;
      while ((m = tjArrRe.exec(body)) !== null) {
        const inner = m[1];
        const parts = [];
        const pRe = /\(((?:\\.|[^\\()])*)\)/g;
        let pm;
        while ((pm = pRe.exec(inner)) !== null) {
          parts.push(unescapePdfLiteral(pm[1]));
        }
        const joined = parts.join("").trim();
        if (joined) lines.push(joined);
      }
      if (lines.join("\n").length >= maxChars) break;
    }
    if (!lines.length) return "";
    return `--- Page 1 ---\n${lines.join("\n")}`.slice(0, maxChars);
  } catch {
    return "";
  }
}

export async function extractPdfTextLocally(
  rawBytes,
  { maxChars = 24000, useWorker = true, timeoutMs = 15000 } = {}
) {
  const bytes = toUint8Array(rawBytes);
  if (!bytes.length) return "";

  if (useWorker && typeof Worker !== "undefined") {
    try {
      const res = await runInWorker(bytes, maxChars, timeoutMs);
      if (res.text) return res.text;
    } catch {
      // Fall through to legacy main-thread extraction
    }
  }

  const viaPdfJs = await extractWithPdfJsFallback(bytes, maxChars);
  if (typeof viaPdfJs === "string" && viaPdfJs.trim().length > 0) {
    return viaPdfJs;
  }
  return extractMinimalPdfStrings(bytes, maxChars);
}
