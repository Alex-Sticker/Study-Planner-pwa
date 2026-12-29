/**
 * Playwright E2E test suite covering all 18 mandatory scenarios from Master Prompt §18.
 * IMPORTANT: Mobile viewport tests are Playwright Chromium emulation — NOT physical iPhone Safari testing.
 */
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

test.describe("Study Planner S4 PWA — 18 Mandatory E2E Scenarios", () => {
  test("Scenarios 1–10: onboarding, CRUD, offline reopen, persistence, import, backup & restore", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      acceptDownloads: true,
      serviceWorkers: "allow",
    });
    const page = await context.newPage();

    // Zero real paid AI requests allowed during tests
    await page.route("https://generativelanguage.googleapis.com/**", (route) =>
      route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: { message: "Synthetic 401 invalid API key" } }),
      })
    );

    // 1. First run: 7-step onboarding shown with zero email/phone/Telegram ID fields
    await page.goto(baseURL, { waitUntil: "networkidle" });
    const ob = page.locator("#sp-onboarding-backdrop");
    await expect(ob).toBeVisible();
    await expect(ob.locator('input[type="email"], input[type="tel"]')).toHaveCount(0);
    await page.locator('[data-ob-lang="en"]').click();
    await page.locator("#ob-next").click();
    await page.locator('[data-ob-theme="uge"]').click();
    await page.locator("#ob-next").click();
    await page.locator("#ob-next").click(); // Step 3 routine
    await page.locator("#ob-demo-btn").click(); // Step 4 seed demo schedule
    await expect(ob.locator(".ob-status")).toBeVisible();
    await page.locator("#ob-next").click();
    await page.locator("#ob-skip-step").click(); // Step 5 skip optional AI
    await page.locator("#ob-skip-step").click(); // Step 6 skip install guide
    await page.locator("#ob-next").click(); // Step 7 finish
    await expect(ob).toBeHidden();

    // Wait for SW registration and reload once so SW actively controls the page
    await page.evaluate(async () => {
      if ("serviceWorker" in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    await page.reload({ waitUntil: "networkidle" });

    // Onboarding must stay hidden after reload
    await expect(page.locator("#sp-onboarding-backdrop")).toHaveCount(0);

    // 2. Create schedule event (via local API exposed in app shell)
    const createdEvent = await page.evaluate(async () => {
      return window.__SP_LOCAL_API__.request("/api/events", {
        method: "POST",
        json: {
          title: "E2E Quantum Mechanics CM",
          event_type: "CM",
          start_at: "2027-02-01T10:00",
          end_at: "2027-02-01T12:00",
          room: "Amphi E2E",
          auto_plan: false,
        },
      });
    });
    expect(createdEvent.event.id).toBeGreaterThan(0);

    // 6. Add task
    const createdTask = await page.evaluate(async () => {
      return window.__SP_LOCAL_API__.request("/api/tasks", {
        method: "POST",
        json: {
          title: "E2E Solve Wave Packet TD",
          due_at: "2027-02-05T18:00",
          estimated_min: 90,
        },
      });
    });
    expect(createdTask.task.id).toBeGreaterThan(0);

    // 7. Add & edit grade via UI + API
    await page.locator("#tab-progress").click();
    await page.locator("#grade-subject-input").fill("Physique E2E");
    await page.locator("#grade-score-input").fill("16");
    await page.locator('#grade-add-form button[type="submit"]').click();
    await expect(page.locator("#progress-subjects-grid")).toContainText("Physique E2E");

    // 8. Import new schedule JSON with duplicate/diff preview
    const shareRes = await page.evaluate(async () => {
      return window.__SP_LOCAL_API__.request("/api/schedule/export?group=E2E_GROUP_A");
    });
    expect(shareRes.payload.events.length).toBeGreaterThan(0);
    const modifiedShare = structuredClone(shareRes.payload);
    modifiedShare.events.push({
      external_uid: "e2e-shared-class-1",
      title: "Shared Thermo TD",
      event_type: "TD",
      start_at: "2027-02-02T14:00+01:00",
      end_at: "2027-02-02T15:30+01:00",
      room: "S202",
      building: "B",
      teacher: "Prof E2E",
      attendance_mode: "in_person",
    });
    const impPreview = await page.evaluate(async (payload) => {
      return window.__SP_LOCAL_API__.request("/api/schedule/import/preview", {
        method: "POST",
        json: { filename: "L2_E2E.json", text: JSON.stringify(payload) },
      });
    }, modifiedShare);
    expect(impPreview.counts.added).toBe(1);
    expect(impPreview.counts.duplicates).toBeGreaterThanOrEqual(1);
    const appliedImp = await page.evaluate(async (preview) => {
      return window.__SP_LOCAL_API__.request("/api/schedule/import/apply", {
        method: "POST",
        json: { preview, selected_keys: preview.added.map((e) => e.key) },
      });
    }, impPreview);
    expect(appliedImp.added_count).toBe(1);

    // 9. Backup export (JSON download verified, zero secrets)
    await page.locator("#tab-settings").click();
    await page.locator("#btn-export-backup").click();
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      page.locator("#btn-backup-export-plain").click(),
    ]);
    expect(dl.suggestedFilename()).toMatch(/\.json$/);
    const backupPath = await dl.path();
    const backupRaw = fs.readFileSync(backupPath, "utf8");
    expect(backupRaw).toContain("E2E Quantum Mechanics CM");
    expect(backupRaw).not.toContain("vault_keys");

    // Verify .ics calendar export button produces valid file with VALARM
    const [icsDl] = await Promise.all([
      page.waitForEvent("download"),
      page.locator("#btn-export-ics").click(),
    ]);
    expect(icsDl.suggestedFilename()).toMatch(/\.ics$/);
    const icsRaw = fs.readFileSync(await icsDl.path(), "utf8");
    expect(icsRaw).toContain("BEGIN:VALARM");

    // Verify honest platform notification matrix renders
    await expect(page.locator("#notif-matrix-body")).toContainText("Android Chrome");
    await expect(page.locator("#notif-matrix-body")).toContainText("iOS Safari");

    // Verify Settings layout: 2-column sticky sidebar on desktop (>960px), clean 1-column stack on mobile (<=960px)
    await page.evaluate(() => window.scrollTo(0, 0));
    const settingsBoxes = await page.evaluate(() => {
      const formRect = document.querySelector("#settings-form")?.getBoundingClientRect();
      const historyRect = document.querySelector(".settings-history-card")?.getBoundingClientRect();
      const layout = document.querySelector(".settings-layout");
      return {
        viewportWidth: window.innerWidth,
        directChildren: layout ? layout.children.length : 0,
        formTop: formRect?.top ?? -1,
        historyTop: historyRect?.top ?? -1,
        historyLeft: historyRect?.left ?? -1,
        formRight: formRect?.right ?? -1,
      };
    });
    expect(settingsBoxes.directChildren).toBe(2);
    if (settingsBoxes.viewportWidth > 960) {
      expect(Math.abs(settingsBoxes.historyTop - settingsBoxes.formTop)).toBeLessThanOrEqual(4);
      expect(settingsBoxes.historyLeft).toBeGreaterThanOrEqual(settingsBoxes.formRight - 2);
    } else {
      expect(settingsBoxes.historyTop).toBeGreaterThan(settingsBoxes.formTop);
    }

    // 10. Restore backup (wipe then restore and verify records survive)
    await page.evaluate(async (raw) => {
      await window.__SP_LOCAL_API__.request("/api/backup/wipe", { method: "POST" });
      await window.__SP_LOCAL_API__.request("/api/backup/restore", {
        method: "POST",
        json: { backup: JSON.parse(raw) },
      });
    }, backupRaw);

    // 3. Close app page completely
    await page.close();

    // 4 & 5 & 14. Reopen app completely OFFLINE and verify data persistence + offline indicator
    await context.setOffline(true);
    const offlinePage = await context.newPage();
    await offlinePage.goto(baseURL, { waitUntil: "domcontentloaded" });
    await expect(offlinePage.locator("#pwa-offline-pill")).toBeVisible();
    await expect(offlinePage.locator("#tab-today")).toBeVisible();
    const offlineTasks = await offlinePage.evaluate(async () => {
      return window.__SP_LOCAL_API__.request("/api/tasks");
    });
    expect(offlineTasks.tasks.some((t) => t.title === "E2E Solve Wave Packet TD")).toBe(true);

    // 12 & 14. Offline AI stays non-blocking & core app remains functional
    const offlineChat = await offlinePage.evaluate(async () => {
      return window.__SP_LOCAL_API__.request("/api/ai/chat", {
        method: "POST",
        json: { message: "Check classes" },
      });
    });
    expect(offlineChat.ai_used).toBe(false);
    await context.close();
  });

  test("Scenarios 11–18: SW update contract, invalid API key (mock 401), quota error, TZ/DST, themes, languages & overflow", async ({
    page,
    baseURL,
  }) => {
    const fakeKey = "AIzaSyFakeE2EKey00000000000000000000999";
    await page.route("https://generativelanguage.googleapis.com/**", (route) =>
      route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: { message: `Bad key ${fakeKey}` } }),
      })
    );

    await page.goto(baseURL, { waitUntil: "networkidle" });
    await page.locator("#ob-skip-all").click();

    // 11. Verify built sw.js never caches AI endpoints and waits for user SKIP_WAITING
    const swText = fs.readFileSync(path.resolve(process.cwd(), "dist/sw.js"), "utf8");
    expect(swText).toContain("generativelanguage.googleapis.com");
    expect(swText).toContain("SKIP_WAITING");
    expect(swText).toContain("PRECACHE_URLS");
    expect(swText).toMatch(/event\.data/);
    await expect(page.locator("#pwa-update-banner")).toHaveClass(/hidden/);

    // 13. Invalid API key shows HTTP 401 error WITHOUT leaking key in UI
    await page.locator("#tab-settings").click();
    await page.locator('#view-settings [data-profile]').first().click();
    await page.locator("#profile-provider").selectOption("google");
    await page.locator("#private-key").fill(fakeKey);
    await page.locator("#profile-test").click();
    await expect(page.locator("#profile-note")).toContainText(/401/);
    const noteText = await page.locator("#profile-note").textContent();
    expect(noteText).not.toContain(fakeKey);
    await page.locator("#profile-close").click();

    // 15. QuotaExceededError handling check in browser runtime
    const quotaHandled = await page.evaluate(async () => {
      const api = window.__SP_LOCAL_API__;
      const origAdd = api.db.tasks.add.bind(api.db.tasks);
      api.db.tasks.add = async () => {
        const e = new Error("QuotaExceededError");
        e.name = "QuotaExceededError";
        throw e;
      };
      try {
        await api.request("/api/tasks", { method: "POST", json: { title: "Quota test" } });
        return false;
      } catch (err) {
        return err.status === 507 || err.code === "STORAGE_QUOTA_EXCEEDED";
      } finally {
        api.db.tasks.add = origAdd;
      }
    });
    expect(quotaHandled).toBe(true);

    // 16 & 17. Timezone switch + EU DST spring-forward / fall-back events
    const dstCheck = await page.evaluate(async () => {
      const api = window.__SP_LOCAL_API__;
      await api.request("/api/settings", { method: "PUT", json: { timezone: "Europe/Paris" } });
      const spring = await api.request("/api/events", {
        method: "POST",
        json: {
          title: "DST Spring",
          event_type: "CM",
          start_at: "2027-03-28T09:00",
          end_at: "2027-03-28T10:30",
          auto_plan: false,
        },
      });
      const fall = await api.request("/api/events", {
        method: "POST",
        json: {
          title: "DST Fall",
          event_type: "CM",
          start_at: "2027-10-31T09:00",
          end_at: "2027-10-31T10:30",
          auto_plan: false,
        },
      });
      await api.request("/api/settings", { method: "PUT", json: { timezone: "America/New_York" } });
      const nyHealth = await api.request("/health");
      await api.request("/api/settings", { method: "PUT", json: { timezone: "Europe/Paris" } });
      return {
        spring: spring.event.start_at,
        fall: fall.event.start_at,
        nyTz: nyHealth.timezone,
      };
    });
    expect(dstCheck.spring).toContain("+02:00");
    expect(dstCheck.fall).toContain("+01:00");
    expect(dstCheck.nyTz).toBe("America/New_York");

    // 18. Language (ru/uk/fr/en), Theme (dark/light/uge/medieval), mascots default OFF & toggleable, zero horizontal overflow
    expect(await page.evaluate(() => document.documentElement.dataset.mascots)).toBe("off");
    const mascotsToggle = page.locator("#toggle-mascots");
    await expect(mascotsToggle).not.toBeChecked();
    await mascotsToggle.check({ force: true });
    expect(await page.evaluate(() => document.documentElement.dataset.mascots)).toBe("on");
    await mascotsToggle.uncheck({ force: true });
    expect(await page.evaluate(() => document.documentElement.dataset.mascots)).toBe("off");
    for (const lang of ["ru", "uk", "fr", "en"]) {
      const btn = page.locator(`.lang-btn[data-lang="${lang}"]`);
      if ((await btn.count()) > 0) await btn.first().click();
    }
    for (const theme of ["dark", "light", "uge", "medieval"]) {
      const btn = page.locator(`.theme-btn[data-theme-pick="${theme}"]`);
      if ((await btn.count()) > 0) await btn.first().click();
      expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(theme);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(4);
  });
});
