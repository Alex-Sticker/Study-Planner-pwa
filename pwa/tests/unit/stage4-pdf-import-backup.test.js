import "fake-indexeddb/auto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDatabase, initDatabase } from "../../src/db/database.js";
import { StorageQuotaError } from "../../src/db/storageHealth.js";
import { createTask, getTask } from "../../src/domain/checkin.js";
import { createEvent, listEventsRange, undoChange } from "../../src/domain/events.js";
import {
  MAX_MATERIAL_FILE_BYTES,
  deleteMaterialFile,
  getMaterialFileBlob,
  heuristicNameMaterial,
  ingestPdfDocument,
  uploadMaterialFile,
} from "../../src/domain/materialsVault.js";
import { base64ToBytes, bytesToBase64, extractPdfTextLocally, sha256Hex } from "../../src/domain/pdfExtractor.js";
import { resetNowProvider, setActiveTimeZone, setNowProvider } from "../../src/domain/timeUtils.js";
import {
  BACKUP_FORMAT,
  BACKUP_SCHEMA_VERSION,
  exportBackupData,
  getBackupReminderStatus,
  restoreBackupData,
  validateAndPreviewBackup,
} from "../../src/importExport/backup.js";
import {
  SCHEDULE_SHARE_FORMAT,
  applyScheduleImport,
  exportShareableSchedule,
  parseScheduleFile,
  previewScheduleImport,
} from "../../src/importExport/scheduleShare.js";
import { createLocalApi } from "../../src/localApi.js";
import {
  BACKUP_ENCRYPTION_FORMAT,
  decryptBackupEnvelope,
  encryptBackupPayload,
} from "../../src/security/cryptoBackup.js";
import { I18N_EN } from "../../src/ui/i18nEn.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXED_NOW_MS = Date.parse("2027-01-18T08:00:00+01:00");
const openDbs = [];

