import "./styles/styles.css";
import "./styles/pwa.css";
import { createPlatformAdapter } from "./platform/adapter.js";
import { initDatabase } from "./db/database.js";
import { checkDatabaseIntegrity } from "./db/storageHealth.js";
import { consolidateFragmentedAutoPlanBlocks } from "./domain/autoPlan.js";
import { localApi } from "./localApi.js";
import { bootApp } from "./ui/app.js";

const platform = createPlatformAdapter();
window.__SP_PLATFORM__ = platform;
window.__SP_LOCAL_API__ = localApi;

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
