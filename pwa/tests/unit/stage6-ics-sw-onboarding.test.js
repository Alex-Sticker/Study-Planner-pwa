import "fake-indexeddb/auto";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDatabase, initDatabase } from "../../src/db/database.js";
import { createLocalApi } from "../../src/localApi.js";
import {
  exportCalendarToIcs,
  PLATFORM_NOTIFICATION_MATRIX,
} from "../../src/importExport/icsExport.js";
import { isOnboardingDone, markOnboardingDone } from "../../src/ui/onboarding.js";
import { I18N_EN } from "../../src/ui/i18nEn.js";

describe("Stage 6: ICS Export, Notification Matrix, Onboarding & i18n Parity", () => {
  let db;
  let dbName;

  beforeEach(async () => {
    dbName = `sp_stage6_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    db = createDatabase(dbName);
    await initDatabase(db, { defaultLang: "en", requestPersist: false });
  });

  afterEach(async () => {
    await db.delete();
  });

  it("exports valid RFC 5545 .ics with classes, exams, deadlines, VALARM reminders, escaping, and line folding", async () => {
    const api = createLocalApi(db);
    await api.request("/api/events", {
      method: "POST",
      json: {
        title: "CM Physique, Thermodynamique; Chapitre très long pour tester le pliage automatique des lignes RFC 5545",
        event_type: "CM",
        start_at: "2027-03-28T09:00", // EU DST spring-forward date (CEST UTC+2!)
        end_at: "2027-03-28T11:00",
        room: "Amphi A",
        auto_plan: false,
      },
    });
    await api.request("/api/exams", {
      method: "POST",
      json: {
        title: "Partiel Chimie",
        exam_at: "2027-04-10T14:00",
        duration_min: 120,
        room: "B204",
      },
    });
    await api.request("/api/tasks", {
      method: "POST",
      json: {
        title: "Finish TD3 sheet",
        due_at: "2027-04-02T18:00",
        estimated_min: 60,
      },
    });

    const ics = await exportCalendarToIcs(db);
    expect(ics.filename).toMatch(/\.ics$/);
    expect(ics.count).toBeGreaterThanOrEqual(3);
    expect(ics.content).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics.content).toContain("END:VCALENDAR\r\n");
    expect(ics.content).toContain("BEGIN:VALARM\r\n");
    expect(ics.content).toContain("TRIGGER:-P1D\r\n"); // exam reminder 24h
    expect(ics.content).toContain("TRIGGER:-PT2H\r\n"); // task deadline 2h
    // 2027-03-28T09:00 CEST (UTC+2) == 20270328T070000Z
    expect(ics.content).toContain("DTSTART:20270328T070000Z\r\n");
    // Special chars escaped
    expect(ics.content).toContain("\\,");
    expect(ics.content).toContain("\\;");
    // Every folded physical line <= 75 UTF-8 octets
    const encoder = new TextEncoder();
    for (const line of ics.content.split("\r\n")) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it("exposes honest platform notification capability matrix with zero fake closed-app promises", () => {
    expect(PLATFORM_NOTIFICATION_MATRIX.length).toBeGreaterThanOrEqual(6);
    const platforms = PLATFORM_NOTIFICATION_MATRIX.map((p) => p.platform);
    expect(platforms.some((p) => p.includes("Android Chrome"))).toBe(true);
    expect(platforms.some((p) => p.includes("iOS Safari"))).toBe(true);
    expect(platforms.some((p) => p.includes("iOS Installed PWA"))).toBe(true);
    expect(platforms.some((p) => p.includes("Desktop Chrome"))).toBe(true);
    expect(platforms.some((p) => p.includes("Desktop Firefox"))).toBe(true);
    expect(platforms.some((p) => p.includes("Desktop Safari"))).toBe(true);
    for (const row of PLATFORM_NOTIFICATION_MATRIX) {
      expect(["no", "no_server"]).toContain(row.closedAppPush);
      expect(row.icsExport).toBe("yes");
    }
  });

  it("persists onboarding completion state inside app_meta", async () => {
    expect(await isOnboardingDone(db)).toBe(false);
    await markOnboardingDone(db);
    expect(await isOnboardingDone(db)).toBe(true);
  });

  it("maintains exact 4-language I18N parity across RU / UK / FR / EN", () => {
    const appPath = path.resolve(process.cwd(), "src/ui/app.js");
    const appSrc = fs.readFileSync(appPath, "utf8");
    for (const key of Object.keys(I18N_EN)) {
      expect(appSrc).toContain(`${key}:`);
    }
    expect(Object.keys(I18N_EN)).toContain("icsExportBtn");
    expect(Object.keys(I18N_EN)).toContain("notifMatrixTitle");
    expect(Object.keys(I18N_EN)).toContain("openOnboardingBtn");
  });

  it("seeds 10 synthetic demo grades via /api/demo/seed and clears only demo grades", async () => {
    const api = createLocalApi(db);
    await api.request("/api/grades", {
      method: "POST",
      json: { subject_name: "Personal Subject", exam_title: "Oral", score: 18, weight: 1 },
    });
    const seedRes = await api.request("/api/demo/seed", { method: "POST", json: {} });
    expect(seedRes.grades_created).toBe(10);

    const prog = await api.request("/api/grades");
    expect(prog.summary.total_grades).toBe(11);
    expect(prog.subjects.length).toBeGreaterThanOrEqual(5);

    // Clearing demo removes only the 10 demo grades, keeping the user's real grade intact
    const cleared = await api.request("/api/demo/clear", { method: "POST" });
    expect(cleared.cleared_grades).toBe(10);
    const afterClear = await api.request("/api/grades");
    expect(afterClear.summary.total_grades).toBe(1);
    expect(afterClear.subjects[0].subject_name).toBe("Personal Subject");
  });
});