function buildMinimalPdf(lines) {
  const escPdf = (s) => String(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const contentLines = ["BT", "/F1 12 Tf", "50 750 Td"];
  lines.forEach((ln, i) => {
    if (i > 0) contentLines.push("0 -16 Td");
    contentLines.push(`(${escPdf(ln)}) Tj`);
  });
  contentLines.push("ET");
  const stream = contentLines.join("\n");

  const objs = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let out = "%PDF-1.4\n";
  const offsets = [0];
  for (const o of objs) {
    offsets.push(out.length);
    out += o;
  }
  const xrefPos = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i += 1) {
    out += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return new TextEncoder().encode(out);
}

async function makeDb() {
  const db = createDatabase(`sp_s4_${Date.now()}_${Math.random()}`);
  openDbs.push(db);
  await initDatabase(db, { requestPersist: false, defaultLang: "en" });
  return db;
}

beforeEach(() => {
  setActiveTimeZone("Europe/Paris");
  setNowProvider(() => FIXED_NOW_MS);
});

afterEach(async () => {
  vi.restoreAllMocks();
  resetNowProvider();
  setActiveTimeZone("Europe/Paris");
  while (openDbs.length) {
    const d = openDbs.pop();
    try {
      d.close();
      await Dexie.delete(d.name);
    } catch {
      // Ignore cleanup errors
    }
  }
});

describe("Stage 4: Local PDF vault, multi-format schedule import, and encrypted backups", () => {
  it("extracts PDF text locally, handles SHA-256 dedup, heuristic naming, Blob fetch, size/type limits, and delete", async () => {
    const db = await makeDb();
    const subjId = await db.subjects.add({
      semester_id: 1,
      name: "Électronique",
      ue_code: "UE1",
      is_in_official_schedule: 1,
      is_programming: 0,
      absence_count: 0,
    });

    const pdfBytes = buildMinimalPdf(["TD 3 Quadripoles", "Filtres RC et Impedance"]);
    const extracted = await extractPdfTextLocally(pdfBytes, { useWorker: false });
    expect(extracted).toContain("TD 3 Quadripoles");

    // Chunked base64 roundtrip (compare byte arrays across Node/jsdom realms)
    expect(Array.from(base64ToBytes(bytesToBase64(pdfBytes)))).toEqual(Array.from(pdfBytes));
    expect((await sha256Hex(pdfBytes)).length).toBe(64);

    // Heuristic naming parity
    const named = heuristicNameMaterial("td_3_elec.pdf", extracted, "Électronique");
    expect(named.kind).toBe("TD");
    expect(named.title).toContain("TD 3");

    // Upload + dedup
    const up1 = await uploadMaterialFile(db, {
      subjectId: subjId,
      filename: "td3_quadripoles.pdf",
      rawBytes: pdfBytes,
      useWorker: false,
    });
    expect(up1.duplicate).toBe(false);
    expect(up1.file.kind).toBe("TD");
    expect(up1.file.has_text).toBe(true);

    const up2 = await uploadMaterialFile(db, {
      subjectId: subjId,
      filename: "copy_of_td3.pdf",
      rawBytes: pdfBytes,
      useWorker: false,
    });
    expect(up2.duplicate).toBe(true);
    expect(up2.file.id).toBe(up1.file.id);

    // Blob fetch & delete
    const blobRec = await getMaterialFileBlob(db, up1.file.id);
    expect(Array.from(blobRec.raw_bytes)).toEqual(Array.from(pdfBytes));
    expect(blobRec.blob.type).toBe("application/pdf");

    const del = await deleteMaterialFile(db, up1.file.id);
    expect(del.deleted).toBe(true);
    expect(await getMaterialFileBlob(db, up1.file.id)).toBeNull();

    // Validation rejections
    await expect(
      uploadMaterialFile(db, {
        subjectId: subjId,
        filename: "notes.txt",
        rawBytes: new TextEncoder().encode("plain text"),
        mimeType: "text/plain",
        useWorker: false,
      })
    ).rejects.toThrow(/PDF/i);

    await expect(
      uploadMaterialFile(db, {
        subjectId: subjId,
        filename: "huge.pdf",
        rawBytes: new Uint8Array(MAX_MATERIAL_FILE_BYTES + 1),
        useWorker: false,
      })
    ).rejects.toThrow(/15/);

    // Document ingest SHA-256 dedup
    const d1 = await ingestPdfDocument(db, { filename: "edt.pdf", rawBytes: pdfBytes, useWorker: false });
    const d2 = await ingestPdfDocument(db, { filename: "edt_dup.pdf", rawBytes: pdfBytes, useWorker: false });
    expect(d1.duplicate).toBe(false);
    expect(d2.duplicate).toBe(true);
    expect(d2.document_id).toBe(d1.document_id);
  });

  it("exports clean group JSON (no personal data) and imports JSON/ICS/CSV/PDF with diff, merge, notes preserved & Undo", async () => {
    const dbA = await makeDb();
    await dbA.vault_keys.put({ id: "secret", ciphertext: "top-secret" });
    const ev = await createEvent(dbA, {
      title: "TD Physique",
      event_type: "TD",
      attendance_mode: "in_person",
      start_at: "2027-01-20T10:00+01:00",
      end_at: "2027-01-20T12:00+01:00",
      room: "B204",
      notes: "PRIVATE STUDENT NOTE",
      external_uid: "uid-phys-td1",
    });
    await createTask(dbA, { linked_event_id: ev.id, title: "Private homework", estimated_min: 45 });
    await dbA.exams.add({
      semester_id: 1,
      subject_id: ev.subject_id,
      title: "Partiel Physique",
      exam_at: "2027-02-05T09:00+01:00",
      duration_min: 120,
      room: "Amphi A",
      weight: 2,
      buffer_days: 3,
      is_demo: false,
    });

    const exported = await exportShareableSchedule(dbA, { groupLabel: "L2 Physique-Chimie S4 Groupe A" });
    expect(exported.filename).toBe("L2_Physique-Chimie_S4_Groupe_A.json");
    expect(exported.payload.format).toBe(SCHEDULE_SHARE_FORMAT);
    const expStr = JSON.stringify(exported.payload);
    expect(expStr).not.toContain("PRIVATE STUDENT NOTE");
    expect(expStr).not.toContain("Private homework");
    expect(expStr).not.toContain("top-secret");
    expect(exported.payload.events.length).toBe(1);
    expect(exported.payload.exams.length).toBe(1);

    // Import into classmate DB (with pre-existing personal note + task on same UID!)
    const dbB = await makeDb();
    const existing = await createEvent(dbB, {
      title: "TD Physique",
      event_type: "TD",
      attendance_mode: "in_person",
      start_at: "2027-01-20T10:00+01:00",
      end_at: "2027-01-20T12:00+01:00",
      room: "B204",
      notes: "CLASSMATE NOTE",
      external_uid: "uid-phys-td1",
    });
    const personalTask = await createTask(dbB, {
      linked_event_id: existing.id,
      title: "Classmate task",
      estimated_min: 30,
    });

    // 1. Exact duplicate -> 0 added, 1 duplicate, 1 new exam
    const parsedDup = await parseScheduleFile({ filename: exported.filename, text: JSON.stringify(exported.payload) });
    const prevDup = await previewScheduleImport(dbB, parsedDup);
    expect(prevDup.counts).toMatchObject({ added: 0, updated: 0, duplicates: 1, exams_added: 1 });

    // 2. Updated room + brand new class
    const updatedPayload = {
      ...exported.payload,
      events: [
        { ...exported.payload.events[0], room: "C301" },
        {
          title: "CM Chimie",
          event_type: "CM",
          start_at: "2027-01-21T08:30+01:00",
          end_at: "2027-01-21T10:30+01:00",
          room: "Amphi 2",
          external_uid: "uid-chim-cm1",
        },
      ],
    };
    const parsedUpd = await parseScheduleFile({ filename: "update.json", text: JSON.stringify(updatedPayload) });
    const prevUpd = await previewScheduleImport(dbB, parsedUpd);
    expect(prevUpd.counts).toMatchObject({ added: 1, updated: 1, duplicates: 0, exams_added: 1 });

    // Apply ONLY the room update (selective merge — skip new CM & exam)
    const updKey = prevUpd.updated[0].key;
    const applied = await applyScheduleImport(dbB, prevUpd, { selectedKeys: [updKey] });
    expect(applied.added_count).toBe(0);
    expect(applied.updated_count).toBe(1);
    const afterUpd = await dbB.calendar_events.get(existing.id);
    expect(afterUpd.room).toBe("C301");
    expect(afterUpd.notes).toBe("CLASSMATE NOTE");
    expect((await getTask(dbB, personalTask.id)).linked_event_id).toBe(existing.id);

    // Undo restores room back to B204
    await undoChange(dbB, applied.change_group_id);
    expect((await dbB.calendar_events.get(existing.id)).room).toBe("B204");

    // 3. ICS parser (TZID, Z, folded SUMMARY, UID)
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      "UID:ics-1",
      "SUMMARY:TD Optique",
      " et Interferometrie",
      "DTSTART;TZID=Europe/Paris:20270122T140000",
      "DTEND;TZID=Europe/Paris:20270122T160000",
      "LOCATION:P102",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:ics-2",
      "SUMMARY:CM Algebre",
      "DTSTART:20270123T080000Z",
      "DTEND:20270123T100000Z",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const parsedIcs = await parseScheduleFile({ filename: "edt.ics", text: ics });
    expect(parsedIcs.format).toBe("ics");
    expect(parsedIcs.events.length).toBe(2);
    expect(parsedIcs.events[0].title).toBe("TD Optiqueet Interferometrie");
    expect(parsedIcs.events[0].start_at).toBe("2027-01-22T14:00+01:00");
    expect(parsedIcs.events[1].start_at).toBe("2027-01-23T09:00+01:00");

    // 4. CSV parser (semicolon & comma)
    const csvSemi = 'date;start;end;title;type;room\n25/01/2027;10:45;12:45;"TD, Thermodynamique";TD;C204\n';
    const parsedCsv = await parseScheduleFile({ filename: "edt.csv", text: csvSemi });
    expect(parsedCsv.format).toBe("csv");
    expect(parsedCsv.events.length).toBe(1);
    expect(parsedCsv.events[0].title).toBe("TD, Thermodynamique");
    expect(parsedCsv.events[0].start_at).toBe("2027-01-25T10:45+01:00");

    // 5. PDF schedule parser (with text + empty warning)
    const pdfSched = buildMinimalPdf(["2027-01-26", "14:00-16:00 TP Physique salle P108"]);
    const parsedPdf = await parseScheduleFile({ filename: "schedule.pdf", rawBytes: pdfSched });
    expect(parsedPdf.format).toBe("pdf");
    expect(parsedPdf.events.length).toBe(1);
    expect(parsedPdf.events[0].event_type).toBe("TP");
    expect(parsedPdf.events[0].room).toBe("P108");

    const parsedEmptyPdf = await parseScheduleFile({ filename: "scan.pdf", text: "" });
    expect(parsedEmptyPdf.warnings.length).toBeGreaterThan(0);

    // Import into dbB and confirm events exist
    const prevCsv = await previewScheduleImport(dbB, parsedCsv);
    await applyScheduleImport(dbB, prevCsv);
    expect((await listEventsRange(dbB, "2027-01-25", "2027-01-25")).some((e) => e.title === "TD, Thermodynamique")).toBe(true);
  });

  it("handles versioned backups, strips secrets/vault_keys, encrypts with AES-256-GCM, and manages reminders", async () => {
    const db = await makeDb();
    await db.vault_keys.put({ id: "enc_key", ciphertext: "never-export-me" });
    await db.settings.update(1, { api_key: "sk-leaked-test", student_groups: "TD3" });
    await createEvent(db, {
      title: "TD Math",
      event_type: "TD",
      start_at: "2027-01-20T09:00+01:00",
      end_at: "2027-01-20T11:00+01:00",
    });

    const remBefore = await getBackupReminderStatus(db);
    expect(remBefore.should_remind).toBe(true);
    expect(remBefore.last_backup_at).toBeNull();

    // Plain backup strips vault_keys and secret fields
    const plain = await exportBackupData(db);
    expect(plain.format).toBe(BACKUP_FORMAT);
    expect(plain.version).toBe(BACKUP_SCHEMA_VERSION);
    expect(plain.tables.vault_keys).toBeUndefined();
    const plainJson = JSON.stringify(plain);
    expect(plainJson).not.toContain("never-export-me");
    expect(plainJson).not.toContain("sk-leaked-test");

    const remAfter = await getBackupReminderStatus(db);
    expect(remAfter.should_remind).toBe(false);

    // Preview & corrupt rejection
    const preview = await validateAndPreviewBackup(plain);
    expect(preview.total_records).toBeGreaterThanOrEqual(3);
    await expect(validateAndPreviewBackup("{not valid json")).rejects.toThrow();
    await expect(validateAndPreviewBackup({ format: "wrong", tables: {} })).rejects.toThrow();

    // Encrypted backup (fast test iterations) with unique salt/IV per export
    const enc1 = await encryptBackupPayload(plain, "strong-pass-123", { iterations: 100000 });
    const enc2 = await encryptBackupPayload(plain, "strong-pass-123", { iterations: 100000 });
    expect(enc1.format).toBe(BACKUP_ENCRYPTION_FORMAT);
    expect(enc1.salt_b64).not.toBe(enc2.salt_b64);
    expect(enc1.iv_b64).not.toBe(enc2.iv_b64);
    await expect(encryptBackupPayload(plain, "123")).rejects.toThrow();

    const lockedPrev = await validateAndPreviewBackup(enc1);
    expect(lockedPrev.encrypted).toBe(true);
    expect(lockedPrev.requires_password).toBe(true);
    await expect(decryptBackupEnvelope(enc1, "wrong-password")).rejects.toThrow(/Wrong password/i);

    // Restore encrypted backup into fresh DB
    const db2 = await makeDb();
    const restored = await restoreBackupData(db2, enc1, { password: "strong-pass-123" });
    expect(restored.restored).toBe(true);
    expect(restored.encrypted).toBe(true);
    const evs2 = await listEventsRange(db2, "2027-01-20", "2027-01-20");
    expect(evs2.some((e) => e.title === "TD Math")).toBe(true);
    expect(await db2.vault_keys.count()).toBe(0);

    // Propagates StorageQuotaError
    const qErr = new Error("Storage full");
    qErr.name = "QuotaExceededError";
    vi.spyOn(db2.material_files, "add").mockRejectedValueOnce(qErr);
    const subjId = await db2.subjects.add({ semester_id: 1, name: "QuotaTest", ue_code: "UEQ", is_in_official_schedule: 1, is_programming: 0, absence_count: 0 });
    await expect(
      uploadMaterialFile(db2, { subjectId: subjId, filename: "q.pdf", rawBytes: buildMinimalPdf(["Quota test"]), useWorker: false })
    ).rejects.toBeInstanceOf(StorageQuotaError);
  });

  it("localApi handles FormData PDF upload, schedule share endpoints, and backup preview/encrypted export", async () => {
    const db = await makeDb();
    const api = createLocalApi(db);
    const subj = await api.request("/api/subjects", { method: "POST", json: { name: "Chimie" } });

    const pdfBytes = buildMinimalPdf(["CM 1 Cinetique Chimique"]);
    const fd = new FormData();
    fd.append("file", new Blob([pdfBytes], { type: "application/pdf" }), "cm1_cinetique.pdf");
    fd.append("subject_id", String(subj.id));
    const up = await api.request("/api/materials/files", { method: "POST", body: fd });
    expect(up.duplicate).toBe(false);
    const blob = await api.fetchMaterialBlob(up.file.id);
    expect(blob.size).toBe(pdfBytes.length);

    const enc = await api.request("/api/backup/export", { method: "POST", json: { password: "api-password-99" } });
    expect(enc.format).toBe(BACKUP_ENCRYPTION_FORMAT);
    const locked = await api.request("/api/backup/preview", { method: "POST", json: { backup: enc } });
    expect(locked.requires_password).toBe(true);
    const unlocked = await api.request("/api/backup/preview", { method: "POST", json: { backup: enc, password: "api-password-99" } });
    expect(unlocked.requires_password).toBe(false);
    expect(unlocked.counts.material_files).toBe(1);
  });

  it("maintains exact 4-language I18N key parity (ru, uk, fr, en) after Stage 4 additions", () => {
    const src = fs.readFileSync(path.join(__dirname, "../../src/ui/app.js"), "utf8");
    const enKeys = new Set(Object.keys(I18N_EN));
    for (const marker of ["ru: {", "uk: {", "fr: {"]) {
      expect(src).toContain(marker);
    }
    for (const key of [
      "scheduleShareTitle",
      "scheduleExportBtn",
      "scheduleImportBtn",
      "scheduleDiffTitle",
      "backupStorageWarning",
      "backupReminderNever",
      "backupExportModalTitle",
      "backupPreviewTitle",
      "backupConfirmRestoreBtn",
    ]) {
      expect(enKeys.has(key)).toBe(true);
      const count = (src.match(new RegExp(`\\b${key}:`, "g")) || []).length;
      expect(count).toBe(3); // ru + uk + fr
    }
  });
});
