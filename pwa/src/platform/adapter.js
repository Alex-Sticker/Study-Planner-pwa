/**
 * Platform adapter replacing Telegram WebApp SDK for standalone PWA.
 * Handles safe-area insets, theme-color meta, haptics, dialogs, Blob PDF viewing,
 * online/offline status, and device language detection.
 */

const SUPPORTED_LANGS = ["ru", "uk", "fr", "en"];

export function detectInitialLang() {
  const candidates = [];
  if (typeof navigator !== "undefined") {
    if (Array.isArray(navigator.languages)) candidates.push(...navigator.languages);
    if (navigator.language) candidates.push(navigator.language);
  }
  for (const raw of candidates) {
    const code = String(raw || "").trim().toLowerCase().split(/[-_]/)[0];
    if (code === "ua" || code === "uk") return "uk";
    if (code === "fr") return "fr";
    if (code === "ru") return "ru";
    if (code === "en") return "en";
  }
  return "en";
}

export function detectColorScheme() {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  return "dark";
}

export function syncThemeColor(hexColor) {
  if (typeof document === "undefined" || !hexColor) return;
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", String(hexColor));
}

export function syncViewportSafeAreas() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--safe-top", "env(safe-area-inset-top, 0px)");
  root.style.setProperty("--safe-bottom", "env(safe-area-inset-bottom, 0px)");
  root.style.setProperty("--safe-left", "env(safe-area-inset-left, 0px)");
  root.style.setProperty("--safe-right", "env(safe-area-inset-right, 0px)");

  const fsBtn = document.getElementById("btn-fullscreen");
  if (fsBtn) {
    const canFs = typeof document.documentElement.requestFullscreen === "function";
    fsBtn.classList.toggle("hidden", !canFs);
    fsBtn.textContent = document.fullscreenElement ? "⤡" : "⛶";
  }
}

export function toggleFullscreen() {
  if (typeof document === "undefined") return;
  try {
    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
      document.exitFullscreen().catch(() => {});
    } else if (typeof document.documentElement.requestFullscreen === "function") {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  } catch {
    // Fullscreen unsupported or denied (e.g. iOS Safari)
  }
}

export function vibrate(kind = "light") {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
  if (isIOS) return;
  try {
    if (kind === "commit") navigator.vibrate(20);
    else if (kind === "ready") navigator.vibrate(10);
    else if (kind === "edge") navigator.vibrate(8);
    else navigator.vibrate(10);
  } catch {
    // Ignore blocked vibration calls
  }
}

export function isOnline() {
  if (typeof navigator === "undefined" || typeof navigator.onLine !== "boolean") return true;
  return navigator.onLine;
}

export function bindConnectivityIndicator(el, labels = {}) {
  if (typeof window === "undefined" || !el) return () => {};
  const update = () => {
    const online = isOnline();
    el.classList.toggle("hidden", online);
    el.classList.toggle("is-offline", !online);
    el.textContent = online ? (labels.online || "") : (labels.offline || "Offline");
    el.setAttribute("aria-hidden", String(online));
  };
  update();
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  return () => {
    window.removeEventListener("online", update);
    window.removeEventListener("offline", update);
  };
}

export function confirmDialog(message) {
  if (typeof window !== "undefined" && typeof window.confirm === "function") {
    return Promise.resolve(Boolean(window.confirm(String(message || ""))));
  }
  return Promise.resolve(false);
}

export function alertDialog(message) {
  if (typeof window !== "undefined" && typeof window.alert === "function") {
    window.alert(String(message || ""));
  }
}

export function openExternalUrl(url) {
  if (typeof window === "undefined" || !url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

export function downloadBlob(blob, filename) {
  if (typeof document === "undefined" || !blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "download";
  document.body.appendChild(a);
  try {
    a.click();
  } finally {
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}

export function createPlatformAdapter() {
  return {
    supportedLangs: SUPPORTED_LANGS,
    detectInitialLang,
    detectColorScheme,
    syncThemeColor,
    syncViewportSafeAreas,
    toggleFullscreen,
    vibrate,
    isOnline,
    bindConnectivityIndicator,
    confirmDialog,
    alertDialog,
    openExternalUrl,
    downloadBlob,
  };
}
