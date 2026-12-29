import "fake-indexeddb/auto";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createDatabase, initDatabase } from "../../src/db/database.js";
import { createLocalApi } from "../../src/localApi.js";
import { detectInitialLang } from "../../src/platform/adapter.js";
import { I18N_EN } from "../../src/ui/i18nEn.js";

const pwaRoot = path.resolve(process.cwd());

function extractI18nRuKeys(appSource) {
  const start = appSource.indexOf("    ru: {");
  const end = appSource.indexOf("    uk: {");
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  const block = appSource.slice(start, end);
  // Capture top-level property keys indented with 6 spaces
  const keys = [];
  for (const line of block.split(/\r?\n/)) {
    const m = /^ {6}([a-zA-Z_][a-zA-Z0-9_]*)\s*:/.exec(line);
    if (m) keys.push(m[1]);
  }
  return keys;
}

describe("Stage 2 PWA UI Parity & Offline Bootstrap", () => {
  it("contains zero Telegram SDK references or raw fetch() calls in ported app", () => {
    const html = fs.readFileSync(path.join(pwaRoot, "index.html"), "utf8");
    const appJs = fs.readFileSync(path.join(pwaRoot, "src/ui/app.js"), "utf8");
    const mainJs = fs.readFileSync(path.join(pwaRoot, "src/main.js"), "utf8");
    const adapterJs = fs.readFileSync(path.join(pwaRoot, "src/platform/adapter.js"), "utf8");

    expect(html.toLowerCase()).not.toContain("telegram.org");
    expect(html.toLowerCase()).not.toContain("telegram-web-app");
    expect(html).toContain('rel="manifest"');
    expect(html).toContain('href="/icons/apple-touch-icon.png"');
    expect(html).toContain('id="pwa-splash"');
    expect(html).toContain('id="pwa-offline-pill"');
    expect(html).toContain('id="pwa-update-banner"');

    expect(appJs.toLowerCase()).not.toContain("telegram");
    expect(appJs).not.toMatch(/\btg\./);
    expect(appJs).not.toContain("fetch(");
    expect(mainJs.toLowerCase()).not.toContain("telegram");
    expect(adapterJs).not.toContain("Telegram.WebApp");
  });

  it("preserves all 4 visual themes in CSS and JS", () => {
    const css = fs.readFileSync(path.join(pwaRoot, "src/styles/styles.css"), "utf8");
    const appJs = fs.readFileSync(path.join(pwaRoot, "src/ui/app.js"), "utf8");
    expect(css).toContain(":root");
    expect(css).toContain('[data-theme="light"]');
    expect(css).toContain('[data-theme="uge"]');
    expect(css).toContain('[data-theme="medieval"]');
    for (const theme of ["dark", "light", "uge", "medieval"]) {
      expect(appJs).toContain(`${theme}: {`);
    }
  });

  it("has 100% key parity between I18N.ru and I18N_EN (including nested objects)", () => {
    const appJs = fs.readFileSync(path.join(pwaRoot, "src/ui/app.js"), "utf8");
    const ruKeys = extractI18nRuKeys(appJs);
    const enKeys = Object.keys(I18N_EN);

    const missingInEn = ruKeys.filter((k) => !enKeys.includes(k));
    expect(missingInEn).toEqual([]);
    expect(Object.keys(I18N_EN.legend).sort()).toEqual([
      "cancelled",
      "exam",
      "extra_course",
      "homework",
      "review",
      "self_study",
      "tp",
      "university",
    ]);
    expect(Object.keys(I18N_EN.matKindLabels).sort()).toEqual([
      "Annales",
      "CM",
      "Cours",
      "EDT",
      "Examen",
      "Fiche",
      "Modif",
      "PDF",
      "Partiel",
      "TD",
      "TP",
    ]);
    expect(appJs).toContain('const LANG_ORDER = ["ru", "uk", "fr", "en"]');
  });

  it("detects device language cleanly with English fallback", () => {
    const origLang = Object.getOwnPropertyDescriptor(navigator, "languages");
    const origSingle = Object.getOwnPropertyDescriptor(navigator, "language");
    try {
      Object.defineProperty(navigator, "languages", { value: ["fr-FR"], configurable: true });
      expect(detectInitialLang()).toBe("fr");
      Object.defineProperty(navigator, "languages", { value: ["uk-UA"], configurable: true });
      expect(detectInitialLang()).toBe("uk");
      Object.defineProperty(navigator, "languages", { value: ["ru-RU"], configurable: true });
      expect(detectInitialLang()).toBe("ru");
      Object.defineProperty(navigator, "languages", { value: ["de-DE"], configurable: true });
      Object.defineProperty(navigator, "language", { value: "de-DE", configurable: true });
      expect(detectInitialLang()).toBe("en");
    } finally {
      if (origLang) Object.defineProperty(navigator, "languages", origLang);
      if (origSingle) Object.defineProperty(navigator, "language", origSingle);
    }
  });

  it("initializes Dexie offline DB and handles core local API endpoints without network", async () => {
    const testDb = createDatabase(`TestPlanner_${Date.now()}`);
    await initDatabase(testDb, { defaultLang: "en", requestPersist: false });
    const api = createLocalApi(testDb);

    const settingsRes = await api.request("/api/settings");
    expect(settingsRes.settings.ui_lang).toBe("en");
    expect(settingsRes.settings.ai_enabled).toBe(false);

    const sems = await api.request("/api/semesters");
    expect(sems.semesters.length).toBe(1);
    expect(sems.active.code).toBe("S4");

    const evCreated = await api.request("/api/events", {
      method: "POST",
      json: {
        title: "TD Mathématiques",
        event_type: "TD",
        start_at: "2026-12-30T10:00",
        end_at: "2026-12-30T12:00",
        room: "C102",
      },
    });
    expect(evCreated.event.title).toBe("TD Mathématiques");

    const today = await api.request("/api/today?target_date=2026-12-30");
    // Stage 3 real Python-parity behavior: 1 TD + commute_to + commute_home + auto_plan 2h study block
    expect(today.events.length).toBe(4);
    expect(today.uni_classes.length).toBe(1);
    expect(today.study_blocks.length).toBe(1);
    expect(today.regime.in_person_count).toBe(1);
    expect(today.regime.leave_home_at).toBe("2026-12-30T09:20+01:00");

    const week = await api.request("/api/week?target_date=2026-12-30");
    expect(week.days.length).toBe(7);

    const gradeRes = await api.request("/api/grades", {
      method: "POST",
      json: { subject_name: "Chimie", score: 15, max_score: 20, weight: 2 },
    });
    expect(gradeRes.progress.summary.overall_average_20).toBe(15);

    const examRes = await api.request("/api/exams", {
      method: "POST",
      json: { title: "Partiel Chimie", exam_at: "2027-01-10T09:00", weight: 2 },
    });
    expect(examRes.title).toBe("Partiel Chimie");

    const priorities = await api.request("/api/exams/priorities?ref_date=2026-12-30");
    expect(priorities.items.length).toBe(1);
    expect(priorities.items[0].days_left).toBe(11);

    await testDb.vault_keys.put({ id: "secret_test", ciphertext: "should-never-export" });
    const backup = await api.request("/api/backup/export");
    expect(backup.format).toBe("study-planner-s4-backup");
    expect(backup.tables.vault_keys).toBeUndefined();
    expect(JSON.stringify(backup)).not.toContain("should-never-export");

    await testDb.delete();
  });
});
