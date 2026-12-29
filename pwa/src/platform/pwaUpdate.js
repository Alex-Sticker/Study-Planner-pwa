/**
 * Safe Service Worker registration & in-app update banner controller.
 * Never forces skipWaiting automatically while the user is editing; waits for user click,
 * flushes any active IndexedDB writes, signals SKIP_WAITING, and reloads cleanly without
 * touching IndexedDB user data.
 */

let deferredInstallPrompt = null;

export function captureInstallPrompt() {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    window.dispatchEvent(new CustomEvent("sp:install-ready"));
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    window.dispatchEvent(new CustomEvent("sp:app-installed"));
  });
}

export function canTriggerInstallPrompt() {
  return Boolean(deferredInstallPrompt);
}

export async function triggerInstallPrompt() {
  if (!deferredInstallPrompt) return { outcome: "unavailable" };
  try {
    deferredInstallPrompt.prompt();
    const res = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    return res || { outcome: "dismissed" };
  } catch {
    return { outcome: "dismissed" };
  }
}

export function registerPwaUpdater({
  swUrl = "./sw.js",
  onUpdateAvailable = null,
  flushBeforeReload = null,
} = {}) {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return { supported: false, checkForUpdate: async () => false };
  }

  // Skip SW registration in dev server unless explicitly requested
  if (import.meta.env && import.meta.env.DEV) {
    return { supported: false, devSkipped: true, checkForUpdate: async () => false };
  }

  let waitingWorker = null;
  let reloading = false;
  let registrationRef = null;

  function notifyWaiting(worker) {
    if (!worker) return;
    waitingWorker = worker;
    if (typeof onUpdateAvailable === "function") {
      onUpdateAvailable({
        applyUpdate: async () => {
          if (typeof flushBeforeReload === "function") {
            try {
              await flushBeforeReload();
            } catch {
              // Proceed safely only after attempt
            }
          }
          if (waitingWorker) {
            waitingWorker.postMessage({ type: "SKIP_WAITING" });
          } else {
            window.location.reload();
          }
        },
      });
    }
  }

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });

  navigator.serviceWorker
    .register(swUrl, { scope: "./" })
    .then((reg) => {
      registrationRef = reg;
      if (reg.waiting && navigator.serviceWorker.controller) {
        notifyWaiting(reg.waiting);
      }
      reg.addEventListener("updatefound", () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener("statechange", () => {
          if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
            notifyWaiting(newWorker);
          }
        });
      });
      // Periodic background update check when user returns online / refocuses
      window.addEventListener("online", () => {
        reg.update().catch(() => {});
      });
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) reg.update().catch(() => {});
      });
    })
    .catch(() => {
      // Non-fatal: app still runs locally without SW
    });

  return {
    supported: true,
    checkForUpdate: async () => {
      if (!registrationRef) return false;
      try {
        await registrationRef.update();
        return Boolean(registrationRef.waiting);
      } catch {
        return false;
      }
    },
  };
}
