/**
 * Dedicated Web Worker for local offline PDF text extraction via pdfjs-dist.
 * Keeps UI responsive on large university syllabi and TD/TP handouts.
 */
import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

self.onmessage = async (event) => {
  const { id, buffer, maxChars = 24000 } = event.data || {};
  let loadingTask = null;
  try {
    const data = new Uint8Array(buffer);
    loadingTask = pdfjsLib.getDocument({
      data,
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

    const pageCount = doc.numPages;
    await doc.destroy();
    self.postMessage({
      id,
      ok: true,
      text: chunks.join("\n\n").slice(0, maxChars),
      pageCount,
    });
  } catch (err) {
    try {
      if (loadingTask && typeof loadingTask.destroy === "function") {
        await loadingTask.destroy();
      }
    } catch {
      // Ignore cleanup error
    }
    self.postMessage({
      id,
      ok: false,
      text: "",
      pageCount: 0,
      error: String(err?.message || err || "PDF extraction failed"),
    });
  }
};
