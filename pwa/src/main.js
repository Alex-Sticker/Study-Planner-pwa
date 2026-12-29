import "./styles/styles.css";
import "./styles/pwa.css";
import { createPlatformAdapter } from "./platform/adapter.js";
import { captureInstallPrompt, registerPwaUpdater } from "./platform/pwaUpdate.js";
import { initDatabase } from "./db/database.js";
import { checkDatabaseIntegrity } from "./db/storageHealth.js";
import { consolidateFragmentedAutoPlanBlocks } from "./domain/autoPlan.js";
import { localApi } from "./localApi.js";
import { bootApp } from "./ui/app.js";
import { isOnboardingDone, showOnboardingWizard } from "./ui/onboarding.js";

const platform = createPlatformAdapter();
window.__SP_PLATFORM__ = platform;
window.__SP_LOCAL_API__ = localApi;

captureInstallPrompt();

function wireUpdateBanner() {
  const banner = document.getElementById("pwa-update-banner");
  const applyBtn = document.getElementById("btn-pwa-apply-update");
  registerPwaUpdater({
    swUrl: "./sw.js",
    flushBeforeReload: async () => {
      // Allow any microtask/IndexedDB transaction currently queued to settle cleanly
      await new Promise((resolve) => setTimeout(resolve, 120));
    },
    onUpdateAvailable: ({ applyUpdate }) => {
      if (!banner || !applyBtn) return;
      banner.classList.remove("hidden");
      applyBtn.onclick = async () => {
        applyBtn.disabled = true;
        await applyUpdate();
      };
    },
  });
}

function openOnboarding() {
  const curLang = (() => {
    try {
      return localStorage.getItem("sp_lang") || platform.detectInitialLang();
    } catch {
      return platform.detectInitialLang();
    }
  })();
  const curTheme = document.documentElement.dataset.theme || "dark";
  showOnboardingWizard({
    localApi,
    initialLang: curLang,
    initialTheme: curTheme,
    onLangChange: (nextLang) => {
      const btn = document.querySelector(`.lang-btn[data-lang="${nextLang}"]`);
      if (btn) btn.click();
    },
    onThemeChange: (nextTheme) => {
      const btn = document.querySelector(`.theme-btn[data-theme="${nextTheme}"]`);
      if (btn) btn.click();
    },
    onComplete: async () => {
      const refreshTab = document.querySelector(".nav-tab.active");
      if (refreshTab) refreshTab.click();
    },
  });
}

window.__SP_OPEN_ONBOARDING__ = openOnboarding;

async function start() {
  try {
    platform.syncViewportSafeAreas();
    const initialLang = (() => {
      try {
        return localStorage.getItem("sp_lang") || platform.detectInitialLang();
      } catch {
        return platform.detectInitialLang();
      }
    })();
    await initDatabase(localApi.db, { defaultLang: initialLang });
    await checkDatabaseIntegrity(localApi.db, { repair: true, defaultLang: initialLang }).catch(() => {});
    await consolidateFragmentedAutoPlanBlocks(localApi.db).catch(() => {});
    platform.bindConnectivityIndicator(document.getElementById("pwa-offline-pill"), {
      offline: "Offline",
    });
    bootApp();
    wireUpdateBanner();
    const done = await isOnboardingDone(localApi.db);
    if (!done) {
      openOnboarding();
    }
  } catch (err) {
    const splashLabel = document.querySelector(".pwa-splash-label");
    if (splashLabel) {
      splashLabel.textContent = `Startup error: ${err?.message || err}`;
    }
    throw err;
  } finally {
    const splash = document.getElementById("pwa-splash");
    if (splash) {
      splash.classList.add("is-hidden");
      setTimeout(() => splash.remove(), 350);
    }
  }
}

start();
