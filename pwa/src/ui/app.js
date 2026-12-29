import { I18N_EN } from "./i18nEn.js";

export function bootApp() {
  "use strict";

  const platform = window.__SP_PLATFORM__;
  const localApiBridge = window.__SP_LOCAL_API__;

  function syncPlatformViewport() {
    if (platform && typeof platform.syncViewportSafeAreas === "function") {
      platform.syncViewportSafeAreas();
    }
    requestAnimationFrame(() => syncNavTabIndicator(false));
  }
  syncPlatformViewport();

  const THEME_PACKS = {
    dark: {
      subtitle: "Galactic Empire · L2 Physique-Chimie",
      themeColor: "#090b0f",
      palette: {
        university: "#5c8bb8", tp: "#3a9aa8", self_study: "#8a7aa8", review: "#4a9b7f",
        homework: "#c67d3b", exam: "#c23648", extra_course: "#c9a25e",
        cancelled: "#646d7a", commute: "#7d8a9c",
      },
      marks: { exam: "❖", semArchive: "◆" },
      glyphs: {
        uni: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="12,2.5 20.5,20.5 12,17.2 3.5,20.5"/><path d="M12 2.5v14.7M9.5 14.5h5"/></svg>`,
        study: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="12,3 20,12 12,21 4,12"/><polygon points="12,8 16,12 12,16 8,12"/></svg>`,
        sunday: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="12,2.5 20,6.5 20,14.5 12,21.5 4,14.5 4,6.5"/><path d="M12 7v9M8.5 11.5h7"/></svg>`,
        checkin: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="8,3 16,3 21,8 21,16 16,21 8,21 3,16 3,8"/><path d="M12 6.5v3M12 14.5v3M6.5 12h3M14.5 12h3"/><rect x="11" y="11" width="2" height="2" fill="currentColor" stroke="none"/></svg>`,
        reschedule: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M4 8h15l-4-4M20 16H5l4 4"/></svg>`,
        overdue: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="12,3 21.5,19.5 2.5,19.5"/><path d="M12 9.5v4.5M12 16.5v.8"/></svg>`,
        done: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="8,3 16,3 21,8 21,16 16,21 8,21 3,16 3,8"/><path d="M8 12.2l2.8 2.8L16.5 9.2"/></svg>`,
        chatQ1: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="12,2.5 20.5,20.5 12,17.2 3.5,20.5"/><path d="M12 2.5v14.7M9.5 14.5h5"/></svg>`,
        chatQ2: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="12,3 20,12 12,21 4,12"/><polygon points="12,8 16,12 12,16 8,12"/></svg>`,
        chatQ3: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M4 20h16M6.5 20v-6h3v6M11 20V9h3v11M15.5 20V5h3v15"/></svg>`,
      },
      icons: {
        vacation: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>`,
        autoplan: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="12,3 21,12 12,21 3,12"/><path d="M12 7v10M7 12h10"/></svg>`,
        attach: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M8 7V4l2-2h6l2 2v14l-3 3H9l-3-3V8h4v9l1 1h2l1-1V6"/></svg>`,
        mic: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="9,3 15,3 16,4 16,12 15,13 9,13 8,12 8,4"/><path d="M5 10v3l3 3h8l3-3v-3M12 16v4M8 20h8"/></svg>`,
        stop: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="7,5 17,5 19,7 19,17 17,19 7,19 5,17 5,7"/></svg>`,
        file: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="5,2 15,2 19,6 19,22 5,22"/><path d="M14 2v5h5M8 12h8M8 16h6"/></svg>`,
        image: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><rect x="3" y="4" width="18" height="16"/><path d="M3 16l5-5 4 4 3-3 6 5M16 8h1"/></svg>`,
        check: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>`,
        cross: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
        trash: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/></svg>`,
      },
    },
    light: {
      subtitle: "Rebel Alliance · L2 Physique-Chimie",
      themeColor: "#f6f0e4",
      palette: {
        university: "#2a6ea6", tp: "#1b808c", self_study: "#e85d1a", review: "#2f7a4f",
        homework: "#d48814", exam: "#c42828", extra_course: "#9c5a25",
        cancelled: "#8a7f74", commute: "#7d7267",
      },
      marks: { exam: "✦", semArchive: "★" },
      glyphs: {
        uni: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M12 9L4 5.5M12 9l8-3.5M12 14.5L3.5 18M12 14.5l8.5 3.5M4 5.5v3M20 5.5v3"/></svg>`,
        study: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c3 4 6 6.8 6 11a6 6 0 11-12 0c0-2.5 1.2-4.6 3-6.5.2 2 1.2 3.1 2.2 3.5C11 8.5 11.4 5.8 12 3z"/></svg>`,
        sunday: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9.5" cy="9.5" r="3.6"/><circle cx="16.5" cy="6.8" r="2"/><path d="M3 18.2c4.2-2.8 8.8-2.8 13 0M13.5 18.2c2.2-1.4 4.8-1.4 7.5 0"/></svg>`,
        checkin: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>`,
        reschedule: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 9.5A7.5 7.5 0 0118 6.5l1.5 2M19.5 14.5A7.5 7.5 0 016 17.5L4.5 15.5M19.5 4.5v4h-4M4.5 19.5v-4h4"/></svg>`,
        overdue: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.8v4.8M12 16v.5"/></svg>`,
        done: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.2 12.4l2.6 2.6 5.2-5.4"/></svg>`,
        chatQ1: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M12 9L4 5.5M12 9l8-3.5M12 14.5L3.5 18M12 14.5l8.5 3.5M4 5.5v3M20 5.5v3"/></svg>`,
        chatQ2: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c3 4 6 6.8 6 11a6 6 0 11-12 0c0-2.5 1.2-4.6 3-6.5.2 2 1.2 3.1 2.2 3.5C11 8.5 11.4 5.8 12 3z"/></svg>`,
        chatQ3: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 18.5h16M5 15.5l4.5-4.5 3.5 2.5L19 7M15.5 7H19v3.5"/></svg>`,
      },
      icons: {
        vacation: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9.5" cy="9.5" r="4"/><circle cx="16.5" cy="6.5" r="2.2"/><path d="M3 18c4-2.8 8.5-2.8 12.5 0M13 18c2.4-1.6 5.2-1.6 8 0"/></svg>`,
        autoplan: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2"/><path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5"/></svg>`,
        attach: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5l-8.5 8.5a5 5 0 01-7-7l9-9a3.2 3.2 0 014.5 4.5l-8.8 8.8a1.4 1.4 0 01-2-2l7.8-7.8"/></svg>`,
        mic: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 10.5a6.5 6.5 0 0013 0M12 17v4M8.5 21h7"/></svg>`,
        stop: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="3.5"/></svg>`,
        file: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>`,
        image: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-4.8-4.5a1.6 1.6 0 00-2.2 0L6 18.5"/></svg>`,
        check: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11"/></svg>`,
        cross: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>`,
        trash: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9.5 7V4.5a1.5 1.5 0 011.5-1.5h2a1.5 1.5 0 011.5 1.5V7M6.5 7l.8 12a2 2 0 002 1.8h5.4a2 2 0 002-1.8L17.5 7M10 11v6M14 11v6"/></svg>`,
      },
    },
    uge: {
      subtitle: "Université Gustave Eiffel · L2 Physique-Chimie",
      themeColor: "#f2f5fb",
      palette: {
        university: "#171c8f", tp: "#0095a8", self_study: "#a21caf", review: "#15803d",
        homework: "#ea580c", exam: "#d2213c", extra_course: "#c49000",
        cancelled: "#94a3b8", commute: "#64748b",
      },
      marks: { exam: "◈", semArchive: "✓" },
      glyphs: {
        uni: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 9.5L12 4l8.5 5.5zM5.5 9.5v8.5M9.8 9.5v8.5M14.2 9.5v8.5M18.5 9.5v8.5M3.5 18.5h17M2.5 21h19"/></svg>`,
        study: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6.5A3 3 0 016.5 4H12v15.5H6.5a3 3 0 00-3 2V6.5zM20.5 6.5A3 3 0 0017.5 4H12v15.5h5.5a3 3 0 013 2V6.5z"/></svg>`,
        sunday: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><polygon points="15.5,8.5 13.6,13.6 8.5,15.5 10.4,10.4"/></svg>`,
        checkin: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M8.8 12.8l2.2 2.2 4.4-4.6"/></svg>`,
        reschedule: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 8.5h14l-3.5-3.5M19.5 15.5h-14l3.5 3.5"/></svg>`,
        overdue: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/></svg>`,
        done: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.4l2.4 2.4 4.8-5"/></svg>`,
        chatQ1: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 9.5L12 4l8.5 5.5zM5.5 9.5v8.5M9.8 9.5v8.5M14.2 9.5v8.5M18.5 9.5v8.5M3.5 18.5h17M2.5 21h19"/></svg>`,
        chatQ2: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6.5A3 3 0 016.5 4H12v15.5H6.5a3 3 0 00-3 2V6.5zM20.5 6.5A3 3 0 0017.5 4H12v15.5h5.5a3 3 0 013 2V6.5z"/></svg>`,
        chatQ3: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5h16M7 16v-4M12 16V9M17 16V6"/></svg>`,
      },
      icons: {
        vacation: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17M8.5 14h2M13.5 14h2M8.5 17.2h2"/></svg>`,
        autoplan: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/></svg>`,
        attach: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 6.5l-7.8 7.8a2.2 2.2 0 103.1 3.1l7.8-7.8a4.2 4.2 0 00-6-6L5.8 11.4a6.2 6.2 0 008.8 8.8l6.2-6.2"/></svg>`,
        mic: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3.5M9 21.5h6"/></svg>`,
        stop: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/></svg>`,
        file: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2.5H6.5A1.5 1.5 0 005 4v16a1.5 1.5 0 001.5 1.5h11A1.5 1.5 0 0019 20V7.5z"/><path d="M14 2.5V8h5M8.5 13h7M8.5 16.5h5"/></svg>`,
        image: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.4"/><path d="M21 15.5l-5-4.5-4.5 4.5-3-2.5L3 18"/></svg>`,
        check: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>`,
        cross: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>`,
        trash: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7h15M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>`,
      },
    },
    medieval: {
      subtitle: "Dark Medieval · L2 Physique-Chimie",
      themeColor: "#050406",
      palette: {
        university: "#5d606a", tp: "#4c625c", self_study: "#5c2630", review: "#435e4c",
        homework: "#874e28", exam: "#75222d", extra_course: "#947448",
        cancelled: "#464042", commute: "#574e50",
      },
      marks: { exam: "†", semArchive: "◈" },
      glyphs: {
        uni: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M12 3L20 6.5V12C20 16.8 16.6 20 12 21.5C7.4 20 4 16.8 4 12V6.5L12 3Z"/><path d="M12 7v10M8.5 11.5h7"/></svg>`,
        study: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M12 2.5V17M8.5 13.5h7M10 17h4v4h-4z"/></svg>`,
        sunday: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path d="M12 4.5v15M4.5 12h15"/></svg>`,
        checkin: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M12 3l8 9-8 9-8-9 8-9z"/><path d="M12 8v8"/></svg>`,
        reschedule: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M4 8h15l-4-4M20 16H5l4 4"/></svg>`,
        overdue: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M12 3l9 17H3l9-17z"/><path d="M12 9.5v4.5M12 16.5v.8"/></svg>`,
        done: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M12 3L20 6.5V12C20 16.8 16.6 20 12 21.5C7.4 20 4 16.8 4 12V6.5L12 3Z"/><path d="M8.5 12.2l2.5 2.6L16 9.5"/></svg>`,
        chatQ1: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M12 3L20 6.5V12C20 16.8 16.6 20 12 21.5C7.4 20 4 16.8 4 12V6.5L12 3Z"/></svg>`,
        chatQ2: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M12 3V17M8.5 13.5h7"/></svg>`,
        chatQ3: `<svg class="t-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M4 20h16M6.5 20v-6h3v6M11 20V9h3v11M15.5 20V5h3v15"/></svg>`,
      },
      icons: {
        vacation: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M4 4h16v16H4zM4 10h16M10 10v10"/></svg>`,
        autoplan: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M12 2v20M5 12h14M7 7l10 10M17 7L7 17"/></svg>`,
        attach: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M8 7V4l2-2h6l2 2v14l-3 3H9l-3-3V8h4v9l1 1h2l1-1V6"/></svg>`,
        mic: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="9,3 15,3 16,4 16,12 15,13 9,13 8,12 8,4"/><path d="M5 10v3l3 3h8l3-3v-3M12 16v4M8 20h8"/></svg>`,
        stop: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="7,5 17,5 19,7 19,17 17,19 7,19 5,17 5,7"/></svg>`,
        file: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polygon points="5,2 15,2 19,6 19,22 5,22"/><path d="M14 2v5h5M8 12h8M8 16h6"/></svg>`,
        image: `<svg class="imp-ico imp-ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><rect x="3" y="4" width="18" height="16"/><path d="M3 16l5-5 4 4 3-3 6 5M16 8h1"/></svg>`,
        check: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>`,
        cross: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
        trash: `<svg class="imp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/></svg>`,
      },
    },
  };

  const I18N = {
    ru: {
      today: "Сегодня", week: "Неделя", semesters: "Месяц / Семестры",
      tasks: "Задачи", exams: "Экзамены и ИИ", chatTab: "Чат ИИ", settings: "Настройки",
      chatTitle: "Чат с Gemini", chatClearBtn: "Очистить", chatSendBtn: "Отправить",
      chatPlaceholder: "Спроси о расписании или напиши, что перенести…",
      chatWelcome: "Привет! Спрашивай о парах, задачах, экзаменах и оценках — или прямо напиши, что перенести, добавить или отменить. Изменения применятся только после нажатия «Применить».",
      chatApplied: "Изменения применены к расписанию", chatRejected: "Изменение отклонено",
      chatThinking: "Думаю…",
      chatAttachReady: "Готово к отправке",
      chatDefaultImgMsg: "Проанализируй прикреплённый файл с учётом моих групп.",
      chatDefaultAudioMsg: "Голосовое сообщение",
      chatMoreChanges: (n) => `… и ещё ${n}`,
      chatMicTitle: "Голосовой ввод",
      chatMicNoSupport: "Запись голоса не поддерживается в этом браузере.",
      chatMicDenied: "Нет доступа к микрофону — проверь разрешение.",
      chatRecording: "Диктовка… говори, нажми Стоп чтобы закончить",
      chatTranscribing: "Распознаю речь…",
      chatMicEmpty: "Речь не распознана — попробуй ещё раз.",
      lblStudentGroups: "Мои группы (UGE: TD / TP / D3…)",
      newSemesterBtn: "+ Семестр",
      demoTitle: "Демонстрационные данные", demoDesc: "— тестовая неделя, пока не загружено реальное расписание S4.",
      clearDemo: "Очистить демо",
      checkinTitle: "Вечерняя самооценка", rescheduleTitle: "Предложение переноса",
      overdueTitle: "Незакрытые с прошлых дней и без слота",
      confirmMove: "Подтвердить перенос", extendSunday: "Усиленный режим (до 8 ч)",
      minDay: "План-минимум", sickDay: "Болею / форс-мажор", undo: "↺ Отменить перенос",
      approxLeft: "Осталось ~", manualPlaceholder: "3/4", minLabel: "мин:", manualShort: "(ручн.)",
      q1: "1. В университете сегодня", q2: "2. Самоподготовка", q3: "3. Остаток и воскресенье",
      inPersonShort: "очн.", wakeLbl: "Подъём", leaveLbl: "Выход", blocksShort: "блок(а)",
      selfFree: "Самоподготовка свободна", checkinLbl: "Отметка", sunProgShort: "Вс прогр.",
      sunProgHidden: "Скрыто (нагрузка ≥ 4 ч)", sunProgNone: "Не запланировано", sunProgOff: "Вс прогр. выкл.",
      noTasksToday: "На этот день задач нет — можно отдыхать.",
      allDoneSunFree: "Все задачи выполнены — воскресенье свободно от долгов!",
      remSummary: (rem, alr, add, cap) => `Осталось приблизительно ${rem}. Мягкий резерв Вс: ${alr} + ${add} / ${cap} мин.`,
      days: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
      months: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"],
      selfCm: "Изучаю самостоятельно", moved: "Перенесено", cancelled: "Отменено",
      roomPrefix: "ауд.", freed: "Резервный блок освобождён",
      autoPlanBtn: "Автоплан", addEventBtn: "+ Событие", seedDemoBtn: "Загрузить демо",
      filterHideCommutes: "Скрыть дорогу", filterHideHomework: "Скрыть домашку",
      filterHideUni: "Скрыть универ", filterHideGhosts: "Скрыть перенесённые",
      dayFullWarn: "День заполнен до 22:30 — выберите другой день или время",
      legend: {
        university: "CM / TD", tp: "TP (лаб.)", self_study: "Самостоят.", review: "Повторение",
        homework: "ДЗ / отчет", exam: "Экзамен", extra_course: "Прогр. / доп.", cancelled: "Отменено / перенос",
      },
      semestersTitle: "Семестры (S3 → S4 → S5)", newSemInline: "+ Новый",
      tasksTitle: "Задачи", addTaskBtn: "+ Задача",
      filterAll: "Все", filterOpen: "Открытые", filterPartial: "Частично", filterDone: "Готово",
      materialsTitle: "Материалы по предметам", addMaterialBtn: "+ PDF",
      matEmptyFolder: "Пока нет PDF — добавь первый файл.",
      matAddPdfBtn: "+ Добавить PDF",
      matUploading: "Загружаю и называю PDF…",
      matUploadedToast: (t) => `Добавлено: ${t}`,
      matDuplicateToast: "Этот PDF уже есть в папке предмета.",
      matDeletedToast: "PDF удалён",
      matOpenBtn: "Открыть",
      matOpenNewTab: "Открыть отдельно",
      matDownloadBtn: "Скачать",
      matLoadingPdf: "Загружаю PDF…",
      matMobilePdfHint: "На некоторых мобильных браузерах встроенный просмотр PDF не отображается — нажми «Открыть отдельно» или «Скачать».",
      pwaUpdateAvailable: "Доступна новая версия приложения",
      pwaUpdateApply: "Обновить",
      matSelectSubject: "Предмет (папка)",
      matSelectFile: "PDF-файл (до 15 МБ)",
      matOptionalTitle: "Название (пусто = ИИ назовёт сам)",
      matNoSubjects: "Сначала загрузи расписание — папки предметов появятся автоматически.",
      matUsedInChat: "Прочитано из материалов",
      taskGroupOverdue: "С прошлых дней",
      taskGroupToday: "Сегодня",
      taskGroupTomorrow: "Завтра",
      taskGroupUndated: "Без даты",
      taskGroupDone: "Выполнено",
      tasksShowFuture: (n) => `Показать будущие задачи (${n})`,
      tasksHideFuture: (n) => `Скрыть будущие задачи (${n})`,
      tasksShowDone: (n) => `Показать выполненные задачи (${n})`,
      tasksHideDone: (n) => `Скрыть выполненные задачи (${n})`,
      remBreakdownTitle: "Из чего складывается остаток",
      remBreakdownEmpty: "Незакрытых задач в остатке нет.",
      remTagToday: "сегодня",
      remTagUnscheduled: "без даты",
      remTagDue: (d) => `до ${d}`,
      sundayEventsTitle: "В расписании воскресенья",
      examPrioritiesTitle: "Приоритеты экзаменов", addExamBtn: "+ Экзамен",
      aiPanelTitle: "Gemini Helium · Разбор расписания",
      aiBudgetIntro: "RU / UK / FR: текст, PDF, фото или голосовое → сравнение «Было → Стало» перед применением.",
      aiPlaceholder: "Например: Завтрашний TD по химии перенесли на пятницу в 14:00, ауд. 302 (или на українській / français)...",
      aiParseBtn: "Разобрать текст", aiUploadBtn: "PDF / фото / аудио",
      pendingProposalsTitle: "Ожидают подтверждения",
      settingsRegimeTitle: "Режим и ограничения",
      lblEarlyWake: "Ранний подъём (перед 08:30 очно)", lblEarlySleep: "Ранний отбой",
      lblCheckinEarly: "Отметка перед ранней парой", lblCheckinNormal: "Обычная отметка",
      lblEveningDigest: "Вечерняя сводка на завтра",
      lblCommuteTo: "Дорога в универ (мин)", lblCommuteHome: "Дорога домой (мин)",
      lblPostRest: "Отдых после дороги (мин)", lblWeekdayLimit: "Лимит будни (мин)",
      lblSatLimit: "Лимит суббота (мин)", lblSunProgMin: "Воскресное прогр. (мин)",
      lblSunThreshold: "Порог скрытия прогр. (мин)", lblSunLang: "Язык по умолчанию (Вс)",
      lblAiModel: "Активная модель ИИ", lblThinkingLevel: "Глубина размышления",
      lblAiBudget: "Лимит бюджета USD/мес", lblAiDailyCap: "Дневной лимит запросов ИИ",
      saveSettingsBtn: "Сохранить настройки",
      backupHistoryTitle: "Резервная копия и история",
      todayExamsTitle: "Экзамены (40 дн.)",
      todayExamsAllBtn: "Все →",
      todayExamsMore: (n) => `Ещё ${n} ▾`,
      todayExamsLess: "Свернуть ▴",
      todayExamsToday: "сег.",
      todayExamsTomorrow: "завтра",
      todayExamsInDays: (d) => `${d} д`,
      exportJsonBtn: "Экспорт JSON", importJsonBtn: "Импорт JSON", wipeAllBtn: "Удалить абсолютно все данные",
      scheduleShareTitle: "Расписание для группы (импорт и обмен)",
      scheduleShareDesc: "Создайте чистый JSON-файл только с парами и экзаменами (без личных задач, оценок и ключей) или импортируйте JSON / ICS / CSV / PDF с предпросмотром изменений.",
      scheduleExportBtn: "Экспорт расписания",
      scheduleImportBtn: "Импорт (JSON / ICS / CSV / PDF)",
      scheduleExportTitle: "Экспорт расписания для одногруппников",
      scheduleGroupLabelPh: "L2_Physique_Chimie_S4_Groupe_A",
      scheduleExportHint: "Необязательное имя файла/группы (экспортируются только пары и экзамены; задачи, оценки, заметки и API-ключи исключены).",
      scheduleExportedToast: (n, name) => `Экспортировано ${n} пар → ${name}`,
      scheduleDiffTitle: "Предпросмотр импорта расписания",
      scheduleDiffSummary: (a, u, d, ex) => `Новых: ${a} · Обновлений: ${u} · Дубликатов пропущено: ${d} · Новых экзаменов: ${ex}`,
      scheduleApplyBtn: "Применить выбранное",
      scheduleImportedToast: (a, u, ex) => `Импортировано: +${a} новых, ~${u} обновл., +${ex} экз.`,
      scheduleNothingNew: "Новых или изменённых записей не найдено (все совпадают с текущим расписанием).",
      scheduleNotesSafeHint: "Личные задачи и заметки сохраняются при обновлении существующих пар.",
      backupStorageWarning: "Данные хранятся локально в браузере: очистка данных сайта, удаление PWA или потеря устройства приведут к потере без резервной копии.",
      backupReminderNever: "Напоминание: вы ещё ни разу не сохраняли резервную копию. Экспортируйте JSON для защиты данных.",
      backupReminderOld: (d) => `Напоминание: последняя копия была ${d} дн. назад. Рекомендуем сохранить свежий JSON.`,
      backupExportModalTitle: "Экспорт резервной копии",
      backupPlainBtn: "Обычный JSON",
      backupEncryptLabel: "Опциональное шифрование паролем (AES-256-GCM)",
      backupEncryptPh: "Мин. 6 символов (пусто — обычный JSON)",
      backupEncryptBtn: "Экспорт с паролем",
      backupPasswordTooShort: "Пароль должен содержать минимум 6 символов.",
      backupPasswordPrompt: "Эта резервная копия зашифрована. Введите пароль для предпросмотра и восстановления:",
      backupUnlockBtn: "Расшифровать",
      backupPreviewTitle: "Предпросмотр восстановления копии",
      backupPreviewSummary: (v, total) => `Копия v${v} · Всего записей: ${total}. Текущие локальные данные будут заменены.`,
      backupConfirmRestoreBtn: "Заменить и восстановить",
      provCorsGoogle: "Ключ передаётся только в заголовке x-goog-api-key (не в URL). Ограничьте ключ по HTTP referrer и API в Google AI Studio.",
      provCorsAnthropic: "Официально поддерживает прямые BYOK-запросы из браузера через заголовок anthropic-dangerous-direct-browser-access.",
      provCorsOpenai: "Прямые запросы используют ваш личный ключ; OpenAI предупреждает о рисках хранения ключа в браузере — предпочтительнее режим «Только сессия».",
      provCorsDeepseek: "Ограничено CORS: API DeepSeek может блокировать прямые запросы из браузера. Используйте OpenAI-совместимый шлюз с CORS (напр. OpenRouter или локальную Ollama) через «Другой».",
      provCorsCustom: "Используйте HTTPS (или http://localhost для локальной Ollama) с включённым CORS. Не вставляйте ключи в URL.",
      profileStorageModeLbl: "Режим хранения ключа",
      profileModeSession: "Только текущая сессия (RAM, по умолчанию)",
      profileModeEncrypted: "Зашифрованное локальное хранение (AES-256-GCM)",
      profileVaultPassLbl: "Пароль защиты ключа (мин. 6 символов)",
      profileVaultPassPh: "Придумайте пароль для расшифровки при запуске",
      profileIdleLockLbl: "Автоблокировка при бездействии",
      profileSecurityWarn: "Локальное шифрование защищает данные в IndexedDB от простого чтения, но НЕ защищает от вредоносного JavaScript (XSS) или компрометации устройства. Пароль нигде не сохраняется.",
      profileUnlockTitle: "Зашифрованный ключ заблокирован",
      profileUnlockPassPh: "Введите пароль хранилища",
      profileUnlockBtn: "Разблокировать",
      profileResetVaultBtn: "Забыли пароль? Сбросить",
      profileResetVaultConfirm: "Удалить зашифрованный ключ, чтобы добавить новый?",
      profileLockBtn: "Заблокировать",
      profileLockedPill: (p) => `Зашифрован и заблокирован · ${p}`,
      profileSessionPill: (p) => `Только сессия (RAM) · ${p}`,
      profileEncryptedPill: (p) => `Зашифрован · Открыт · ${p}`,
      profileAiEnabledLbl: "ИИ-ассистент включён",
      profileHistoryOptInLbl: "Сохранять историю ИИ-чата локально",
      profileClearChatBtn: "Очистить историю чата",
      profileCostNote: "Запросы используют вашу личную квоту и могут быть платными у провайдера. Владелец приложения не получает ключи и не оплачивает запросы.",
      profileConsentRevokeBtn: "Сбросить согласие ИИ",
      profileConsentRevokedToast: "Согласие на отправку данных ИИ сброшено",
      profileVaultUnlockedToast: "Зашифрованный ключ разблокирован",
      profileVaultLockedToast: "Ключ заблокирован в памяти",
      profilePassTooShort: "Пароль должен содержать минимум 6 символов.",
      chatConnectUnlockBtn: "Разблокировать ключ",
      aiConsentTitle: "Подтвердите внешний запрос ИИ",
      aiConsentLead: "Перед первой отправкой данных этому провайдеру проверьте, что покинет ваше устройство:",
      aiConsentProviderLbl: "Провайдер и хост",
      aiConsentDataLbl: "Передаваемые данные (минимум)",
      aiConsentDataDesc: "Окно расписания, открытые задачи, экзамены, сводка оценок, текст сообщения и только явно прикреплённые файлы. API-ключи и вся база никогда не отправляются.",
      aiConsentPurposeLbl: "Цель",
      aiConsentPurposeDesc: "Ответы на учебные вопросы и подготовка предложений по изменению расписания для вашего подтверждения.",
      aiConsentCostLbl: "Оплата и квоты",
      aiConsentCostDesc: "Запросы расходуют квоту вашего личного API-ключа и могут быть платными у провайдера.",
      aiConsentAllowBtn: "Разрешить и отправить",
      aiConsentCancelBtn: "Отмена",
      proposalConflictBadge: (n) => `Конфликты: ${n}`,
      proposalExtraConfirm: (total, cancels, conflicts) => `Подтвердить применение ${total} изм.? (Отмен: ${cancels}, конфликтов: ${conflicts}). После этого доступен откат.`,
      proposalUndoBtn: "Отменить",
      proposalUndoneToast: "Изменения предложения отменены",
      icsExportBtn: "Экспорт календаря (.ics)",
      icsExportedToast: (n, name) => `Экспортировано событий с напоминаниями: ${n} → ${name}`,
      notifMatrixTitle: "Уведомления и календарь (по платформам)",
      notifMatrixDesc: "Без сервера фоновые push при закрытом приложении не гарантированы. Надёжная бесплатная альтернатива — односторонний экспорт .ics с VALARM для Android, Apple и Google Calendar.",
      notifColPlatform: "Платформа",
      notifColOpen: "Открытая PWA",
      notifColClosed: "Закрытая PWA",
      notifColIcs: ".ics + VALARM",
      notifValYes: "Да",
      notifValLimited: "Ограничено",
      notifValNo: "Нет",
      notifValNoServer: "Нужен сервер",
      openOnboardingBtn: "Мастер настройки",
      mascotsToggleTitle: "Анимированные маскоты",
      mascotsToggleHint: "Выключено по умолчанию для строгого интерфейса. Включите, чтобы показать персонажей и сцены в шапке.",
      mascotsOn: "Вкл",
      mascotsOff: "Выкл",
      clearHistoryBtn: "Очистить историю",
      clearHistoryTitle: "Очистить историю изменений",
      clearHistoryDesc: "Будет очищен только журнал истории изменений (кнопки отмены ↺). Расписание, задачи, оценки, экзамены, файлы и настройки останутся нетронутыми.",
      clearHistoryConfirmBtn: "Очистить историю",
      historyClearedToast: "История изменений очищена — все данные сохранены",
      dangerZoneTitle: "⚠ Опасная зона",
      dangerZoneNote: "Полностью удалит все данные: расписание, задачи, экзамены, оценки, загруженные PDF, семестры и настройки.",
      wipeModalTitle: "⚠ Удаление абсолютно всех данных",
      wipeModalLead: "Вы собираетесь безвозвратно удалить ВСЕ данные приложения. Это действие нельзя отменить!",
      wipeModalItems: ["Всё расписание и семестры", "Все задачи, прогресс и отметки посещаемости", "Все экзамены, оценки и загруженные PDF-файлы", "Все настройки и историю изменений"],
      wipeModalBackupHint: "Совет: сначала нажмите «Экспорт JSON», если хотите сохранить резервную копию.",
      wipeModalConfirmBtn: "Да, удалить всё навсегда",
      wipedAllToast: "Все данные полностью удалены",
      backupConfirm: "Отправить копию с личными данными в ваш личный чат с ботом?",
      localConfirm: "Сохранить JSON на компьютере, где запущен бот?", localSaved: "Копия на компьютере с ботом. Откройте в Проводнике",
      backupBusy: "Готовлю копию…",
      backupSent: "JSON отправлен в личный чат с ботом",
      backupDownload: "Скачивание JSON запрошено",
      backupFailed: "Не удалось создать копию",
      restoreConfirm: "Заменить текущие данные содержимым файла?",
      backupRestored: "Копия восстановлена",
      historyTitle: "История изменений",
      hShort: "ч", mShort: "мин",
      noTasks: "Задач пока нет.", noMaterials: "Материалов пока нет.",
      noExams: "Добавьте экзамены — приоритеты рассчитаются без ИИ.",
      noProposals: "Нет предложений, ожидающих подтверждения.", noHistory: "История пока пуста.",
      applyBtn: "Применить", rejectBtn: "Отклонить", switchBtn: "Выбрать", finishBtn: "Завершить с баллом",
      activeLbl: "Активный", eventsLbl: "Событий", examsLbl: "Экзаменов", undoneLbl: "Отменено",
      daysLeft: (d, pct) => `через ${d} дн. · ${pct}%`,
      quickDay: "Быстрый перенос на день:", quickTime: "Быстрый слот:",
      dateLbl: "Дата", roomLbl: "Аудитория", startLbl: "Начало", endLbl: "Конец",
      saveMoveBtn: "Перенести / сохранить", cancelEvBtn: "Отменить пару",
      deleteEvBtn: "Удалить", deletedToast: "Удалено из календаря",
      moveHandleTitle: "Выбрать для переноса", cancelBtn: "Отмена",
      movePickHint: (t) => `Выбрано: ${t} — нажми на день`,
      weekNumShort: "Нед. ", weekColHead: "№",
      vacationBtn: "Каникулы", vacationTitle: "Заполнить каникулы учёбой",
      vacationStartLbl: "Начало", vacationEndLbl: "Конец",
      vacationHoursLbl: "Часов в день", vacationRestSunLbl: "Воскресенье — отдых",
      vacationFillBtn: "Заполнить каникулы",
      vacationNote: "Блоки по 60 мин (09:30–17:30, обед 13:00–14:00) по приоритету экзаменов и предметов. Можно откатить через ↺ Отменить.",
      vacationDoneToast: (d, n) => `Каникулы: заполнено ${d} дн., добавлено ${n} блок(а/ов)`,
      overlapWarn: (t, s, e) => `Пересечение: ${t} (${s}–${e})`,
      conflictWarn: (t, s, e) => `Конфликт: ${t} (${s}–${e}). Нажмите ещё раз, чтобы применить.`,
      movedToast: "Перенесено", movedKeepToast: "Перенесено (старая карточка сохранена)",
      roomUpdatedToast: "Аудитория обновлена", cancelledToast: "Событие отменено",
      autoPlanDone: (n) => n > 0 ? "Добавлено блоков · " + n : "Нет новых блоков",
      autoPlanMissing: (item) => (item.reason === "deadline_passed" ? "Срок прошёл" : "Нет окна") + " · " + item.title + " (" + item.remaining_min + " мин)",
      settingsSaved: "Настройки сохранены", demoCleared: "Демо-данные очищены", demoLoaded: "Демо-неделя загружена",
      langLabel: "RU",
      absenceBtn: "Самоволка (прогул)", absenceUndoBtn: "↩ Был на паре",
      absencesCount: (n) => n >= getAbsenceThreshold() ? `[!] Пропусков: ${n} (опасно)` : `Пропусков: ${n}`,
      subjectCardTitle: "О предмете", openSubjectBtn: "Карточка предмета",
      resetBtn: "Сброс", reopenBtn: "Вернуть в активные",
      progress: "Прогресс",
      addGradeTitle: "Добавить оценку", subjectAvgTitle: "Средний балл по предметам",
      gradesBySubjectTitle: "Оценки и динамика по предметам",
      gradeSubjectLbl: "Предмет", gradeScoreLbl: "Оценка (0–20)",
      gradeExamLbl: "Экзамен / работа", gradeWeightLbl: "Вес (коэфф.)",
      gradeDateLbl: "Дата", addGradeBtn: "+ Добавить оценку",
      noGradesYet: "Пока нет оценок — добавь первую оценку слева (например, Chimie · 15).",
      semAvgKicker: "Среднее за семестр", annualAvgKicker: "Годовое среднее",
      goalKicker: "Цель 14–16/20",
      arithLbl: "Арифм.", coeffLbl: "По коэфф.", gradesWord: "оцен.", subjectsWord: "предм.",
      inGoalRange: "В целевом диапазоне!", aboveGoal: "Выше цели 16/20!",
      needTo14: (d) => `До 14/20: +${d}`, needToPass: (d) => `До зачёта 10/20: +${d}`,
      bestLbl: "Лучший", oneSemNote: (c) => `Пока учтён 1 семестр (${c})`,
      gradeSaved: "Оценка сохранена", gradeDeleted: "Оценка удалена",
      editGradeTitle: "Редактировать оценку", saveBtn: "Сохранить",
      trendChartTitle: "График динамики оценок", trendAllSubjects: "Все предметы",
      goalProgressLbl: "Прогресс к цели 16/20",
      calcNeededTitle: "Нужно на след. экзамене", calcEnteredW: "Σ коэфф.", calcNextW: "вес экз.:",
      calcSecured: "Есть", calcMaxLbl: (m) => `Макс. возможный балл: ${m}`,
      goalNeedTwoPts: "Добавь хотя бы 2 оценки, чтобы увидеть линию динамики.",
      tapToOpen: "Нажми, чтобы открыть →",
      noUniToday: "Сегодня пар в университете нет.",
      noStudyOrCommuteToday: "На сегодня нет блоков самоподготовки.",
      noSundayEvents: "Воскресенье пока свободно.",
      commuteWord: "Выход / дорога", sundayLabel: "Воскресенье",
      softReserveLbl: "Резерв Вс",
      petAuto: "Авто", petAutoTheme: "По теме", petPickerTitle: "Выбрать персонажа", petPickerAria: "Выбор персонажа",
      petWalkerAria: "Погладить или ткнуть питомца", petScenesBtn: "Встречи", petCallSceneBtn: "Вызвать встречу",
      petSamBtn: "Дядюшка Сэм", scenesTitle: "Встречи · 18", wakeFirstMsg: "Сначала разбуди меня!",
      themeMedievalTitle: "Тёмное средневековье (Dark Medieval)", fullscreenTitle: "Полный экран",
      prevWeekTitle: "−7 дн.", prevDayTitle: "−1 день (удерживай для плавной прокрутки)",
      nextDayTitle: "+1 день (удерживай для плавной прокрутки)", nextWeekTitle: "+7 дн.",
      gradeExamOther: "Другое…", gradeExamCustomPh: "Например: DS / Projet",
      aiSettingsAria: "Настройки ИИ и API-ключа",
      chatKeyBannerText: "ИИ отключён · подключите личный API-ключ (Google Gemini, OpenAI, Anthropic, DeepSeek или другой).",
      chatConnectKeyBtn: "Подключить ключ", chatConnectKeyShort: "Подключить API-ключ",
      chatQ1Lbl: "Пары завтра", chatQ1Prompt: "Какие у меня пары завтра и во сколько выходить?",
      chatQ2Lbl: "Открытые задачи", chatQ2Prompt: "Какие задачи сейчас открыты?",
      chatQ3Lbl: "Средний балл", chatQ3Prompt: "Какой у меня средний балл за семестр?",
      chatDictationSpeak: "Говорите… текст появится в поле ввода",
      chatDictationSpeakStop: "Говорите… нажмите «Готово» или микрофон, чтобы вставить текст",
      chatDictationBusy: "Расшифровываю речь в текст…",
      chatDictationDone: "Готово",
      chatAttachTitle: "Прикрепить файл или материал из задач",
      chatAiOffMeta: "ИИ отключён · подключите личный API-ключ",
      chatAiOffNeedKeyMeta: "ИИ отключён · нужен ключ",
      chatAiOffPill: "ИИ выкл. · нет ключа",
      chatSettingsNoKeyPill: "Нет ключа · ИИ выкл.",
      chatDefaultMatMsg: "Проанализируй прикреплённые учебные материалы и помоги разобраться с заданиями.",
      petReasonNoKey: "Личный API-ключ не подключён", petReasonOff: "ИИ выключен",
      petReasonDaily: (r, c) => `Дневной лимит исчерпан (${r}/${c})`, petReasonBudget: "Месячный бюджет исчерпан",
      petAsleepWord: "спит", petAwakeHint: "клик — ткнуть, погладь — мурчит, ПКМ — сон", petWakeDemoHint: "(ПКМ — разбудить демо)",
      setAiTitle: "ИИ и личный API-ключ",
      setAiDesc: "Без личного ключа все ИИ-функции выключены. Поддерживаются Google, OpenAI, Anthropic, DeepSeek и OpenAI-совместимые сервисы.",
      setAiConnectBtn: "⚙ Подключить / настроить API-ключ", aiModelNotConnected: "не подключена",
      thinkOff: "OFF (без размышления)", thinkLow: "LOW (быстро)", thinkXhigh: "XHIGH (максимум)",
      setAttTitle: "Посещаемость и пропуски",
      setAttDesc: "Выберите, какие типы пар вы посещаете очно, а какие проходите сами, и задайте порог критических пропусков.",
      setCmTitle: "CM · Лекции", setCmHint: "Если «Не посещаю», дорога и конфликты не считаются",
      setTdTitle: "TD · Семинары", setTdHint: "Применяется к активным семинарам и новым парам",
      setTpTitle: "TP · Практикумы", setTpHint: "Лабораторные и практические работы",
      attAttend: "Посещаю", attSkip: "Не посещаю",
      setAbsThresholdLbl: "Критический порог пропусков", decreaseAria: "Уменьшить", increaseAria: "Увеличить",
      absThresholdHint: (n) => `Подсвечивать предмет красным с ${n} пропусков`,
      groupsPh: "например: TD3, TP B, D3",
      setSunTitle: "Воскресенье и саморазвитие",
      setSunDesc: "Настройте время для SystemVerilog/Python в воскресенье или полностью отключите занятия на выходной.",
      sunStudyOn: "Учу", sunStudyOff: "Выходной", lblSunStart: "Время начала (Вс)",
      setSleepTitle: "Режим сна и уведомления", setSleepDesc: "Подъём, отбой, вечерняя отметка, сводки и тихие часы.",
      lblNormalWake: "Обычный подъём", lblNormalSleep: "Обычный отбой", lblMorningSummary: "Утренняя сводка",
      lblQuietStart: "Тихие часы · с", lblQuietEnd: "Тихие часы · до",
      setLimitsTitle: "Дорога, лимиты и блоки", setLimitsDesc: "Запас времени на дорогу, дневные лимиты учёбы и длительность фокус-блоков.",
      lblSunSoftReserve: "Воскресенье · мягкий резерв (мин)", lblSunExamMax: "Воскресенье · экзамены макс. (мин)",
      lblBlockMin: "Блок учёбы (мин)", lblBreakMin: "Перерыв (мин)",
      lblLeaveLead: "Напомнить о выходе за (мин)", lblStudyLead: "Напомнить о блоке за (мин)",
      backupNoKeysNote: "Личные API-ключи никогда не попадают в резервную копию JSON.",
      appVersionAria: "Версия приложения", modalDefaultTitle: "Карточка", closeAria: "Закрыть",
      profileDialogTitle: "ИИ · личный API-ключ", profileProviderLbl: "Провайдер ИИ",
      provAuto: "Автоопределение по ключу", provOpenai: "OpenAI (GPT / o-серия)", provCustom: "Другой (OpenAI-совместимый)",
      profileKeyLbl: "Личный API-ключ", profileKeyPh: "Вставьте API-ключ (AIza…, sk-…, sk-ant-…)",
      profileKeyReplacePh: "••••••••  ·  Заменить ключ",
      profileSummaryOk: (p) => `Личный ключ · ${p}`, profileSummaryBroken: "Ключ повреждён — введите заново",
      profileSummaryNone: "Ключ не подключён — ИИ отключён",
      profileTestBtn: "Проверить", profileDeleteBtn: "Удалить ключ", profileModelLbl: "Модель",
      profileCheckFirst: "Сначала проверьте ключ", profileCustomModelLbl: "Своё имя модели (необязательно)",
      profileCustomModelPh: "например, deepseek/deepseek-chat", profileLevelLbl: "Глубина размышления",
      profileSaveBtn: "Сохранить и включить ИИ", profileWait: "Подождите…",
      profileChecked: (p, n) => `Проверка пройдена (${p}). Моделей: ${n}`,
      profileOffHint: "ИИ выключен, пока вы не вставите и не сохраните свой API-ключ.",
      profileNeedCheck: "Сначала вставьте API-ключ и нажмите «Проверить».",
      profileLevelAdjusted: "Уровень обновлён под выбранную модель.",
      profileConfirmDelete: "Удалить личный ключ и отключить ИИ?",
      attachDialogTitle: "Прикрепить к чату", attachDeviceTitle: "С устройства",
      attachDeviceHint: "Фото, скрин, PDF или аудио", attachDeviceBtn: "Выбрать файл",
      attachVaultTitle: "Из раздела «Задачи / Материалы»", attachClearBtn: "Сбросить", attachDoneBtn: "Готово",
      attachAllSubject: (name, n) => `${name} · все (${n})`,
      attachSelectedCount: (n) => n ? `Выбрано: ${n}` : "Ничего из материалов не выбрано",
      attachNoVaultFiles: "В разделе «Задачи / Материалы» пока нет загруженных PDF.",
      matGeneralFolder: "Общие файлы",
      matScheduleFolder: "Расписание и изменения",
      matSchedulePin: "Постоянная",
      matScheduleEmpty: "Загрузи сюда актуальное расписание (EDT) и файлы с изменениями / переносами.",
      matKindLabels: {
        EDT: "Расписание (EDT)", Modif: "Изменения",
        Examen: "Экзамены", Partiel: "Парсели (DS / CC)", Annales: "Анналы",
        TD: "TD", TP: "TP", CM: "CM", Cours: "Лекции", Fiche: "Конспекты", PDF: "PDF",
      },
      wipeConfirm: "Удалить все данные?",
    },
    uk: {
      today: "Сьогодні", week: "Тиждень", semesters: "Місяць / Семестри",
      tasks: "Задачі", exams: "Іспити та ШІ", chatTab: "Чат ШІ", settings: "Налаштування",
      chatTitle: "Чат з Gemini", chatClearBtn: "Очистити", chatSendBtn: "Надіслати",
      chatPlaceholder: "Запитай про розклад або напиши, що перенести…",
      chatWelcome: "Привіт! Питай про пари, задачі, іспити та оцінки — або прямо напиши, що перенести, додати чи скасувати. Зміни застосуються лише після натискання «Застосувати».",
      chatApplied: "Зміни застосовано до розкладу", chatRejected: "Зміну відхилено",
      chatThinking: "Думаю…",
      chatAttachReady: "Готово до надсилання",
      chatDefaultImgMsg: "Проаналізуй прикріплений файл з урахуванням моїх груп.",
      chatDefaultAudioMsg: "Голосове повідомлення",
      chatMoreChanges: (n) => `… і ще ${n}`,
      chatMicTitle: "Голосовий ввід",
      chatMicNoSupport: "Запис голосу не підтримується в цьому браузері.",
      chatMicDenied: "Немає доступу до мікрофона — перевір дозвіл.",
      chatRecording: "Диктовка… говори, натисни Стоп щоб завершити",
      chatTranscribing: "Розпізнаю мовлення…",
      chatMicEmpty: "Мовлення не розпізнано — спробуй ще раз.",
      lblStudentGroups: "Мої групи (UGE: TD / TP / D3…)",
      newSemesterBtn: "+ Семестр",
      demoTitle: "Демонстраційні дані", demoDesc: "— тестовий тиждень, поки не завантажено реальний розклад S4.",
      clearDemo: "Очистити демо",
      checkinTitle: "Вечірня самооцінка", rescheduleTitle: "Пропозиція переносу",
      overdueTitle: "Незакриті з минулих днів і без слоту",
      confirmMove: "Підтвердити перенос", extendSunday: "Посилений режим (до 8 год)",
      minDay: "План-мінімум", sickDay: "Хворію / форс-мажор", undo: "↺ Скасувати перенос",
      approxLeft: "Залишилось ~", manualPlaceholder: "3/4", minLabel: "хв:", manualShort: "(ручн.)",
      q1: "1. В університеті сьогодні", q2: "2. Самопідготовка", q3: "3. Залишок та неділя",
      inPersonShort: "очн.", wakeLbl: "Підйом", leaveLbl: "Вихід", blocksShort: "блок(а)",
      selfFree: "Самопідготовка вільна", checkinLbl: "Відмітка", sunProgShort: "Нд прогр.",
      sunProgHidden: "Сховано (навантаження ≥ 4 год)", sunProgNone: "Не заплановано", sunProgOff: "Нд прогр. вимк.",
      noTasksToday: "На цей день задач немає — можна відпочивати.",
      allDoneSunFree: "Усі задачі виконано — неділя вільна від боргів!",
      remSummary: (rem, alr, add, cap) => `Залишилось приблизно ${rem}. М'який резерв Нд: ${alr} + ${add} / ${cap} хв.`,
      days: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"],
      months: ["Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень", "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень"],
      selfCm: "Вивчаю самостійно", moved: "Перенесено", cancelled: "Скасовано",
      roomPrefix: "ауд.", freed: "Резервний блок звільнено",
      autoPlanBtn: "Автоплан", addEventBtn: "+ Подія", seedDemoBtn: "Завантажити демо",
      filterHideCommutes: "Сховати дорогу", filterHideHomework: "Сховати домашку",
      filterHideUni: "Сховати універ", filterHideGhosts: "Сховати перенесені",
      dayFullWarn: "День заповнений до 22:30 — оберіть інший день або час",
      legend: {
        university: "CM / TD", tp: "TP (лаб.)", self_study: "Самостійно", review: "Повторення",
        homework: "ДЗ / звіт", exam: "Іспит", extra_course: "Прогр. / дод.", cancelled: "Скасовано / перенос",
      },
      semestersTitle: "Семестри (S3 → S4 → S5)", newSemInline: "+ Новий",
      tasksTitle: "Задачі", addTaskBtn: "+ Задача",
      filterAll: "Усі", filterOpen: "Відкриті", filterPartial: "Частково", filterDone: "Готово",
      materialsTitle: "Матеріали за предметами", addMaterialBtn: "+ PDF",
      matEmptyFolder: "Поки немає PDF — додай перший файл.",
      matAddPdfBtn: "+ Додати PDF",
      matUploading: "Завантажую та називаю PDF…",
      matUploadedToast: (t) => `Додано: ${t}`,
      matDuplicateToast: "Цей PDF уже є в папці предмета.",
      matDeletedToast: "PDF видалено",
      matOpenBtn: "Відкрити",
      matOpenNewTab: "Відкрити окремо",
      matDownloadBtn: "Завантажити",
      matLoadingPdf: "Завантажую PDF…",
      matMobilePdfHint: "У деяких мобільних браузерах вбудований перегляд PDF не відображається — натисни «Відкрити окремо» або «Завантажити».",
      pwaUpdateAvailable: "Доступна нова версія додатку",
      pwaUpdateApply: "Оновити",
      matSelectSubject: "Предмет (папка)",
      matSelectFile: "PDF-файл (до 15 МБ)",
      matOptionalTitle: "Назва (порожньо = ШІ назве сам)",
      matNoSubjects: "Спочатку завантаж розклад — папки предметів з’являться автоматично.",
      matUsedInChat: "Прочитано з матеріалів",
      taskGroupOverdue: "З минулих днів",
      taskGroupToday: "Сьогодні",
      taskGroupTomorrow: "Завтра",
      taskGroupUndated: "Без дати",
      taskGroupDone: "Виконано",
      tasksShowFuture: (n) => `Показати майбутні задачі (${n})`,
      tasksHideFuture: (n) => `Сховати майбутні задачі (${n})`,
      tasksShowDone: (n) => `Показати виконані задачі (${n})`,
      tasksHideDone: (n) => `Сховати виконані задачі (${n})`,
      remBreakdownTitle: "З чого складається залишок",
      remBreakdownEmpty: "Незакритих задач у залишку немає.",
      remTagToday: "сьогодні",
      remTagUnscheduled: "без дати",
      remTagDue: (d) => `до ${d}`,
      sundayEventsTitle: "У розкладі неділі",
      examPrioritiesTitle: "Пріоритети іспитів", addExamBtn: "+ Іспит",
      aiPanelTitle: "Gemini Helium · Розбір розкладу",
      aiBudgetIntro: "RU / UK / FR: текст, PDF, фото або голосове → порівняння «Було → Стало» перед застосуванням.",
      aiPlaceholder: "Наприклад: Завтрашній TD з хімії перенесли на п'ятницю о 14:00, ауд. 302...",
      aiParseBtn: "Розібрати текст", aiUploadBtn: "PDF / фото / аудіо",
      pendingProposalsTitle: "Очікують підтвердження",
      settingsRegimeTitle: "Режим і обмеження",
      lblEarlyWake: "Ранній підйом (перед 08:30 очно)", lblEarlySleep: "Ранній відбій",
      lblCheckinEarly: "Відмітка перед ранньою парою", lblCheckinNormal: "Звичайна відмітка",
      lblEveningDigest: "Вечірнє зведення на завтра",
      lblCommuteTo: "Дорога в універ (хв)", lblCommuteHome: "Дорога додому (хв)",
      lblPostRest: "Відпочинок після дороги (хв)", lblWeekdayLimit: "Ліміт будні (хв)",
      lblSatLimit: "Ліміт субота (хв)", lblSunProgMin: "Недільне прогр. (хв)",
      lblSunThreshold: "Поріг приховування (хв)", lblSunLang: "Мова за замовчуванням (Нд)",
      lblAiModel: "Активна модель ШІ", lblThinkingLevel: "Глибина роздумів",
      lblAiBudget: "Ліміт бюджету USD/міс", lblAiDailyCap: "Денний ліміт запитів ШІ",
      saveSettingsBtn: "Зберегти налаштування",
      backupHistoryTitle: "Резервна копія та історія",
      todayExamsTitle: "Іспити (40 дн.)",
      todayExamsAllBtn: "Усі →",
      todayExamsMore: (n) => `Ще ${n} ▾`,
      todayExamsLess: "Згорнути ▴",
      todayExamsToday: "сьог.",
      todayExamsTomorrow: "завтра",
      todayExamsInDays: (d) => `${d} д`,
      exportJsonBtn: "Експорт JSON", importJsonBtn: "Імпорт JSON", wipeAllBtn: "Видалити абсолютно всі дані",
      scheduleShareTitle: "Розклад для групи (імпорт і обмін)",
      scheduleShareDesc: "Створіть чистий JSON-файл лише з парами та іспитами (без особистих задач, оцінок і ключів) або імпортуйте JSON / ICS / CSV / PDF з попереднім переглядом змін.",
      scheduleExportBtn: "Експорт розкладу",
      scheduleImportBtn: "Імпорт (JSON / ICS / CSV / PDF)",
      scheduleExportTitle: "Експорт розкладу для одногрупників",
      scheduleGroupLabelPh: "L2_Physique_Chimie_S4_Groupe_A",
      scheduleExportHint: "Необов'язкова назва файлу/групи (експортуються лише пари та іспити; задачі, оцінки, нотатки та API-ключі виключено).",
      scheduleExportedToast: (n, name) => `Експортовано ${n} пар → ${name}`,
      scheduleDiffTitle: "Попередній перегляд імпорту розкладу",
      scheduleDiffSummary: (a, u, d, ex) => `Нових: ${a} · Оновлень: ${u} · Дублікатів пропущено: ${d} · Нових іспитів: ${ex}`,
      scheduleApplyBtn: "Застосувати вибране",
      scheduleImportedToast: (a, u, ex) => `Імпортовано: +${a} нових, ~${u} оновл., +${ex} ісп.`,
      scheduleNothingNew: "Нових або змінених записів не знайдено (усі збігаються з поточним розкладом).",
      scheduleNotesSafeHint: "Особисті задачі й нотатки зберігаються при оновленні наявних пар.",
      backupStorageWarning: "Дані зберігаються локально в браузері: очищення даних сайту, видалення PWA або втрата пристрою призведуть до втрати без резервної копії.",
      backupReminderNever: "Нагадування: ви ще жодного разу не створювали резервну копію. Експортуйте JSON для захисту даних.",
      backupReminderOld: (d) => `Нагадування: остання копія була ${d} дн. тому. Радимо зберегти свіжий JSON.`,
      backupExportModalTitle: "Експорт резервної копії",
      backupPlainBtn: "Звичайний JSON",
      backupEncryptLabel: "Опційне шифрування паролем (AES-256-GCM)",
      backupEncryptPh: "Мін. 6 символів (порожньо — звичайний JSON)",
      backupEncryptBtn: "Експорт з паролем",
      backupPasswordTooShort: "Пароль має містити щонайменше 6 символів.",
      backupPasswordPrompt: "Ця резервна копія зашифрована. Введіть пароль для перегляду та відновлення:",
      backupUnlockBtn: "Розшифрувати",
      backupPreviewTitle: "Попередній перегляд відновлення копії",
      backupPreviewSummary: (v, total) => `Копія v${v} · Усього записів: ${total}. Поточні локальні дані буде замінено.`,
      backupConfirmRestoreBtn: "Замінити та відновити",
      provCorsGoogle: "Ключ передається лише в заголовку x-goog-api-key (не в URL). Обмежте ключ за HTTP referrer та API у Google AI Studio.",
      provCorsAnthropic: "Офіційно підтримує прямі BYOK-запити з браузера через заголовок anthropic-dangerous-direct-browser-access.",
      provCorsOpenai: "Прямі запити використовують ваш особистий ключ; OpenAI попереджає про ризики зберігання ключа в браузері — краще режим «Лише сесія».",
      provCorsDeepseek: "Обмежено CORS: API DeepSeek може блокувати прямі запити з браузера. Використовуйте OpenAI-сумісний шлюз із CORS (напр. OpenRouter або локальну Ollama) через «Інший».",
      provCorsCustom: "Використовуйте HTTPS (або http://localhost для локальної Ollama) з увімкненим CORS. Не додавайте ключі в URL.",
      profileStorageModeLbl: "Режим зберігання ключа",
      profileModeSession: "Лише поточна сесія (RAM, за замовчуванням)",
      profileModeEncrypted: "Зашифроване локальне зберігання (AES-256-GCM)",
      profileVaultPassLbl: "Пароль захисту ключа (мін. 6 символів)",
      profileVaultPassPh: "Придумайте пароль для розшифрування при запуску",
      profileIdleLockLbl: "Автоблокування при бездіяльності",
      profileSecurityWarn: "Локальне шифрування захищає дані в IndexedDB від простого читання, але НЕ захищає від шкідливого JavaScript (XSS) або компрометації пристрою. Пароль ніде не зберігається.",
      profileUnlockTitle: "Зашифрований ключ заблоковано",
      profileUnlockPassPh: "Введіть пароль сховища",
      profileUnlockBtn: "Розблокувати",
      profileResetVaultBtn: "Забули пароль? Скинути",
      profileResetVaultConfirm: "Видалити зашифрований ключ, щоб додати новий?",
      profileLockBtn: "Заблокувати",
      profileLockedPill: (p) => `Зашифрований і заблокований · ${p}`,
      profileSessionPill: (p) => `Лише сесія (RAM) · ${p}`,
      profileEncryptedPill: (p) => `Зашифрований · Відкритий · ${p}`,
      profileAiEnabledLbl: "ШІ-асистент увімкнено",
      profileHistoryOptInLbl: "Зберігати історію ШІ-чату локально",
      profileClearChatBtn: "Очистити історію чату",
      profileCostNote: "Запити використовують вашу особисту квоту та можуть бути платними у провайдера. Власник застосунку не отримує ключі й не оплачує запити.",
      profileConsentRevokeBtn: "Скинути згоду ШІ",
      profileConsentRevokedToast: "Згоду на надсилання даних ШІ скинуто",
      profileVaultUnlockedToast: "Зашифрований ключ розблоковано",
      profileVaultLockedToast: "Ключ заблоковано в пам'яті",
      profilePassTooShort: "Пароль має містити щонайменше 6 символів.",
      chatConnectUnlockBtn: "Розблокувати ключ",
      aiConsentTitle: "Підтвердьте зовнішній запит ШІ",
      aiConsentLead: "Перед першим надсиланням даних цьому провайдеру перевірте, що покине ваш пристрій:",
      aiConsentProviderLbl: "Провайдер і хост",
      aiConsentDataLbl: "Дані, що передаються (мінімум)",
      aiConsentDataDesc: "Вікно розкладу, відкриті завдання, іспити, зведення оцінок, текст повідомлення та лише явно прикріплені файли. API-ключі й уся база ніколи не надсилаються.",
      aiConsentPurposeLbl: "Мета",
      aiConsentPurposeDesc: "Відповіді на навчальні запитання та підготовка пропозицій щодо зміни розкладу для вашого підтвердження.",
      aiConsentCostLbl: "Оплата та квоти",
      aiConsentCostDesc: "Запити витрачають квоту вашого особистого API-ключа та можуть бути платними у провайдера.",
      aiConsentAllowBtn: "Дозволити та надіслати",
      aiConsentCancelBtn: "Скасувати",
      proposalConflictBadge: (n) => `Конфлікти: ${n}`,
      proposalExtraConfirm: (total, cancels, conflicts) => `Підтвердити застосування ${total} змін? (Скасувань: ${cancels}, конфліктів: ${conflicts}). Після цього доступне скасування.`,
      proposalUndoBtn: "Скасувати",
      proposalUndoneToast: "Зміни пропозиції скасовано",
      icsExportBtn: "Експорт календаря (.ics)",
      icsExportedToast: (n, name) => `Експортовано подій із нагадуваннями: ${n} → ${name}`,
      notifMatrixTitle: "Сповіщення та календар (за платформами)",
      notifMatrixDesc: "Без сервера фонові push при закритому застосунку не гарантовані. Надійна безкоштовна альтернатива — односторонній експорт .ics з VALARM для Android, Apple і Google Calendar.",
      notifColPlatform: "Платформа",
      notifColOpen: "Відкрита PWA",
      notifColClosed: "Закрита PWA",
      notifColIcs: ".ics + VALARM",
      notifValYes: "Так",
      notifValLimited: "Обмежено",
      notifValNo: "Ні",
      notifValNoServer: "Потрібен сервер",
      openOnboardingBtn: "Майстер налаштування",
      mascotsToggleTitle: "Анімовані маскоти",
      mascotsToggleHint: "Вимкнено за замовчуванням для стриманого інтерфейсу. Увімкніть, щоб показати персонажів і сцени в шапці.",
      mascotsOn: "Увімк",
      mascotsOff: "Вимк",
      clearHistoryBtn: "Очистити історію",
      clearHistoryTitle: "Очистити історію змін",
      clearHistoryDesc: "Буде очищено лише журнал історії змін (кнопки скасування ↺). Розклад, завдання, оцінки, іспити, файли та налаштування залишаться без змін.",
      clearHistoryConfirmBtn: "Очистити історію",
      historyClearedToast: "Історію змін очищено — усі дані збережено",
      dangerZoneTitle: "⚠ Небезпечна зона",
      dangerZoneNote: "Повністю видалить усі дані: розклад, завдання, іспити, оцінки, завантажені PDF, семестри та налаштування.",
      wipeModalTitle: "⚠ Видалення абсолютно всіх даних",
      wipeModalLead: "Ви збираєтеся безповоротно видалити ВСІ дані застосунку. Цю дію неможливо скасувати!",
      wipeModalItems: ["Увесь розклад і семестри", "Усі завдання, прогрес і відмітки відвідуваності", "Усі іспити, оцінки та завантажені PDF-файли", "Усі налаштування та історію змін"],
      wipeModalBackupHint: "Порада: спершу натисніть «Експорт JSON», якщо хочете зберегти резервну копію.",
      wipeModalConfirmBtn: "Так, видалити все назавжди",
      wipedAllToast: "Усі дані повністю видалено",
      backupConfirm: "Надіслати копію з особистими даними у ваш приватний чат із ботом?",
      localConfirm: "Зберегти JSON на комп’ютері, де працює бот?", localSaved: "Копія на комп’ютері з ботом. Відкрийте у Провіднику",
      backupBusy: "Готую копію…",
      backupSent: "JSON надіслано в приватний чат із ботом",
      backupDownload: "Запит на завантаження JSON надіслано",
      backupFailed: "Не вдалося створити копію",
      restoreConfirm: "Замінити поточні дані вмістом файлу?",
      backupRestored: "Копію відновлено",
      historyTitle: "Історія змін",
      hShort: "год", mShort: "хв",
      noTasks: "Задач поки немає.", noMaterials: "Матеріалів поки немає.",
      noExams: "Додайте іспити — пріоритети розрахуються без ШІ.",
      noProposals: "Немає пропозицій для підтвердження.", noHistory: "Історія поки порожня.",
      applyBtn: "Застосувати", rejectBtn: "Відхилити", switchBtn: "Обрати", finishBtn: "Завершити з балом",
      activeLbl: "Активний", eventsLbl: "Подій", examsLbl: "Іспитів", undoneLbl: "Скасовано",
      daysLeft: (d, pct) => `через ${d} дн. · ${pct}%`,
      quickDay: "Швидкий перенос на день:", quickTime: "Швидкий слот:",
      dateLbl: "Дата", roomLbl: "Аудиторія", startLbl: "Початок", endLbl: "Кінець",
      saveMoveBtn: "Перенести / зберегти", cancelEvBtn: "Скасувати пару",
      deleteEvBtn: "Видалити", deletedToast: "Видалено з календаря",
      moveHandleTitle: "Обрати для переносу", cancelBtn: "Скасувати",
      movePickHint: (t) => `Обрано: ${t} — натисни на день`,
      weekNumShort: "Тиж. ", weekColHead: "№",
      vacationBtn: "Канікули", vacationTitle: "Заповнити канікули навчанням",
      vacationStartLbl: "Початок", vacationEndLbl: "Кінець",
      vacationHoursLbl: "Годин на день", vacationRestSunLbl: "Неділя — відпочинок",
      vacationFillBtn: "Заповнити канікули",
      vacationNote: "Блоки по 60 хв (09:30–17:30, обід 13:00–14:00) за пріоритетом іспитів і предметів. Можна скасувати через ↺.",
      vacationDoneToast: (d, n) => `Канікули: заповнено ${d} дн., додано ${n} блок(а/ів)`,
      overlapWarn: (t, s, e) => `Перетин: ${t} (${s}–${e})`,
      conflictWarn: (t, s, e) => `Конфлікт: ${t} (${s}–${e}). Натисніть ще раз, щоб застосувати.`,
      movedToast: "Перенесено", movedKeepToast: "Перенесено (стара картка збережена)",
      roomUpdatedToast: "Аудиторію оновлено", cancelledToast: "Подію скасовано",
      autoPlanDone: (n) => n > 0 ? "Додано блоків · " + n : "Немає нових блоків",
      autoPlanMissing: (item) => (item.reason === "deadline_passed" ? "Термін минув" : "Немає вікна") + " · " + item.title + " (" + item.remaining_min + " хв)",
      settingsSaved: "Налаштування збережено", demoCleared: "Демо-дані очищено", demoLoaded: "Демо-тиждень завантажено",
      langLabel: "UK",
      absenceBtn: "Самоволка (пропуск)", absenceUndoBtn: "↩ Був на парі",
      absencesCount: (n) => n >= getAbsenceThreshold() ? `[!] Пропусків: ${n} (небезпечно)` : `Пропусків: ${n}`,
      subjectCardTitle: "Про предмет", openSubjectBtn: "Картка предмета",
      resetBtn: "Скинути", reopenBtn: "Повернути",
      progress: "Прогрес",
      addGradeTitle: "Додати оцінку", subjectAvgTitle: "Середній бал по предметах",
      gradesBySubjectTitle: "Оцінки та динаміка по предметах",
      gradeSubjectLbl: "Предмет", gradeScoreLbl: "Оцінка (0–20)",
      gradeExamLbl: "Іспит / робота", gradeWeightLbl: "Вага (коеф.)",
      gradeDateLbl: "Дата", addGradeBtn: "+ Додати оцінку",
      noGradesYet: "Поки немає оцінок — додай першу зліва (наприклад, Chimie · 15).",
      semAvgKicker: "Середнє за семестр", annualAvgKicker: "Річне середнє",
      goalKicker: "Ціль 14–16/20",
      arithLbl: "Арифм.", coeffLbl: "За коеф.", gradesWord: "оцін.", subjectsWord: "предм.",
      inGoalRange: "У цільовому діапазоні!", aboveGoal: "Вище цілі 16/20!",
      needTo14: (d) => `До 14/20: +${d}`, needToPass: (d) => `До заліку 10/20: +${d}`,
      bestLbl: "Найкращий", oneSemNote: (c) => `Поки враховано 1 семестр (${c})`,
      gradeSaved: "Оцінку збережено", gradeDeleted: "Оцінку видалено",
      editGradeTitle: "Редагувати оцінку", saveBtn: "Зберегти",
      trendChartTitle: "Графік динаміки оцінок", trendAllSubjects: "Усі предмети",
      goalProgressLbl: "Прогрес до цілі 16/20",
      calcNeededTitle: "Потрібно на наст. іспиті", calcEnteredW: "Σ коеф.", calcNextW: "вага ісп.:",
      calcSecured: "Є", calcMaxLbl: (m) => `Макс. можливий бал: ${m}`,
      goalNeedTwoPts: "Додай хоча б 2 оцінки, щоб побачити лінію динаміки.",
      tapToOpen: "Натисни, щоб відкрити →",
      noUniToday: "Сьогодні пар в університеті немає.",
      noStudyOrCommuteToday: "На сьогодні немає блоків самопідготовки.",
      noSundayEvents: "Неділя поки вільна.",
      commuteWord: "Вихід / дорога", sundayLabel: "Неділя",
      softReserveLbl: "Резерв Нд",
      petAuto: "Авто", petAutoTheme: "За темою", petPickerTitle: "Обрати персонажа", petPickerAria: "Вибір персонажа",
      petWalkerAria: "Погладити або торкнутися персонажа", petScenesBtn: "Зустрічі", petCallSceneBtn: "Викликати зустріч",
      petSamBtn: "Дядечко Сем", scenesTitle: "Зустрічі · 18", wakeFirstMsg: "Спочатку розбуди мене!",
      themeMedievalTitle: "Темне середньовіччя (Dark Medieval)", fullscreenTitle: "Повний екран",
      prevWeekTitle: "−7 дн.", prevDayTitle: "−1 день (утримуй для плавного прокручування)",
      nextDayTitle: "+1 день (утримуй для плавного прокручування)", nextWeekTitle: "+7 дн.",
      gradeExamOther: "Інше…", gradeExamCustomPh: "Наприклад: DS / Projet",
      aiSettingsAria: "Налаштування ШІ та API-ключа",
      chatKeyBannerText: "ШІ вимкнено · підключіть особистий API-ключ (Google Gemini, OpenAI, Anthropic, DeepSeek або інший).",
      chatConnectKeyBtn: "Підключити ключ", chatConnectKeyShort: "Підключити API-ключ",
      chatQ1Lbl: "Пари завтра", chatQ1Prompt: "Які в мене пари завтра і о котрій виходити?",
      chatQ2Lbl: "Відкриті задачі", chatQ2Prompt: "Які задачі зараз відкриті?",
      chatQ3Lbl: "Середній бал", chatQ3Prompt: "Який у мене середній бал за семестр?",
      chatDictationSpeak: "Говоріть… текст з’явиться у полі вводу",
      chatDictationSpeakStop: "Говоріть… натисніть «Готово» або мікрофон, щоб вставити текст",
      chatDictationBusy: "Розшифровую мовлення в текст…",
      chatDictationDone: "Готово",
      chatAttachTitle: "Прикріпити файл або матеріал із задач",
      chatAiOffMeta: "ШІ вимкнено · підключіть особистий API-ключ",
      chatAiOffNeedKeyMeta: "ШІ вимкнено · потрібен ключ",
      chatAiOffPill: "ШІ вимк. · немає ключа",
      chatSettingsNoKeyPill: "Немає ключа · ШІ вимк.",
      chatDefaultMatMsg: "Проаналізуй прикріплені навчальні матеріали та допоможи розібратися із завданнями.",
      petReasonNoKey: "Особистий API-ключ не підключено", petReasonOff: "ШІ вимкнено",
      petReasonDaily: (r, c) => `Денний ліміт вичерпано (${r}/${c})`, petReasonBudget: "Місячний бюджет вичерпано",
      petAsleepWord: "спить", petAwakeHint: "клік — торкнутися, погладь — мурчить, ПКМ — сон", petWakeDemoHint: "(ПКМ — розбудити демо)",
      setAiTitle: "ШІ та особистий API-ключ",
      setAiDesc: "Без особистого ключа всі функції ШІ вимкнені. Підтримуються Google, OpenAI, Anthropic, DeepSeek та OpenAI-сумісні сервіси.",
      setAiConnectBtn: "⚙ Підключити / налаштувати API-ключ", aiModelNotConnected: "не підключено",
      thinkOff: "OFF (без роздумів)", thinkLow: "LOW (швидко)", thinkXhigh: "XHIGH (максимум)",
      setAttTitle: "Відвідуваність і пропуски",
      setAttDesc: "Оберіть, які типи пар ви відвідуєте очно, а які проходите самі, та задайте поріг критичних пропусків.",
      setCmTitle: "CM · Лекції", setCmHint: "Якщо «Не відвідую», дорога і конфлікти не рахуються",
      setTdTitle: "TD · Семінари", setTdHint: "Застосовується до активних семінарів і нових пар",
      setTpTitle: "TP · Практикуми", setTpHint: "Лабораторні та практичні роботи",
      attAttend: "Відвідую", attSkip: "Не відвідую",
      setAbsThresholdLbl: "Критичний поріг пропусків", decreaseAria: "Зменшити", increaseAria: "Збільшити",
      absThresholdHint: (n) => `Підсвічувати предмет червоним з ${n} пропусків`,
      groupsPh: "наприклад: TD3, TP B, D3",
      setSunTitle: "Неділя і саморозвиток",
      setSunDesc: "Налаштуйте час для SystemVerilog/Python у неділю або повністю вимкніть заняття на вихідний.",
      sunStudyOn: "Вчу", sunStudyOff: "Вихідний", lblSunStart: "Час початку (Нд)",
      setSleepTitle: "Режим сну і сповіщення", setSleepDesc: "Підйом, відбій, вечірня відмітка, зведення та тихі години.",
      lblNormalWake: "Звичайний підйом", lblNormalSleep: "Звичайний відбій", lblMorningSummary: "Ранкове зведення",
      lblQuietStart: "Тихі години · з", lblQuietEnd: "Тихі години · до",
      setLimitsTitle: "Дорога, ліміти й блоки", setLimitsDesc: "Запас часу на дорогу, денні ліміти навчання та тривалість фокус-блоків.",
      lblSunSoftReserve: "Неділя · м’який резерв (хв)", lblSunExamMax: "Неділя · іспити макс. (хв)",
      lblBlockMin: "Блок навчання (хв)", lblBreakMin: "Перерва (хв)",
      lblLeaveLead: "Нагадати про вихід за (хв)", lblStudyLead: "Нагадати про блок за (хв)",
      backupNoKeysNote: "Особисті API-ключі ніколи не потрапляють у резервну копію JSON.",
      appVersionAria: "Версія додатка", modalDefaultTitle: "Картка", closeAria: "Закрити",
      profileDialogTitle: "ШІ · особистий API-ключ", profileProviderLbl: "Провайдер ШІ",
      provAuto: "Автовизначення за ключем", provOpenai: "OpenAI (GPT / o-серія)", provCustom: "Інший (OpenAI-сумісний)",
      profileKeyLbl: "Особистий API-ключ", profileKeyPh: "Вставте API-ключ (AIza…, sk-…, sk-ant-…)",
      profileKeyReplacePh: "••••••••  ·  Замінити ключ",
      profileSummaryOk: (p) => `Особистий ключ · ${p}`, profileSummaryBroken: "Ключ пошкоджено — введіть заново",
      profileSummaryNone: "Ключ не підключено — ШІ вимкнено",
      profileTestBtn: "Перевірити", profileDeleteBtn: "Видалити ключ", profileModelLbl: "Модель",
      profileCheckFirst: "Спочатку перевірте ключ", profileCustomModelLbl: "Власна назва моделі (необов’язково)",
      profileCustomModelPh: "наприклад, deepseek/deepseek-chat", profileLevelLbl: "Глибина роздумів",
      profileSaveBtn: "Зберегти та увімкнути ШІ", profileWait: "Зачекайте…",
      profileChecked: (p, n) => `Перевірку пройдено (${p}). Моделей: ${n}`,
      profileOffHint: "ШІ вимкнено, поки ви не вставите й не збережете свій API-ключ.",
      profileNeedCheck: "Спочатку вставте API-ключ і натисніть «Перевірити».",
      profileLevelAdjusted: "Рівень оновлено під обрану модель.",
      profileConfirmDelete: "Видалити особистий ключ і вимкнути ШІ?",
      attachDialogTitle: "Прикріпити до чату", attachDeviceTitle: "З пристрою",
      attachDeviceHint: "Фото, скрін, PDF або аудіо", attachDeviceBtn: "Обрати файл",
      attachVaultTitle: "З розділу «Задачі / Матеріали»", attachClearBtn: "Скинути", attachDoneBtn: "Готово",
      attachAllSubject: (name, n) => `${name} · усі (${n})`,
      attachSelectedCount: (n) => n ? `Обрано: ${n}` : "Нічого з матеріалів не обрано",
      attachNoVaultFiles: "У розділі «Задачі / Матеріали» поки немає завантажених PDF.",
      matGeneralFolder: "Загальні файли",
      matScheduleFolder: "Розклад і зміни",
      matSchedulePin: "Постійна",
      matScheduleEmpty: "Завантаж сюди актуальний розклад (EDT) і файли зі змінами / перенесеннями.",
      matKindLabels: {
        EDT: "Розклад (EDT)", Modif: "Зміни",
        Examen: "Іспити", Partiel: "Парселі (DS / CC)", Annales: "Аннали",
        TD: "TD", TP: "TP", CM: "CM", Cours: "Лекції", Fiche: "Конспекти", PDF: "PDF",
      },
      wipeConfirm: "Видалити всі дані?",
    },
    fr: {
      today: "Aujourd'hui", week: "Semaine", semesters: "Mois / Semestres",
      tasks: "Tâches", exams: "Examens & IA", chatTab: "Chat IA", settings: "Paramètres",
      chatTitle: "Chat Gemini", chatClearBtn: "Effacer", chatSendBtn: "Envoyer",
      chatPlaceholder: "Pose une question ou demande un déplacement…",
      chatWelcome: "Salut ! Pose une question sur ton emploi du temps, tes tâches ou tes notes — ou demande de déplacer, ajouter ou annuler un cours. Rien ne change sans clic sur « Appliquer ».",
      chatApplied: "Modifications appliquées", chatRejected: "Proposition refusée",
      chatThinking: "Réflexion…",
      chatAttachReady: "Prêt à envoyer",
      chatDefaultImgMsg: "Analyse le fichier joint selon mes groupes.",
      chatDefaultAudioMsg: "Message vocal",
      chatMoreChanges: (n) => `… et ${n} autre(s)`,
      chatMicTitle: "Dictée vocale",
      chatMicNoSupport: "Enregistrement audio non pris en charge ici.",
      chatMicDenied: "Accès micro refusé — vérifie les autorisations.",
      chatRecording: "Dictée… parle, appuie sur Stop pour terminer",
      chatTranscribing: "Transcription…",
      chatMicEmpty: "Aucune parole détectée — réessaie.",
      lblStudentGroups: "Mes groupes (UGE : TD / TP / D3…)",
      newSemesterBtn: "+ Semestre",
      demoTitle: "Données de démo", demoDesc: "— semaine de test en attendant votre vrai emploi du temps S4.",
      clearDemo: "Effacer la démo",
      checkinTitle: "Bilan du soir", rescheduleTitle: "Proposition de report",
      overdueTitle: "En retard / non planifiées",
      confirmMove: "Confirmer le report", extendSunday: "Mode intensif (jusqu'à 8 h)",
      minDay: "Plan minimum", sickDay: "Malade / imprévu", undo: "↺ Annuler le report",
      approxLeft: "Reste ~", manualPlaceholder: "3/4", minLabel: "min :", manualShort: "(manuel)",
      q1: "1. À l'université aujourd'hui", q2: "2. Travail perso", q3: "3. Reste & dimanche",
      inPersonShort: "prés.", wakeLbl: "Réveil", leaveLbl: "Départ", blocksShort: "bloc(s)",
      selfFree: "Aucun bloc perso", checkinLbl: "Bilan", sunProgShort: "Prog. dim.",
      sunProgHidden: "Masqué (charge ≥ 4 h)", sunProgNone: "Non planifié", sunProgOff: "Prog. dim. désactivé",
      noTasksToday: "Aucune tâche ce jour — repos libre.",
      allDoneSunFree: "Tout est terminé — dimanche libre de dettes !",
      remSummary: (rem, alr, add, cap) => `Reste environ ${rem}. Réserve dim. : ${alr} + ${add} / ${cap} min.`,
      days: ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"],
      months: ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"],
      selfCm: "Auto-apprentissage", moved: "Déplacé", cancelled: "Annulé",
      roomPrefix: "salle", freed: "Créneau de réserve libéré",
      autoPlanBtn: "Auto-plan", addEventBtn: "+ Événement", seedDemoBtn: "Charger démo",
      filterHideCommutes: "Masquer trajets", filterHideHomework: "Masquer devoirs",
      filterHideUni: "Masquer fac", filterHideGhosts: "Masquer déplacés",
      dayFullWarn: "Journée pleine jusqu'à 22h30 — choisissez un autre jour ou créneau",
      legend: {
        university: "CM / TD", tp: "TP (labo)", self_study: "Travail perso", review: "Révision",
        homework: "Devoir / CR", exam: "Examen", extra_course: "Prog. / bonus", cancelled: "Annulé / déplacé",
      },
      semestersTitle: "Semestres (S3 → S4 → S5)", newSemInline: "+ Nouveau",
      tasksTitle: "Tâches", addTaskBtn: "+ Tâche",
      filterAll: "Toutes", filterOpen: "Ouvertes", filterPartial: "En cours", filterDone: "Terminées",
      materialsTitle: "Supports par matière", addMaterialBtn: "+ PDF",
      matEmptyFolder: "Aucun PDF — ajoutez le premier fichier.",
      matAddPdfBtn: "+ Ajouter un PDF",
      matUploading: "Envoi et nommage du PDF…",
      matUploadedToast: (t) => `Ajouté : ${t}`,
      matDuplicateToast: "Ce PDF est déjà dans ce dossier.",
      matDeletedToast: "PDF supprimé",
      matOpenBtn: "Ouvrir",
      matOpenNewTab: "Ouvrir séparément",
      matDownloadBtn: "Télécharger",
      matLoadingPdf: "Chargement du PDF…",
      matMobilePdfHint: "Sur certains navigateurs mobiles, l’aperçu PDF intégré ne s’affiche pas — appuie sur « Ouvrir séparément » ou « Télécharger ».",
      pwaUpdateAvailable: "Une nouvelle version est disponible",
      pwaUpdateApply: "Mettre à jour",
      matSelectSubject: "Matière (dossier)",
      matSelectFile: "Fichier PDF (max 15 Mo)",
      matOptionalTitle: "Titre (vide = nommage IA)",
      matNoSubjects: "Chargez d'abord l'EDT — les dossiers apparaîtront automatiquement.",
      matUsedInChat: "Supports consultés",
      taskGroupOverdue: "Jours précédents",
      taskGroupToday: "Aujourd'hui",
      taskGroupTomorrow: "Demain",
      taskGroupUndated: "Sans date",
      taskGroupDone: "Terminées",
      tasksShowFuture: (n) => `Afficher les tâches futures (${n})`,
      tasksHideFuture: (n) => `Masquer les tâches futures (${n})`,
      tasksShowDone: (n) => `Afficher les tâches terminées (${n})`,
      tasksHideDone: (n) => `Masquer les tâches terminées (${n})`,
      remBreakdownTitle: "Détail du reste",
      remBreakdownEmpty: "Aucune tâche ouverte dans le reste.",
      remTagToday: "aujourd'hui",
      remTagUnscheduled: "sans date",
      remTagDue: (d) => `avant ${d}`,
      sundayEventsTitle: "Au planning de dimanche",
      examPrioritiesTitle: "Priorités d'examens", addExamBtn: "+ Examen",
      aiPanelTitle: "Gemini Helium · Analyse EDT",
      aiBudgetIntro: "RU / UK / FR : texte, PDF, photo ou vocal → aperçu « Avant → Après » avant application.",
      aiPlaceholder: "Ex. : Le TD Chimie de demain est déplacé vendredi à 14h00, salle 302...",
      aiParseBtn: "Analyser le texte", aiUploadBtn: "PDF / photo / audio",
      pendingProposalsTitle: "En attente de validation",
      settingsRegimeTitle: "Rythme et limites",
      lblEarlyWake: "Réveil tôt (avant 08h30 prés.)", lblEarlySleep: "Coucher tôt",
      lblCheckinEarly: "Bilan veille de cours tôt", lblCheckinNormal: "Bilan habituel",
      lblEveningDigest: "Résumé du soir (demain)",
      lblCommuteTo: "Trajet aller (min)", lblCommuteHome: "Trajet retour (min)",
      lblPostRest: "Repos après trajet (min)", lblWeekdayLimit: "Limite semaine (min)",
      lblSatLimit: "Limite samedi (min)", lblSunProgMin: "Prog. dimanche (min)",
      lblSunThreshold: "Seuil masquage prog. (min)", lblSunLang: "Langue par défaut (dim.)",
      lblAiModel: "Modèle IA actif", lblThinkingLevel: "Niveau de réflexion",
      lblAiBudget: "Budget mensuel USD", lblAiDailyCap: "Limite requêtes IA/jour",
      saveSettingsBtn: "Enregistrer",
      backupHistoryTitle: "Sauvegarde et historique",
      todayExamsTitle: "Examens (40 j)",
      todayExamsAllBtn: "Tous →",
      todayExamsMore: (n) => `+${n} ▾`,
      todayExamsLess: "Réduire ▴",
      todayExamsToday: "auj.",
      todayExamsTomorrow: "dem.",
      todayExamsInDays: (d) => `J-${d}`,
      exportJsonBtn: "Exporter JSON", importJsonBtn: "Importer JSON", wipeAllBtn: "Supprimer toutes les données",
      scheduleShareTitle: "Emploi du temps de groupe (import et partage)",
      scheduleShareDesc: "Exportez un JSON propre contenant uniquement les cours et examens (sans tâches personnelles, notes ni clés) ou importez JSON / ICS / CSV / PDF avec aperçu des différences.",
      scheduleExportBtn: "Exporter le planning",
      scheduleImportBtn: "Importer (JSON / ICS / CSV / PDF)",
      scheduleExportTitle: "Exporter le planning pour la promo",
      scheduleGroupLabelPh: "L2_Physique_Chimie_S4_Groupe_A",
      scheduleExportHint: "Nom de fichier/groupe facultatif (seuls les cours et examens sont inclus ; tâches, notes et clés API sont exclues).",
      scheduleExportedToast: (n, name) => `${n} cours exportés → ${name}`,
      scheduleDiffTitle: "Aperçu de l'importation",
      scheduleDiffSummary: (a, u, d, ex) => `Nouveaux : ${a} · Modifiés : ${u} · Doublons ignorés : ${d} · Examens ajoutés : ${ex}`,
      scheduleApplyBtn: "Appliquer la sélection",
      scheduleImportedToast: (a, u, ex) => `Importé : +${a} nouveaux, ~${u} modifiés, +${ex} examens`,
      scheduleNothingNew: "Aucune nouveauté ni modification détectée (tout correspond déjà au planning).",
      scheduleNotesSafeHint: "Vos tâches et notes personnelles sont préservées lors de la mise à jour des cours.",
      backupStorageWarning: "Les données restent locales dans le navigateur : effacer les données du site, supprimer la PWA ou perdre l'appareil les supprime sans sauvegarde.",
      backupReminderNever: "Rappel : aucune sauvegarde locale créée pour l'instant. Exportez un JSON pour protéger vos données.",
      backupReminderOld: (d) => `Rappel : dernière sauvegarde il y a ${d} jours. Pensez à exporter une copie récente.`,
      backupExportModalTitle: "Exporter une sauvegarde",
      backupPlainBtn: "JSON simple",
      backupEncryptLabel: "Chiffrement facultatif par mot de passe (AES-256-GCM)",
      backupEncryptPh: "Min. 6 caractères (vide = JSON simple)",
      backupEncryptBtn: "Exporter chiffré",
      backupPasswordTooShort: "Le mot de passe doit contenir au moins 6 caractères.",
      backupPasswordPrompt: "Cette sauvegarde est chiffrée. Entrez le mot de passe pour l'aperçu et la restauration :",
      backupUnlockBtn: "Déchiffrer",
      backupPreviewTitle: "Aperçu de la restauration",
      backupPreviewSummary: (v, total) => `Sauvegarde v${v} · Total d'enregistrements : ${total}. Les données locales actuelles seront remplacées.`,
      backupConfirmRestoreBtn: "Remplacer et restaurer",
      provCorsGoogle: "La clé est envoyée via l'en-tête x-goog-api-key (jamais dans l'URL). Restreignez votre clé par référent HTTP et API dans Google AI Studio.",
      provCorsAnthropic: "Prend officiellement en charge le BYOK direct navigateur via l'en-tête anthropic-dangerous-direct-browser-access.",
      provCorsOpenai: "Les appels directs utilisent votre clé personnelle ; OpenAI déconseille d'exposer une clé côté client — préférez « Session uniquement ».",
      provCorsDeepseek: "Restreint par CORS : l'API DeepSeek peut bloquer les requêtes directes du navigateur. Utilisez une passerelle compatible OpenAI avec CORS (ex. OpenRouter ou Ollama local) via « Autre ».",
      provCorsCustom: "Utilisez HTTPS (ou http://localhost pour Ollama local) avec CORS activé. N'incluez jamais de clé dans l'URL.",
      profileStorageModeLbl: "Mode de stockage de la clé",
      profileModeSession: "Session uniquement (RAM, par défaut)",
      profileModeEncrypted: "Stockage local chiffré (AES-256-GCM)",
      profileVaultPassLbl: "Mot de passe du coffre (min. 6 caractères)",
      profileVaultPassPh: "Créez un mot de passe requis au redémarrage",
      profileIdleLockLbl: "Verrouillage automatique",
      profileSecurityWarn: "Le chiffrement local protège les données dans IndexedDB, mais NE protège PAS contre un JavaScript malveillant (XSS) ni un appareil compromis. Le mot de passe n'est jamais enregistré.",
      profileUnlockTitle: "Clé chiffrée verrouillée",
      profileUnlockPassPh: "Entrez le mot de passe du coffre",
      profileUnlockBtn: "Déverrouiller",
      profileResetVaultBtn: "Mot de passe oublié ? Réinitialiser",
      profileResetVaultConfirm: "Supprimer la clé chiffrée pour en ajouter une nouvelle ?",
      profileLockBtn: "Verrouiller",
      profileLockedPill: (p) => `Clé chiffrée verrouillée · ${p}`,
      profileSessionPill: (p) => `Session uniquement (RAM) · ${p}`,
      profileEncryptedPill: (p) => `Chiffrée · Déverrouillée · ${p}`,
      profileAiEnabledLbl: "Assistant IA activé",
      profileHistoryOptInLbl: "Enregistrer l'historique du chat IA localement",
      profileClearChatBtn: "Effacer l'historique du chat",
      profileCostNote: "Les requêtes utilisent votre quota API personnel et peuvent être facturées par votre fournisseur. Le propriétaire de l'app ne reçoit jamais les clés.",
      profileConsentRevokeBtn: "Révoquer le consentement IA",
      profileConsentRevokedToast: "Consentement de partage IA réinitialisé",
      profileVaultUnlockedToast: "Clé chiffrée déverrouillée",
      profileVaultLockedToast: "Clé verrouillée en mémoire",
      profilePassTooShort: "Le mot de passe doit contenir au moins 6 caractères.",
      chatConnectUnlockBtn: "Déverrouiller la clé",
      aiConsentTitle: "Confirmer la requête IA externe",
      aiConsentLead: "Avant le premier envoi vers ce fournisseur, vérifiez ce qui quitte votre appareil :",
      aiConsentProviderLbl: "Fournisseur et hôte",
      aiConsentDataLbl: "Données envoyées (minimales)",
      aiConsentDataDesc: "Fenêtre d'emploi du temps, tâches ouvertes, examens, résumé des notes, votre message et uniquement les fichiers joints explicitement. Jamais les clés API ni toute la base.",
      aiConsentPurposeLbl: "Objectif",
      aiConsentPurposeDesc: "Répondre aux questions d'étude et proposer des modifications d'emploi du temps soumises à validation.",
      aiConsentCostLbl: "Facturation",
      aiConsentCostDesc: "Les requêtes consomment le quota de votre clé API personnelle et peuvent être payantes.",
      aiConsentAllowBtn: "Autoriser et envoyer",
      aiConsentCancelBtn: "Annuler",
      proposalConflictBadge: (n) => `${n} conflit(s)`,
      proposalExtraConfirm: (total, cancels, conflicts) => `Confirmer l'application de ${total} modification(s) ? (Annulations : ${cancels}, conflits : ${conflicts}). Annulation possible ensuite.`,
      proposalUndoBtn: "Annuler",
      proposalUndoneToast: "Modifications de la proposition annulées",
      icsExportBtn: "Exporter le calendrier (.ics)",
      icsExportedToast: (n, name) => `${n} événement(s) avec rappels exporté(s) → ${name}`,
      notifMatrixTitle: "Notifications et calendrier (par plateforme)",
      notifMatrixDesc: "Sans serveur, les notifications push en arrière-plan ne sont pas garanties. Utilisez l'export .ics unidirectionnel avec rappels VALARM pour Android, Apple et Google Calendar.",
      notifColPlatform: "Plateforme",
      notifColOpen: "App ouverte",
      notifColClosed: "App fermée",
      notifColIcs: ".ics + VALARM",
      notifValYes: "Oui",
      notifValLimited: "Limité",
      notifValNo: "Non",
      notifValNoServer: "Serveur requis",
      openOnboardingBtn: "Assistant de configuration",
      mascotsToggleTitle: "Mascottes animées",
      mascotsToggleHint: "Désactivé par défaut pour une interface sobre. Activez pour afficher les personnages et scènes dans l'en-tête.",
      mascotsOn: "Activé",
      mascotsOff: "Désactivé",
      clearHistoryBtn: "Vider l'historique",
      clearHistoryTitle: "Vider l'historique des modifications",
      clearHistoryDesc: "Seul le journal de l'historique (boutons d'annulation ↺) sera vidé. Votre emploi du temps, tâches, notes, examens, PDF et paramètres resteront intacts.",
      clearHistoryConfirmBtn: "Vider l'historique",
      historyClearedToast: "Historique vidé — toutes vos données sont conservées",
      dangerZoneTitle: "⚠ Zone dangereuse",
      dangerZoneNote: "Supprime définitivement toutes les données : emploi du temps, tâches, examens, notes, PDF importés, semestres et paramètres.",
      wipeModalTitle: "⚠ Suppression totale des données",
      wipeModalLead: "Vous allez effacer définitivement TOUTES les données de l'application. Cette action est irréversible !",
      wipeModalItems: ["Tout l'emploi du temps et les semestres", "Toutes les tâches, progressions et présences", "Tous les examens, notes et fichiers PDF importés", "Tous les paramètres et l'historique"],
      wipeModalBackupHint: "Conseil : cliquez d'abord sur « Exporter JSON » si vous souhaitez garder une sauvegarde.",
      wipeModalConfirmBtn: "Oui, tout supprimer définitivement",
      wipedAllToast: "Toutes les données ont été supprimées",
      backupConfirm: "Envoyer la sauvegarde contenant vos données personnelles en privé au bot ?",
      localConfirm: "Enregistrer le JSON sur le PC du bot ?", localSaved: "Copie sur le PC du bot. Ouvrez dans l’explorateur",
      backupBusy: "Préparation…",
      backupSent: "JSON envoyé dans votre conversation privée avec le bot",
      backupDownload: "Téléchargement JSON demandé",
      backupFailed: "Échec de la sauvegarde",
      restoreConfirm: "Remplacer les données actuelles par le contenu du fichier ?",
      backupRestored: "Sauvegarde restaurée",
      historyTitle: "Historique",
      hShort: "h", mShort: "min",
      noTasks: "Aucune tâche pour le moment.", noMaterials: "Aucun support pour le moment.",
      noExams: "Ajoutez des examens — les priorités sont calculées sans IA.",
      noProposals: "Aucune proposition en attente.", noHistory: "Historique vide.",
      applyBtn: "Appliquer", rejectBtn: "Refuser", switchBtn: "Choisir", finishBtn: "Archiver + note",
      activeLbl: "Actif", eventsLbl: "Événements", examsLbl: "Examens", undoneLbl: "Annulé",
      daysLeft: (d, pct) => `dans ${d} j · ${pct}%`,
      quickDay: "Déplacer vers un jour :", quickTime: "Créneau rapide :",
      dateLbl: "Date", roomLbl: "Salle", startLbl: "Début", endLbl: "Fin",
      saveMoveBtn: "Déplacer / enregistrer", cancelEvBtn: "Annuler le cours",
      deleteEvBtn: "Supprimer", deletedToast: "Supprimé du calendrier",
      moveHandleTitle: "Sélectionner pour déplacer", cancelBtn: "Annuler",
      movePickHint: (t) => `Sélection : ${t} — touche un jour`,
      weekNumShort: "S", weekColHead: "S#",
      vacationBtn: "Vacances", vacationTitle: "Planifier les vacances",
      vacationStartLbl: "Début", vacationEndLbl: "Fin",
      vacationHoursLbl: "Heures / jour", vacationRestSunLbl: "Dimanche = repos",
      vacationFillBtn: "Remplir les vacances",
      vacationNote: "Blocs de 60 min (09h30–17h30, pause 13h–14h) selon la priorité des examens et matières. Annulable via ↺.",
      vacationDoneToast: (d, n) => `Vacances : ${d} j remplis, ${n} bloc(s) ajoutés`,
      overlapWarn: (t, s, e) => `Chevauchement : ${t} (${s}–${e})`,
      conflictWarn: (t, s, e) => `Conflit : ${t} (${s}–${e}). Cliquez à nouveau pour forcer.`,
      movedToast: "Déplacé", movedKeepToast: "Déplacé (ancienne carte conservée)",
      roomUpdatedToast: "Salle mise à jour", cancelledToast: "Événement annulé",
      autoPlanDone: (n) => n > 0 ? "Blocs ajoutés · " + n : "Aucun nouveau bloc",
      autoPlanMissing: (item) => (item.reason === "deadline_passed" ? "Échéance passée" : "Aucun créneau") + " · " + item.title + " (" + item.remaining_min + " min)",
      settingsSaved: "Paramètres enregistrés", demoCleared: "Données de démo effacées", demoLoaded: "Semaine de démo chargée",
      langLabel: "FR",
      absenceBtn: "Séché (absence)", absenceUndoBtn: "↩ Présent",
      absencesCount: (n) => n >= getAbsenceThreshold() ? `[!] Absences : ${n} (alerte)` : `Absences : ${n}`,
      subjectCardTitle: "Détails matière", openSubjectBtn: "Fiche matière",
      resetBtn: "Réinit.", reopenBtn: "Réouvrir",
      progress: "Progrès",
      addGradeTitle: "Ajouter une note", subjectAvgTitle: "Moyennes par matière",
      gradesBySubjectTitle: "Notes et évolution par matière",
      gradeSubjectLbl: "Matière", gradeScoreLbl: "Note (0–20)",
      gradeExamLbl: "Examen / épreuve", gradeWeightLbl: "Coefficient",
      gradeDateLbl: "Date", addGradeBtn: "+ Ajouter la note",
      noGradesYet: "Aucune note pour l'instant — ajoute la première à gauche (ex. Chimie · 15).",
      semAvgKicker: "Moyenne semestre", annualAvgKicker: "Moyenne annuelle",
      goalKicker: "Objectif 14–16/20",
      arithLbl: "Arithm.", coeffLbl: "Pondérée", gradesWord: "notes", subjectsWord: "mat.",
      inGoalRange: "Dans l'objectif !", aboveGoal: "Au-dessus de 16/20 !",
      needTo14: (d) => `Pour 14/20 : +${d}`, needToPass: (d) => `Pour valider 10/20 : +${d}`,
      bestLbl: "Meilleure", oneSemNote: (c) => `1 semestre pris en compte (${c})`,
      gradeSaved: "Note enregistrée", gradeDeleted: "Note supprimée",
      editGradeTitle: "Modifier la note", saveBtn: "Enregistrer",
      trendChartTitle: "Graphique d'évolution des notes", trendAllSubjects: "Toutes",
      goalProgressLbl: "Progression vers 16/20",
      calcNeededTitle: "Note requise au prochain examen", calcEnteredW: "Σ coeff.", calcNextW: "coeff. :",
      calcSecured: "OK", calcMaxLbl: (m) => `Note max possible : ${m}`,
      goalNeedTwoPts: "Ajoute au moins 2 notes pour afficher la courbe d'évolution.",
      tapToOpen: "Toucher pour ouvrir →",
      noUniToday: "Aucun cours à l'université aujourd'hui.",
      noStudyOrCommuteToday: "Aucun bloc d'étude aujourd'hui.",
      noSundayEvents: "Dimanche encore libre.",
      commuteWord: "Départ / trajet", sundayLabel: "Dimanche",
      softReserveLbl: "Réserve dim.",
      petAuto: "Auto", petAutoTheme: "Selon le thème", petPickerTitle: "Choisir un personnage", petPickerAria: "Choix du personnage",
      petWalkerAria: "Caresser ou toucher le personnage", petScenesBtn: "Rencontres", petCallSceneBtn: "Lancer une rencontre",
      petSamBtn: "Oncle Sam", scenesTitle: "Rencontres · 18", wakeFirstMsg: "Réveille-moi d'abord !",
      themeMedievalTitle: "Moyen Âge sombre (Dark Medieval)", fullscreenTitle: "Plein écran",
      prevWeekTitle: "−7 j", prevDayTitle: "−1 jour (maintenir pour défiler)",
      nextDayTitle: "+1 jour (maintenir pour défiler)", nextWeekTitle: "+7 j",
      gradeExamOther: "Autre…", gradeExamCustomPh: "Ex. : DS / Projet",
      aiSettingsAria: "Paramètres IA et clé API",
      chatKeyBannerText: "IA désactivée · connectez votre clé API personnelle (Google Gemini, OpenAI, Anthropic, DeepSeek ou autre).",
      chatConnectKeyBtn: "Connecter une clé", chatConnectKeyShort: "Connecter la clé API",
      chatQ1Lbl: "Cours demain", chatQ1Prompt: "Quels cours ai-je demain et à quelle heure partir ?",
      chatQ2Lbl: "Tâches ouvertes", chatQ2Prompt: "Quelles tâches sont actuellement ouvertes ?",
      chatQ3Lbl: "Moyenne", chatQ3Prompt: "Quelle est ma moyenne du semestre ?",
      chatDictationSpeak: "Parlez… le texte apparaîtra dans le champ",
      chatDictationSpeakStop: "Parlez… cliquez sur « Terminé » ou le micro pour insérer le texte",
      chatDictationBusy: "Transcription de la parole…",
      chatDictationDone: "Terminé",
      chatAttachTitle: "Joindre un fichier ou un support des tâches",
      chatAiOffMeta: "IA désactivée · connectez une clé API personnelle",
      chatAiOffNeedKeyMeta: "IA désactivée · clé requise",
      chatAiOffPill: "IA off · pas de clé",
      chatSettingsNoKeyPill: "Pas de clé · IA off",
      chatDefaultMatMsg: "Analyse les supports pédagogiques joints et aide-moi sur ces exercices.",
      petReasonNoKey: "Clé API personnelle non connectée", petReasonOff: "IA désactivée",
      petReasonDaily: (r, c) => `Limite quotidienne atteinte (${r}/${c})`, petReasonBudget: "Budget mensuel épuisé",
      petAsleepWord: "dort", petAwakeHint: "clic — toucher, caresser — ronronne, clic droit — dormir", petWakeDemoHint: "(clic droit — réveiller démo)",
      setAiTitle: "IA et clé API personnelle",
      setAiDesc: "Sans clé personnelle, toutes les fonctions IA restent désactivées. Google, OpenAI, Anthropic, DeepSeek et API compatibles OpenAI.",
      setAiConnectBtn: "⚙ Connecter / configurer la clé API", aiModelNotConnected: "non connecté",
      thinkOff: "OFF (sans réflexion)", thinkLow: "LOW (rapide)", thinkXhigh: "XHIGH (maximum)",
      setAttTitle: "Assiduité et absences",
      setAttDesc: "Choisissez les types de cours suivis en présentiel et le seuil critique d’absences.",
      setCmTitle: "CM · Cours magistraux", setCmHint: "Si « Absent / perso », trajets et conflits ne comptent pas",
      setTdTitle: "TD · Travaux dirigés", setTdHint: "S’applique aux TD actifs et aux nouveaux cours",
      setTpTitle: "TP · Travaux pratiques", setTpHint: "Séances de laboratoire et pratiques",
      attAttend: "J’assiste", attSkip: "Je n’assiste pas",
      setAbsThresholdLbl: "Seuil critique d’absences", decreaseAria: "Diminuer", increaseAria: "Augmenter",
      absThresholdHint: (n) => `Alerter en rouge à partir de ${n} absence(s)`,
      groupsPh: "ex. : TD3, TP B, D3",
      setSunTitle: "Dimanche et auto-formation",
      setSunDesc: "Réglez le créneau SystemVerilog/Python du dimanche ou désactivez-le pour garder le dimanche libre.",
      sunStudyOn: "Actif", sunStudyOff: "Repos", lblSunStart: "Heure de début (dim.)",
      setSleepTitle: "Sommeil et notifications", setSleepDesc: "Réveil, coucher, bilan du soir, résumés et heures calmes.",
      lblNormalWake: "Réveil normal", lblNormalSleep: "Coucher normal", lblMorningSummary: "Résumé du matin",
      lblQuietStart: "Heures calmes · début", lblQuietEnd: "Heures calmes · fin",
      setLimitsTitle: "Trajets, limites et blocs", setLimitsDesc: "Temps de trajet, plafonds quotidiens d’étude et durée des blocs focus.",
      lblSunSoftReserve: "Dimanche · réserve douce (min)", lblSunExamMax: "Dimanche · examens max (min)",
      lblBlockMin: "Bloc d’étude (min)", lblBreakMin: "Pause (min)",
      lblLeaveLead: "Rappel départ avant (min)", lblStudyLead: "Rappel bloc avant (min)",
      backupNoKeysNote: "Les clés API personnelles ne sont jamais incluses dans la sauvegarde JSON.",
      appVersionAria: "Version de l’application", modalDefaultTitle: "Fiche", closeAria: "Fermer",
      profileDialogTitle: "IA · clé API personnelle", profileProviderLbl: "Fournisseur IA",
      provAuto: "Détection automatique par clé", provOpenai: "OpenAI (GPT / série o)", provCustom: "Autre (compatible OpenAI)",
      profileKeyLbl: "Clé API personnelle", profileKeyPh: "Collez votre clé API (AIza…, sk-…, sk-ant-…)",
      profileKeyReplacePh: "••••••••  ·  Remplacer la clé",
      profileSummaryOk: (p) => `Clé personnelle · ${p}`, profileSummaryBroken: "Clé invalide — saisissez-la à nouveau",
      profileSummaryNone: "Aucune clé — IA désactivée",
      profileTestBtn: "Vérifier", profileDeleteBtn: "Supprimer la clé", profileModelLbl: "Modèle",
      profileCheckFirst: "Vérifiez d’abord la clé", profileCustomModelLbl: "Nom du modèle personnalisé (optionnel)",
      profileCustomModelPh: "ex. : deepseek/deepseek-chat", profileLevelLbl: "Niveau de réflexion",
      profileSaveBtn: "Enregistrer et activer l’IA", profileWait: "Patientez…",
      profileChecked: (p, n) => `Vérifié (${p}). Modèles : ${n}`,
      profileOffHint: "L’IA reste désactivée tant que vous n’avez pas enregistré votre clé API.",
      profileNeedCheck: "Collez d’abord votre clé API puis cliquez sur « Vérifier ».",
      profileLevelAdjusted: "Niveau ajusté pour le modèle sélectionné.",
      profileConfirmDelete: "Supprimer la clé personnelle et désactiver l’IA ?",
      attachDialogTitle: "Joindre au chat", attachDeviceTitle: "Depuis l’appareil",
      attachDeviceHint: "Photo, capture, PDF ou audio", attachDeviceBtn: "Choisir un fichier",
      attachVaultTitle: "Depuis « Tâches / Supports »", attachClearBtn: "Réinitialiser", attachDoneBtn: "Terminé",
      attachAllSubject: (name, n) => `${name} · tout (${n})`,
      attachSelectedCount: (n) => n ? `Sélection : ${n}` : "Aucun support sélectionné",
      attachNoVaultFiles: "Aucun PDF importé dans « Tâches / Supports » pour le moment.",
      matGeneralFolder: "Fichiers généraux",
      matScheduleFolder: "Emploi du temps & changements",
      matSchedulePin: "Permanente",
      matScheduleEmpty: "Dépose ici ton EDT officiel et les fichiers de changements / reports.",
      matKindLabels: {
        EDT: "Emploi du temps", Modif: "Changements",
        Examen: "Examens", Partiel: "Partiels (DS / CC)", Annales: "Annales",
        TD: "TD", TP: "TP", CM: "CM", Cours: "Cours", Fiche: "Fiches", PDF: "PDF",
      },
      wipeConfirm: "Supprimer toutes les données ?",
    },
    en: I18N_EN,
  };

  const LANG_ORDER = ["ru", "uk", "fr", "en"];
  const savedLang = (() => { try { return localStorage.getItem("sp_lang"); } catch { return null; } })();
  const savedTheme = (() => { try { return localStorage.getItem("sp_theme"); } catch { return null; } })();
  const savedBaseTheme = (() => { try { return localStorage.getItem("sp_base_theme"); } catch { return null; } })();
  const savedFilters = (() => {
    try { return JSON.parse(localStorage.getItem("sp_filters") || "{}"); } catch { return {}; }
  })();
  const initNow = new Date();
  const detectedLang = platform && typeof platform.detectInitialLang === "function" ? platform.detectInitialLang() : "en";
  const defaultBaseTheme = platform && typeof platform.detectColorScheme === "function" ? platform.detectColorScheme() : "dark";

  const state = {
    lang: LANG_ORDER.includes(savedLang) ? savedLang : detectedLang,
    theme: ["dark", "light", "uge", "medieval"].includes(savedTheme) ? savedTheme : defaultBaseTheme,
    lastBaseTheme: savedBaseTheme === "light" || savedBaseTheme === "dark"
      ? savedBaseTheme
      : (savedTheme === "light" || savedTheme === "dark" ? savedTheme : defaultBaseTheme),
    tab: "today",
    todayRef: null,
    weekRef: initNow.toISOString().slice(0, 10),
    weekStart: null,
    weekSlideDir: null,
    lastWeekShiftDir: 1,
    monthSlideDir: null,
    monthYear: initNow.getFullYear(),
    monthNum: initNow.getMonth() + 1,
    monthPinned: false,
    mobileDayIdx: Math.min(6, (initNow.getDay() + 6) % 7),
    taskFilter: "all",
    showFutureTasks: false,
    showDoneTasks: false,
    filters: {
      hideCommutes: Boolean(savedFilters.hideCommutes),
      hideHomework: Boolean(savedFilters.hideHomework),
      hideUni: Boolean(savedFilters.hideUni),
      hideGhosts: Boolean(savedFilters.hideGhosts),
    },
    todayData: null,
    weekData: null,
    monthData: null,
    progressData: null,
    aiStatus: null,
    petDemoAwake: null,
    petChoice: (() => {
      try {
        const v = localStorage.getItem("sp_pet_character");
        return ["auto", "vader", "chewie", "eiffel_bot", "eiffel", "mando", "boba", "knight", "plague"].includes(v) ? v : "auto";
      } catch {
        return "auto";
      }
    })(),
    autoPetByTheme: (() => {
      const def = { dark: "vader", light: "chewie", uge: "eiffel_bot", medieval: "knight" };
      try {
        const raw = JSON.parse(localStorage.getItem("sp_pet_auto_by_theme") || "{}");
        if (raw && typeof raw === "object") {
          if (["vader", "boba"].includes(raw.dark)) def.dark = raw.dark;
          if (["chewie", "mando"].includes(raw.light)) def.light = raw.light;
          if (["eiffel_bot", "eiffel"].includes(raw.uge)) def.uge = raw.uge;
          if (["knight", "plague"].includes(raw.medieval)) def.medieval = raw.medieval;
        }
      } catch {}
      return def;
    })(),
    lastSyncedPetPersona: null,
    tabLoadedAt: {},
    monthCache: {},
    semestersCache: null,
    cacheEpoch: 0,
    lastSemestersSig: "",
    openHeroCards: { uni: false, study: false, sunday: false },
    openProgressCards: { sem: false, annual: false, goal: false },
    openMaterialFolders: new Set(),
    openMaterialKinds: new Set(),
    openAttachFolders: new Set(),
    materialFolders: [],
    activePdfBlobUrl: null,
    trendFilter: "__all__",
    heroSundayCache: {},
    subjects: [],
    palette: {
      university: "#5c8bb8", tp: "#3a9aa8", self_study: "#8a7aa8", review: "#4a9b7f",
      homework: "#c67d3b", exam: "#c23648", extra_course: "#c9a25e",
      cancelled: "#646d7a", commute: "#7d8a9c",
    },
    lastChangeGroupId: null,
    draggingEvent: null,
    draggingNode: null,
    selectedMoveEvent: null,
    chatHistoryEnabled: (() => {
      try { return localStorage.getItem("sp_ai_chat_optin") === "1"; } catch { return false; }
    })(),
    chatMessages: (() => {
      try {
        if (localStorage.getItem("sp_ai_chat_optin") !== "1") return [];
        const raw = JSON.parse(localStorage.getItem("sp_ai_chat") || "[]");
        return Array.isArray(raw) ? raw.slice(-30) : [];
      } catch { return []; }
    })(),
    chatSending: false,
    chatPendingFile: null,
    chatPendingThumbUrl: null,
    chatPendingMaterials: { subject_ids: [], subject_kinds: [], file_ids: [] },
    justDraggedAt: 0,
  };

  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || "");

  function invalidateViewCaches() {
    state.cacheEpoch += 1;
    state.tabLoadedAt = {};
    state.monthCache = {};
    state.semestersCache = null;
    state.lastSemestersSig = "";
  }

  function triggerUiHaptic(kind = "light") {
    if (platform && typeof platform.vibrate === "function") {
      platform.vibrate(kind);
    }
  }

  function showAutoPlan(plan) {
    if (plan.change_group_id) state.lastChangeGroupId = plan.change_group_id;
    const summary = tr("autoPlanDone")(plan.created_count);
    if (plan.unplaced?.length) {
      window.alert([summary, ...plan.unplaced.map(tr("autoPlanMissing"))].join("\n"));
    } else {
      showToast(summary);
    }
  }

  function tr(key) { return (I18N[state.lang] && I18N[state.lang][key]) || I18N.ru[key] || key; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fmtMin(m) {
    const n = Math.max(0, Math.round(Number(m) || 0));
    const h = Math.floor(n / 60), r = n % 60;
    const hU = tr("hShort"), mU = tr("mShort");
    if (h && r) return `${h} ${hU} ${r} ${mU}`;
    if (h) return `${h} ${hU}`;
    return `${r} ${mU}`;
  }
  function hhmm(iso) { return iso && iso.length >= 16 ? iso.slice(11, 16) : ""; }
  function toMin(hhmmStr) {
    const [h, m] = (hhmmStr || "00:00").split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  }
  function fromMin(total) {
    const clamped = Math.max(0, Math.min(23 * 60 + 55, Math.round(total)));
    return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(clamped % 60).padStart(2, "0")}`;
  }
  function shiftIsoDate(dateStr, deltaDays) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() + deltaDays);
    return dt.toISOString().slice(0, 10);
  }
  function isoWeekNumber(isoDateStr) {
    const [y, m, d] = isoDateStr.slice(0, 10).split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const dayNum = dt.getUTCDay() || 7;
    dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
    return Math.ceil((((dt - yearStart) / 86400000) + 1) / 7);
  }
  function formatWeekLabel(startIso, endIso) {
    const w1 = isoWeekNumber(startIso);
    const w2 = isoWeekNumber(endIso);
    const tag = w1 === w2 ? `${tr("weekNumShort")}${w1}` : `${tr("weekNumShort")}${w1}–${w2}`;
    return `${tag} · ${startIso} — ${endIso}`;
  }
  function formatLcdDate(isoDate, withFullYear = false) {
    const [yy = "", mm = "", dd = ""] = String(isoDate || "").slice(0, 10).split("-");
    const yr = withFullYear ? yy : yy.slice(2);
    return `${dd}.${mm}<span class="lcd-yr">.${yr}</span>`;
  }
  function renderWeekRangeDisplay(el, startIso, endIso, activeIso = null) {
    if (!el || !startIso || !endIso) return;
    const focusIso = activeIso || state.weekData?.days?.[state.mobileDayIdx]?.date || shiftIsoDate(startIso, 3);
    const wNum = isoWeekNumber(focusIso);
    const wStr = String(wNum).padStart(2, "0");
    const [sy = "", sm = "", sd = ""] = String(startIso).slice(0, 10).split("-");
    const [ey = "", em = "", ed = ""] = String(endIso).slice(0, 10).split("-");
    const sy2 = sy.slice(2);
    const ey2 = ey.slice(2);
    el.title = `${tr("weekNumShort")}${wNum} · ${startIso} — ${endIso}`;
    if (!el.dataset.clockKey) {
      const digit = '<span class="lcd-wheel"></span>';
      const dateWheels =
        digit.repeat(2) + "." + digit.repeat(2) +
        '<span class="lcd-yr">.' + digit.repeat(2) + "</span>";
      el.innerHTML =
        '<span class="lcd-week"><span class="lcd-dot"></span><span class="lcd-prefix">S</span>' +
        '<span class="lcd-digits">' + digit.repeat(2) + "</span></span>" +
        '<span class="lcd-sep"></span>' +
        '<span class="lcd-date">' + dateWheels + '<span class="lcd-dash">—</span>' + dateWheels + "</span>";
    }
    rollClock(el, `${startIso}_${endIso}_${focusIso}`, [
      ...wStr,
      ...sd, ...sm, ...sy2,
      ...ed, ...em, ...ey2,
    ]);
  }
  // Every slot keeps its position. A fast click replaces only its outgoing face.
  function rollClock(el, key, values) {
    const previous = el.dataset.clockKey;
    el.dataset.clockKey = key;
    el.setAttribute("aria-label", el.title);
    const dir = key > previous ? 1 : -1;
    const animate = Boolean(previous && previous !== key && el.offsetWidth);
    el.querySelectorAll(".lcd-wheel").forEach((slot, i) => {
      const value = values[i];
      if (slot.dataset.value === value) return;
      slot.dataset.value = value;
      slot.querySelectorAll('[aria-hidden="true"]').forEach((stale) => stale.remove());
      const old = slot.lastElementChild;
      const face = document.createElement("span");
      face.textContent = value;
      slot.replaceChildren(face);
      if (!old || !animate) return;

      const gen = String((Number(slot.dataset.rollGen) || 0) + 1);
      slot.dataset.rollGen = gen;
      old.setAttribute("aria-hidden", "true");
      old.style.transition = "none";
      old.style.willChange = "transform, opacity";
      old.style.transform = "translate3d(0, 0, 0) rotateX(0deg)";
      old.style.opacity = "1";
      face.style.transition = "none";
      face.style.willChange = "transform, opacity";
      face.style.transform = `translate3d(0, ${dir * 100}%, 0) rotateX(${dir * -55}deg)`;
      face.style.opacity = "0.18";
      slot.prepend(old);
      void slot.offsetHeight;

      requestAnimationFrame(() => {
        if (slot.dataset.rollGen !== gen) {
          old.remove();
          return;
        }
        const trVal = "transform 300ms cubic-bezier(.22,.85,.32,1), opacity 300ms cubic-bezier(.22,.85,.32,1)";
        old.style.transition = trVal;
        face.style.transition = trVal;
        old.style.transform = `translate3d(0, ${-dir * 100}%, 0) rotateX(${dir * 55}deg)`;
        old.style.opacity = "0.18";
        face.style.transform = "translate3d(0, 0, 0) rotateX(0deg)";
        face.style.opacity = "1";
        let done = false;
        let timer = null;
        const finishRoll = () => {
          if (done) return;
          done = true;
          if (timer) clearTimeout(timer);
          face.removeEventListener("transitionend", onEnd);
          old.remove();
          if (slot.dataset.rollGen === gen && face.parentNode === slot) {
            face.style.transition = "";
            face.style.transform = "";
            face.style.opacity = "";
            face.style.willChange = "";
          }
        };
        const onEnd = (e) => {
          if (e.target === face && e.propertyName === "transform") finishRoll();
        };
        face.addEventListener("transitionend", onEnd);
        timer = setTimeout(finishRoll, 380);
      });
    });
  }

  function renderTodayDisplay(el, isoDate) {
    if (!el || !isoDate) return;
    const [yy, mm, dd] = isoDate.slice(0, 10).split("-");
    const dow = (new Date(+yy, +mm - 1, +dd).getDay() + 6) % 7;
    const wkNum = isoWeekNumber(isoDate);
    const wk = String(wkNum).padStart(2, "0");
    const dayTxt = tr("days")[dow] || "";
    el.title = dayTxt + ", " + isoDate + " · " + tr("weekNumShort") + wkNum;
    if (!el.dataset.clockKey) {
      const digit = '<span class="lcd-wheel"></span>';
      el.innerHTML = '<span class="lcd-week"><span class="lcd-dot"></span><span class="lcd-prefix">S</span>' +
        '<span class="lcd-digits">' + digit.repeat(2) + '</span></span><span class="lcd-sep"></span>' +
        '<span class="lcd-date"><span class="lcd-wheel lcd-weekday"></span>' +
        digit.repeat(2) + '.' + digit.repeat(2) + '.' + digit.repeat(4) + '</span>';
    }
    rollClock(el, isoDate, [...wk, dayTxt, ...dd, ...mm, ...yy]);
  }

  function renderMonthDisplay(el, monthName, year) {
    if (!el) return;
    el.title = monthName + " " + year;
    if (!el.dataset.clockKey) {
      el.innerHTML = '<span class="lcd-date lcd-month-name lcd-wheel"></span><span class="lcd-sep"></span>' +
        '<span class="lcd-week lcd-year-chip"><span class="lcd-digits">' +
        '<span class="lcd-wheel"></span>'.repeat(4) + '</span></span>';
    }
    rollClock(el, year + "-" + String(state.monthNum).padStart(2, "0"), [monthName, ...String(year)]);
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2900);
  }

  async function api(path, opts = {}) {
    if (!localApiBridge || typeof localApiBridge.request !== "function") {
      throw new Error("Local database bridge is unavailable.");
    }
    return await localApiBridge.request(path, opts);
  }

  function getThemePack(t = state.theme) {
    return THEME_PACKS[t] || THEME_PACKS.dark;
  }
  function getThemePalette(t = state.theme) {
    return { ...getThemePack(t).palette };
  }
  function themeIcon(name) {
    const p = getThemePack();
    return p.icons[name] || THEME_PACKS.dark.icons[name] || "";
  }
  function themeGlyph(name) {
    const p = getThemePack();
    return p.glyphs[name] || THEME_PACKS.dark.glyphs[name] || "";
  }
  function themeMark(name) {
    const p = getThemePack();
    return (p.marks && p.marks[name]) || THEME_PACKS.dark.marks[name] || "";
  }

  function applyTheme(t, liveRefresh = false) {
    const next = t === "light" || t === "uge" || t === "medieval" ? t : "dark";
    state.theme = next;
    state.palette = getThemePalette(next);
    if (next === "dark" || next === "light") {
      state.lastBaseTheme = next;
      try { localStorage.setItem("sp_base_theme", next); } catch {}
    }
    try { localStorage.setItem("sp_theme", next); } catch {}
    document.documentElement.setAttribute("data-theme", next);
    const pack = getThemePack(next);
    document.querySelectorAll(".theme-btn[data-theme-pick]").forEach((btn) => {
      const isAct = btn.dataset.themePick === next;
      btn.classList.toggle("is-active", isAct);
      btn.setAttribute("aria-pressed", String(isAct));
    });
    const subEl = document.getElementById("brand-sub");
    if (subEl) subEl.textContent = pack.subtitle;
    const aiPillEl = document.getElementById("ai-pill");
    if (aiPillEl && typeof getActivePetId === "function") aiPillEl.dataset.pet = getActivePetId();
    if (typeof syncChatPersonaUI === "function") syncChatPersonaUI();
    const chatMicEl = document.getElementById("btn-chat-mic");
    const isRec = Boolean(chatMicEl && chatMicEl.classList.contains("is-recording"));
    document.querySelectorAll("[data-theme-icon]").forEach((slot) => {
      const key = slot.dataset.themeIcon;
      if (!key) return;
      slot.innerHTML = (key === "mic" && isRec) ? themeIcon("stop") : themeIcon(key);
    });
    document.querySelectorAll("[data-theme-glyph]").forEach((el) => {
      const key = el.dataset.themeGlyph;
      if (!key) return;
      el.innerHTML = themeGlyph(key);
    });
    if (platform && typeof platform.syncThemeColor === "function") {
      platform.syncThemeColor(pack.themeColor);
    }
    if (liveRefresh) {
      if (state.aiStatus) updateAiPill(state.aiStatus);
      if (state.todayData && state.todayData.semesters) renderSemesterBar(state.todayData.semesters);
      if (state.weekData) renderWeekFromData(state.weekData, true);
      if (state.tab === "today") loadToday().catch(() => {});
      if (state.tab === "semesters") loadMonthAndSemesters(false).catch(() => {});
      if (state.tab === "chat") {
        renderChatThread();
        renderChatAttachmentPreview();
      }
    }
  }

  function applyLang(l) {
    state.lang = LANG_ORDER.includes(l) ? l : "ru";
    try { localStorage.setItem("sp_lang", state.lang); } catch {}
    document.documentElement.lang = state.lang;
    document.getElementById("btn-lang").textContent = tr("langLabel");
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = tr(key);
      if (typeof val === "string") el.textContent = val;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      const val = tr(key);
      if (typeof val === "string") el.setAttribute("placeholder", val);
    });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const key = el.getAttribute("data-i18n-title");
      const val = tr(key);
      if (typeof val === "string") el.setAttribute("title", val);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      const val = tr(key);
      if (typeof val === "string") el.setAttribute("aria-label", val);
    });
    document.querySelectorAll("[data-chat-q-key]").forEach((el) => {
      const key = el.getAttribute("data-chat-q-key");
      const val = tr(key);
      if (typeof val === "string") el.setAttribute("data-chat-q", val);
    });
    document.querySelectorAll(".pet-opt[data-pet-pick] .pet-opt-name").forEach((el) => {
      const btn = el.closest("[data-pet-pick]");
      const id = btn && btn.dataset.petPick;
      if (!id) return;
      if (id === "auto") el.textContent = tr("petAutoTheme");
      else if (PET_META[id]) el.textContent = getPetMeta(id).name;
    });
    const scTitleEl = document.getElementById("scenes-title");
    if (scTitleEl) {
      const cnt = (document.getElementById("open-scenes-count") && document.getElementById("open-scenes-count").textContent) || "18";
      scTitleEl.textContent = `${tr("petScenesBtn")} · ${cnt}`;
    }
    const profileTestBtn = document.getElementById("profile-test");
    if (profileTestBtn) profileTestBtn.textContent = tr("profileTestBtn");
    if (state.settings && typeof syncSettingsControls === "function") {
      syncSettingsControls(document.getElementById("settings-form"), state.settings);
    }
    if (state.aiStatus && typeof updateAiPill === "function") updateAiPill(state.aiStatus);
    if (typeof syncPetPickerUI === "function") syncPetPickerUI();
    if (typeof window.__spRefreshScenesGallery === "function") window.__spRefreshScenesGallery();
    if (typeof renderChatAttachmentPreview === "function") renderChatAttachmentPreview();
    if (state.tab === "tasks" && typeof loadTasksAndMaterials === "function") loadTasksAndMaterials().catch(() => {});
    if (state.tab === "chat" && typeof renderChatThread === "function") renderChatThread();
    requestAnimationFrame(() => syncNavTabIndicator(false));
    if (typeof syncChatPersonaUI === "function") syncChatPersonaUI();
  }

  function syncFilterButtons() {
    try { localStorage.setItem("sp_filters", JSON.stringify(state.filters)); } catch {}
    document.querySelectorAll("[data-cal-filter]").forEach((btn) => {
      const k = btn.getAttribute("data-cal-filter");
      btn.classList.toggle("active", Boolean(state.filters[k]));
    });
  }

  function passesFilters(ev) {
    const t = ev.event_type;
    if (state.filters.hideCommutes && (t === "commute_to" || t === "commute_home")) return false;
    if (state.filters.hideGhosts && ev.status !== "active") return false;
    if (state.filters.hideHomework && ["self_study", "review", "homework", "extra_course"].includes(t)) return false;
    if (state.filters.hideUni && ["CM", "TD", "TP", "exam", "control"].includes(t)) return false;
    return true;
  }

  function clearModalMedia() {
    const body = document.getElementById("modal-body");
    if (body) {
      body.querySelectorAll("iframe, object, embed").forEach((el) => {
        try {
          if (el.tagName === "IFRAME") el.src = "about:blank";
          else if (el.tagName === "OBJECT") el.data = "";
        } catch {}
        el.remove();
      });
      body.innerHTML = "";
    }
    if (state.activePdfBlobUrl) {
      const oldUrl = state.activePdfBlobUrl;
      state.activePdfBlobUrl = null;
      setTimeout(() => { try { URL.revokeObjectURL(oldUrl); } catch {} }, 150);
    }
  }
  function openModal(title, htmlContent, opts = {}) {
    clearModalMedia();
    const backdrop = document.getElementById("modal-backdrop");
    const box = document.getElementById("modal-box");
    if (backdrop) backdrop.classList.toggle("is-pdf-open", Boolean(opts.pdf));
    if (box) box.classList.toggle("modal-pdf", Boolean(opts.pdf));
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = htmlContent;
    if (backdrop) backdrop.classList.remove("hidden");
  }
  function closeModal() {
    const backdrop = document.getElementById("modal-backdrop");
    const box = document.getElementById("modal-box");
    clearModalMedia();
    if (backdrop) {
      backdrop.classList.remove("is-pdf-open");
      backdrop.classList.add("hidden");
    }
    if (box) box.classList.remove("modal-pdf");
  }

  function renderSemesterBar(semesters) {
    const wrap = document.getElementById("semester-tabs");
    wrap.innerHTML = "";
    (semesters || []).forEach((s) => {
      const btn = document.createElement("button");
      btn.className = `sem-tab${s.is_current ? " active" : ""}`;
      const grade = s.final_grade != null ? ` · ${s.final_grade}/20` : "";
      btn.textContent = `${s.status === "archived" ? `${themeMark("semArchive")} ` : ""}${s.code}${grade}`;
      btn.addEventListener("click", async () => {
        await api(`/api/semesters/${s.id}/activate`, { method: "POST" });
        await refreshAll();
      });
      wrap.appendChild(btn);
    });
  }

  const PET_META = {
    vader: { name: "Дарт Вейдер", label: "Вейдер" },
    chewie: { name: "Чубакка", label: "Чубакка" },
    eiffel_bot: { name: "Eiffel Bot", label: "Eiffel Bot" },
    eiffel: { name: "Гюстав Эйфель", label: "Эйфель" },
    mando: { name: "Мандалорец + Грогу", label: "Мандо" },
    boba: { name: "Боба Фетт", label: "Боба Фетт" },
    knight: { name: "Рыцарь", label: "Рыцарь" },
    plague: { name: "Чумной доктор", label: "Чумной" },
  };
  const PET_META_I18N = {
    uk: {
      vader: { name: "Дарт Вейдер", label: "Вейдер" },
      chewie: { name: "Чубакка", label: "Чубакка" },
      eiffel_bot: { name: "Eiffel Bot", label: "Eiffel Bot" },
      eiffel: { name: "Гюстав Ейфель", label: "Ейфель" },
      mando: { name: "Мандалорець + Грогу", label: "Мандо" },
      boba: { name: "Боба Фетт", label: "Боба Фетт" },
      knight: { name: "Лицар", label: "Лицар" },
      plague: { name: "Чумний лікар", label: "Чумний" },
    },
    fr: {
      vader: { name: "Dark Vador", label: "Vador" },
      chewie: { name: "Chewbacca", label: "Chewie" },
      eiffel_bot: { name: "Eiffel Bot", label: "Eiffel Bot" },
      eiffel: { name: "Gustave Eiffel", label: "Eiffel" },
      mando: { name: "Mandalorien + Grogu", label: "Mando" },
      boba: { name: "Boba Fett", label: "Boba Fett" },
      knight: { name: "Chevalier", label: "Chevalier" },
      plague: { name: "Médecin de Peste", label: "Peste" },
    },
    en: {
      vader: { name: "Darth Vader", label: "Vader" },
      chewie: { name: "Chewbacca", label: "Chewie" },
      eiffel_bot: { name: "Eiffel Bot", label: "Eiffel Bot" },
      eiffel: { name: "Gustave Eiffel", label: "Eiffel" },
      mando: { name: "Mandalorian + Grogu", label: "Mando" },
      boba: { name: "Boba Fett", label: "Boba Fett" },
      knight: { name: "Knight", label: "Knight" },
      plague: { name: "Plague Doctor", label: "Plague" },
    },
  };
  function getPetMeta(id) {
    const langPack = PET_META_I18N[state.lang];
    return (langPack && langPack[id]) || PET_META[id] || { name: String(id || ""), label: String(id || "") };
  }

  const THEME_PET_PAIRS = {
    dark: ["vader", "boba"],
    light: ["chewie", "mando"],
    uge: ["eiffel_bot", "eiffel"],
    medieval: ["knight", "plague"],
  };

  function getActivePetId() {
    if (state.petChoice && state.petChoice !== "auto" && PET_META[state.petChoice]) {
      return state.petChoice;
    }
    const theme = state.theme === "light" || state.theme === "uge" || state.theme === "medieval" ? state.theme : "dark";
    const pair = THEME_PET_PAIRS[theme] || THEME_PET_PAIRS.dark;
    const cur = state.autoPetByTheme && state.autoPetByTheme[theme];
    return pair.includes(cur) ? cur : pair[0];
  }

  const PET_SVG_CLASS = {
    vader: "pet-dark",
    chewie: "pet-light",
    eiffel_bot: "pet-uge",
    eiffel: "pet-eiffel",
    mando: "pet-mando",
    boba: "pet-boba",
    knight: "pet-dark",
    plague: "pet-dark",
  };

  const pixelMode = typeof PetStage !== "undefined" && typeof Portraits !== "undefined";
  function portrait(id){
    return typeof Portraits!=="undefined"?Portraits.make(id):cloneMascotSvg(id,"static"+id+"_");
  }
  function cloneMascotSvg(petId, idPrefix = "c_") {
    if(pixelMode) return PetStage.make(petId);
    const cls = PET_SVG_CLASS[petId];
    if (!cls) return null;
    const src = document.querySelector(`#pet-sprite-wrap .${cls}`);
    if (!src) return null;
    const clone = src.cloneNode(true);
    const idMap = {};
    clone.querySelectorAll("[id]").forEach((el) => {
      const oldId = el.getAttribute("id");
      if (!oldId) return;
      const newId = `${idPrefix}${oldId}`;
      idMap[oldId] = newId;
      el.setAttribute("id", newId);
    });
    const remapUrls = (el) => {
      Array.from(el.attributes || []).forEach((attr) => {
        if (attr.value && attr.value.indexOf("url(#") !== -1) {
          const nextVal = attr.value.replace(/url\(#([^)]+)\)/g, (m, id) => (idMap[id] ? `url(#${idMap[id]})` : m));
          if (nextVal !== attr.value) el.setAttribute(attr.name, nextVal);
        }
      });
    };
    remapUrls(clone);
    clone.querySelectorAll("*").forEach(remapUrls);
    clone.style.display = "block";
    return clone;
  }

  const CHAT_PERSONA_UI = {
    vader: {
      ru: {
        name: "Дарт Вейдер",
        sub: "Имперский канал · дисциплина и порядок",
        placeholder: "Доложи запрос или приказ по расписанию…",
        thinking: "Кхх-пшш… Анализирую сектор…",
        welcome: "Кхх-пшш… Империя на связи. Спрашивай о парах, задачах, экзаменах или оценках — либо прикажи перенести или добавить занятие.",
      },
      uk: {
        name: "Дарт Вейдер",
        sub: "Імперський канал · дисципліна і порядок",
        placeholder: "Доповідай запит або наказ щодо розкладу…",
        thinking: "Кхх-пшш… Аналізую сектор…",
        welcome: "Кхх-пшш… Імперія на зв'язку. Питай про пари, задачі, іспити чи оцінки — або накажи змінити розклад.",
      },
      fr: {
        name: "Dark Vador",
        sub: "Canal impérial · discipline et ordre",
        placeholder: "Présente ta requête ou un ordre d'emploi du temps…",
        thinking: "Khh-pshh… Analyse du secteur…",
        welcome: "Khh-pshh… L'Empire est à l'écoute. Interroge-moi sur tes cours, tâches, examens ou notes.",
      },
    },
    chewie: {
      ru: {
        name: "Чубакка",
        sub: "Второй пилот · тёплая поддержка и ясность",
        placeholder: "Ррр-арр! Спроси про пары, задачи или баллы…",
        thinking: "Ууу-ррр… Сверяю навигатор «Сокола»…",
        welcome: "Ррр-арр! Привет, напарник! Спрашивай про пары, задачи, экзамены и баллы — помогу всё разложить и перенести!",
      },
      uk: {
        name: "Чубакка",
        sub: "Другий пілот · тепла підтримка і ясність",
        placeholder: "Ррр-арр! Запитай про пари, задачі чи бали…",
        thinking: "Ууу-ррр… Звіряю навігатор «Сокола»…",
        welcome: "Ррр-арр! Привіт, напарнику! Питай про пари, задачі, іспити й бали — усе розкладемо!",
      },
      fr: {
        name: "Chewbacca",
        sub: "Copilote · soutien fidèle et clarté",
        placeholder: "Rrr-arr ! Demande tes cours, tâches ou notes…",
        thinking: "Ouu-rrr… Je vérifie le navicomputer du Faucon…",
        welcome: "Rrr-arr ! Salut, partenaire ! Pose-moi tes questions sur tes cours, tâches, examens et notes !",
      },
    },
    eiffel_bot: {
      ru: {
        name: "Eiffel Bot (UGE)",
        sub: "Академический дроид · L2 Physique-Chimie",
        placeholder: "Введите запрос по расписанию, задачам или баллам…",
        thinking: "Выполняю расчёт оптимального плана…",
        welcome: "Бонжур! Eiffel Bot на связи. Спросите о парах, аудиториях, дедлайнах, экзаменах или среднем балле — КПД гарантирован.",
      },
      uk: {
        name: "Eiffel Bot (UGE)",
        sub: "Академічний дроїд · L2 Physique-Chimie",
        placeholder: "Введіть запит щодо розкладу, задач чи балів…",
        thinking: "Виконую розрахунок оптимального плану…",
        welcome: "Бонжур! Eiffel Bot на зв'язку. Питайте про пари, аудиторії, дедлайни, іспити чи середній бал.",
      },
      fr: {
        name: "Eiffel Bot (UGE)",
        sub: "Droïde académique · L2 Physique-Chimie",
        placeholder: "Saisis ta requête (cours, tâches, notes)…",
        thinking: "Calcul du plan optimal en cours…",
        welcome: "Bonjour ! Eiffel Bot est prêt. Pose tes questions sur tes cours, salles, échéances, examens ou moyennes.",
      },
    },
    eiffel: {
      ru: {
        name: "Гюстав Эйфель",
        sub: "Мастер-инженер · точность и прочный фундамент",
        placeholder: "Обсудим чертёж расписания, коллега…",
        thinking: "Сверяю нагрузки и расчёты…",
        welcome: "Enchanté, мой друг! Расскажите, какие пары, задачи или экзамены нам предстоит выстроить на этой неделе.",
      },
      uk: {
        name: "Гюстав Ейфель",
        sub: "Майстер-інженер · точність і міцний фундамент",
        placeholder: "Обговорімо креслення розкладу, колего…",
        thinking: "Звіряю навантаження та розрахунки…",
        welcome: "Enchanté, мій друже! Підкажу щодо пар, задач, іспитів та середнього балу — збудуймо надійний план.",
      },
      fr: {
        name: "Gustave Eiffel",
        sub: "Maître ingénieur · précision et solidité",
        placeholder: "Examinons les plans de votre semaine, mon ami…",
        thinking: "Vérification des calculs de charge…",
        welcome: "Enchanté, mon ami ! Parlons de vos cours, tâches, examens ou notes pour bâtir un plan solide.",
      },
    },
    mando: {
      ru: {
        name: "Мандалорец + Грогу",
        sub: "Гильдия · кратко, честно, таков путь",
        placeholder: "Назови задачу, пару или время…",
        thinking: "Проверяю датчики шлема…",
        welcome: "На связи. (Грогу выглядывает из люльки.) Спроси о парах, задачах, экзаменах или баллах. Таков путь.",
      },
      uk: {
        name: "Мандалорець + Грогу",
        sub: "Гільдія · стисло, чесно, такий шлях",
        placeholder: "Назви задачу, пару або час…",
        thinking: "Перевіряю сенсори шолома…",
        welcome: "На зв'язку. (Грогу визирає з люльки.) Питай про пари, задачі, іспити чи бали. Такий шлях.",
      },
      fr: {
        name: "Le Mandalorien + Grogu",
        sub: "Guilde · bref, fiable, telle est la voie",
        placeholder: "Indique une tâche, un cours ou un horaire…",
        thinking: "Vérification des capteurs du casque…",
        welcome: "À l'écoute. (Grogu observe depuis son berceau.) Pose une question sur tes cours, tâches ou notes. Telle est la voie.",
      },
    },
    boba: {
      ru: {
        name: "Боба Фетт",
        sub: "Тактический канал · цели и контракты",
        placeholder: "Укажи цель: пары, дедлайн или правка…",
        thinking: "Захват цели… сверяю данные…",
        welcome: "Слушаю. Назови цель — расписание, задачи, экзамены или средний балл. Сделаем чисто.",
      },
      uk: {
        name: "Боба Фетт",
        sub: "Тактичний канал · цілі та контракти",
        placeholder: "Вкажи ціль: пари, дедлайн або правка…",
        thinking: "Захоплення цілі… звіряю дані…",
        welcome: "Слухаю. Назви ціль — розклад, задачі, іспити чи середній бал. Зробимо чисто.",
      },
      fr: {
        name: "Boba Fett",
        sub: "Canal tactique · cibles et contrats",
        placeholder: "Précise la cible : cours, échéance ou modification…",
        thinking: "Verrouillage de la cible… analyse…",
        welcome: "J'écoute. Donne-moi la cible : emploi du temps, tâches, examens ou moyenne. Travail propre.",
      },
    },
    knight: {
      ru: {
        name: "Рыцарь",
        sub: "Странник в стали · спокойствие и выдержка",
        placeholder: "Говори, путник: пары, задачи или экзамены…",
        thinking: "Сверяю записи у привала…",
        welcome: "…Присядь на минуту. Спрашивай о парах, задачах, экзаменах или оценках — разберём спокойно.",
      },
      uk: {
        name: "Лицар",
        sub: "Мандрівник у сталі · спокій і витримка",
        placeholder: "Кажи, подорожній: пари, задачі чи іспити…",
        thinking: "Звіряю нотатки на привалі…",
        welcome: "…Присядь на мить. Питай про пари, задачі, іспити чи оцінки — розберемо спокійно.",
      },
      fr: {
        name: "Chevalier",
        sub: "Errant en acier · calme et endurance",
        placeholder: "Parle, voyageur : cours, tâches ou examens…",
        thinking: "Je vérifie le planning au bivouac…",
        welcome: "…Assieds-toi un instant. Interroge-moi sur tes cours, tâches, examens ou notes — on règle ça calmement.",
      },
    },
    plague: {
      ru: {
        name: "Чумной доктор",
        sub: "Лекарь тумана · трактаты и гниль",
        placeholder: "Изложи симптомы расписания…",
        thinking: "Листаю мрачные хроники и настои…",
        welcome: "Кхм… Надевай маску. Покажи мне свои пары, задачи, экзамены и баллы — пропишем горькое, но точное средство.",
      },
      uk: {
        name: "Чумний лікар",
        sub: "Знахар туману · трактати й зілля",
        placeholder: "Опиши симптоми розкладу…",
        thinking: "Гортаю похмурі хроніки…",
        welcome: "Кхм… Вдягай маску. Покажи свої пари, задачі, іспити й бали — знайдемо точний рецепт.",
      },
      fr: {
        name: "Médecin de Peste",
        sub: "Guérisseur de brume · grimoires et fioles",
        placeholder: "Expose les symptômes de ton planning…",
        thinking: "Consultation des sombres chroniques…",
        welcome: "Hmm… Mets ton masque. Montre-moi tes cours, tâches, examens et notes — nous trouverons le remède exact.",
      },
    },
  };

  function getChatPersonaSpec(petId = null) {
    const pid = (petId && CHAT_PERSONA_UI[petId]) ? petId : getActivePetId();
    const pack = CHAT_PERSONA_UI[pid] || CHAT_PERSONA_UI.vader;
    const lang = LANG_ORDER.includes(state.lang) ? state.lang : "ru";
    return pack[lang] || pack.ru;
  }

  let petPersonaSyncTimer = null;

  function syncPetPersonaToBackend(petId = null) {
    const pid = petId || getActivePetId();
    if (!pid || !PET_META[pid] || state.lastSyncedPetPersona === pid) return;
    clearTimeout(petPersonaSyncTimer);
    petPersonaSyncTimer = setTimeout(() => {
      if (state.lastSyncedPetPersona === pid) return;
      state.lastSyncedPetPersona = pid;
      api("/api/settings", { method: "PUT", json: { pet_persona: pid } }).catch(() => {
        if (state.lastSyncedPetPersona === pid) state.lastSyncedPetPersona = null;
      });
    }, 350);
  }

  const CHAT_AVATAR_LOOPS = {
    vader: ["is-vader-holo", "is-vader-meditate", "is-vader-cloak"],
    chewie: ["is-chewie-porg", "is-chewie-wrench", "is-chewie-roar"],
    eiffel_bot: ["is-uge-flask", "is-uge-formulas", "is-uge-coffee"],
    eiffel: ["is-eiffel-blueprint", "is-eiffel-hattip", "is-eiffel-watch"],
    mando: ["is-mando-grogu", "is-mando-darksaber", "is-idle-wave"],
    boba: ["is-boba-target", "is-boba-jetpack", "is-boba-brief"],
    knight: ["is-knight-aura", "is-knight-rest", "is-knight-slam"],
    plague: ["is-plague-censer", "is-plague-blight", "is-plague-alchemy"],
  };
  let chatAvatarCanvas = null;
  let chatAvatarPet = "";
  let chatAvatarRaf = 0;
  let chatAvatarNextPaint = 0;
  let chatAvatarPhaseStart = 0;
  let chatAvatarIdx = 0;
  let chatAvatarInAction = false;

  function tickChatAvatar(ms) {
    chatAvatarRaf = 0;
    const avatarEl = document.getElementById("chat-persona-avatar");
    const chatView = document.getElementById("view-chat");
    if (!chatAvatarCanvas || !avatarEl || !chatView || !chatView.classList.contains("active") || document.hidden) return;
    if (typeof Portraits === "undefined" || typeof PetMotion === "undefined") return;
    if (ms < chatAvatarNextPaint) {
      chatAvatarRaf = requestAnimationFrame(tickChatAvatar);
      return;
    }
    const now = ms / 1000;
    if (!chatAvatarPhaseStart) chatAvatarPhaseStart = now;
    const phaseDur = chatAvatarInAction ? 3.4 : 2.6;
    let phaseAge = now - chatAvatarPhaseStart;
    const loops = CHAT_AVATAR_LOOPS[chatAvatarPet] || CHAT_AVATAR_LOOPS.vader;
    if (phaseAge >= phaseDur) {
      chatAvatarPhaseStart = now;
      phaseAge = 0;
      if (chatAvatarInAction) {
        chatAvatarInAction = false;
        chatAvatarIdx = (chatAvatarIdx + 1) % loops.length;
      } else {
        chatAvatarInAction = true;
      }
    }
    const curAction = state.chatSending ? "" : (chatAvatarInAction ? (loops[chatAvatarIdx] || "") : "");
    const ctx = chatAvatarCanvas.getContext("2d");
    ctx.clearRect(0, 0, chatAvatarCanvas.width, chatAvatarCanvas.height);
    ctx.save();
    ctx.translate(22, 16);
    const p = PetMotion.pose(chatAvatarPet, {
      time: now,
      action: curAction,
      age: curAction ? phaseAge : 0,
      direction: 1,
      aspect: 0,
      waiting: Boolean(state.chatSending),
    });
    Portraits.paint(ctx, p);
    ctx.restore();
    chatAvatarNextPaint = ms + 42;
    chatAvatarRaf = requestAnimationFrame(tickChatAvatar);
  }

  function wakeChatAvatar() {
    if (!chatAvatarCanvas || chatAvatarRaf || document.hidden) return;
    chatAvatarNextPaint = 0;
    chatAvatarRaf = requestAnimationFrame(tickChatAvatar);
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) wakeChatAvatar();
  });

  function syncChatPersonaUI() {
    const petId = getActivePetId();
    const spec = getChatPersonaSpec(petId);
    const titleEl = document.getElementById("chat-title");
    if (titleEl) titleEl.textContent = spec.name;
    const subEl = document.getElementById("chat-persona-sub");
    if (subEl) subEl.textContent = spec.sub;
    const inputEl = document.getElementById("chat-input");
    if (inputEl) inputEl.setAttribute("placeholder", spec.placeholder);
    const avatarEl = document.getElementById("chat-persona-avatar");
    if (avatarEl && avatarEl.dataset.pet !== petId) {
      if (pixelMode && typeof Portraits !== "undefined" && typeof PetMotion !== "undefined") {
        const cv = document.createElement("canvas");
        cv.className = "chat-avatar-canvas";
        cv.width = 92;
        cv.height = 92;
        cv.setAttribute("aria-hidden", "true");
        avatarEl.innerHTML = "";
        avatarEl.appendChild(cv);
        chatAvatarCanvas = cv;
        chatAvatarPet = petId;
        chatAvatarIdx = 0;
        chatAvatarInAction = true;
        chatAvatarPhaseStart = 0;
      } else {
        const cloned = portrait(petId);
        if (cloned) {
          avatarEl.innerHTML = "";
          avatarEl.appendChild(cloned);
        }
        chatAvatarCanvas = null;
      }
      avatarEl.dataset.pet = petId;
    }
    wakeChatAvatar();
    if (!state.chatMessages.length && document.getElementById("chat-thread")) {
      renderChatThread();
    }
    syncPetPersonaToBackend(petId);
  }

  function syncPetPickerUI() {
    const lbl = document.getElementById("pet-picker-label");
    if (lbl) {
      lbl.textContent = state.petChoice === "auto"
        ? tr("petAuto")
        : ((PET_META[state.petChoice] && getPetMeta(state.petChoice).label) || tr("petAuto"));
    }
    document.querySelectorAll(".pet-opt[data-pet-pick]").forEach((opt) => {
      const sel = opt.dataset.petPick === state.petChoice;
      opt.classList.toggle("is-selected", sel);
      opt.setAttribute("aria-selected", String(sel));
    });
    syncChatPersonaUI();
  }

  function getAbsenceThreshold() {
    const raw = Number(state.settings && state.settings.absence_critical_threshold);
    return Number.isFinite(raw) && raw >= 1 ? Math.round(raw) : 2;
  }

  function computeAiPetState(aiStatus) {
    const st = aiStatus || {};
    const cap = Number(st.daily_request_cap || 0);
    const reqToday = Number(st.requests_today || 0);
    const budget = Number(st.monthly_budget_usd || 0);
    const rem = Number(st.remaining_usd != null ? st.remaining_usd : budget);
    const dailyOut = cap <= 0 || reqToday >= cap;
    const budgetOut = budget <= 0 || rem <= 0;
    const realAwake = Boolean(st.ai_enabled && st.has_api_key && !dailyOut && !budgetOut);
    const isLocalHost = location.hostname === "127.0.0.1" || location.hostname === "localhost";
    const isLocalDemo = isLocalHost && !realAwake;
    const isAwake = isLocalDemo ? state.petDemoAwake !== false : realAwake;
    let reason = "";
    if (!st.has_api_key) reason = tr("petReasonNoKey");
    else if (!st.ai_enabled) reason = tr("petReasonOff");
    else if (dailyOut) reason = tr("petReasonDaily")(reqToday, cap);
    else if (budgetOut) reason = tr("petReasonBudget");
    return { isAwake, realAwake, isLocalDemo, reason, reqToday, cap, rem };
  }

  function updateAiPill(aiStatus) {
    if (!aiStatus) return;
    state.aiStatus = aiStatus;
    const pill = document.getElementById("ai-pill");
    const dot = document.getElementById("ai-dot");
    const txt = document.getElementById("ai-pill-text");
    const info = computeAiPetState(aiStatus);
    const hasKey = Boolean(aiStatus.ai_enabled && aiStatus.has_api_key);
    const keyBanner = document.getElementById("chat-key-banner");
    if (keyBanner) keyBanner.classList.toggle("hidden", hasKey);
    const setPill = document.getElementById("settings-ai-status-pill");
    if (setPill) {
      if (aiStatus.needs_unlock) {
        setPill.textContent = tr("profileLockedPill")(aiStatus.provider_label || aiStatus.provider || "AI");
        setPill.className = "badge warn";
      } else if (hasKey) {
        setPill.textContent = `${aiStatus.provider_label || aiStatus.provider || "AI"} · ${aiStatus.model || ""}`.trim();
        setPill.className = `badge ${aiStatus.offline ? "warn" : "ok"}`;
      } else {
        setPill.textContent = tr("chatSettingsNoKeyPill");
        setPill.className = "badge warn";
      }
    }
    const setUnlockBtn = document.getElementById("btn-settings-ai-unlock");
    if (setUnlockBtn) setUnlockBtn.classList.toggle("hidden", !aiStatus.needs_unlock);
    if (pill && !pill.dataset.preview) {
      const petId = getActivePetId();
      pill.dataset.pet = petId;
      pill.classList.toggle("is-awake", info.isAwake);
      pill.classList.toggle("is-sleeping", !info.isAwake);
      const mascot = getPetMeta(petId).name || "Darth Vader";
      pill.title = info.isAwake
        ? `${mascot} · ${aiStatus.model || "AI"} (${info.realAwake ? `${info.reqToday}/${info.cap} · $${info.rem.toFixed(2)}` : tr("petAwakeHint")})`
        : `${mascot} ${tr("petAsleepWord")} · ${info.reason}${info.isLocalDemo ? ` ${tr("petWakeDemoHint")}` : ""}`;
    }
    syncPetPickerUI();
    if (dot) dot.className = `dot${info.isAwake ? " on" : ""}`;
    if (txt) {
      txt.textContent = hasKey
        ? `${(aiStatus.model || "AI").replace("gemini-", "")} · ${aiStatus.thinking_level || "LOW"}`
        : tr("chatAiOffPill");
    }
    if (typeof window.__spSyncPetRoam === "function") window.__spSyncPetRoam(info.isAwake);
  }

  function eventColor(ev, pal) {
    if (ev.status !== "active") return pal.cancelled || "#646d7a";
    if (ev.source_layer === "auto_sunday_prog") return pal.extra_course || "#c9a25e";
    if (ev.event_type === "commute_to" || ev.event_type === "commute_home") return pal.commute || "#7d8a9c";
    if (ev.event_type === "exam" || ev.event_type === "control") return pal.exam || "#c23648";
    if (ev.event_type === "homework") return pal.homework || "#c67d3b";
    if (ev.event_type === "review") return pal.review || "#4a9b7f";
    if (ev.event_type === "extra_course") return pal.extra_course || "#c9a25e";
    if (ev.event_type === "TP") return pal.tp || "#3a9aa8";
    if (ev.event_type === "CM" || ev.event_type === "TD") return pal.university || "#5c8bb8";
    return pal.self_study || "#8a7aa8";
  }

  // =========================================================================
  // EDGE-SCROLLING ENGINE (Single-fill edge bar + 60fps continuous conveyor)
  // =========================================================================
  let edgeScrollTimer = null;
  let edgeScrollInFlight = false;
  let activeEdgeZone = null;
  let activeEdgeKind = "";
  let snapCommitTimer = null;

  const conveyor = {
    active: false,
    snapping: false,
    dir: 0,
    rafId: null,
    lastTs: 0,
    offsetPx: 0,
    stepPx: 0,
    colW: 0,
    isMobile: false,
    days: [],
    palette: null,
    baseMeta: null,
    prefetchPromise: null,
    extending: false,
    lastLabelKey: "",
  };

  function setDragEdgeMode(wrapId, active) {
    const el = document.getElementById(wrapId);
    if (el) el.classList.toggle("is-dragging", active);
  }

  function clearEdgeClasses(zoneEl) {
    if (!zoneEl) return;
    zoneEl.classList.remove("edge-active", "edge-scrolling");
  }

  function restartEdgeAnimation(zoneEl) {
    if (!zoneEl) return;
    clearEdgeClasses(zoneEl);
    void zoneEl.offsetWidth;
    zoneEl.classList.add("edge-active");
  }

  function teardownConveyorStyles() {
    cleanupWeekSlide(false);
    const grid = document.getElementById("week-grid");
    if (grid) {
      grid.classList.remove("is-conveyor");
      grid.style.transition = "";
      grid.style.transform = "";
      grid.style.removeProperty("--conv-col-w");
    }
    conveyor.active = false;
    conveyor.snapping = false;
    conveyor.dir = 0;
    if (conveyor.rafId) {
      cancelAnimationFrame(conveyor.rafId);
      conveyor.rafId = null;
    }
    clearTimeout(snapCommitTimer);
    snapCommitTimer = null;
  }

  function buildDaySliceData(sliceDays) {
    const evs = [];
    sliceDays.forEach((dd) => { (dd.events || []).forEach((e) => evs.push(e)); });
    return {
      monday: sliceDays[0].date,
      sunday: sliceDays[sliceDays.length - 1].date,
      rolling: true,
      semester: (conveyor.baseMeta && conveyor.baseMeta.semester) || (state.weekData && state.weekData.semester),
      has_demo_data: Boolean(conveyor.baseMeta && conveyor.baseMeta.has_demo_data),
      sunday_programming: conveyor.baseMeta && conveyor.baseMeta.sunday_programming,
      days: sliceDays,
      events: evs,
      palette: conveyor.palette || state.palette,
    };
  }

  function finalizeConveyorSnap(snappedIdx) {
    clearTimeout(snapCommitTimer);
    snapCommitTimer = null;
    if (!conveyor.days.length) {
      teardownConveyorStyles();
      return;
    }
    let sliceStart = snappedIdx;
    let slice;
    if (conveyor.isMobile) {
      const targetIdx = Math.max(0, Math.min(conveyor.days.length - 1, snappedIdx));
      const targetDay = conveyor.days[targetIdx];
      // Keep a 7-day strip containing targetDay
      const monOffset = targetDay.weekday;
      sliceStart = Math.max(0, Math.min(conveyor.days.length - 7, targetIdx - monOffset));
      slice = conveyor.days.slice(sliceStart, sliceStart + 7);
      state.mobileDayIdx = Math.max(0, Math.min(slice.length - 1, slice.findIndex((x) => x.date === targetDay.date)));
    } else {
      sliceStart = Math.max(0, Math.min(conveyor.days.length - 7, snappedIdx));
      slice = conveyor.days.slice(sliceStart, sliceStart + 7);
    }
    const grid = document.getElementById("week-grid");
    cleanupWeekSlide(false);
    weekSlide.pendingBase = null;
    parkActiveDragNode(grid);
    teardownConveyorStyles();
    if (slice && slice.length) {
      const nextData = buildDaySliceData(slice);
      state.weekStart = nextData.monday;
      state.weekRef = nextData.monday;
      renderWeekFromData(nextData, true);
    }
  }

  function getConveyorColEls() {
    const grid = document.getElementById("week-grid");
    return grid ? Array.from(grid.querySelectorAll(".day-col")) : [];
  }

  function findNearestConveyorIdx(offsetPx) {
    const cols = getConveyorColEls();
    if (!cols.length) return 0;
    const maxIdx = conveyor.isMobile ? cols.length - 1 : Math.max(0, cols.length - 7);
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i <= maxIdx; i++) {
      const dist = Math.abs(cols[i].offsetLeft - offsetPx);
      if (dist < bestDist) { bestDist = dist; best = i; }
    }
    return best;
  }

  function snapConveyorToNearestDay(immediate = false) {
    if (!conveyor.active && !conveyor.snapping) return;
    if (conveyor.rafId) {
      cancelAnimationFrame(conveyor.rafId);
      conveyor.rafId = null;
    }
    conveyor.active = false;
    conveyor.dir = 0;
    const cols = getConveyorColEls();
    const snappedIdx = findNearestConveyorIdx(conveyor.offsetPx);
    if (immediate || !cols.length) {
      finalizeConveyorSnap(snappedIdx);
      return;
    }
    const grid = document.getElementById("week-grid");
    if (!grid) {
      finalizeConveyorSnap(snappedIdx);
      return;
    }
    conveyor.snapping = true;
    conveyor.offsetPx = cols[snappedIdx].offsetLeft;
    grid.style.transition = "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)";
    grid.style.transform = `translate3d(${-conveyor.offsetPx}px, 0, 0)`;
    clearTimeout(snapCommitTimer);
    snapCommitTimer = setTimeout(() => finalizeConveyorSnap(snappedIdx), 230);
  }

  function cancelEdgeScroll(immediate = false) {
    clearTimeout(edgeScrollTimer);
    edgeScrollTimer = null;
    if (activeEdgeZone) {
      clearEdgeClasses(activeEdgeZone);
      activeEdgeZone = null;
      activeEdgeKind = "";
    }
    if (conveyor.active || conveyor.snapping) {
      snapConveyorToNearestDay(immediate);
    }
  }

  function prefetchWeekConveyor() {
    if (conveyor.prefetchPromise) return conveyor.prefetchPromise;
    const anchor = state.weekStart || (state.weekData && state.weekData.monday) || state.weekRef;
    const loadFrom = shiftIsoDate(anchor, -14);
    conveyor.prefetchPromise = api(`/api/week?start_date=${loadFrom}&days=35`)
      .then((res) => {
        conveyor.days = res.days || [];
        conveyor.palette = res.palette || state.palette;
        conveyor.baseMeta = {
          semester: res.semester,
          has_demo_data: res.has_demo_data,
          sunday_programming: res.sunday_programming,
        };
        return res;
      })
      .catch(() => null);
    return conveyor.prefetchPromise;
  }

  function buildWeekBoundaryDivider(leftDay, rightDay, dir = 1) {
    const el = document.createElement("div");
    el.className = "week-boundary-divider";
    el.dataset.boundaryKey = `${leftDay.date}_${rightDay.date}`;
    const targetDay = dir < 0 ? leftDay : rightDay;
    const wkNum = isoWeekNumber(targetDay.date);
    const arrow = dir < 0 ? "←" : "→";
    el.innerHTML = `<span class="wbd-arrow">${arrow}</span><span class="wbd-label">${esc(tr("weekNumShort"))}${wkNum}</span>`;
    return el;
  }

  function updateConveyorDividerArrows(dir) {
    const grid = document.getElementById("week-grid");
    if (!grid) return;
    grid.querySelectorAll(".week-boundary-divider").forEach((div) => {
      const leftWk = Number(div.dataset.leftWk || 0);
      const rightWk = Number(div.dataset.rightWk || 0);
      const arr = div.querySelector(".wbd-arrow");
      const lbl = div.querySelector(".wbd-label");
      if (arr) arr.textContent = dir < 0 ? "←" : "→";
      if (lbl) lbl.textContent = `${tr("weekNumShort")}${dir < 0 ? leftWk : rightWk}`;
    });
  }

  async function extendConveyorIfNeeded() {
    if (conveyor.extending || !conveyor.active || !conveyor.days.length) return;
    const curIdx = conveyor.offsetPx / Math.max(1, conveyor.stepPx);
    const maxStart = conveyor.isMobile ? conveyor.days.length - 1 : conveyor.days.length - 7;
    if (conveyor.dir < 0 && curIdx < 6) {
      conveyor.extending = true;
      try {
        const extraStart = shiftIsoDate(conveyor.days[0].date, -14);
        const res = await api(`/api/week?start_date=${extraStart}&days=14`);
        if (conveyor.active && res.days && res.days.length) {
          const grid = document.getElementById("week-grid");
          const oldAnchorLeft = grid.querySelector(".day-col") ? grid.querySelector(".day-col").offsetLeft : 0;
          const oldFirstEl = grid.firstChild;
          const frag = document.createDocumentFragment();
          res.days.forEach((dd, i) => {
            const prevD = i > 0 ? res.days[i - 1] : null;
            if (prevD && prevD.weekday === 6 && dd.weekday === 0) {
              const div = buildWeekBoundaryDivider(prevD, dd, conveyor.dir);
              div.dataset.leftWk = String(isoWeekNumber(prevD.date));
              div.dataset.rightWk = String(isoWeekNumber(dd.date));
              frag.appendChild(div);
            }
            frag.appendChild(buildDayColumnElement(dd, false));
          });
          if (res.days[res.days.length - 1].weekday === 6 && conveyor.days[0].weekday === 0) {
            const div = buildWeekBoundaryDivider(res.days[res.days.length - 1], conveyor.days[0], conveyor.dir);
            div.dataset.leftWk = String(isoWeekNumber(res.days[res.days.length - 1].date));
            div.dataset.rightWk = String(isoWeekNumber(conveyor.days[0].date));
            frag.appendChild(div);
          }
          grid.insertBefore(frag, oldFirstEl);
          conveyor.days = res.days.concat(conveyor.days);
          const newFirstOrigEl = grid.querySelectorAll(".day-col")[res.days.length];
          const deltaPx = newFirstOrigEl ? (newFirstOrigEl.offsetLeft - oldAnchorLeft) : (res.days.length * conveyor.stepPx);
          conveyor.offsetPx += deltaPx;
          grid.style.transition = "none";
          grid.style.transform = `translate3d(${-conveyor.offsetPx}px, 0, 0)`;
        }
      } catch {} finally { conveyor.extending = false; }
    } else if (conveyor.dir > 0 && curIdx > maxStart - 6) {
      conveyor.extending = true;
      try {
        const extraStart = shiftIsoDate(conveyor.days[conveyor.days.length - 1].date, 1);
        const res = await api(`/api/week?start_date=${extraStart}&days=14`);
        if (conveyor.active && res.days && res.days.length) {
          const grid = document.getElementById("week-grid");
          res.days.forEach((dd) => {
            const prevD = conveyor.days[conveyor.days.length - 1];
            if (prevD && prevD.weekday === 6 && dd.weekday === 0) {
              const div = buildWeekBoundaryDivider(prevD, dd, conveyor.dir);
              div.dataset.leftWk = String(isoWeekNumber(prevD.date));
              div.dataset.rightWk = String(isoWeekNumber(dd.date));
              grid.appendChild(div);
            }
            conveyor.days.push(dd);
            grid.appendChild(buildDayColumnElement(dd, false));
          });
        }
      } catch {} finally { conveyor.extending = false; }
    }
  }

  function stepConveyor(ts) {
    if (!conveyor.active) return;
    const dt = conveyor.lastTs ? Math.min(0.05, (ts - conveyor.lastTs) / 1000) : 0.016;
    conveyor.lastTs = ts;
    const speedDaysPerSec = conveyor.isMobile ? 0.92 : 1.15;
    conveyor.offsetPx += conveyor.dir * speedDaysPerSec * conveyor.stepPx * dt;
    const maxIdx = Math.max(0, conveyor.isMobile ? conveyor.days.length - 1 : conveyor.days.length - 7);
    const cols = getConveyorColEls();
    const maxOffset = cols.length ? cols[Math.min(maxIdx, cols.length - 1)].offsetLeft : Math.max(0, maxIdx * conveyor.stepPx);
    conveyor.offsetPx = Math.max(0, Math.min(maxOffset, conveyor.offsetPx));

    const grid = document.getElementById("week-grid");
    if (grid) {
      grid.style.transform = `translate3d(${-conveyor.offsetPx}px, 0, 0)`;
    }
    const visIdx = findNearestConveyorIdx(conveyor.offsetPx);
    const visDay = conveyor.days[visIdx];
    const lblKey = visDay ? visDay.date : "";
    if (lblKey && lblKey !== conveyor.lastLabelKey) {
      conveyor.lastLabelKey = lblKey;
      const lbl = document.getElementById("week-range-label");
      if (lbl) {
        const endDay = conveyor.days[Math.min(conveyor.days.length - 1, visIdx + 6)];
        const activeDay = conveyor.days[Math.min(conveyor.days.length - 1, visIdx + (conveyor.isMobile ? 0 : state.mobileDayIdx))];
        if (endDay) renderWeekRangeDisplay(lbl, visDay.date, endDay.date, activeDay?.date);
      }
      if (touchDragState && touchDragState.ghost && visDay) {
        touchDragState.ghost.textContent = `${conveyor.dir > 0 ? "→" : "←"} ${tr("days")[visDay.weekday]} ${visDay.date.slice(8)}.${visDay.date.slice(5, 7)}`;
      }
    }
    extendConveyorIfNeeded();
    conveyor.rafId = requestAnimationFrame(stepConveyor);
  }

  async function startWeekConveyor(dir, zoneEl, isHeldFn = null) {
    if (zoneEl && !state.draggingEvent) return;
    if (conveyor.snapping) {
      clearTimeout(snapCommitTimer);
      snapCommitTimer = null;
      conveyor.snapping = false;
    }
    state.lastWeekShiftDir = dir;
    if (!conveyor.days.length) {
      await prefetchWeekConveyor();
    }
    if (zoneEl && (!state.draggingEvent || activeEdgeZone !== zoneEl)) return;
    if (isHeldFn && !isHeldFn()) return;
    if (!conveyor.days.length) return;

    const wrap = document.getElementById("week-edge-wrap");
    const grid = document.getElementById("week-grid");
    if (!wrap || !grid) return;
    cleanupWeekSlide(false);
    weekSlide.pendingBase = null;

    const isMobile = window.innerWidth <= 900;
    const wrapW = wrap.getBoundingClientRect().width;
    const gap = 8;
    const colW = isMobile ? wrapW : Math.max(110, (wrapW - 6 * gap) / 7);
    const stepPx = colW + gap;

    const anchorDate = isMobile && state.weekData && state.weekData.days[state.mobileDayIdx]
      ? state.weekData.days[state.mobileDayIdx].date
      : (state.weekStart || (state.weekData && state.weekData.monday) || state.weekRef);
    const anchorIdx = Math.max(0, conveyor.days.findIndex((x) => x.date === anchorDate));

    conveyor.isMobile = isMobile;
    conveyor.colW = colW;
    conveyor.stepPx = stepPx;
    conveyor.offsetPx = anchorIdx * stepPx;
    conveyor.dir = dir;
    conveyor.lastTs = 0;
    conveyor.lastLabelKey = "";
    conveyor.active = true;

    parkActiveDragNode(grid);
    grid.innerHTML = "";
    grid.classList.remove("slide-next", "slide-prev", "has-boundary");
    grid.style.setProperty("--conv-col-w", `${colW}px`);
    grid.classList.add("is-conveyor");
    conveyor.days.forEach((dd, i) => {
      const prevD = i > 0 ? conveyor.days[i - 1] : null;
      if (prevD && prevD.weekday === 6 && dd.weekday === 0) {
        const div = buildWeekBoundaryDivider(prevD, dd, dir);
        div.dataset.leftWk = String(isoWeekNumber(prevD.date));
        div.dataset.rightWk = String(isoWeekNumber(dd.date));
        grid.appendChild(div);
      }
      grid.appendChild(buildDayColumnElement(dd, false));
    });
    const colsNow = getConveyorColEls();
    conveyor.offsetPx = colsNow[anchorIdx] ? colsNow[anchorIdx].offsetLeft : anchorIdx * stepPx;
    grid.style.transition = "none";
    grid.style.transform = `translate3d(${-conveyor.offsetPx}px, 0, 0)`;

    if (zoneEl) {
      zoneEl.classList.remove("edge-active");
      zoneEl.classList.add("edge-scrolling");
    }
    conveyor.rafId = requestAnimationFrame(stepConveyor);
  }

  async function triggerEdgeAction(edgeKind, opts = {}) {
    if (edgeKind === "prev-week" || edgeKind === "next-week") {
      const dir = edgeKind === "next-week" ? 1 : -1;
      state.weekSlideDir = dir > 0 ? "next" : "prev";
      state.lastWeekShiftDir = dir;
      state.monthPinned = false;
      if (opts.byDay && window.innerWidth <= 900 && state.weekData && Array.isArray(state.weekData.days)) {
        const nextIdx = state.mobileDayIdx + dir;
        if (nextIdx >= 0 && nextIdx <= 6) {
          ++weekRequest;
          weekSlide.pendingBase = null;
          state.weekSlideDir = null;
          selectWeekDay(nextIdx, dir);
          return;
        }
        state.mobileDayIdx = dir > 0 ? 6 : 0;
      }
      const baseStart = weekSlide.pendingBase || state.weekStart || (state.weekData && state.weekData.monday) || state.weekRef;
      const shifted = shiftIsoDate(baseStart, dir * (opts.byDay ? 1 : 7));
      const shiftedDow = new Date(shifted + "T00:00:00Z").getUTCDay();
      const useRolling = Boolean(opts.byDay || shiftedDow !== 1 || (state.weekData && state.weekData.rolling));
      weekSlide.pendingBase = shifted;
      state.weekStart = useRolling ? shifted : null;
      state.weekRef = shifted;
      conveyor.prefetchPromise = null;
      conveyor.days = [];
      await loadWeek();
    } else if (edgeKind === "prev-month") {
      state.monthPinned = true;
      state.monthSlideDir = "prev";
      state.monthNum -= 1;
      if (state.monthNum < 1) { state.monthNum = 12; state.monthYear -= 1; }
      await loadMonthAndSemesters();
      if (state.draggingEvent) {
        const mn = (tr("months") || [])[state.monthNum - 1] || state.monthNum;
        showToast(`← ${mn} ${state.monthYear}`);
      }
    } else if (edgeKind === "next-month") {
      state.monthPinned = true;
      state.monthSlideDir = "next";
      state.monthNum += 1;
      if (state.monthNum > 12) { state.monthNum = 1; state.monthYear += 1; }
      await loadMonthAndSemesters();
      if (state.draggingEvent) {
        const mn = (tr("months") || [])[state.monthNum - 1] || state.monthNum;
        showToast(`→ ${mn} ${state.monthYear}`);
      }
    }
  }

  function armEdgeScroll(zoneEl, edgeKind) {
    if (!zoneEl || edgeScrollInFlight) return;
    const isMonth = edgeKind.includes("month");
    const dir = edgeKind.startsWith("next") ? 1 : -1;
    if (!isMonth && conveyor.active && activeEdgeZone === zoneEl && conveyor.dir === dir) return;
    if (activeEdgeZone === zoneEl && activeEdgeKind === edgeKind && edgeScrollTimer) return;
    if (activeEdgeZone && activeEdgeZone !== zoneEl) cancelEdgeScroll(false);
    if (conveyor.snapping && !isMonth) {
      clearTimeout(snapCommitTimer);
      snapCommitTimer = null;
      conveyor.snapping = false;
      activeEdgeZone = zoneEl;
      activeEdgeKind = edgeKind;
      zoneEl.classList.add("edge-scrolling");
      conveyor.dir = dir;
      updateConveyorDividerArrows(dir);
      conveyor.lastTs = 0;
      conveyor.active = true;
      conveyor.rafId = requestAnimationFrame(stepConveyor);
      return;
    }

    activeEdgeZone = zoneEl;
    activeEdgeKind = edgeKind;
    restartEdgeAnimation(zoneEl);
    if (!isMonth) {
      conveyor.prefetchPromise = null;
      conveyor.days = [];
      prefetchWeekConveyor();
    }
    edgeScrollTimer = setTimeout(async () => {
      edgeScrollTimer = null;
      if (activeEdgeZone !== zoneEl || !state.draggingEvent) return;
      if (!isMonth) {
        await startWeekConveyor(dir, zoneEl);
        return;
      }
      // Month mode: single fill once, then steady lit glow advancing 1 month every 900ms
      zoneEl.classList.remove("edge-active");
      zoneEl.classList.add("edge-scrolling");
      const stepMonth = async () => {
        if (activeEdgeZone !== zoneEl || !state.draggingEvent) return;
        edgeScrollInFlight = true;
        try {
          await triggerEdgeAction(edgeKind, { byDay: false });
        } finally {
          edgeScrollInFlight = false;
        }
        if (activeEdgeZone === zoneEl && state.draggingEvent) {
          edgeScrollTimer = setTimeout(stepMonth, 900);
        }
      };
      stepMonth();
    }, 480);
  }

  function parkActiveDragNode(gridEl) {
    if (!state.draggingNode || !gridEl || !gridEl.contains(state.draggingNode)) return;
    let park = document.getElementById("drag-parking");
    if (!park) {
      park = document.createElement("div");
      park.id = "drag-parking";
      park.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;";
      document.body.appendChild(park);
    }
    park.appendChild(state.draggingNode);
  }

  function clearParkedDragNode() {
    const park = document.getElementById("drag-parking");
    if (park) park.innerHTML = "";
    state.draggingNode = null;
  }

  function detectEdgeZoneByX(wrapId, clientX, clientY) {
    const wrap = document.getElementById(wrapId);
    if (!wrap) return null;
    const rect = wrap.getBoundingClientRect();
    if (clientY < rect.top || clientY > rect.bottom) return null;
    const margin = window.innerWidth <= 900 ? 52 : 46;
    if (clientX <= rect.left + margin) return wrap.querySelector(".edge-prev");
    if (clientX >= rect.right - margin) return wrap.querySelector(".edge-next");
    return null;
  }

  function bindEdgeZones() {
    document.querySelectorAll(".edge-zone").forEach((zone) => {
      const kind = zone.dataset.edge;
      zone.addEventListener("dragover", (e) => {
        e.preventDefault();
        armEdgeScroll(zone, kind);
      });
      zone.addEventListener("dragleave", (e) => {
        if (!zone.contains(e.relatedTarget)) cancelEdgeScroll();
      });
      zone.addEventListener("drop", (e) => {
        e.preventDefault();
        cancelEdgeScroll(true);
        setDragEdgeMode("week-edge-wrap", false);
        setDragEdgeMode("month-edge-wrap", false);
        clearParkedDragNode();
        state.draggingEvent = null;
      });
    });
    ["week-edge-wrap", "month-edge-wrap"].forEach((wrapId) => {
      const wrap = document.getElementById(wrapId);
      if (!wrap) return;
      wrap.addEventListener("dragover", (e) => {
        if (!state.draggingEvent) return;
        const zone = detectEdgeZoneByX(wrapId, e.clientX, e.clientY);
        if (zone && zone.dataset.edge) {
          e.preventDefault();
          armEdgeScroll(zone, zone.dataset.edge);
        } else if (activeEdgeZone && wrap.contains(activeEdgeZone)) {
          cancelEdgeScroll();
        }
      });
    });
  }

  // =========================================================================
  // SMART VERTICAL TIME-SLOT CALCULATOR (with day-overload guard)
  // =========================================================================
  function isUniClass(ev) {
    return ev && ["CM", "TD", "TP", "exam", "control"].includes(ev.event_type);
  }

  function snapLunchIfUni(minVal, durMin, ev) {
    if (isUniClass(ev) && minVal >= 750 && minVal < 840 && minVal + durMin > 780) {
      return 840;
    }
    return minVal;
  }

  function findFirstFreeAfter(startCandidate, durMin, obstacles, ev) {
    let cand = snapLunchIfUni(startCandidate, durMin, ev);
    for (let guard = 0; guard < 24; guard++) {
      const hit = obstacles.find((o) => cand < o.end && cand + durMin > o.start);
      if (!hit) break;
      cand = snapLunchIfUni(hit.end + 15, durMin, ev);
    }
    if (cand + durMin > 23 * 60) {
      return { startMin: Math.max(8 * 60 + 30, 22 * 60 + 30 - durMin), overloaded: true };
    }
    return { startMin: cand, overloaded: false };
  }

  const UNI_SLOTS = [8 * 60 + 30, 10 * 60 + 45, 14 * 60, 16 * 60 + 15, 18 * 60 + 30, 20 * 60 + 30];

  function computeSmartDropSlot(dayEvents, dragEv, insertIndex, targetDate, extraOffsetY = 0, extraTopOffsetY = 0) {
    const curStart = toMin(hhmm(dragEv.start_at));
    const durMin = Math.max(15, toMin(hhmm(dragEv.end_at)) - curStart);
    const obstacles = (dayEvents || [])
      .filter((e) => e.id !== dragEv.id && e.status === "active" && !["commute_to", "commute_home"].includes(e.event_type))
      .map((e) => ({ id: e.id, start: toMin(hhmm(e.start_at)), end: toMin(hhmm(e.end_at)) }))
      .sort((a, b) => a.start - b.start);

    let startMin;
    let overloaded = false;
    const clampedCur = Math.max(8 * 60 + 30, Math.min(21 * 60 + 30, curStart));

    if (extraTopOffsetY > 8 && insertIndex <= 0) {
      // Dragging upward above the card (even if it is the ONLY event in the day!):
      // step cleanly backward across standard slots (e.g. 14:00 -> 10:45 -> 08:30)
      const earlierSlots = UNI_SLOTS.filter((s) => s < curStart - 1).reverse();
      const firstLimit = obstacles.length ? obstacles[0].start - 15 : 23 * 60;
      const fittingEarlier = earlierSlots.filter((s) => s + durMin <= firstLimit);
      if (fittingEarlier.length) {
        const stepIdx = Math.min(fittingEarlier.length - 1, Math.max(0, Math.floor((extraTopOffsetY - 8) / 34)));
        startMin = fittingEarlier[stepIdx];
      } else if (earlierSlots.length) {
        startMin = earlierSlots[earlierSlots.length - 1];
      } else {
        startMin = Math.max(8 * 60 + 30, clampedCur);
      }
    } else if (!obstacles.length) {
      if (extraOffsetY > 8) {
        const laterSlots = UNI_SLOTS.filter((s) => s >= curStart + 15 && s + durMin <= 22 * 60 + 45);
        if (laterSlots.length) {
          const stepIdx = Math.min(laterSlots.length - 1, Math.max(0, Math.floor((extraOffsetY - 8) / 34)));
          startMin = laterSlots[stepIdx];
        } else {
          startMin = clampedCur;
        }
      } else {
        startMin = clampedCur;
      }
    } else if (insertIndex === -1) {
      // Month drop mode: keep original time if completely free, else find nearest free slot
      const pref = Math.max(8 * 60 + 30, Math.min(22 * 60, curStart));
      const r = findFirstFreeAfter(pref, durMin, obstacles, dragEv);
      startMin = r.startMin;
      overloaded = r.overloaded;
    } else if (insertIndex <= 0) {
      const first = obstacles[0];
      if (first.start >= 10 * 60 + 45 && 8 * 60 + 30 + durMin <= first.start - 15) {
        startMin = 8 * 60 + 30;
      } else if (first.start - durMin - 15 >= 8 * 60 + 30) {
        startMin = first.start - durMin - 15;
      } else {
        const r = findFirstFreeAfter(first.end + 15, durMin, obstacles, dragEv);
        startMin = r.startMin;
        overloaded = r.overloaded;
      }
    } else {
      const prevIdx = Math.min(insertIndex - 1, obstacles.length - 1);
      const prev = obstacles[prevIdx];
      let baseCand = prev.end + 15;
      const r = findFirstFreeAfter(baseCand, durMin, obstacles, dragEv);
      startMin = r.startMin;
      overloaded = r.overloaded;

      // Dragging below the last card into open afternoon/evening space:
      // step cleanly across standard slots (e.g. 10:45 -> 14:00 -> 16:15 -> 18:30 -> 20:30)
      if (insertIndex >= obstacles.length && extraOffsetY > 18) {
        const minTarget = startMin + 15;
        const laterSlots = UNI_SLOTS.filter((s) => s >= minTarget && s + durMin <= 22 * 60 + 45);
        if (laterSlots.length) {
          const stepIdx = Math.min(laterSlots.length - 1, Math.max(0, Math.floor((extraOffsetY - 18) / 42)));
          const chosen = findFirstFreeAfter(laterSlots[stepIdx], durMin, obstacles, dragEv);
          startMin = chosen.startMin;
          overloaded = chosen.overloaded;
        }
      }
    }

    const startHHMM = fromMin(startMin);
    const endHHMM = fromMin(startMin + durMin);
    return {
      startHHMM,
      endHHMM,
      overloaded,
      startIso: `${targetDate}T${startHHMM}`,
      endIso: `${targetDate}T${endHHMM}`,
    };
  }

  function clearDropIndicators() {
    document.querySelectorAll(".drop-indicator").forEach((n) => n.remove());
    document.querySelectorAll(".day-col.drag-over").forEach((n) => n.classList.remove("drag-over"));
    document.querySelectorAll(".month-cell.drop-hover").forEach((n) => n.classList.remove("drop-hover"));
    document.querySelectorAll(".mobile-day-strip .drop-hover").forEach((n) => n.classList.remove("drop-hover"));
  }

  function getInsertTarget(col, clientY, draggingId) {
    const allCards = Array.from(col.querySelectorAll(".ev-card[data-slot-event='1']"));
    const selfCard = allCards.find((el) => Number(el.dataset.evId) === Number(draggingId)) || null;
    const cards = allCards.filter((el) => el !== selfCard);
    let insertIdx = cards.length;
    let beforeEl = null;
    for (let i = 0; i < cards.length; i++) {
      const rect = cards[i].getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) {
        insertIdx = i;
        beforeEl = cards[i];
        break;
      }
    }
    let extraOffsetY = 0;
    let extraTopOffsetY = 0;
    if (cards.length === 0 && selfCard) {
      const selfRect = selfCard.getBoundingClientRect();
      if (clientY < selfRect.top) {
        extraTopOffsetY = selfRect.top - clientY;
        beforeEl = selfCard;
      } else if (clientY > selfRect.bottom) {
        extraOffsetY = clientY - selfRect.bottom;
        beforeEl = null;
      }
    } else {
      if (insertIdx === 0 && selfCard) {
        const selfRect = selfCard.getBoundingClientRect();
        if (clientY < selfRect.top) {
          extraTopOffsetY = selfRect.top - clientY;
          beforeEl = selfCard;
        }
      }
      if (insertIdx === cards.length && cards.length > 0) {
        const lastRect = cards[cards.length - 1].getBoundingClientRect();
        extraOffsetY = Math.max(0, clientY - lastRect.bottom);
      }
    }
    return { insertIdx, beforeEl, extraOffsetY, extraTopOffsetY };
  }

  function showDropIndicator(col, beforeEl, slot) {
    let ind = col.querySelector(".drop-indicator");
    if (!ind) {
      ind = document.createElement("div");
      ind.className = "drop-indicator";
      ind.innerHTML = `<span></span>`;
    }
    ind.classList.toggle("overloaded", Boolean(slot.overloaded));
    ind.querySelector("span").textContent = slot.overloaded
      ? `! ${slot.startHHMM}–${slot.endHHMM}`
      : `→ ${slot.startHHMM}–${slot.endHHMM}`;
    if (beforeEl && beforeEl.parentNode === col) col.insertBefore(ind, beforeEl);
    else col.appendChild(ind);
  }

  async function executeSmartMove(orig, slot) {
    if (!orig || !slot) return;
    if (hhmm(orig.start_at) === slot.startHHMM && orig.start_at.slice(0, 10) === slot.startIso.slice(0, 10)) {
      return;
    }
    if (slot.overloaded) {
      showToast(tr("dayFullWarn"));
      openMoveModal(
        orig,
        slot.startIso.slice(0, 10),
        [{ title: tr("dayFullWarn"), start_at: slot.startIso, end_at: slot.endIso }],
        slot.startHHMM,
        slot.endHHMM
      );
      return;
    }
    try {
      const res = await api(`/api/events/${orig.id}/move`, {
        method: "POST",
        json: { new_start_at: slot.startIso, new_end_at: slot.endIso, force: false },
      });
      if (res.requires_confirmation) {
        openMoveModal(orig, slot.startIso.slice(0, 10), res.conflicts, slot.startHHMM, slot.endHHMM);
      } else {
        state.lastChangeGroupId = res.change_group_id;
        showToast(`${tr("movedToast")}: ${slot.startIso.slice(5, 10)} · ${slot.startHHMM}–${slot.endHHMM}`);
        await refreshAll();
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  // =========================================================================
  // SUBJECT DETAILS MODAL (with absence counter + upcoming classes + tasks)
  // =========================================================================
  const MAT_KIND_ORDER = ["EDT", "Modif", "Examen", "Partiel", "Annales", "TD", "TP", "CM", "Cours", "Fiche", "PDF"];
  function getFolderDisplayName(folder) {
    if (!folder) return "";
    if (folder.is_schedule_folder || folder.ue_code === "__SCHEDULE__") return tr("matScheduleFolder");
    if (folder.is_orphan || folder.subject_id == null) return tr("matGeneralFolder");
    return folder.subject_name;
  }
  function getMatKindLabel(kind) {
    const labels = (I18N[state.lang] && I18N[state.lang].matKindLabels) || I18N.ru.matKindLabels;
    return labels[kind] || kind || "PDF";
  }
  function inferMatKind(f) {
    const raw = String((f && f.kind) || "PDF").trim();
    const probe = `${(f && f.title) || ""} ${(f && f.filename) || ""}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if ((raw === "Examen" || raw === "PDF") && /\b(?:partiels?|ds|cc\d*|controle|colle)\b|парсел|парсьел|контрольн/.test(probe)) return "Partiel";
    if (raw === "PDF") {
      if (/\bannales?\b|аннал|анал/.test(probe)) return "Annales";
      if (/\bexamens?\b|\bexams?\b|экзамен|іспит/.test(probe)) return "Examen";
      if (/\btp(?:\s*\d+|\b)/.test(probe)) return "TP";
      if (/\btd(?:\s*\d+|\b)/.test(probe)) return "TD";
      if (/\bcm(?:\s*\d+|\b)/.test(probe)) return "CM";
      if (/\bfiche\b|конспект/.test(probe)) return "Fiche";
      if (/\bcours\b|лекц/.test(probe)) return "Cours";
    }
    return MAT_KIND_ORDER.includes(raw) ? raw : "PDF";
  }
  function sortMatFiles(arr) {
    return [...(arr || [])].sort((a, b) => {
      const ka = MAT_KIND_ORDER.indexOf(inferMatKind(a));
      const kb = MAT_KIND_ORDER.indexOf(inferMatKind(b));
      if (ka !== kb) return (ka < 0 ? 99 : ka) - (kb < 0 ? 99 : kb);
      return String(a.title || a.filename || "").localeCompare(String(b.title || b.filename || ""), undefined, { numeric: true, sensitivity: "base" });
    });
  }
  function renderGroupedMaterialFilesHtml(files, opts = {}) {
    const sorted = sortMatFiles(files);
    const groups = new Map();
    sorted.forEach((f) => {
      const k = inferMatKind(f);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(f);
    });
    const attrName = opts.dataAttr || "data-open-pdf";
    return MAT_KIND_ORDER.filter((k) => groups.has(k)).map((k) => {
      const items = groups.get(k);
      const cls = `kind-${k.toLowerCase()}`;
      const rowsHtml = items.map((f) => opts.compact
        ? `<div class="mat-file-row" ${attrName}="${f.id}">
            <div class="mat-file-main">
              <div class="mat-file-title">${esc(f.title)}</div>
              <div class="mat-file-meta"><span class="mat-kind-tag ${cls}">${esc(k)}</span><span>${esc(fmtBytes(f.file_size))}</span></div>
            </div>
          </div>`
        : `<div class="mat-file-row" ${attrName}="${f.id}">
            <div class="mat-file-main">
              <div class="mat-file-title">${esc(f.title)}</div>
              <div class="mat-file-meta">
                <span class="mat-kind-tag ${cls}">${esc(k)}</span>
                <span>${esc(fmtBytes(f.file_size))}</span>
              </div>
            </div>
            <div class="mat-file-actions">
              <button type="button" class="chip-btn" data-open-pdf-btn="${f.id}" title="${esc(tr("matOpenBtn"))}">${esc(tr("matOpenBtn"))}</button>
              <button type="button" class="chip-btn" data-del-pdf="${f.id}" title="${esc(tr("deleteEvBtn"))}">✕</button>
            </div>
          </div>`).join("");
      const fKey = opts.folderKey != null ? String(opts.folderKey) : "__modal__";
      const kKey = `${fKey}::${k}`;
      const isOpen = state.openMaterialKinds.has(kKey);
      return `<div class="mat-kind-group${isOpen ? " is-open" : ""}" data-kind-key="${esc(kKey)}">
        <div class="mat-kind-group-head" role="button" tabindex="0" aria-expanded="${isOpen ? "true" : "false"}" data-mat-kind-toggle="${esc(kKey)}">
          <span>${esc(getMatKindLabel(k))}</span>
          <span class="mat-kind-head-right">
            <span class="mat-kind-count">${items.length}</span>
            <span class="mat-kind-chevron" aria-hidden="true">▾</span>
          </span>
        </div>
        <div class="mat-kind-drawer">
          <div class="mat-kind-drawer-inner">
            <div class="mat-kind-drawer-body">
              ${rowsHtml}
            </div>
          </div>
        </div>
      </div>`;
    }).join("");
  }

  async function openSubjectDetailModal(subjectId, subjectNameFallback) {
    if (!subjectId) return;
    const [sRes, tRes, fRes, eRes] = await Promise.all([
      api("/api/subjects"),
      api(`/api/tasks?subject_id=${subjectId}`),
      api("/api/materials/folders"),
      api("/api/exams"),
    ]);
    const subj = (sRes.subjects || []).find((x) => Number(x.id) === Number(subjectId)) || {
      id: subjectId,
      name: subjectNameFallback || `#${subjectId}`,
      ue_code: "",
      absence_count: 0,
    };
    const folder = (fRes.folders || []).find((f) => Number(f.subject_id) === Number(subjectId));
    const files = folder ? (folder.files || []) : [];
    const renderBody = (absCnt) => {
      const absThr = getAbsenceThreshold();
      const dangerCls = absCnt >= absThr ? "danger" : (absCnt >= 1 ? "warn" : "");
      const tasks = tRes.tasks || [];
      const exams = (eRes.exams || []).filter((x) => Number(x.subject_id) === Number(subjectId));
      return `
        <div class="stack">
          <div class="absence-banner ${dangerCls}">
            <div>
              <b>${esc(tr("absencesCount")(absCnt))}</b>
              <div class="tiny muted">${esc(subj.ue_code || "")}</div>
            </div>
            <div class="btn-row">
              <button class="chip-btn" id="subj-abs-minus">−1</button>
              <button class="chip-btn" id="subj-abs-plus">+1</button>
              <button class="chip-btn" id="subj-abs-reset">${tr("resetBtn")}</button>
            </div>
          </div>
          ${exams.length ? `<div><b>${tr("exams")}</b>${exams.map((x) => `<div class="tiny muted">${themeMark("exam")} ${esc(x.title)} · ${esc(x.exam_at.replace("T", " "))}</div>`).join("")}</div>` : ""}
          <div>
            <b>${tr("tasks")} (${tasks.length})</b>
            ${tasks.length ? tasks.map((t) => `<div class="tiny muted">• ${esc(t.title)} — ${t.progress_pct}%</div>`).join("") : `<div class="tiny muted">${tr("noTasks")}</div>`}
          </div>
          <div>
            <b>${tr("materialsTitle")} (${files.length})</b>
            ${files.length ? `<div class="stack" style="margin-top:6px;gap:5px">${renderGroupedMaterialFilesHtml(files, { dataAttr: "data-subj-open-pdf", compact: true, folderKey: `modal_${subjectId}` })}</div>` : `<div class="tiny muted">${tr("noMaterials")}</div>`}
          </div>
        </div>
      `;
    };

    const bindAbsControls = () => {
      const act = async (payload) => {
        const res = await api(`/api/subjects/${subjectId}/absences`, { method: "POST", json: payload });
        openModal(`${tr("subjectCardTitle")}: ${subj.name}`, renderBody(res.absence_count));
        bindAbsControls();
        await refreshAll();
      };
      const m = document.getElementById("subj-abs-minus");
      const p = document.getElementById("subj-abs-plus");
      const r = document.getElementById("subj-abs-reset");
      if (m) m.addEventListener("click", () => act({ delta: -1 }));
      if (p) p.addEventListener("click", () => act({ delta: 1 }));
      if (r) r.addEventListener("click", () => act({ count: 0 }));
      document.querySelectorAll("[data-subj-open-pdf]").forEach((el) => {
        el.addEventListener("click", () => {
          const fid = Number(el.getAttribute("data-subj-open-pdf"));
          const fm = files.find((x) => Number(x.id) === fid);
          if (fm) openMaterialPdfViewer(fm);
        });
      });
      document.querySelectorAll("[data-mat-kind-toggle]").forEach((hd) => {
        const flip = (e) => {
          e.stopPropagation();
          const kKey = hd.getAttribute("data-mat-kind-toggle");
          const grp = hd.closest(".mat-kind-group");
          if (!grp || !kKey) return;
          const next = !grp.classList.contains("is-open");
          grp.classList.toggle("is-open", next);
          hd.setAttribute("aria-expanded", next ? "true" : "false");
          if (next) state.openMaterialKinds.add(kKey);
          else state.openMaterialKinds.delete(kKey);
        };
        hd.addEventListener("click", flip);
        hd.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(e); }
        });
      });
    };

    openModal(`${tr("subjectCardTitle")}: ${subj.name}`, renderBody(Number(subj.absence_count || 0)));
    bindAbsControls();
  }

  // =========================================================================
  // 1. TODAY (date switcher + overdue tasks + 3-way evening self-assessment)
  // =========================================================================
  function buildTaskSliderCard(t, onUpdated, dateBadgeText = "") {
    const pct = Number(t.progress_pct || (t.status === "done" ? 100 : 0));
    const unitStr = t.total_units ? `${t.completed_units}/${t.total_units}` : "";
    const card = document.createElement("div");
    card.className = `card glass task-slider-card${pct >= 100 ? " done" : ""}`;
    const subjHtml = t.subject_id
      ? `<button type="button" class="subject-link" data-open-subj="${t.subject_id}">${esc(t.subject_name || "")}</button> — `
      : (t.subject_name ? `${esc(t.subject_name)} — ` : "");
    card.innerHTML = `
      <div class="card-row" style="margin:0">
        <div>
          <div class="task-title">${subjHtml}${esc(t.title)}</div>
          <div class="task-meta">${esc(t.done_criterion || t.action_text || "")}</div>
        </div>
        <div class="btn-row">
          ${dateBadgeText ? `<span class="badge warn">${esc(dateBadgeText)}</span>` : ""}
          <span class="badge ${pct >= 100 ? "ok" : pct > 0 ? "warn" : ""}" data-badge>${pct}%</span>
        </div>
      </div>
      <div class="progress-controls">
        <input type="range" min="0" max="100" step="5" value="${pct}" class="progress-slider" data-slider />
        <input type="number" min="0" max="100" value="${pct}" class="input" data-pct aria-label="%" />
        <input type="text" value="${esc(unitStr)}" placeholder="${tr("manualPlaceholder")}" class="input ratio-in" data-ratio />
      </div>
      <div class="rem-row">
        <span>${tr("approxLeft")} <b data-rem-label>${fmtMin(t.remaining_min)}</b>${t.remaining_min_manual ? ` ${tr("manualShort")}` : ""}</span>
        <label style="display:flex;align-items:center;gap:5px">
          ${tr("minLabel")}
          <input type="number" min="0" max="480" value="${t.remaining_min}" class="input rem-input" data-rem-input />
        </label>
      </div>
    `;
    const subjBtn = card.querySelector("[data-open-subj]");
    if (subjBtn) subjBtn.addEventListener("click", () => openSubjectDetailModal(t.subject_id, t.subject_name));

    const slider = card.querySelector("[data-slider]");
    const pctIn = card.querySelector("[data-pct]");
    const ratioIn = card.querySelector("[data-ratio]");
    const remIn = card.querySelector("[data-rem-input]");
    const badge = card.querySelector("[data-badge]");
    const remLbl = card.querySelector("[data-rem-label]");

    const saveProgress = async (progressVal, manualRem = null) => {
      try {
        const res = await api(`/api/tasks/${t.id}/progress`, {
          method: "POST",
          json: { progress_input: progressVal, manual_remaining_min: manualRem },
        });
        const u = res.task;
        slider.value = u.progress_pct;
        pctIn.value = u.progress_pct;
        badge.textContent = `${u.progress_pct}%`;
        badge.className = `badge ${u.progress_pct >= 100 ? "ok" : u.progress_pct > 0 ? "warn" : ""}`;
        card.classList.toggle("done", u.progress_pct >= 100);
        remIn.value = u.remaining_min;
        remLbl.textContent = fmtMin(u.remaining_min);
        if (res.reserve_freed) showToast(tr("freed"));
        if (onUpdated) await onUpdated(u);
      } catch (err) { showToast(err.message); }
    };

    slider.addEventListener("input", () => { pctIn.value = slider.value; badge.textContent = `${slider.value}%`; });
    slider.addEventListener("change", () => saveProgress(Number(slider.value)));
    pctIn.addEventListener("change", () => saveProgress(Number(pctIn.value)));
    ratioIn.addEventListener("change", () => { if (ratioIn.value.trim()) saveProgress(ratioIn.value.trim()); });
    remIn.addEventListener("change", () => saveProgress(null, Number(remIn.value)));
    return card;
  }

  async function loadToday() {
    const requestedDay = state.todayRef;
    const q = state.todayRef ? `?target_date=${state.todayRef}` : "";
    const data = await api(`/api/today${q}`);
    if (requestedDay !== state.todayRef) return;
    state.todayData = data;
    renderSemesterBar(data.semesters);
    updateAiPill(data.ai_status);
    document.getElementById("demo-banner").classList.toggle("hidden", !data.has_demo_data);
    document.getElementById("brand-title").textContent = `Study Planner · ${data.semester.code}`;

    renderTodayDisplay(document.getElementById("today-date-label"), data.date);
    document.getElementById("btn-jump-today").classList.toggle("hidden", state.todayRef === null);

    const reg = data.regime;
    const leaveTxt = reg.leave_home_at ? hhmm(reg.leave_home_at) : "—";
    const inPersonCount = data.uni_classes.filter((e) => e.attendance_mode === "in_person").length;
    const nextStudy = data.study_blocks[0];
    const sp = data.sunday_programming || {};
    const spLabel = sp.active
      ? `${sp.language} 2 ${tr("hShort")} (${hhmm(sp.start_at)})`
      : (sp.reason === "load_gte_4h" ? tr("sunProgHidden") : tr("sunProgNone"));

    const pal = state.palette;
    const uniEvs = (data.uni_classes || []).slice().sort((a, b) => a.start_at.localeCompare(b.start_at));
    const studies = (data.study_blocks || []).filter((e) => e.status === "active").sort((a, b) => a.start_at.localeCompare(b.start_at));
    const open = state.openHeroCards;
    const chk = data.checkin || {};
    const sunCached = state.heroSundayCache[data.date];
    const sunInitHtml = sunCached
      ? renderHeroSundayBody(sunCached, data, pal)
      : `<div class="tiny muted">…</div>`;

    document.getElementById("hero-cards").innerHTML = `
      <div class="card glass hero-card is-clickable${open.uni ? " is-open" : ""}" id="hero-card-uni" role="button" tabindex="0" aria-expanded="${open.uni ? "true" : "false"}">
        <div class="hero-card-head">
          <div class="hero-kicker"><span class="hero-glyph">${themeGlyph("uni")}</span>${tr("q1")}</div>
          <span class="hero-chevron" aria-hidden="true">▾</span>
        </div>
        <div class="hero-value">${inPersonCount} ${tr("inPersonShort")}</div>
        <div class="hero-detail">${tr("wakeLbl")}: <b>${esc(reg.wake_time)}</b> · ${tr("leaveLbl")}: <b>${esc(leaveTxt)}</b></div>
        <div class="hero-drawer"><div class="hero-drawer-inner"><div class="hero-drawer-body" id="hero-drawer-uni">
          ${renderSimpleEventModalList(uniEvs, tr("noUniToday"), data.date, pal)}
        </div></div></div>
      </div>
      <div class="card glass hero-card is-clickable${open.study ? " is-open" : ""}" id="hero-card-study" role="button" tabindex="0" aria-expanded="${open.study ? "true" : "false"}">
        <div class="hero-card-head">
          <div class="hero-kicker"><span class="hero-glyph">${themeGlyph("study")}</span>${tr("q2")}</div>
          <span class="hero-chevron" aria-hidden="true">▾</span>
        </div>
        <div class="hero-value">${data.study_blocks.length} ${tr("blocksShort")}</div>
        <div class="hero-detail">${nextStudy ? `${hhmm(nextStudy.start_at)} · ${esc(nextStudy.title)}` : tr("selfFree")}</div>
        <div class="hero-drawer"><div class="hero-drawer-inner"><div class="hero-drawer-body" id="hero-drawer-study">
          ${renderSimpleEventModalList(studies, tr("noStudyOrCommuteToday"), data.date, pal)}
        </div></div></div>
      </div>
      <div class="card glass hero-card is-clickable${open.sunday ? " is-open" : ""}" id="hero-card-sunday" role="button" tabindex="0" aria-expanded="${open.sunday ? "true" : "false"}">
        <div class="hero-card-head">
          <div class="hero-kicker"><span class="hero-glyph">${themeGlyph("sunday")}</span>${tr("q3")}</div>
          <span class="hero-chevron" aria-hidden="true">▾</span>
        </div>
        <div class="hero-value">${fmtMin(chk.total_remaining_min)}</div>
        <div class="hero-detail">${tr("checkinLbl")}: <b>${esc(reg.evening_checkin_time)}</b> · ${tr("sunProgShort")}: ${esc(spLabel)}</div>
        <div class="hero-drawer"><div class="hero-drawer-inner"><div class="hero-drawer-body" id="hero-drawer-sunday">
          ${sunInitHtml}
        </div></div></div>
      </div>
    `;

    bindDrawerEventClicks("hero-drawer-uni", uniEvs, data.date);
    bindDrawerEventClicks("hero-drawer-study", studies, data.date);
    if (sunCached) {
      bindDrawerEventClicks("hero-drawer-sunday", sunCached.events, sunCached.date);
    }

    const toggleHero = (key, elId, onOpen) => {
      const el = document.getElementById(elId);
      if (!el) return;
      const handleToggle = () => {
        const nextOpen = !state.openHeroCards[key];
        state.openHeroCards[key] = nextOpen;
        el.classList.toggle("is-open", nextOpen);
        el.setAttribute("aria-expanded", nextOpen ? "true" : "false");
        if (nextOpen && onOpen) onOpen();
      };
      el.addEventListener("click", (e) => {
        if (e.target.closest(".hero-sub-modal-item")) return;
        handleToggle();
      });
      el.addEventListener("keydown", (e) => {
        if (e.target !== el) return;
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleToggle(); }
      });
    };

    const ensureSundayLoaded = async () => {
      const body = document.getElementById("hero-drawer-sunday");
      if (!body) return;
      let sunInfo = state.heroSundayCache[data.date];
      if (!sunInfo) {
        try {
          const wk = await api(`/api/week?target_date=${encodeURIComponent(data.date)}`);
          const sunDay = (wk.days || [])[6];
          sunInfo = {
            date: sunDay ? sunDay.date : data.date,
            events: sunDay ? (sunDay.events || []).filter((e) => e.status === "active") : [],
          };
          state.heroSundayCache[data.date] = sunInfo;
        } catch {
          sunInfo = { date: data.date, events: [] };
        }
      }
      body.innerHTML = renderHeroSundayBody(sunInfo, data, pal);
      bindDrawerEventClicks("hero-drawer-sunday", sunInfo.events, sunInfo.date);
    };

    toggleHero("uni", "hero-card-uni");
    toggleHero("study", "hero-card-study");
    toggleHero("sunday", "hero-card-sunday", ensureSundayLoaded);
    if (open.sunday && !sunCached) ensureSundayLoaded();
    renderCheckin(data.checkin, data.overdue_tasks || []);
    loadTodayExamsTimeline(data.date);
  }

  let todayExamsShowAll = false;
  let lastTodayExamsData = [];
  function renderTodayExamsRows(upcoming) {
    const list = document.getElementById("today-exams-list");
    const countBadge = document.getElementById("today-exams-count");
    const toggleBtn = document.getElementById("btn-today-exams-toggle");
    if (!list) return;
    if (countBadge) countBadge.textContent = String(upcoming.length);
    const limit = 3;
    const shown = todayExamsShowAll ? upcoming : upcoming.slice(0, limit);
    if (toggleBtn) {
      const hiddenCount = upcoming.length - limit;
      toggleBtn.classList.toggle("hidden", hiddenCount <= 0);
      toggleBtn.textContent = todayExamsShowAll ? tr("todayExamsLess") : tr("todayExamsMore")(hiddenCount);
    }
    list.innerHTML = shown.map((ex) => {
      const cls = ex.daysLeft <= 2 ? "is-critical" : ex.daysLeft <= 7 ? "is-urgent" : ex.daysLeft <= 19 ? "is-warn" : "is-calm";
      const whenTxt = ex.daysLeft === 0
        ? tr("todayExamsToday")
        : ex.daysLeft === 1
          ? tr("todayExamsTomorrow")
          : tr("todayExamsInDays")(ex.daysLeft);
      const dotPos = Math.max(2, Math.min(98, ex.pct));
      return `
        <div class="today-exam-row ${cls}" title="${esc(ex.title)} · ${esc(ex.exStr)}${ex.room ? ` · ${esc(ex.room)}` : ""}">
          <span class="today-exam-name">${esc(ex.title)}</span>
          <div class="today-exam-track" role="progressbar" aria-valuenow="${ex.pct}" aria-valuemin="0" aria-valuemax="100">
            <div class="today-exam-fill" style="width:${ex.pct}%"></div>
            <span class="today-exam-dot" style="left:${dotPos}%"></span>
          </div>
          <span class="today-exam-right"><span>${esc(whenTxt)}</span><span class="today-exam-pct">${ex.pct}%</span></span>
        </div>
      `;
    }).join("");
  }
  async function loadTodayExamsTimeline(refIsoDate) {
    const card = document.getElementById("today-exams-timeline");
    const list = document.getElementById("today-exams-list");
    if (!card || !list) return;
    try {
      const res = await api("/api/exams");
      const raw = (res && (res.exams || res.items)) || [];
      const refStr = String(refIsoDate || "").slice(0, 10);
      const refMs = Date.parse(`${refStr}T00:00:00Z`);
      const HORIZON = 40;
      const upcoming = raw
        .map((ex) => {
          const exStr = String(ex.exam_at || "").slice(0, 10);
          const exMs = Date.parse(`${exStr}T00:00:00Z`);
          if (!Number.isFinite(exMs) || !Number.isFinite(refMs)) return null;
          const daysLeft = Math.round((exMs - refMs) / 86400000);
          if (daysLeft < 0) return null;
          const pct = Math.max(0, Math.min(100, Math.round(((HORIZON - daysLeft) / HORIZON) * 100)));
          return { ...ex, exStr, daysLeft, pct };
        })
        .filter(Boolean)
        .sort((a, b) => a.daysLeft - b.daysLeft || String(a.exam_at).localeCompare(String(b.exam_at)));

      lastTodayExamsData = upcoming;
      if (!upcoming.length) {
        card.classList.add("hidden");
        list.innerHTML = "";
        return;
      }
      card.classList.remove("hidden");
      renderTodayExamsRows(upcoming);
    } catch {
      card.classList.add("hidden");
    }
  }

  function renderHeroSundayBody(sunInfo, data, pal) {
    const chk = data.checkin || {};
    const incomplete = (chk.tasks || []).filter((t) =>
      !["done", "cancelled"].includes(t.status)
      && Number(t.progress_pct || 0) < 100
      && Number(t.remaining_min != null ? t.remaining_min : (t.estimated_min || 0)) > 0
    );
    const totalRem = Number(chk.total_remaining_min || 0);
    const breakdownRows = incomplete.map((t) => {
      const rem = Number(t.remaining_min != null ? t.remaining_min : (t.estimated_min || 0));
      const tag = t.scheduled_event_id
        ? tr("remTagToday")
        : (t.due_at ? tr("remTagDue")(String(t.due_at).slice(5, 10)) : tr("remTagUnscheduled"));
      const rawTitle = String(t.title || "");
      const sName = String(t.subject_name || "").trim();
      const hasSubjPrefix = sName && rawTitle.toLowerCase().startsWith(sName.toLowerCase());
      const subj = sName && !hasSubjPrefix ? `${esc(sName)} · ` : "";
      return `
        <div class="rem-breakdown-row">
          <div class="rem-breakdown-main">
            <span class="rem-breakdown-title">${subj}${esc(rawTitle)}</span>
            <span class="tiny muted">${esc(tag)} · ${Number(t.progress_pct || 0)}%</span>
          </div>
          <span class="rem-breakdown-min">~${esc(fmtMin(rem))}</span>
        </div>`;
    }).join("");
    const breakdownBlock = `
      <div class="rem-breakdown-box">
        <div class="rem-breakdown-head">
          <span>${esc(tr("remBreakdownTitle"))}</span>
          <b>${esc(fmtMin(totalRem))}</b>
        </div>
        ${incomplete.length ? breakdownRows : `<div class="tiny muted">${esc(tr("remBreakdownEmpty"))}</div>`}
      </div>`;
    const head = `<div class="tiny muted" style="margin-top:6px"><b>${esc(tr("sundayEventsTitle"))} (${esc(sunInfo.date)})</b> · ${esc(tr("softReserveLbl"))}: <b>${chk.sunday_already_min || 0} + ${chk.sunday_added_min || 0} / ${chk.sunday_soft_cap_min || 120} ${esc(tr("mShort"))}</b></div>`;
    return breakdownBlock + head + renderSimpleEventModalList(sunInfo.events, tr("noSundayEvents"), sunInfo.date, pal);
  }

  function renderSimpleEventModalList(events, emptyText, ds, pal) {
    if (!events || !events.length) {
      return `<div class="tiny muted" style="padding:2px 0">${esc(emptyText)}</div>`;
    }
    const items = events.map((ev, idx) => {
      const color = eventColor(ev, pal);
      const room = ev.room ? ` · ${tr("roomPrefix")} ${esc(ev.room)}` : "";
      const modeTag = ["CM", "TD", "TP"].includes(ev.event_type) && ev.attendance_mode === "self_study"
        ? ` · ${tr("selfCm")}`
        : (ev.event_type === "commute_to" || ev.event_type === "commute_home" ? ` · ${tr("commuteWord")}` : "");
      return `
        <div class="hero-sub-modal-item" data-drawer-ev-idx="${idx}" style="border-left-color:${color}">
          <div class="ev-time">${hhmm(ev.start_at)}–${hhmm(ev.end_at)} <span class="badge">${esc(ev.event_type)}</span></div>
          <div class="ev-title">${esc(ev.title)}</div>
          <div class="ev-meta">${esc((room + modeTag).replace(/^ · /, "") || ds)}</div>
        </div>`;
    }).join("");
    return `<div class="hero-sub-modal-list">${items}</div>`;
  }

  function bindDrawerEventClicks(containerId, events, ds) {
    const root = document.getElementById(containerId);
    if (!root) return;
    root.querySelectorAll("[data-drawer-ev-idx]").forEach((el) => {
      const ev = events[Number(el.dataset.drawerEvIdx)];
      if (!ev || ev.is_exam_record || ev.event_type === "commute_to" || ev.event_type === "commute_home") return;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        openMoveModal(ev, ds, events);
      });
    });
  }

  function renderCheckin(chk, overdueTasks) {
    const list = document.getElementById("checkin-tasks");
    list.innerHTML = "";
    const tasks = chk.tasks || [];
    if (!tasks.length) {
      list.innerHTML = `<div class="card glass muted">${tr("noTasksToday")}</div>`;
    } else {
      tasks.forEach((t) => {
        list.appendChild(buildTaskSliderCard(t, async () => {
          const freshChk = await api(`/api/checkin/${chk.date}`);
          renderProposalBox(freshChk);
        }));
      });
    }

    const overSec = document.getElementById("overdue-section");
    const overList = document.getElementById("overdue-tasks");
    overList.innerHTML = "";
    if ((overdueTasks || []).length > 0) {
      overSec.classList.remove("hidden");
      document.getElementById("overdue-count-badge").textContent = String(overdueTasks.length);
      overdueTasks.forEach((t) => {
        const refDate = (t.scheduled_start_at || t.due_at || t.linked_start_at || "").slice(5, 10) || tr("remTagUnscheduled");
        overList.appendChild(buildTaskSliderCard(t, async () => {
          await loadToday();
        }, refDate));
      });
    } else {
      overSec.classList.add("hidden");
    }

    renderProposalBox(chk);
  }

  function renderProposalBox(chk) {
    const sumEl = document.getElementById("proposal-summary");
    if (chk.total_remaining_min === 0) {
      sumEl.innerHTML = `<span class="t-glyph t-glyph-ok">${themeGlyph("done")}</span><span>${esc(tr("allDoneSunFree"))}</span>`;
    } else {
      sumEl.textContent = tr("remSummary")(fmtMin(chk.total_remaining_min), chk.sunday_already_min, chk.sunday_added_min, chk.sunday_soft_cap_min);
    }

    const sp = chk.sunday_programming || {};
    const spBadge = document.getElementById("sunday-prog-badge");
    if (sp.active) {
      spBadge.className = "badge ok";
      spBadge.textContent = `${tr("sunProgShort")}: ${sp.language} 2 ${tr("hShort")}`;
    } else if (sp.reason === "load_gte_4h") {
      spBadge.className = "badge warn";
      spBadge.textContent = tr("sunProgHidden");
    } else {
      spBadge.className = "badge";
      spBadge.textContent = tr("sunProgOff");
    }

    const pList = document.getElementById("proposal-list");
    pList.innerHTML = (chk.proposals || []).map((p) =>
      `<div class="proposal-item"><span><b>${esc(p.title)}</b> (~${fmtMin(p.duration_min)})</span><span>${esc(p.proposed_start.replace("T", " "))} · ${esc(p.reason)}</span></div>`
    ).join("");

    const warns = [...(chk.deadline_warnings || []), ...(chk.repeat_warnings || [])];
    document.getElementById("proposal-warnings").innerHTML = warns.map((w) => `<div class="warn-box">${esc(w)}</div>`).join("");
    document.getElementById("btn-extend-sunday").classList.toggle("hidden", !chk.can_request_extended_sunday);
    document.getElementById("btn-confirm-reschedule").disabled = !(chk.proposals || []).length;
  }

  // =========================================================================
  // 2. WEEK GRID (Filters + Smart Vertical DnD + Edge-Scroll + Touch Drag)
  // =========================================================================
  let touchDragState = null;

  function renderMovePickBanner() {
    let banner = document.getElementById("move-pick-banner");
    const strip = document.getElementById("mobile-day-strip");
    if (!state.selectedMoveEvent) {
      if (banner) banner.remove();
      if (strip) strip.classList.remove("is-pick-target");
      return;
    }
    if (strip) strip.classList.add("is-pick-target");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "move-pick-banner";
      banner.className = "move-pick-banner";
      document.body.appendChild(banner);
    }
    banner.innerHTML = `<span class="mpb-text">⇄ ${esc(tr("movePickHint")(state.selectedMoveEvent.title))}</span><button type="button" class="chip-btn" id="btn-cancel-move-pick">${esc(tr("cancelBtn"))}</button>`;
    banner.querySelector("#btn-cancel-move-pick").addEventListener("click", () => {
      state.selectedMoveEvent = null;
      renderMovePickBanner();
      if (state.weekData) renderWeekFromData(state.weekData, true);
    });
  }

  async function moveSelectedToDay(targetDayObj) {
    const sel = state.selectedMoveEvent;
    if (!sel || !targetDayObj) return;
    const slot = computeSmartDropSlot(targetDayObj.events, sel, 99, targetDayObj.date);
    state.selectedMoveEvent = null;
    renderMovePickBanner();
    await executeSmartMove(sel, slot);
  }

  function finishTouchDragCleanup() {
    document.removeEventListener("touchmove", handleActiveTouchDragMove);
    cancelEdgeScroll(true);
    setDragEdgeMode("week-edge-wrap", false);
    setDragEdgeMode("month-edge-wrap", false);
    document.body.classList.remove("is-touch-dragging");
    if (touchDragState && touchDragState.ghost) touchDragState.ghost.remove();
    if (touchDragState && touchDragState.card) touchDragState.card.classList.remove("dragging");
    clearParkedDragNode();
    clearDropIndicators();
    touchDragState = null;
  }

  function handleActiveTouchDragMove(e) {
    if (!touchDragState) return;
    const t = e.touches[0];
    if (!t) return;
    e.preventDefault();
    const { ev, mode, ghost } = touchDragState;
    ghost.style.left = `${t.clientX}px`;
    ghost.style.top = `${t.clientY}px`;
    clearDropIndicators();

    const wrapId = mode === "month" ? "month-edge-wrap" : "week-edge-wrap";
    const elUnder = document.elementFromPoint(t.clientX, t.clientY);

    // Check day strip chips BEFORE edge zones so Пн/Вс chips at screen edges are never hijacked
    const dayChip = mode !== "month" && elUnder && elUnder.closest(".mobile-day-strip .chip-btn");
    if (dayChip && dayChip.dataset.date && state.weekData) {
      cancelEdgeScroll(false);
      dayChip.classList.add("drop-hover");
      touchDragState.slot = null;
      ghost.textContent = dayChip.title;
      const targetDayObj = (state.weekData.days || []).find((x) => x.date === dayChip.dataset.date);
      if (targetDayObj) {
        const slot = computeSmartDropSlot(targetDayObj.events, ev, 99, targetDayObj.date);
        touchDragState.slot = slot;
        ghost.textContent = `${tr("days")[targetDayObj.weekday]} ${targetDayObj.date.slice(8)} · ${slot.startHHMM}–${slot.endHHMM}`;
      }
      return;
    }

    const edge = (elUnder && elUnder.closest(".edge-zone")) || detectEdgeZoneByX(wrapId, t.clientX, t.clientY);
    if (edge && edge.dataset.edge) {
      touchDragState.slot = null;
      armEdgeScroll(edge, edge.dataset.edge);
      if (!conveyor.active) {
        const nextTxt = edge.dataset.edge.startsWith("prev") ? "← Листаю назад..." : "→ Листаю вперёд...";
        if (ghost.textContent !== nextTxt) ghost.textContent = nextTxt;
      }
      return;
    }
    cancelEdgeScroll(false);

    if (mode === "month") {
      const cell = elUnder && elUnder.closest(".month-cell");
      if (cell && cell.dataset.date && state.monthData) {
        cell.classList.add("drop-hover");
        const dayEvs = (state.monthData.events || []).filter((x) => x.status === "active" && x.start_at.startsWith(cell.dataset.date));
        const slot = computeSmartDropSlot(dayEvs, ev, -1, cell.dataset.date);
        touchDragState.slot = slot;
        ghost.textContent = `${cell.dataset.date.slice(5)} · ${slot.startHHMM}–${slot.endHHMM}`;
      }
      return;
    }

    const col = elUnder && elUnder.closest(".day-col");
    if (col && col.dataset.date && state.weekData) {
      col.classList.add("drag-over");
      const allDays = (state.weekData.days || []).concat(conveyor.days || []);
      const targetDayObj = allDays.find((x) => x.date === col.dataset.date);
      if (targetDayObj) {
        const { insertIdx, beforeEl, extraOffsetY, extraTopOffsetY } = getInsertTarget(col, t.clientY, ev.id);
        const slot = computeSmartDropSlot(targetDayObj.events, ev, insertIdx, targetDayObj.date, extraOffsetY, extraTopOffsetY);
        showDropIndicator(col, beforeEl, slot);
        touchDragState.slot = slot;
        ghost.textContent = `${slot.overloaded ? "! " : "→ "}${slot.startHHMM}–${slot.endHHMM}`;
      }
    }
  }

  document.addEventListener("touchend", async (e) => {
    if (!touchDragState) return;
    let { ev: dragEv, slot, mode } = touchDragState;
    let dropDate = null;
    const ct = e.changedTouches && e.changedTouches[0];
    if (!slot && !conveyor.active && ct) {
      const elEnd = document.elementFromPoint(ct.clientX, ct.clientY);
      const chip = mode !== "month" && elEnd && elEnd.closest(".mobile-day-strip .chip-btn");
      if (chip && chip.dataset.date && state.weekData) {
        const targetDayObj = (state.weekData.days || []).find((x) => x.date === chip.dataset.date);
        if (targetDayObj) slot = computeSmartDropSlot(targetDayObj.events, dragEv, 99, targetDayObj.date);
        else dropDate = chip.dataset.date;
      } else if (mode === "month") {
        const cell = elEnd && elEnd.closest(".month-cell");
        if (cell && cell.dataset.date && state.monthData) {
          const dayEvs = (state.monthData.events || []).filter((x) => x.status === "active" && x.start_at.startsWith(cell.dataset.date));
          slot = computeSmartDropSlot(dayEvs, dragEv, -1, cell.dataset.date);
        }
      }
    }
    state.justDraggedAt = Date.now();
    finishTouchDragCleanup();
    state.draggingEvent = null;
    if (dropDate) {
      try {
        const data = await api("/api/week?target_date=" + dropDate);
        const day = data.days.find(d => d.date === dropDate);
        if (day) slot = computeSmartDropSlot(day.events, dragEv, 99, dropDate);
      } catch (err) { showToast(err.message); }
    }
    if (slot) await executeSmartMove(dragEv, slot);
  });

  document.addEventListener("touchcancel", () => {
    if (!touchDragState) return;
    finishTouchDragCleanup();
    state.draggingEvent = null;
  });

  function setupTouchDrag(card, ev, dayData, mode) {
    let pressTimer = null;
    let startX = 0, startY = 0;

    const clearPress = () => {
      clearTimeout(pressTimer);
      pressTimer = null;
    };

    card.addEventListener("contextmenu", (e) => e.preventDefault());
    card.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      pressTimer = setTimeout(() => {
        const ghost = document.createElement("div");
        ghost.className = "touch-drag-ghost";
        ghost.textContent = `${hhmm(ev.start_at)} ${ev.title}`;
        ghost.style.left = `${t.clientX}px`;
        ghost.style.top = `${t.clientY}px`;
        document.body.appendChild(ghost);
        card.classList.add("dragging");
        document.body.classList.add("is-touch-dragging");
        state.draggingEvent = ev;
        state.draggingNode = card;
        setDragEdgeMode(mode === "month" ? "month-edge-wrap" : "week-edge-wrap", true);
        if (navigator.vibrate) try { navigator.vibrate(25); } catch {}
        touchDragState = { ev, mode, ghost, card, slot: null };
        document.addEventListener("touchmove", handleActiveTouchDragMove, { passive: false });
      }, 220);
    }, { passive: true });

    card.addEventListener("touchmove", (e) => {
      if (touchDragState || !pressTimer) return;
      const t = e.touches[0];
      if (t && Math.hypot(t.clientX - startX, t.clientY - startY) > 16) clearPress();
    }, { passive: true });

    card.addEventListener("touchend", clearPress);
    card.addEventListener("touchcancel", clearPress);
  }

  function buildDayColumnElement(d, isHiddenMobile) {
    const col = document.createElement("div");
    col.className = `day-col${isHiddenMobile ? " mobile-hidden" : ""}`;
    col.dataset.date = d.date;

    col.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (activeEdgeZone) return;
      col.classList.add("drag-over");
      const orig = state.draggingEvent;
      if (!orig) return;
      const { insertIdx, beforeEl, extraOffsetY, extraTopOffsetY } = getInsertTarget(col, e.clientY, orig.id);
      const slot = computeSmartDropSlot(d.events, orig, insertIdx, d.date, extraOffsetY, extraTopOffsetY);
      showDropIndicator(col, beforeEl, slot);
    });
    col.addEventListener("dragleave", (e) => {
      if (!col.contains(e.relatedTarget)) {
        col.classList.remove("drag-over");
        const ind = col.querySelector(".drop-indicator");
        if (ind) ind.remove();
      }
    });
    col.addEventListener("drop", async (e) => {
      e.preventDefault();
      const orig = state.draggingEvent;
      const { insertIdx, extraOffsetY, extraTopOffsetY } = getInsertTarget(col, e.clientY, orig ? orig.id : 0);
      cancelEdgeScroll(true);
      setDragEdgeMode("week-edge-wrap", false);
      clearDropIndicators();
      clearParkedDragNode();
      state.draggingEvent = null;
      if (!orig || orig.status !== "active") return;
      const slot = computeSmartDropSlot(d.events, orig, insertIdx, d.date, extraOffsetY, extraTopOffsetY);
      await executeSmartMove(orig, slot);
    });
    col.addEventListener("click", (e) => {
      if (state.selectedMoveEvent && e.target === col) {
        moveSelectedToDay(d);
      }
    });

    const leave = d.regime.leave_home_at
      ? `${tr("leaveLbl")} ${hhmm(d.regime.leave_home_at)}`
      : `${tr("wakeLbl")} ${d.regime.wake_time}`;
    col.innerHTML = `
      <button type="button" class="day-head">
        <span class="day-name">${tr("days")[d.weekday]}</span>
        <span class="day-date">${d.date.slice(5)}</span>
      </button>
      <div class="day-regime">${esc(leave)} · ${tr("checkinLbl").toLowerCase()} ${esc(d.regime.evening_checkin_time)}</div>
    `;

    col.querySelector(".day-head").disabled = compactWeek.matches;
    d.events.filter(passesFilters).forEach((ev) => {
      const card = document.createElement("div");
      const cls = ["ev-card"];
      const isExamRec = Boolean(ev.is_exam_record);
      const isMovable = !isExamRec && ev.status === "active" && !["commute_to", "commute_home"].includes(ev.event_type) && ev.source_layer !== "auto_sunday_prog";
      const isObstacle = ev.status === "active" && !["commute_to", "commute_home"].includes(ev.event_type);
      const absCnt = Number(ev.subject_absences || 0);
      const isGhost = ev.status === "moved_from" || ev.status === "cancelled";
      const isMovedActive = ev.status === "active" && Boolean(ev.moved_from_event_id);
      const canQuickDelete = (isGhost || isMovedActive) && !isExamRec;
      if (["CM", "TD", "TP"].includes(ev.event_type) && ev.attendance_mode === "self_study") cls.push("self-cm");
      if (ev.event_type === "TP") cls.push("ev-tp");
      if (ev.status !== "active") cls.push("ghost");
      if (isMovedActive) cls.push("is-moved");
      if (canQuickDelete) cls.push("has-del");
      if (isMovable) cls.push("has-move-btn");
      if (state.selectedMoveEvent && Number(state.selectedMoveEvent.id) === Number(ev.id)) cls.push("is-selected-move");
      if (ev.event_type === "commute_to" || ev.event_type === "commute_home") cls.push("commute");
      if (ev.source_layer === "auto_sunday_prog") cls.push("sunday-prog");
      if (ev.status === "active" && ev.attendance_status === "absent") cls.push("is-absent");
      if (!isExamRec && ev.status === "active" && isUniClass(ev) && absCnt >= getAbsenceThreshold()) cls.push("absent-danger");
      card.className = cls.join(" ");
      card.dataset.evId = String(ev.id);
      if (isObstacle) card.dataset.slotEvent = "1";
      card.style.borderLeftColor = eventColor(ev, state.palette);

      if (isExamRec) {
        card.addEventListener("click", () => {
          openModal(ev.title, `
            <div class="stack">
              <div class="tiny muted">${esc(ev.start_at.replace("T", " "))} – ${esc(hhmm(ev.end_at))}${ev.room ? ` · ${tr("roomPrefix")} ${esc(ev.room)}` : ""}${ev.weight != null ? ` · coeff ${ev.weight}` : ""}</div>
              <div class="btn-row">
                <button type="button" class="btn btn-primary" id="exam-card-go">${tr("exams")}</button>
                ${ev.subject_id ? `<button type="button" class="btn btn-ghost" id="exam-card-subj">${tr("openSubjectBtn")}</button>` : ""}
              </div>
            </div>
          `);
          document.getElementById("exam-card-go").addEventListener("click", async () => {
            closeModal();
            switchTab("exams");
            await refreshAll();
          });
          const sb = document.getElementById("exam-card-subj");
          if (sb) sb.addEventListener("click", () => openSubjectDetailModal(ev.subject_id, ev.subject_name));
        });
      } else if (isMovable) {
        card.draggable = true;
        card.addEventListener("dragstart", (e) => {
          state.draggingEvent = ev;
          state.draggingNode = card;
          e.dataTransfer.setData("text/plain", String(ev.id));
          e.dataTransfer.effectAllowed = "move";
          setDragEdgeMode("week-edge-wrap", true);
          setTimeout(() => card.classList.add("dragging"), 0);
        });
        card.addEventListener("dragend", () => {
          card.classList.remove("dragging");
          cancelEdgeScroll(true);
          setDragEdgeMode("week-edge-wrap", false);
          clearDropIndicators();
          clearParkedDragNode();
          state.draggingEvent = null;
        });
        card.addEventListener("click", () => {
          if (touchDragState || Date.now() - state.justDraggedAt < 250) return;
          if (state.selectedMoveEvent && Number(state.selectedMoveEvent.id) !== Number(ev.id)) {
            moveSelectedToDay(d);
            return;
          }
          openMoveModal(ev, d.date, []);
        });
        setupTouchDrag(card, ev, d, "week");
      }

      let statusTag = "";
      if (ev.status === "moved_from") statusTag = tr("moved");
      else if (ev.status === "cancelled") statusTag = tr("cancelled");
      else if (["CM", "TD", "TP"].includes(ev.event_type) && ev.attendance_mode === "self_study") statusTag = tr("selfCm");
      else if (ev.room) statusTag = `${tr("roomPrefix")} ${ev.room}`;
      const absTag = isUniClass(ev) && absCnt > 0 ? ` · ${absCnt >= getAbsenceThreshold() ? "! " : ""}×${absCnt}` : "";
      const typePill = ["CM", "TD", "TP"].includes(ev.event_type)
        ? `<span class="type-pill ${ev.event_type.toLowerCase()}">${ev.event_type}</span>`
        : "";
      const delBtnHtml = canQuickDelete
        ? `<button type="button" class="ev-del-btn" title="${esc(tr("deleteEvBtn"))}" aria-label="${esc(tr("deleteEvBtn"))}">✕</button>`
        : "";
      const moveBtnHtml = isMovable
        ? `<button type="button" class="ev-move-btn" title="${esc(tr("moveHandleTitle"))}" aria-label="${esc(tr("moveHandleTitle"))}">⇄</button>`
        : "";
      card.innerHTML = `
        ${delBtnHtml}
        ${moveBtnHtml}
        <div class="ev-time">${typePill}${hhmm(ev.start_at)}–${hhmm(ev.end_at)}${esc(absTag)}</div>
        <div class="ev-title">${esc(ev.title)}</div>
        ${statusTag ? `<div class="ev-meta">${esc(statusTag)}</div>` : ""}
      `;
      if (isMovable) {
        const moveBtn = card.querySelector(".ev-move-btn");
        if (moveBtn) {
          moveBtn.addEventListener("touchstart", (e) => { e.stopPropagation(); }, { passive: true });
          moveBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            e.preventDefault();
            if (state.selectedMoveEvent && Number(state.selectedMoveEvent.id) === Number(ev.id)) {
              state.selectedMoveEvent = null;
            } else {
              state.selectedMoveEvent = ev;
              if (navigator.vibrate) try { navigator.vibrate(15); } catch {}
            }
            renderMovePickBanner();
            if (state.weekData) renderWeekFromData(state.weekData, true);
          });
        }
      }
      if (canQuickDelete) {
        const delBtn = card.querySelector(".ev-del-btn");
        if (delBtn) {
          delBtn.addEventListener("touchstart", (e) => { e.stopPropagation(); }, { passive: true });
          delBtn.addEventListener("click", async (e) => {
            e.stopPropagation();
            e.preventDefault();
            try {
              await api(`/api/events/${ev.id}`, { method: "DELETE" });
              showToast(tr("deletedToast"));
              await refreshAll();
            } catch (err) { showToast(err.message); }
          });
        }
      }
      col.appendChild(card);
    });
    return col;
  }

  const dayStrip = document.getElementById("mobile-day-strip");
  const weekGrid = document.getElementById("week-grid");
  const weekEdgeWrap = document.getElementById("week-edge-wrap");
  const compactWeek = matchMedia("(max-width: 900px)");
  const reducedMotion = { matches: false, addEventListener() {}, removeEventListener() {} };
  const dayIndicator = document.createElement("span");
  dayIndicator.className = "nav-tab-indicator day-indicator";
  dayIndicator.setAttribute("aria-hidden", "true");

  const WEEK_SLIDE_DURATION = 330;
  const WEEK_SLIDE_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
  const weekSlide = {
    active: false,
    animations: [],
    ghostLayer: null,
    cleanupTimer: null,
    pendingBase: null,
    rafId: null,
    endNode: null,
    endHandler: null,
  };

  function makeSafeGhostClone(el) {
    const clone = el.cloneNode(true);
    if (clone.id) clone.removeAttribute("id");
    clone.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
    clone.setAttribute("aria-hidden", "true");
    return clone;
  }

  function cleanupWeekSlide(commitIndicator = true) {
    if (weekSlide.rafId) {
      cancelAnimationFrame(weekSlide.rafId);
      weekSlide.rafId = null;
    }
    if (weekSlide.endNode && weekSlide.endHandler) {
      weekSlide.endNode.removeEventListener("transitionend", weekSlide.endHandler);
    }
    weekSlide.endNode = null;
    weekSlide.endHandler = null;
    if (weekSlide.cleanupTimer) {
      clearTimeout(weekSlide.cleanupTimer);
      weekSlide.cleanupTimer = null;
    }
    if (weekSlide.animations.length) {
      weekSlide.animations.forEach((anim) => {
        try { anim.cancel(); } catch {}
      });
      weekSlide.animations = [];
    }
    if (weekSlide.ghostLayer) {
      weekSlide.ghostLayer.remove();
      weekSlide.ghostLayer = null;
    }
    if (weekGrid) {
      weekGrid.classList.remove("is-week-sliding");
      weekGrid.style.transform = "";
      weekGrid.querySelectorAll(".day-col").forEach((col) => {
        col.style.transition = "";
        col.style.transform = "";
        col.style.opacity = "";
        col.style.willChange = "";
      });
      weekGrid.querySelectorAll(".day-head.slide-pill-solid, .day-head.slide-pill-in, .day-head.slide-pill-out").forEach((h) => {
        h.classList.remove("slide-pill-solid", "slide-pill-in", "slide-pill-out");
      });
    }
    if (weekEdgeWrap) {
      weekEdgeWrap.style.minHeight = "";
    }
    const wasActive = weekSlide.active;
    weekSlide.active = false;
    if (commitIndicator && wasActive) {
      syncDayIndicator(false, false);
    }
  }

  function captureWeekSlideSnapshot() {
    if (!weekEdgeWrap || !weekGrid) return null;
    if (compactWeek.matches || reducedMotion.matches) return null;
    if (conveyor.active || conveyor.snapping) return null;
    const weekView = document.getElementById("view-week");
    if (!weekView || !weekView.classList.contains("active")) return null;
    const wrapRect = weekEdgeWrap.getBoundingClientRect();
    const gridRect = weekGrid.getBoundingClientRect();
    if (!wrapRect.width || !gridRect.width) return null;
    const liveCols = Array.from(weekGrid.querySelectorAll(".day-col[data-date]"));
    if (!liveCols.length) return null;

    const cs = getComputedStyle(weekGrid);
    const gap = parseFloat(cs.columnGap) || parseFloat(cs.gap) || 8;
    const colsByDate = new Map();
    const dividersByKey = new Map();
    const prevDates = [];
    let prevSelectedDate = "";

    const recordCol = (el, fromGhost) => {
      const date = el.dataset.date;
      if (!date || colsByDate.has(date)) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (!fromGhost) {
        prevDates.push(date);
        const head = el.querySelector(".day-head");
        if (head && head.classList.contains("active")) prevSelectedDate = date;
      }
      colsByDate.set(date, {
        date,
        left: r.left - wrapRect.left,
        top: r.top - wrapRect.top,
        right: r.right - wrapRect.left,
        width: r.width,
        height: r.height,
        fromGhost,
        clone: makeSafeGhostClone(el),
      });
    };

    const recordDivider = (el, fromGhost) => {
      const key = el.dataset.boundaryKey;
      if (!key || dividersByKey.has(key)) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      dividersByKey.set(key, {
        key,
        left: r.left - wrapRect.left,
        top: r.top - wrapRect.top,
        right: r.right - wrapRect.left,
        width: r.width,
        height: r.height,
        fromGhost,
        clone: makeSafeGhostClone(el),
      });
    };

    liveCols.forEach((col) => recordCol(col, false));
    weekGrid.querySelectorAll(".week-boundary-divider[data-boundary-key]").forEach((div) => recordDivider(div, false));
    if (weekSlide.ghostLayer) {
      weekSlide.ghostLayer.querySelectorAll(".day-col[data-date]").forEach((col) => recordCol(col, true));
      weekSlide.ghostLayer.querySelectorAll(".week-boundary-divider[data-boundary-key]").forEach((div) => recordDivider(div, true));
    }

    return {
      wrapWidth: wrapRect.width,
      wrapHeight: wrapRect.height,
      gap,
      colsByDate,
      dividersByKey,
      prevDates,
      prevFirstDate: prevDates[0] || "",
      prevSelectedDate,
    };
  }

  function runDesktopWeekSlide(snapshot, dir) {
    if (!snapshot || !weekEdgeWrap || !weekGrid || typeof weekGrid.animate !== "function") return;
    if (compactWeek.matches || reducedMotion.matches || conveyor.active || conveyor.snapping) return;

    const wrapRect = weekEdgeWrap.getBoundingClientRect();
    if (!wrapRect.width) return;
    const cs = getComputedStyle(weekGrid);
    const gap = parseFloat(cs.columnGap) || parseFloat(cs.gap) || snapshot.gap || 8;
    const newColEls = Array.from(weekGrid.querySelectorAll(".day-col[data-date]"));
    if (!newColEls.length) return;
    const newDivEls = Array.from(weekGrid.querySelectorAll(".week-boundary-divider[data-boundary-key]"));

    const newColEntries = newColEls.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        el,
        date: el.dataset.date,
        left: r.left - wrapRect.left,
        top: r.top - wrapRect.top,
        right: r.right - wrapRect.left,
        width: r.width,
        height: r.height,
      };
    });
    const newDateSet = new Set(newColEntries.map((e) => e.date));
    const newDivEntries = newDivEls.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        el,
        key: el.dataset.boundaryKey,
        left: r.left - wrapRect.left,
        top: r.top - wrapRect.top,
        right: r.right - wrapRect.left,
        width: r.width,
        height: r.height,
      };
    });
    const newDivKeySet = new Set(newDivEntries.map((e) => e.key));

    const sharedEntries = newColEntries.filter((e) => snapshot.colsByDate.has(e.date));
    const hasOverlap = sharedEntries.length > 0;

    if (hasOverlap && sharedEntries.length === newColEntries.length) {
      const maxMove = sharedEntries.reduce((mx, e) => {
        const old = snapshot.colsByDate.get(e.date);
        return Math.max(mx, Math.abs(old.left - e.left));
      }, 0);
      if (maxMove < 0.5) return;
    }

    const lockedHeight = Math.max(snapshot.wrapHeight, wrapRect.height);
    if (lockedHeight > 0) {
      weekEdgeWrap.style.minHeight = `${Math.ceil(lockedHeight)}px`;
    }

    const ghostLayer = document.createElement("div");
    ghostLayer.className = "week-slide-ghost-layer";
    ghostLayer.setAttribute("aria-hidden", "true");
    weekEdgeWrap.insertBefore(ghostLayer, weekGrid);
    weekSlide.ghostLayer = ghostLayer;
    weekSlide.active = true;
    weekGrid.classList.add("is-week-sliding");

    const animOpts = { duration: WEEK_SLIDE_DURATION, easing: WEEK_SLIDE_EASING, fill: "none" };
    const animations = [];
    const placeGhost = (entry, pillMode) => {
      const node = entry.clone;
      node.style.left = `${entry.left}px`;
      node.style.top = `${entry.top}px`;
      node.style.width = `${entry.width}px`;
      node.style.height = `${entry.height}px`;
      const head = node.querySelector(".day-head");
      if (head) {
        head.classList.remove("slide-pill-solid", "slide-pill-in", "slide-pill-out");
        if (pillMode && head.classList.contains("active")) {
          head.classList.add(pillMode);
        } else if (!pillMode) {
          head.classList.remove("active");
        }
      }
      ghostLayer.appendChild(node);
      return node;
    };

    const newActiveHead = weekGrid.querySelector(".day-head.active");

    if (!hasOverlap) {
      const travel = wrapRect.width + gap;
      snapshot.colsByDate.forEach((old) => {
        if (old.fromGhost) return;
        placeGhost(old, "slide-pill-solid");
      });
      snapshot.dividersByKey.forEach((oldDiv) => {
        if (oldDiv.fromGhost) return;
        placeGhost(oldDiv, null);
      });
      if (newActiveHead) newActiveHead.classList.add("slide-pill-solid");

      animations.push(
        ghostLayer.animate(
          [{ transform: "translate3d(0, 0, 0)" }, { transform: `translate3d(${-dir * travel}px, 0, 0)` }],
          animOpts,
        ),
        weekGrid.animate(
          [{ transform: `translate3d(${dir * travel}px, 0, 0)` }, { transform: "translate3d(0, 0, 0)" }],
          animOpts,
        ),
      );
    } else {
      const leftmostShared = sharedEntries[0];
      const rightmostShared = sharedEntries[sharedEntries.length - 1];
      const leftOld = snapshot.colsByDate.get(leftmostShared.date);
      const rightOld = snapshot.colsByDate.get(rightmostShared.date);

      const enterDxRight = rightOld.right - rightmostShared.right;
      const enterDxLeft = leftOld.left - leftmostShared.left;
      const exitShiftLeft = leftmostShared.left - leftOld.left;
      const exitShiftRight = rightmostShared.right - rightOld.right;

      if (newActiveHead) {
        const newSelectedDate = newActiveHead.closest(".day-col")?.dataset.date || "";
        newActiveHead.classList.add(newSelectedDate === snapshot.prevSelectedDate ? "slide-pill-solid" : "slide-pill-in");
      }
      if (snapshot.prevSelectedDate && newDateSet.has(snapshot.prevSelectedDate)) {
        const prevCol = weekGrid.querySelector(`.day-col[data-date="${snapshot.prevSelectedDate}"]`);
        const prevHead = prevCol && prevCol.querySelector(".day-head");
        if (prevHead && prevHead !== newActiveHead) {
          prevHead.classList.add("slide-pill-out");
        }
      }

      newColEntries.forEach((entry) => {
        const old = snapshot.colsByDate.get(entry.date);
        const dx = old ? (old.left - entry.left) : (dir > 0 ? enterDxRight : enterDxLeft);
        if (Math.abs(dx) >= 0.5) {
          animations.push(
            entry.el.animate(
              [{ transform: `translate3d(${dx}px, 0, 0)` }, { transform: "translate3d(0, 0, 0)" }],
              animOpts,
            ),
          );
        }
      });

      newDivEntries.forEach((entry) => {
        const oldDiv = snapshot.dividersByKey.get(entry.key);
        const dx = oldDiv ? (oldDiv.left - entry.left) : (dir > 0 ? enterDxRight : enterDxLeft);
        if (Math.abs(dx) >= 0.5) {
          animations.push(
            entry.el.animate(
              [{ transform: `translate3d(${dx}px, 0, 0)` }, { transform: "translate3d(0, 0, 0)" }],
              animOpts,
            ),
          );
        }
      });

      const isVisibleInWrap = (entry) => entry.right > 1 && entry.left < wrapRect.width - 1;
      const exitShiftFor = (entry) => {
        if (dir > 0) return Math.min(exitShiftLeft, -(entry.right + gap));
        return Math.max(exitShiftRight, wrapRect.width - entry.left + gap);
      };

      snapshot.colsByDate.forEach((old) => {
        if (newDateSet.has(old.date) || !isVisibleInWrap(old)) return;
        const pillMode = old.date === snapshot.prevSelectedDate ? "slide-pill-out" : null;
        const ghost = placeGhost(old, pillMode);
        const shift = exitShiftFor(old);
        animations.push(
          ghost.animate(
            [{ transform: "translate3d(0, 0, 0)" }, { transform: `translate3d(${shift}px, 0, 0)` }],
            animOpts,
          ),
        );
      });

      snapshot.dividersByKey.forEach((oldDiv) => {
        if (newDivKeySet.has(oldDiv.key) || !isVisibleInWrap(oldDiv)) return;
        const ghost = placeGhost(oldDiv, null);
        const shift = exitShiftFor(oldDiv);
        animations.push(
          ghost.animate(
            [{ transform: "translate3d(0, 0, 0)" }, { transform: `translate3d(${shift}px, 0, 0)` }],
            animOpts,
          ),
        );
      });
    }

    if (!animations.length) {
      cleanupWeekSlide(true);
      return;
    }

    weekSlide.animations = animations;
    const thisLayer = ghostLayer;
    const finishAll = () => {
      if (weekSlide.ghostLayer !== thisLayer) return;
      cleanupWeekSlide(true);
    };
    Promise.allSettled(animations.map((a) => a.finished)).then(finishAll);
    weekSlide.cleanupTimer = setTimeout(finishAll, WEEK_SLIDE_DURATION + 80);
  }

  function captureMobileDaySnapshot() {
    if (!weekEdgeWrap || !weekGrid) return null;
    if (!compactWeek.matches || reducedMotion.matches) return null;
    if (conveyor.active || conveyor.snapping) return null;
    const weekView = document.getElementById("view-week");
    if (!weekView || !weekView.classList.contains("active")) return null;
    const curCol = weekGrid.querySelector(".day-col:not(.mobile-hidden)");
    if (!curCol) return null;
    const wrapRect = weekEdgeWrap.getBoundingClientRect();
    const colRect = curCol.getBoundingClientRect();
    if (!wrapRect.width || !colRect.height) return null;
    const clone = makeSafeGhostClone(curCol);
    clone.classList.remove("mobile-hidden", "day-slide-next", "day-slide-prev");
    clone.classList.add("is-mobile-ghost");
    clone.style.transform = "";
    clone.style.transition = "";
    clone.style.opacity = "";
    clone.style.willChange = "";
    return {
      wrapWidth: wrapRect.width,
      colHeight: colRect.height,
      currentOffset: colRect.left - wrapRect.left,
      clone,
    };
  }

  function runMobileDaySlide(snapshot, dir) {
    if (!snapshot || !weekEdgeWrap || !weekGrid) return;
    if (conveyor.active || conveyor.snapping) return;
    const newCol = weekGrid.querySelector(".day-col:not(.mobile-hidden)");
    if (!newCol) return;
    const wrapRect = weekEdgeWrap.getBoundingClientRect();
    const travel = Math.max(wrapRect.width, snapshot.wrapWidth) + 14;
    const startDx = Math.max(-travel * 0.45, Math.min(travel * 0.45, snapshot.currentOffset || 0));
    const lockedHeight = Math.max(snapshot.colHeight, newCol.getBoundingClientRect().height);
    if (lockedHeight > 0) weekEdgeWrap.style.minHeight = `${Math.ceil(lockedHeight)}px`;

    snapshot.clone.style.transition = "none";
    snapshot.clone.style.willChange = "transform";
    snapshot.clone.style.transform = `translate3d(${startDx}px, 0, 0)`;
    newCol.style.transition = "none";
    newCol.style.willChange = "transform";
    newCol.style.transform = `translate3d(${dir * travel + startDx}px, 0, 0)`;
    newCol.style.opacity = "1";

    const ghostLayer = document.createElement("div");
    ghostLayer.className = "week-slide-ghost-layer";
    ghostLayer.setAttribute("aria-hidden", "true");
    ghostLayer.appendChild(snapshot.clone);
    weekEdgeWrap.insertBefore(ghostLayer, weekGrid);
    weekSlide.ghostLayer = ghostLayer;
    weekSlide.active = true;
    weekGrid.classList.add("is-week-sliding");

    void newCol.offsetWidth;
    void snapshot.clone.offsetWidth;
    const thisLayer = ghostLayer;
    const finishAll = () => {
      if (weekSlide.ghostLayer !== thisLayer) return;
      cleanupWeekSlide(true);
    };
    weekSlide.rafId = requestAnimationFrame(() => {
      weekSlide.rafId = null;
      if (weekSlide.ghostLayer !== thisLayer) return;
      const trVal = `transform 300ms ${WEEK_SLIDE_EASING}`;
      snapshot.clone.style.transition = trVal;
      newCol.style.transition = trVal;
      snapshot.clone.style.transform = `translate3d(${-dir * travel}px, 0, 0)`;
      newCol.style.transform = "translate3d(0, 0, 0)";
      const endHandler = (e) => {
        if (e.target === newCol && e.propertyName === "transform") finishAll();
      };
      weekSlide.endNode = newCol;
      weekSlide.endHandler = endHandler;
      newCol.addEventListener("transitionend", endHandler);
    });
    weekSlide.cleanupTimer = setTimeout(finishAll, 420);
  }

  // The strip is a date picker, independent of the seven loaded day columns.
  // Keep eight weeks on each side and recycle only the far end during scrolling.
  const stripPadding = 56;
  let stripStart = "";
  let stripWidth = 0;
  let stripLang = "";
  let stripFrame = 0;

  function makeDateChip(date) {
    const b = document.createElement("button");
    const weekday = (new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7;
    b.type = "button";
    b.className = "chip-btn";
    b.dataset.date = date;
    b.textContent = tr("days")[weekday] + " " + date.slice(8);
    b.title = tr("days")[weekday] + " " + date.split("-").reverse().join(".");
    b.setAttribute("aria-label", b.title);
    b.setAttribute("aria-pressed", "false");
    return b;
  }

  function dateChip(date) {
    return dayStrip.querySelector('[data-date="' + date + '"]');
  }

  function markDateChip() {
    const selected = state.weekData.days[state.mobileDayIdx]?.date;
    const prev = dayStrip.querySelector(".active");
    const next = dateChip(selected);
    if (prev && prev !== next) {
      prev.classList.remove("active");
      prev.setAttribute("aria-pressed", "false");
    }
    if (next) {
      next.classList.add("active");
      next.setAttribute("aria-pressed", "true");
    } else if (dayIndicator.parentElement === dayStrip) {
      dayIndicator.remove();
    }
  }

  function positionStrip() {
    if (!dayStrip.clientWidth || !state.weekData) return;
    const selected = state.weekData.days[state.mobileDayIdx];
    if (!selected) return;
    const reset = !dateChip(selected.date) || stripLang !== state.lang;
    if (reset) {
      stripLang = state.lang;
      stripStart = shiftIsoDate(state.weekData.monday, -stripPadding);
      const fragment = document.createDocumentFragment();
      for (let i = 0; i < 2 * stripPadding + 7; i++) {
        fragment.appendChild(makeDateChip(shiftIsoDate(stripStart, i)));
      }
      dayStrip.replaceChildren(fragment);
    }
    if (reset || stripWidth !== dayStrip.clientWidth) {
      stripWidth = dayStrip.clientWidth;
      const first = dateChip(state.weekData.monday) || dateChip(selected.date);
      dayStrip.scrollLeft = first.offsetLeft;
    }
    markDateChip();
  }

  dayStrip.addEventListener("scroll", () => {
    if (stripFrame) return;
    stripFrame = requestAnimationFrame(() => {
      stripFrame = 0;
      const width = dayStrip.clientWidth;
      if (!width || !stripStart) return;
      const left = dayStrip.scrollLeft;
      const room = dayStrip.scrollWidth - width;
      const dir = left < width * 2 ? -1 : room - left < width * 2 ? 1 : 0;
      if (dir) {
        const chips = dayStrip.querySelectorAll(".chip-btn");
        const count = 42;
        const anchor = chips[stripPadding];
        const before = anchor.getBoundingClientRect().left;
        const fragment = document.createDocumentFragment();
        for (let i = 0; i < count; i++) {
          const offset = dir < 0 ? i - count : chips.length + i;
          fragment.appendChild(makeDateChip(shiftIsoDate(stripStart, offset)));
          chips[dir < 0 ? chips.length - 1 - i : i].remove();
        }
        stripStart = shiftIsoDate(stripStart, dir * count);
        if (dir < 0) dayStrip.prepend(fragment);
        else dayStrip.append(fragment);
        dayStrip.scrollLeft += anchor.getBoundingClientRect().left - before;
        markDateChip();
        syncDayIndicator(false, false);
      }
    });
  }, { passive: true });

  function syncDayIndicator(animate = false, reveal = true) {
    if (!state.weekData || conveyor.active || conveyor.snapping) return;
    const mobile = compactWeek.matches;
    const host = mobile ? dayStrip : weekGrid;
    const target = host.querySelector(mobile ? ".chip-btn.active" : ".day-head.active");
    if (!target || !target.offsetWidth) return;

    // Measure in the scroll container's coordinates, including rolling-week dividers.
    const box = target.getBoundingClientRect();
    const base = host.getBoundingClientRect();
    const left = box.left - base.left + host.scrollLeft;
    const top = box.top - base.top + host.scrollTop;
    const moved = dayIndicator.parentElement !== host;
    const previous = dayIndicator.dataset.selectedDate;
    const date = state.weekData.days[state.mobileDayIdx].date;
    dayIndicator.dataset.selectedDate = date;
    const enter = mobile && previous && previous !== date && animate && !reducedMotion.matches;
    const priorBox = dayIndicator.getBoundingClientRect();
    if (moved) host.appendChild(dayIndicator);
    dayIndicator.style.width = box.width + "px";
    dayIndicator.style.height = box.height + "px";
    // When the previous date is far outside the viewport, enter from the nearer edge.
    if (enter && (moved || priorBox.right < base.left || priorBox.left > base.right)) {
      const edge = host.scrollLeft + (previous < date ? -box.width : host.clientWidth);
      dayIndicator.classList.add("no-anim");
      dayIndicator.style.transform = "translate3d(" + edge + "px," + top + "px,0)";
      void dayIndicator.offsetWidth;
    }
    const smooth = enter || (animate && !moved && !reducedMotion.matches);
    dayIndicator.classList.toggle("no-anim", !smooth);
    dayIndicator.style.transform = "translate3d(" + left + "px," + top + "px,0)";
    dayIndicator.classList.add("is-ready");

    // Scroll only the strip. Never move the page to reveal a selected day.
    if (mobile && reveal && host.scrollWidth > host.clientWidth) {
      const start = Math.max(left + box.width - host.clientWidth, Math.min(left, host.scrollLeft));
      host.scrollTo({ left: start, behavior: smooth ? "smooth" : "instant" });
    }
  }

  function selectWeekDay(index, dir = 0, animate = true) {
    if (!state.weekData?.days[index] || conveyor.active || conveyor.snapping) return;
    const mobileSnap = (compactWeek.matches && dir && animate && !reducedMotion.matches)
      ? captureMobileDaySnapshot()
      : null;
    if (mobileSnap) cleanupWeekSlide(false);
    state.mobileDayIdx = index;
    positionStrip();
    weekGrid.querySelectorAll(".day-col").forEach((col, i) => {
      const active = i === index;
      const head = col.querySelector(".day-head");
      head.classList.toggle("active", active);
      head.setAttribute("aria-pressed", String(active));
      col.classList.toggle("mobile-hidden", !active);
      col.classList.remove("day-slide-next", "day-slide-prev");
      if (active && dir && compactWeek.matches && !reducedMotion.matches && !mobileSnap) {
        col.classList.add(dir > 0 ? "day-slide-next" : "day-slide-prev");
      }
    });
    renderWeekRangeDisplay(
      document.getElementById("week-range-label"),
      state.weekData.monday,
      state.weekData.sunday,
      state.weekData.days[index].date,
    );
    syncDayIndicator(animate, !state.selectedMoveEvent);
    if (mobileSnap) runMobileDaySlide(mobileSnap, dir > 0 ? 1 : -1);
  }

  async function chooseWeekDay(e) {
    const button = e.target.closest(".mobile-day-strip .chip-btn, .day-head");
    if (!button || conveyor.active || conveyor.snapping || state.draggingEvent) return;
    const date = button.dataset.date || button.closest(".day-col")?.dataset.date;
    const current = state.weekData;
    const selected = current.days[state.mobileDayIdx]?.date;
    const move = state.selectedMoveEvent;
    const request = ++weekRequest;
    triggerUiHaptic("light");
    let data = current;
    if (!current.days.some(day => day.date === date)) {
      button.classList.add("loading-date");
      try {
        data = await api("/api/week?target_date=" + date);
      } catch (err) {
        if (request === weekRequest) showToast(err.message);
        return;
      } finally {
        button.classList.remove("loading-date");
      }
    }
    if (request !== weekRequest || state.weekData !== current || move !== state.selectedMoveEvent) return;
    const index = data.days.findIndex(day => day.date === date);
    if (index < 0) return;
    if (move) return moveSelectedToDay(data.days[index]);
    if (data === current) {
      cleanupWeekSlide(true);
      selectWeekDay(index, date === selected ? 0 : date > selected ? 1 : -1);
      return;
    }
    conveyor.prefetchPromise = null;
    conveyor.days = [];
    weekSlide.pendingBase = null;
    state.monthPinned = false;
    state.weekRef = date;
    state.mobileDayIdx = index;
    state.lastWeekShiftDir = date > selected ? 1 : -1;
    state.weekSlideDir = date > selected ? "next" : "prev";
    renderWeekFromData(data);
  }

  dayStrip.addEventListener("click", chooseWeekDay);
  weekGrid.addEventListener("click", chooseWeekDay);
  function layoutWeekDays() {
    weekGrid.querySelectorAll(".day-head").forEach(head => {
      head.disabled = compactWeek.matches;
    });
    positionStrip();
    syncDayIndicator(false, false);
  }
  // Mobile browsers also resize vertically when toolbar controls expand. Keep a slide in progress.
  let weekViewportWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    if (weekViewportWidth === window.innerWidth) return;
    weekViewportWidth = window.innerWidth;
    cleanupWeekSlide(false);
    layoutWeekDays();
  });
  document.fonts?.ready.then(layoutWeekDays);

  function renderWeekFromData(data, skipSlide = false) {
    const requestedSlideDir = !skipSlide ? state.weekSlideDir : null;
    state.weekSlideDir = null;

    const grid = document.getElementById("week-grid");
    parkActiveDragNode(grid);
    const desktopSnapshot = requestedSlideDir ? captureWeekSlideSnapshot() : null;
    const mobileSnapshot = (requestedSlideDir && !desktopSnapshot) ? captureMobileDaySnapshot() : null;
    cleanupWeekSlide(false);

    let effectiveDir = state.lastWeekShiftDir || 1;
    if (desktopSnapshot && desktopSnapshot.prevFirstDate && data.monday !== desktopSnapshot.prevFirstDate) {
      effectiveDir = data.monday > desktopSnapshot.prevFirstDate ? 1 : -1;
      state.lastWeekShiftDir = effectiveDir;
    } else if (requestedSlideDir) {
      effectiveDir = requestedSlideDir === "next" ? 1 : -1;
      state.lastWeekShiftDir = effectiveDir;
    }

    state.weekStart = data.monday;
    state.weekData = data;
    state.palette = getThemePalette();
    renderWeekRangeDisplay(
      document.getElementById("week-range-label"),
      data.monday,
      data.sunday,
      (data.days[state.mobileDayIdx] || data.days[0])?.date,
    );
    document.getElementById("demo-banner").classList.toggle("hidden", !data.has_demo_data);

    const leg = tr("legend");
    const legendOrder = ["university", "tp", "self_study", "review", "homework", "exam", "extra_course", "cancelled"];
    document.getElementById("palette-legend").innerHTML = legendOrder
      .map((k) => `<span class="legend-item"><span class="legend-dot" style="background:${state.palette[k]}"></span>${esc(leg[k] || k)}</span>`)
      .join("");

    grid.innerHTML = "";
    grid.classList.remove("slide-next", "slide-prev");
    if (requestedSlideDir && !desktopSnapshot && !mobileSnapshot && compactWeek.matches && !reducedMotion.matches) {
      void grid.offsetWidth;
      grid.classList.add(requestedSlideDir === "next" ? "slide-next" : "slide-prev");
    }
    let hasBoundary = false;
    data.days.forEach((d, idx) => {
      if (idx > 0 && data.days[idx - 1].weekday === 6 && d.weekday === 0) {
        hasBoundary = true;
        const div = buildWeekBoundaryDivider(data.days[idx - 1], d, effectiveDir);
        grid.appendChild(div);
      }
      grid.appendChild(buildDayColumnElement(d, idx !== state.mobileDayIdx));
    });
    grid.classList.toggle("has-boundary", hasBoundary);
    renderMovePickBanner();
    selectWeekDay(state.mobileDayIdx, 0, !desktopSnapshot && !mobileSnapshot);
    if (desktopSnapshot && data.monday !== desktopSnapshot.prevFirstDate) {
      runDesktopWeekSlide(desktopSnapshot, effectiveDir);
    } else if (mobileSnapshot) {
      runMobileDaySlide(mobileSnapshot, effectiveDir);
    }
  }

  let weekRequest = 0;
  async function loadWeek(preloadedData = null) {
    const request = ++weekRequest;
    syncFilterButtons();
    if (preloadedData) {
      weekSlide.pendingBase = null;
      renderWeekFromData(preloadedData, true);
      return;
    }
    const weekUrl = state.weekStart
      ? `/api/week?start_date=${state.weekStart}`
      : `/api/week?target_date=${state.weekRef}`;
    try {
      const data = await api(weekUrl);
      if (request === weekRequest) {
        weekSlide.pendingBase = null;
        renderWeekFromData(data, false);
      }
    } catch (err) {
      if (request === weekRequest) {
        weekSlide.pendingBase = null;
        state.weekSlideDir = null;
        cleanupWeekSlide(true);
      }
      throw err;
    }
  }

  function openMoveModal(ev, defaultDate, initialConflicts, defaultStart = null, defaultEnd = null) {
    const durMin = Math.max(15, toMin(hhmm(ev.end_at)) - toMin(hhmm(ev.start_at)));
    const stVal = defaultStart || hhmm(ev.start_at);
    const enVal = defaultEnd || hhmm(ev.end_at);
    const warns = (initialConflicts || []).map((c) => `<div class="warn-box">${esc(tr("overlapWarn")(c.title, hhmm(c.start_at), hhmm(c.end_at)))}</div>`).join("");
    const weekDays = (state.weekData && state.weekData.days) || [];
    const dayChips = weekDays.map((wd) =>
      `<button type="button" class="chip-btn" data-qdate="${wd.date}">${tr("days")[wd.weekday]} ${wd.date.slice(8)}</button>`
    ).join("");
    const quickTimes = ["08:30", "10:45", "14:00", "16:15", "18:00", "20:00"].map((qt) =>
      `<button type="button" class="chip-btn" data-qtime="${qt}">${qt}</button>`
    ).join("");

    const absCnt = Number(ev.subject_absences || 0);
    const isAbsent = ev.attendance_status === "absent";
    const absThr = getAbsenceThreshold();
    const absBannerCls = absCnt >= absThr ? "danger" : (absCnt >= 1 ? "warn" : "");
    const absBlock = isUniClass(ev) ? `
      <div class="absence-banner ${absBannerCls}" id="modal-abs-banner">
        <div>
          <b id="modal-abs-label">${esc(tr("absencesCount")(absCnt))}</b>
          ${ev.subject_id ? ` · <button type="button" class="subject-link" id="modal-open-subj">${esc(ev.subject_name || tr("openSubjectBtn"))}</button>` : ""}
        </div>
        <button type="button" class="btn btn-sm ${isAbsent ? "btn-ghost" : "btn-danger-soft"}" id="btn-toggle-absence">
          ${esc(isAbsent ? tr("absenceUndoBtn") : tr("absenceBtn"))}
        </button>
      </div>
    ` : (ev.subject_id ? `<div style="margin-bottom:8px"><button type="button" class="subject-link" id="modal-open-subj">${esc(tr("openSubjectBtn"))}: ${esc(ev.subject_name || "")}</button></div>` : "");

    openModal(ev.title, `
      ${absBlock}
      ${warns}
      <form id="move-form" class="stack">
        ${dayChips ? `<div class="quick-chips-label">${tr("quickDay")}</div><div class="quick-chips">${dayChips}</div>` : ""}
        <div class="quick-chips-label">${tr("quickTime")}</div>
        <div class="quick-chips">${quickTimes}</div>
        <div class="form-grid">
          <label>${tr("dateLbl")}<input class="input" name="date" type="date" value="${esc(defaultDate || ev.start_at.slice(0, 10))}" required /></label>
          <label>${tr("roomLbl")}<input class="input" name="room" type="text" value="${esc(ev.room || "")}" /></label>
          <label>${tr("startLbl")}<input class="input" name="start" type="time" value="${esc(stVal)}" required /></label>
          <label>${tr("endLbl")}<input class="input" name="end" type="time" value="${esc(enVal)}" required /></label>
        </div>
        <div id="move-conflict-box"></div>
        <div class="btn-row">
          <button class="btn btn-primary" type="submit">${tr("saveMoveBtn")}</button>
          <button class="btn btn-danger-soft" type="button" id="btn-cancel-ev">${tr("cancelEvBtn")}</button>
          <button class="btn btn-danger-soft" type="button" id="btn-delete-ev">${themeIcon("trash")} ${esc(tr("deleteEvBtn"))}</button>
        </div>
      </form>
    `);

    const openSubjBtn = document.getElementById("modal-open-subj");
    if (openSubjBtn) {
      openSubjBtn.addEventListener("click", () => openSubjectDetailModal(ev.subject_id, ev.subject_name));
    }

    const absBtn = document.getElementById("btn-toggle-absence");
    if (absBtn) {
      absBtn.addEventListener("click", async () => {
        try {
          const res = await api(`/api/events/${ev.id}/absence`, { method: "POST", json: {} });
          ev.attendance_status = res.attendance_status;
          ev.subject_absences = res.subject_absences;
          const banner = document.getElementById("modal-abs-banner");
          const absThrLive = getAbsenceThreshold();
          banner.className = `absence-banner ${res.subject_absences >= absThrLive ? "danger" : (res.subject_absences >= 1 ? "warn" : "")}`;
          document.getElementById("modal-abs-label").textContent = tr("absencesCount")(res.subject_absences);
          const nowAbs = res.attendance_status === "absent";
          absBtn.textContent = nowAbs ? tr("absenceUndoBtn") : tr("absenceBtn");
          absBtn.className = `btn btn-sm ${nowAbs ? "btn-ghost" : "btn-danger-soft"}`;
          showToast(tr("absencesCount")(res.subject_absences));
          await refreshAll();
        } catch (err) { showToast(err.message); }
      });
    }

    const form = document.getElementById("move-form");
    form.querySelectorAll("[data-qdate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        form.elements.date.value = btn.dataset.qdate;
        form.querySelectorAll("[data-qdate]").forEach((x) => x.classList.toggle("active", x === btn));
      });
    });
    form.querySelectorAll("[data-qtime]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = toMin(btn.dataset.qtime);
        form.elements.start.value = fromMin(s);
        form.elements.end.value = fromMin(s + durMin);
        form.querySelectorAll("[data-qtime]").forEach((x) => x.classList.toggle("active", x === btn));
      });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const ns = `${fd.get("date")}T${fd.get("start")}`;
      const ne = `${fd.get("date")}T${fd.get("end")}`;
      try {
        const res = await api(`/api/events/${ev.id}/move`, {
          method: "POST",
          json: { new_start_at: ns, new_end_at: ne, new_room: fd.get("room"), force: initialConflicts.length > 0 },
        });
        if (res.requires_confirmation) {
          document.getElementById("move-conflict-box").innerHTML = res.conflicts
            .map((c) => `<div class="warn-box">${esc(tr("conflictWarn")(c.title, hhmm(c.start_at), hhmm(c.end_at)))}</div>`)
            .join("");
          initialConflicts = res.conflicts;
          return;
        }
        state.lastChangeGroupId = res.change_group_id;
        closeModal();
        showToast(res.in_place ? tr("roomUpdatedToast") : tr("movedKeepToast"));
        await refreshAll();
      } catch (err) { showToast(err.message); }
    });
    document.getElementById("btn-cancel-ev").addEventListener("click", async () => {
      const res = await api(`/api/events/${ev.id}/cancel`, { method: "POST" });
      state.lastChangeGroupId = res.change_group_id;
      closeModal();
      showToast(tr("cancelledToast"));
      await refreshAll();
    });
    const delModalBtn = document.getElementById("btn-delete-ev");
    if (delModalBtn) {
      delModalBtn.addEventListener("click", async () => {
        try {
          await api(`/api/events/${ev.id}`, { method: "DELETE" });
          closeModal();
          showToast(tr("deletedToast"));
          await refreshAll();
        } catch (err) { showToast(err.message); }
      });
    }
  }

  function openAddEventModal() {
    const d = state.weekRef || new Date().toISOString().slice(0, 10);
    openModal(tr("addEventBtn"), `
      <form id="add-ev-form" class="stack">
        <label>Title<input class="input" name="title" required placeholder="TD Électronique" /></label>
        <div class="form-grid">
          <label>Type
            <select class="input" name="event_type">
              <option value="TD">TD</option><option value="TP">TP</option><option value="CM">CM</option>
              <option value="self_study">Self-study</option><option value="homework">Homework / CR</option>
              <option value="review">Review</option><option value="extra_course">Extra</option>
            </select>
          </label>
          <label>${tr("roomLbl")}<input class="input" name="room" placeholder="B204" /></label>
          <label>${tr("dateLbl")}<input class="input" name="date" type="date" value="${esc(d)}" required /></label>
          <label>Mode
            <select class="input" name="attendance_mode">
              <option value="in_person">${tr("inPersonShort")}</option><option value="self_study">${tr("selfCm")}</option>
            </select>
          </label>
          <label>${tr("startLbl")}<input class="input" name="start" type="time" value="10:45" required /></label>
          <label>${tr("endLbl")}<input class="input" name="end" type="time" value="12:45" required /></label>
        </div>
        <button class="btn btn-primary" type="submit">${tr("addEventBtn")}</button>
      </form>
    `);
    document.getElementById("add-ev-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const res = await api("/api/events", {
          method: "POST",
          json: {
            title: fd.get("title"), event_type: fd.get("event_type"),
            attendance_mode: fd.get("attendance_mode"), room: fd.get("room"),
            start_at: `${fd.get("date")}T${fd.get("start")}`,
            end_at: `${fd.get("date")}T${fd.get("end")}`,
            auto_plan: true,
          },
        });
        if (res.auto_plan) showAutoPlan(res.auto_plan);
        closeModal();
        await refreshAll();
      } catch (err) { showToast(err.message); }
    });
  }

  // =========================================================================
  // 3. MONTH (Smooth full-width slide + Filters + DnD) & SEMESTERS
  // =========================================================================
  const MONTH_SLIDE_DURATION = 330;
  const MONTH_SLIDE_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
  const monthSlide = {
    active: false,
    animations: [],
    ghostLayer: null,
    cleanupTimer: null,
    rafId: null,
    endNode: null,
    endHandler: null,
  };
  let monthRequest = 0;

  function cleanupMonthSlide() {
    if (monthSlide.rafId) {
      cancelAnimationFrame(monthSlide.rafId);
      monthSlide.rafId = null;
    }
    if (monthSlide.endNode && monthSlide.endHandler) {
      monthSlide.endNode.removeEventListener("transitionend", monthSlide.endHandler);
    }
    monthSlide.endNode = null;
    monthSlide.endHandler = null;
    if (monthSlide.cleanupTimer) {
      clearTimeout(monthSlide.cleanupTimer);
      monthSlide.cleanupTimer = null;
    }
    if (monthSlide.animations.length) {
      monthSlide.animations.forEach((anim) => {
        try { anim.cancel(); } catch {}
      });
      monthSlide.animations = [];
    }
    if (monthSlide.ghostLayer) {
      monthSlide.ghostLayer.remove();
      monthSlide.ghostLayer = null;
    }
    const grid = document.getElementById("month-grid");
    if (grid) {
      grid.classList.remove("is-month-sliding");
      grid.style.transition = "";
      grid.style.transform = "";
      grid.style.opacity = "";
      grid.style.willChange = "";
    }
    const wrap = document.getElementById("month-edge-wrap");
    if (wrap) {
      wrap.style.minHeight = "";
    }
    monthSlide.active = false;
  }

  function captureMonthSlideSnapshot() {
    if (reducedMotion.matches) return null;
    const semView = document.getElementById("view-semesters");
    const wrap = document.getElementById("month-edge-wrap");
    const grid = document.getElementById("month-grid");
    if (!semView || !semView.classList.contains("active") || !wrap || !grid) return null;
    if (!grid.childElementCount) return null;
    const wrapRect = wrap.getBoundingClientRect();
    const gridRect = grid.getBoundingClientRect();
    if (!wrapRect.width || !gridRect.height) return null;
    const clone = makeSafeGhostClone(grid);
    clone.style.transform = "";
    clone.style.transition = "";
    clone.style.opacity = "";
    clone.style.willChange = "";
    return {
      wrapWidth: wrapRect.width,
      gridHeight: gridRect.height,
      currentOffset: gridRect.left - wrapRect.left,
      clone,
    };
  }

  function runMonthSlide(snapshot, dir) {
    if (!snapshot) return;
    const wrap = document.getElementById("month-edge-wrap");
    const grid = document.getElementById("month-grid");
    if (!wrap || !grid) return;
    const wrapRect = wrap.getBoundingClientRect();
    const travel = Math.max(wrapRect.width, snapshot.wrapWidth) + 16;
    const startDx = Math.max(-travel * 0.45, Math.min(travel * 0.45, snapshot.currentOffset || 0));
    const lockedHeight = Math.max(snapshot.gridHeight, grid.getBoundingClientRect().height);
    if (lockedHeight > 0) wrap.style.minHeight = `${Math.ceil(lockedHeight)}px`;

    snapshot.clone.style.transition = "none";
    snapshot.clone.style.willChange = "transform";
    snapshot.clone.style.transform = `translate3d(${startDx}px, 0, 0)`;
    grid.style.transition = "none";
    grid.style.willChange = "transform";
    grid.style.transform = `translate3d(${dir * travel + startDx}px, 0, 0)`;
    grid.style.opacity = "1";

    const ghostLayer = document.createElement("div");
    ghostLayer.className = "month-slide-ghost-layer";
    ghostLayer.setAttribute("aria-hidden", "true");
    ghostLayer.appendChild(snapshot.clone);
    wrap.insertBefore(ghostLayer, grid);
    monthSlide.ghostLayer = ghostLayer;
    monthSlide.active = true;
    grid.classList.add("is-month-sliding");

    void grid.offsetWidth;
    void snapshot.clone.offsetWidth;
    const thisLayer = ghostLayer;
    const finishAll = () => {
      if (monthSlide.ghostLayer !== thisLayer) return;
      cleanupMonthSlide();
    };
    monthSlide.rafId = requestAnimationFrame(() => {
      monthSlide.rafId = null;
      if (monthSlide.ghostLayer !== thisLayer) return;
      const trVal = `transform ${MONTH_SLIDE_DURATION}ms ${MONTH_SLIDE_EASING}`;
      snapshot.clone.style.transition = trVal;
      grid.style.transition = trVal;
      snapshot.clone.style.transform = `translate3d(${-dir * travel}px, 0, 0)`;
      grid.style.transform = "translate3d(0, 0, 0)";
      const endHandler = (e) => {
        if (e.target === grid && e.propertyName === "transform") finishAll();
      };
      monthSlide.endNode = grid;
      monthSlide.endHandler = endHandler;
      grid.addEventListener("transitionend", endHandler);
    });
    monthSlide.cleanupTimer = setTimeout(finishAll, MONTH_SLIDE_DURATION + 140);
  }

  async function loadMonthAndSemesters(force = false) {
    syncFilterButtons();
    if (!state.monthPinned && state.weekRef) {
      state.monthYear = Number(state.weekRef.slice(0, 4));
      state.monthNum = Number(state.weekRef.slice(5, 7));
    }
    const y = Number(state.monthYear);
    const m = Number(state.monthNum);
    const mKey = `${y}-${m}`;
    const reqEpoch = state.cacheEpoch;
    const reqId = ++monthRequest;

    const pendingSlideDir = state.monthSlideDir;
    state.monthSlideDir = null;
    const slideSnapshot = pendingSlideDir ? captureMonthSlideSnapshot() : null;

    let mData = !force ? state.monthCache[mKey] : null;
    let sData = !force ? state.semestersCache : null;
    const tasks = [];
    if (!mData) tasks.push(api(`/api/month?year=${y}&month=${m}`).then((res) => { mData = res; }));
    if (!sData) tasks.push(api("/api/semesters").then((res) => { sData = res; }));
    try {
      if (tasks.length) await Promise.all(tasks);
    } catch (err) {
      if (reqId === monthRequest) cleanupMonthSlide();
      throw err;
    }
    if (reqEpoch === state.cacheEpoch) {
      state.monthCache[mKey] = mData;
      state.semestersCache = sData;
    }

    if (reqId !== monthRequest || y !== state.monthYear || m !== state.monthNum) return;
    state.monthData = mData;
    const pal = getThemePalette();
    state.palette = pal;
    const mName = (tr("months") || [])[mData.month - 1] || `${mData.month}`;
    renderMonthDisplay(document.getElementById("month-label"), mName, mData.year);

    const wdWrap = document.getElementById("month-weekdays");
    wdWrap.classList.add("has-wk-col");
    wdWrap.innerHTML = `<div class="month-wk-head">${esc(tr("weekColHead"))}</div>` + tr("days").map((dn) => `<div>${esc(dn)}</div>`).join("");

    const grid = document.getElementById("month-grid");
    grid.classList.add("has-wk-col");
    cleanupMonthSlide();
    parkActiveDragNode(grid);
    grid.innerHTML = "";
    const todayIso = (state.todayData && state.todayData.date) || new Date().toISOString().slice(0, 10);
    const firstDow = (new Date(mData.year, mData.month - 1, 1).getDay() + 6) % 7;
    const totalDays = Number(mData.end_date.slice(8));
    const totalCells = Math.ceil((firstDow + totalDays) / 7) * 7;

    const eventsByDate = {};
    (mData.events || []).forEach((ev) => {
      if (!passesFilters(ev)) return;
      const key = (ev.start_at || "").slice(0, 10);
      if (!eventsByDate[key]) eventsByDate[key] = [];
      eventsByDate[key].push(ev);
    });
    const examsByDate = {};
    if (!state.filters.hideUni) {
      (mData.exams || []).forEach((ex) => {
        if (!ex.exam_at) return;
        const key = ex.exam_at.slice(0, 10);
        if (!examsByDate[key]) examsByDate[key] = [];
        examsByDate[key].push(ex);
      });
    }

    const frag = document.createDocumentFragment();
    for (let cellIdx = 0; cellIdx < totalCells; cellIdx++) {
      const day = cellIdx - firstDow + 1;
      if (cellIdx % 7 === 0) {
        const clampedDay = Math.max(1, Math.min(totalDays, day));
        const rowIso = `${mData.year}-${String(mData.month).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
        const wkNum = isoWeekNumber(rowIso);
        const wkBtn = document.createElement("button");
        wkBtn.type = "button";
        wkBtn.className = "month-wk-num";
        wkBtn.title = `${tr("weekNumShort")}${wkNum}`;
        wkBtn.textContent = `S${wkNum}`;
        wkBtn.addEventListener("click", async (e) => {
          e.stopPropagation();
          weekSlide.pendingBase = null;
          state.weekStart = null;
          state.weekRef = rowIso;
          switchTab("week");
          await loadWeek();
        });
        frag.appendChild(wkBtn);
      }
      if (day < 1 || day > totalDays) {
        frag.appendChild(document.createElement("div"));
        continue;
      }
      const ds = `${mData.year}-${String(mData.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const evs = eventsByDate[ds] || [];
      const exs = examsByDate[ds] || [];

      const cell = document.createElement("div");
      cell.className = `month-cell${ds === todayIso ? " is-today" : ""}`;
      cell.dataset.date = ds;

      const dnum = document.createElement("span");
      dnum.className = "dnum";
      dnum.textContent = String(day);
      cell.appendChild(dnum);

      const shownItems = [];
      exs.forEach((x) => shownItems.push({ kind: "exam", obj: x }));
      evs.forEach((e) => shownItems.push({ kind: "ev", obj: e }));

      shownItems.slice(0, 3).forEach((item) => {
        const pill = document.createElement("span");
        if (item.kind === "exam") {
          pill.className = "month-dot exam-dot";
          pill.textContent = `${themeMark("exam")} ${item.obj.title}`;
        } else {
          const ev = item.obj;
          const absCnt = Number(ev.subject_absences || 0);
          const danger = ev.status === "active" && isUniClass(ev) && absCnt >= getAbsenceThreshold();
          pill.className = `month-dot${danger ? " absent-danger" : ""}`;
          pill.style.borderLeftColor = eventColor(ev, pal);
          if (ev.status !== "active") {
            pill.style.opacity = "0.55";
            pill.style.textDecoration = "line-through";
          }
          pill.textContent = `${hhmm(ev.start_at)} ${ev.title}`;
          if (ev.status === "active" && ev.source_layer !== "auto_sunday_prog") {
            pill.draggable = true;
            pill.addEventListener("dragstart", (e) => {
              e.stopPropagation();
              state.draggingEvent = ev;
              e.dataTransfer.setData("text/plain", String(ev.id));
              e.dataTransfer.effectAllowed = "move";
              setDragEdgeMode("month-edge-wrap", true);
            });
            pill.addEventListener("dragend", () => {
              cancelEdgeScroll();
              setDragEdgeMode("month-edge-wrap", false);
              clearDropIndicators();
              state.draggingEvent = null;
              state.justDraggedAt = Date.now();
            });
            pill.addEventListener("click", (e) => {
              e.stopPropagation();
              if (touchDragState || Date.now() - state.justDraggedAt < 250) return;
              openMoveModal(ev, ds, []);
            });
            setupTouchDrag(pill, ev, { date: ds }, "month");
          }
        }
        cell.appendChild(pill);
      });

      if (shownItems.length > 3) {
        const more = document.createElement("span");
        more.className = "month-more";
        more.textContent = `+${shownItems.length - 3}`;
        cell.appendChild(more);
      }

      cell.addEventListener("dragover", (e) => {
        e.preventDefault();
        cell.classList.add("drop-hover");
      });
      cell.addEventListener("dragleave", () => cell.classList.remove("drop-hover"));
      cell.addEventListener("drop", async (e) => {
        e.preventDefault();
        const orig = state.draggingEvent;
        cancelEdgeScroll();
        setDragEdgeMode("month-edge-wrap", false);
        clearDropIndicators();
        state.draggingEvent = null;
        state.justDraggedAt = Date.now();
        if (!orig || orig.status !== "active") return;
        const dayEvs = (eventsByDate[ds] || []).filter((x) => x.status === "active");
        const slot = computeSmartDropSlot(dayEvs, orig, -1, ds);
        await executeSmartMove(orig, slot);
      });

      cell.addEventListener("click", async () => {
        if (Date.now() - state.justDraggedAt < 250) return;
        state.weekStart = null;
        state.weekRef = ds;
        state.mobileDayIdx = (new Date(mData.year, mData.month - 1, day).getDay() + 6) % 7;
        switchTab("week");
        await refreshAll();
      });
      frag.appendChild(cell);
    }
    grid.appendChild(frag);
    if (slideSnapshot && pendingSlideDir) {
      runMonthSlide(slideSnapshot, pendingSlideDir === "next" ? 1 : -1);
    }

    const sc = document.getElementById("semester-cards");
    const semList = sData.semesters || [];
    const semSig = JSON.stringify(semList.map((s) => [s.id, s.status, s.is_current, s.final_grade, s.event_count, s.exam_count, state.lang, state.theme]));
    if (force || !sc.childElementCount || semSig !== state.lastSemestersSig) {
      state.lastSemestersSig = semSig;
      sc.innerHTML = "";
      semList.forEach((s) => {
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `
        <div class="card-row" style="margin:0">
          <b>${s.status === "archived" ? `${themeMark("semArchive")} ` : ""}${esc(s.code)} — ${esc(s.title)}</b>
          <span class="badge ${s.status === "archived" ? "ok" : ""}">${s.final_grade != null ? `${s.final_grade}/20` : (s.is_current ? tr("activeLbl") : s.status)}</span>
        </div>
        <div class="tiny muted">${tr("eventsLbl")}: ${s.event_count} · ${tr("examsLbl")}: ${s.exam_count}</div>
        <div class="btn-row">
          <button class="btn btn-sm btn-ghost" data-act="switch">${tr("switchBtn")}</button>
          ${s.status !== "archived"
            ? `<button class="btn btn-sm btn-primary" data-act="finish">${tr("finishBtn")}</button>`
            : `<button class="btn btn-sm btn-ghost" data-act="reopen">${tr("reopenBtn")}</button>`}
        </div>
      `;
      card.querySelector('[data-act="switch"]').addEventListener("click", async () => {
        await api(`/api/semesters/${s.id}/activate`, { method: "POST" });
        await refreshAll();
      });
      const reopenBtn = card.querySelector('[data-act="reopen"]');
      if (reopenBtn) {
        reopenBtn.addEventListener("click", async () => {
          await api(`/api/semesters/${s.id}/reopen`, { method: "POST" });
          await refreshAll();
        });
      }
      const finBtn = card.querySelector('[data-act="finish"]');
      if (finBtn) {
        finBtn.addEventListener("click", () => {
          openModal(s.code, `
            <form id="fin-sem-form" class="stack">
              <label>0–20<input class="input" name="grade" type="number" step="0.01" min="0" max="20" placeholder="15.4" /></label>
              <button class="btn btn-primary" type="submit">✓ ${tr("finishBtn")}</button>
            </form>
          `);
          document.getElementById("fin-sem-form").addEventListener("submit", async (e) => {
            e.preventDefault();
            const g = new FormData(e.target).get("grade");
            await api(`/api/semesters/${s.id}/complete`, { method: "POST", json: { final_grade: g ? Number(g) : null } });
            closeModal();
            invalidateViewCaches();
            await loadMonthAndSemesters(true);
            await loadToday();
          });
        });
      }
      sc.appendChild(card);
    });
    }
    state.tabLoadedAt.semesters = Date.now();
    setTimeout(() => {
      if (state.tab !== "semesters" || reqEpoch !== state.cacheEpoch) return;
      const adj = [
        m === 1 ? [y - 1, 12] : [y, m - 1],
        m === 12 ? [y + 1, 1] : [y, m + 1],
      ];
      adj.forEach(([ay, am]) => {
        const ak = `${ay}-${am}`;
        if (!state.monthCache[ak]) {
          api(`/api/month?year=${ay}&month=${am}`).then((res) => {
            if (reqEpoch === state.cacheEpoch) state.monthCache[ak] = res;
          }).catch(() => {});
        }
      });
    }, 150);
  }

  function openNewSemesterModal() {
    openModal(tr("newSemesterBtn"), `
      <form id="new-sem-form" class="stack">
        <label>Code (S5)<input class="input" name="code" required placeholder="S5" /></label>
        <label>Title<input class="input" name="title" placeholder="L3 E3A · S5" /></label>
        <button class="btn btn-primary" type="submit">${tr("newSemInline")}</button>
      </form>
    `);
    document.getElementById("new-sem-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await api("/api/semesters", { method: "POST", json: { code: fd.get("code"), title: fd.get("title"), activate: true } });
        closeModal();
        await refreshAll();
      } catch (err) { showToast(err.message); }
    });
  }

  // =========================================================================
  // 3.5 PROGRESS & GRADES (per-subject, semester, annual /20)
  // =========================================================================
  function gradeStatusClass(avg) {
    if (avg == null) return "pass";
    if (avg >= 14) return "target";
    if (avg >= 10) return "pass";
    return "risk";
  }

  function fmt20(v) {
    return v == null ? "—" : `${Number(v).toFixed(2).replace(/\.00$/, "")}/20`;
  }

  function buildSparklineSvg(grades) {
    if (!grades || grades.length < 2) return "";
    const w = 260, h = 48, pad = 6;
    const pts = grades.map((g, i) => {
      const x = pad + (i / (grades.length - 1)) * (w - pad * 2);
      const y = pad + (1 - Math.max(0, Math.min(20, Number(g.score_20))) / 20) * (h - pad * 2);
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), s: Number(g.score_20) };
    });
    const yGoal = Number((pad + (1 - 14 / 20) * (h - pad * 2)).toFixed(1));
    const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
    const dots = pts.map((p) => {
      const col = p.s >= 14 ? "#58b091" : (p.s >= 10 ? "#c9a25e" : "#d6495c");
      return `<circle cx="${p.x}" cy="${p.y}" r="3.4" fill="${col}" stroke="var(--surface-solid)" stroke-width="1.2" />`;
    }).join("");
    return `
      <svg class="grade-sparkline" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="${yGoal}" x2="${w}" y2="${yGoal}" stroke="rgba(201,162,94,0.45)" stroke-dasharray="3 3" stroke-width="1" />
        <polyline fill="none" stroke="var(--steel)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${poly}" />
        ${dots}
      </svg>`;
  }

  function openEditGradeModal(g) {
    const examPresets = ["Partiel", "CC", "CC1", "CC2", "Examen", "TP", "Oral"];
    const curExam = String(g.exam_title || "").trim();
    const isCustomExam = Boolean(curExam && !examPresets.includes(curExam));
    const examOptsHtml = examPresets.map((opt) => `<option value="${opt}"${curExam === opt ? " selected" : ""}>${opt}</option>`).join("")
      + `<option value="__custom__"${isCustomExam ? " selected" : ""}>…</option>`;
    openModal(tr("editGradeTitle"), `
      <form id="grade-edit-form" class="form-grid">
        <label style="grid-column:1/-1"><span>${tr("gradeSubjectLbl")}</span>
          <input class="input" name="subject_name" list="grade-subjects-list" required value="${esc(g.subject_name)}" />
        </label>
        <label><span>${tr("gradeScoreLbl")}</span>
          <input class="input" name="score" type="number" step="0.25" min="0" max="${g.max_score || 20}" required value="${esc(g.score)}" />
        </label>
        <label><span>${tr("gradeExamLbl")}</span>
          <select class="input" name="exam_type" id="grade-edit-exam-select">${examOptsHtml}</select>
          <input class="input${isCustomExam ? "" : " hidden"}" name="exam_custom" id="grade-edit-exam-custom" type="text" value="${isCustomExam ? esc(curExam) : ""}" placeholder="DS / Projet" style="margin-top:4px" />
        </label>
        <label><span>${tr("gradeWeightLbl")}</span>
          <input class="input" name="weight" type="number" step="0.1" min="0.1" value="${esc(g.weight)}" />
        </label>
        <label><span>${tr("gradeDateLbl")}</span>
          <input class="input" name="graded_at" type="date" value="${esc(g.graded_at)}" />
        </label>
        <button class="btn btn-primary" type="submit" style="grid-column:1/-1">${tr("saveBtn")}</button>
      </form>
    `);
    const editExSel = document.getElementById("grade-edit-exam-select");
    const editExCust = document.getElementById("grade-edit-exam-custom");
    if (editExSel && editExCust) {
      editExSel.addEventListener("change", () => {
        const show = editExSel.value === "__custom__";
        editExCust.classList.toggle("hidden", !show);
        if (show) editExCust.focus();
      });
    }
    document.getElementById("grade-edit-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const exType = String(fd.get("exam_type") || "");
      const exTitle = exType === "__custom__" ? String(fd.get("exam_custom") || "").trim() : exType;
      try {
        const res = await api(`/api/grades/${g.id}`, {
          method: "PUT",
          json: {
            subject_name: String(fd.get("subject_name") || "").trim(),
            score: Number(fd.get("score")),
            exam_title: exTitle,
            weight: Number(fd.get("weight") || 1),
            graded_at: String(fd.get("graded_at") || "") || null,
          },
        });
        closeModal();
        showToast(tr("gradeSaved"));
        renderProgress(res.progress);
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  function renderProgress(data) {
    state.progressData = data;
    const sum = data.summary || {};
    const semCode = (data.semester && data.semester.code) || "S4";
    const dateIn = document.getElementById("grade-date-input");
    if (dateIn && !dateIn.value) {
      dateIn.value = (state.todayData && state.todayData.date) || new Date().toISOString().slice(0, 10);
    }

    // Autocomplete subjects
    const dl = document.getElementById("grade-subjects-list");
    if (dl) {
      dl.innerHTML = (data.known_subjects || []).map((n) => `<option value="${esc(n)}"></option>`).join("");
    }

    // 3 Imperial Hero cards: Semester, Annual, Goal
    const semAvg = sum.overall_average_20;
    const semArith = sum.overall_arithmetic_20;
    const semDetail = semAvg == null
      ? tr("noGradesYet")
      : (sum.uses_subject_coefficients
        ? `${tr("coeffLbl")} · ${tr("arithLbl")}: <b>${fmt20(semArith)}</b>`
        : `${tr("arithLbl")}: <b>${fmt20(semArith)}</b> · ${sum.total_grades} ${tr("gradesWord")}`);

    const annAvg = sum.annual_average_20;
    const annSems = sum.annual_semesters || [];
    const annDetail = annSems.length >= 2
      ? annSems.map((x) => `${esc(x.code)}: <b>${Number(x.average_20).toFixed(2).replace(/\.00$/, "")}</b>`).join(" · ")
      : (annSems.length === 1 ? tr("oneSemNote")(annSems[0].code) : `${esc(sum.annual_year_label || "")} · —`);

    let goalValue = "14–16/20";
    let goalDetail = `${sum.total_subjects || 0} ${tr("subjectsWord")} · ${sum.total_grades || 0} ${tr("gradesWord")}`;
    if (semAvg != null) {
      if (semAvg >= 16) goalValue = tr("aboveGoal");
      else if (semAvg >= 14) goalValue = tr("inGoalRange");
      else if (semAvg >= 10) goalValue = tr("needTo14")((14 - semAvg).toFixed(2));
      else goalValue = tr("needToPass")((10 - semAvg).toFixed(2));
      if (sum.best_subject) {
        goalDetail = `${tr("bestLbl")}: <b>${esc(sum.best_subject.subject_name)}</b> (${fmt20(sum.best_subject.average_20)})`;
      }
    }

    const subjects = data.subjects || [];
    const pOpen = state.openProgressCards;

    // Drawer 1: per-subject averages (e.g., Chimie — 12/20) + overall arithmetic mean
    const semDrawerHtml = !subjects.length
      ? `<div class="tiny muted">${tr("noGradesYet")}</div>`
      : subjects.map((s) => {
        const cls = gradeStatusClass(s.average_20);
        const arithChip = Math.abs(Number(s.average_20) - Number(s.arithmetic_20)) >= 0.01
          ? ` <span class="tiny muted">(${tr("arithLbl")}: ${fmt20(s.arithmetic_20)})</span>`
          : "";
        return `
          <div class="grade-entry-row" data-jump-subject="${esc(s.subject_name)}" style="cursor:pointer">
            <div class="grade-entry-meta">
              <b>${esc(s.subject_name)}</b>
              ${s.has_custom_coeff ? `<span class="badge">×${s.subject_coefficient}</span>` : ""}
              ${arithChip}
            </div>
            <span class="grade-avg-pill ${cls}">${fmt20(s.average_20)}</span>
          </div>`;
      }).join("") + `<div class="tiny muted" style="padding-top:2px">${tr("arithLbl")}: <b>${fmt20(semArith)}</b>${sum.uses_subject_coefficients ? ` · ${tr("coeffLbl")}: <b>${fmt20(semAvg)}</b>` : ""}</div>`;

    // Drawer 2: annual breakdown across semesters in the academic year
    const annDrawerHtml = !annSems.length
      ? `<div class="tiny muted">${esc(sum.annual_year_label || "")} · ${tr("noGradesYet")}</div>`
      : annSems.map((x) => {
        const cls = gradeStatusClass(x.average_20);
        const meta = x.grade_count > 0 ? `${x.grade_count} ${tr("gradesWord")}` : esc(x.title || x.code);
        return `
          <div class="grade-entry-row">
            <div class="grade-entry-meta">
              <b>${esc(x.code)}</b>
              <span class="tiny muted">${meta}</span>
            </div>
            <span class="grade-avg-pill ${cls}">${fmt20(x.average_20)}</span>
          </div>`;
      }).join("") + `<div class="tiny muted" style="padding-top:2px">${tr("arithLbl")} (${esc(sum.annual_year_label || "")}): <b>${fmt20(sum.annual_arithmetic_20)}</b></div>`;

    // Drawer 3: overall goal progress meter + per-subject gap sorted by distance to target
    const goalSorted = subjects.slice().sort((a, b) => Number(a.average_20) - Number(b.average_20));
    const goalMeterHtml = semAvg != null ? (() => {
      const pct16 = Math.max(0, Math.min(100, (Number(semAvg) / 16) * 100));
      const pct20 = Math.max(0, Math.min(100, (Number(semAvg) / 20) * 100));
      const cls = gradeStatusClass(semAvg);
      return `
        <div style="margin-bottom:6px">
          <div class="goal-meter-label"><span>${tr("goalProgressLbl")}</span><b>${Math.round(pct16)}% (${fmt20(semAvg)})</b></div>
          <div class="grade-bar-track">
            <div class="grade-bar-fill ${cls}" style="width:${pct20.toFixed(1)}%"></div>
            <div class="grade-bar-marker" style="left:50%" title="10/20"></div>
            <div class="grade-bar-marker goal" style="left:70%" title="14/20"></div>
            <div class="grade-bar-marker goal" style="left:80%" title="16/20"></div>
          </div>
        </div>`;
    })() : "";
    const goalDrawerHtml = !goalSorted.length
      ? `<div class="tiny muted">${tr("noGradesYet")}</div>`
      : goalMeterHtml + goalSorted.map((s) => {
        const avg = Number(s.average_20);
        const cls = gradeStatusClass(avg);
        const gapTxt = avg >= 16
          ? tr("aboveGoal")
          : (avg >= 14 ? tr("inGoalRange") : (avg >= 10 ? tr("needTo14")((14 - avg).toFixed(2)) : tr("needToPass")((10 - avg).toFixed(2))));
        return `
          <div class="grade-entry-row" data-jump-subject="${esc(s.subject_name)}" style="cursor:pointer">
            <div class="grade-entry-meta">
              <b>${esc(s.subject_name)}</b>
              <span class="tiny muted">${esc(gapTxt)}</span>
            </div>
            <span class="grade-avg-pill ${cls}">${fmt20(avg)}</span>
          </div>`;
      }).join("");

    document.getElementById("progress-hero-cards").innerHTML = `
      <div class="card glass hero-card is-clickable${pOpen.sem ? " is-open" : ""}" id="prog-hero-sem" role="button" tabindex="0" aria-expanded="${pOpen.sem ? "true" : "false"}">
        <div class="hero-card-head">
          <div class="hero-kicker">${tr("semAvgKicker")} · ${esc(semCode)}</div>
          <span class="hero-chevron" aria-hidden="true">▾</span>
        </div>
        <div class="hero-value">${fmt20(semAvg)}</div>
        <div class="hero-detail">${semDetail}</div>
        <div class="hero-drawer"><div class="hero-drawer-inner"><div class="hero-drawer-body">${semDrawerHtml}</div></div></div>
      </div>
      <div class="card glass hero-card is-clickable${pOpen.annual ? " is-open" : ""}" id="prog-hero-annual" role="button" tabindex="0" aria-expanded="${pOpen.annual ? "true" : "false"}">
        <div class="hero-card-head">
          <div class="hero-kicker">${tr("annualAvgKicker")} · ${esc(sum.annual_year_label || "")}</div>
          <span class="hero-chevron" aria-hidden="true">▾</span>
        </div>
        <div class="hero-value">${fmt20(annAvg)}</div>
        <div class="hero-detail">${annDetail}</div>
        <div class="hero-drawer"><div class="hero-drawer-inner"><div class="hero-drawer-body">${annDrawerHtml}</div></div></div>
      </div>
      <div class="card glass hero-card is-clickable${pOpen.goal ? " is-open" : ""}" id="prog-hero-goal" role="button" tabindex="0" aria-expanded="${pOpen.goal ? "true" : "false"}">
        <div class="hero-card-head">
          <div class="hero-kicker">${tr("goalKicker")}</div>
          <span class="hero-chevron" aria-hidden="true">▾</span>
        </div>
        <div class="hero-value" style="font-size:19px">${esc(goalValue)}</div>
        <div class="hero-detail">${goalDetail}</div>
        <div class="hero-drawer"><div class="hero-drawer-inner"><div class="hero-drawer-body">${goalDrawerHtml}</div></div></div>
      </div>
    `;

    const bindProgHero = (key, elId) => {
      const el = document.getElementById(elId);
      if (!el) return;
      const toggle = () => {
        const nextOpen = !state.openProgressCards[key];
        state.openProgressCards[key] = nextOpen;
        el.classList.toggle("is-open", nextOpen);
        el.setAttribute("aria-expanded", nextOpen ? "true" : "false");
      };
      el.addEventListener("click", (e) => {
        const jump = e.target.closest("[data-jump-subject]");
        if (jump) {
          e.stopPropagation();
          const name = jump.getAttribute("data-jump-subject");
          const target = Array.from(document.querySelectorAll("[data-subject-card]"))
            .find((n) => n.getAttribute("data-subject-card") === name);
          if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        toggle();
      });
      el.addEventListener("keydown", (e) => {
        if (e.target !== el) return;
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    };
    bindProgHero("sem", "prog-hero-sem");
    bindProgHero("annual", "prog-hero-annual");
    bindProgHero("goal", "prog-hero-goal");

    // Horizontal bars comparison
    const barsWrap = document.getElementById("progress-bars-chart");
    if (!subjects.length) {
      barsWrap.innerHTML = `<div class="muted">${tr("noGradesYet")}</div>`;
    } else {
      barsWrap.innerHTML = subjects.map((s) => {
        const pct = Math.max(0, Math.min(100, (Number(s.average_20) / 20) * 100));
        const cls = gradeStatusClass(s.average_20);
        return `
          <div class="grade-bar-row">
            <div class="grade-bar-head">
              <b>${esc(s.subject_name)}${s.has_custom_coeff ? ` <span class="tiny muted">×${s.subject_coefficient}</span>` : ""}</b>
              <span class="grade-avg-pill ${cls}">${fmt20(s.average_20)}</span>
            </div>
            <div class="grade-bar-track">
              <div class="grade-bar-fill ${cls}" style="width:${pct.toFixed(1)}%"></div>
              <div class="grade-bar-marker" style="left:50%" title="10/20"></div>
              <div class="grade-bar-marker goal" style="left:70%" title="14/20"></div>
            </div>
          </div>`;
      }).join("");
    }

    renderTrendChart(data);

    // Per-subject cards with sparklines and entries
    const grid = document.getElementById("progress-subjects-grid");
    grid.innerHTML = "";
    if (!subjects.length) {
      grid.innerHTML = `<div class="card glass muted">${tr("noGradesYet")}</div>`;
      return;
    }

    subjects.forEach((s) => {
      const card = document.createElement("div");
      card.className = "card glass grade-subject-card";
      card.setAttribute("data-subject-card", s.subject_name);
      const cls = gradeStatusClass(s.average_20);
      const trendHtml = s.trend_delta != null
        ? `<span class="badge ${s.trend_delta >= 0 ? "ok" : "danger"}">${s.trend_delta >= 0 ? "▲ +" : "▼ "}${Number(s.trend_delta).toFixed(2).replace(/\.00$/, "")}</span>`
        : "";
      const arithNote = Math.abs(Number(s.average_20) - Number(s.arithmetic_20)) >= 0.01
        ? ` · ${tr("arithLbl")}: ${fmt20(s.arithmetic_20)}`
        : "";

      const entriesHtml = (s.grades || []).map((g) => `
        <div class="grade-entry-row">
          <div class="grade-entry-meta">
            <b>${esc(g.exam_title)}</b>
            <span class="tiny muted">${esc(g.graded_at)}</span>
            ${Number(g.weight) !== 1 ? `<span class="badge">×${g.weight}</span>` : ""}
          </div>
          <div class="grade-entry-actions">
            <span class="grade-score-num">${fmt20(g.score_20)}</span>
            <button class="chip-btn" type="button" data-edit-grade="${g.id}" title="Edit">✎</button>
            <button class="chip-btn" type="button" data-del-grade="${g.id}" title="Delete">✕</button>
          </div>
        </div>
      `).join("");

      const wSum = (s.grades || []).reduce((acc, g) => acc + Math.max(0.0001, Number(g.weight) || 1), 0);
      const weightedSum = (s.grades || []).reduce((acc, g) => acc + Number(g.score_20 || 0) * Math.max(0.0001, Number(g.weight) || 1), 0);
      const defaultRemW = wSum > 0 && wSum < 0.999 ? Number((1 - wSum).toFixed(2)) : 1;
      const calcMaxPossible = (weightedSum + 20 * defaultRemW) / (wSum + defaultRemW);
      const renderCalcChips = (remW) => {
        const rw = Math.max(0.05, Number(remW) || defaultRemW);
        return [10, 14, 16, 18].map((tgt) => {
          const need = (tgt * (wSum + rw) - weightedSum) / rw;
          let clsC = "ok";
          let txt = "";
          if (need <= 0) { clsC = "ok"; txt = `✓ ${tr("calcSecured")}`; }
          else if (need > 20.001) { clsC = "over"; txt = ">20"; }
          else {
            clsC = need <= 12 ? "ok" : (need <= 16 ? "warn" : "hard");
            txt = `${need.toFixed(1).replace(/\.0$/, "")}`;
          }
          return `<div class="grade-calc-chip ${clsC}"><span class="gct">${tgt}/20</span><span class="gcv">${txt}</span></div>`;
        }).join("");
      };
      const wSumTxt = Number(wSum.toFixed(2)).toString();

      card.innerHTML = `
        <div class="card-row" style="margin:0;align-items:flex-start">
          <div>
            <h3>${esc(s.subject_name)}</h3>
            <div class="tiny muted">${s.grade_count} ${tr("gradesWord")}${arithNote}</div>
          </div>
          <div class="btn-row" style="gap:5px">
            ${trendHtml}
            <span class="grade-avg-pill ${cls}">${fmt20(s.average_20)}</span>
            <button class="chip-btn" type="button" data-quick-add="${esc(s.subject_name)}" title="+">+</button>
          </div>
        </div>
        ${buildSparklineSvg(s.grades)}
        <div class="grade-calc-box">
          <div class="grade-calc-head">
            <span>${esc(tr("calcNeededTitle"))} · ${esc(tr("calcEnteredW"))} ${wSumTxt}</span>
            <label style="display:inline-flex;align-items:center;gap:4px">
              ${esc(tr("calcNextW"))}
              <input class="input grade-calc-w" type="number" step="0.05" min="0.05" max="20" value="${defaultRemW}" data-calc-w />
            </label>
          </div>
          <div class="grade-calc-grid" data-calc-grid>${renderCalcChips(defaultRemW)}</div>
          <div class="tiny muted" data-calc-max>${esc(tr("calcMaxLbl")(fmt20(calcMaxPossible)))}</div>
        </div>
        <div class="grade-entries">${entriesHtml}</div>
      `;

      const calcWIn = card.querySelector("[data-calc-w]");
      const calcGrid = card.querySelector("[data-calc-grid]");
      const calcMaxEl = card.querySelector("[data-calc-max]");
      if (calcWIn && calcGrid) {
        calcWIn.addEventListener("input", () => {
          const rw = Math.max(0.05, Number(calcWIn.value) || defaultRemW);
          calcGrid.innerHTML = renderCalcChips(rw);
          if (calcMaxEl) {
            const mp = (weightedSum + 20 * rw) / (wSum + rw);
            calcMaxEl.textContent = tr("calcMaxLbl")(fmt20(mp));
          }
        });
      }

      card.querySelector("[data-quick-add]").addEventListener("click", () => {
        const subIn = document.getElementById("grade-subject-input");
        const scIn = document.getElementById("grade-score-input");
        if (subIn) subIn.value = s.subject_name;
        if (scIn) { scIn.focus(); scIn.select(); }
        document.getElementById("grade-add-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
      });

      (s.grades || []).forEach((g) => {
        const editBtn = card.querySelector(`[data-edit-grade="${g.id}"]`);
        if (editBtn) editBtn.addEventListener("click", () => openEditGradeModal(g));
        const delBtn = card.querySelector(`[data-del-grade="${g.id}"]`);
        if (delBtn) {
          delBtn.addEventListener("click", async () => {
            try {
              const res = await api(`/api/grades/${g.id}`, { method: "DELETE" });
              showToast(tr("gradeDeleted"));
              renderProgress(res.progress);
            } catch (err) {
              showToast(err.message);
            }
          });
        }
      });

      grid.appendChild(card);
    });
  }

  function renderTrendChart(data) {
    const filtersWrap = document.getElementById("trend-subject-filters");
    const chartWrap = document.getElementById("progress-trend-chart");
    if (!filtersWrap || !chartWrap) return;
    const subjects = data.subjects || [];
    const allGrades = data.grades || [];
    if (state.trendFilter !== "__all__" && !subjects.some((s) => s.subject_name === state.trendFilter)) {
      state.trendFilter = "__all__";
    }

    const chipNames = ["__all__", ...subjects.map((s) => s.subject_name)];
    filtersWrap.innerHTML = chipNames.map((n) => {
      const label = n === "__all__" ? tr("trendAllSubjects") : n;
      const active = state.trendFilter === n ? " active" : "";
      return `<button class="chip-btn${active}" type="button" data-trend-filter="${esc(n)}">${esc(label)}</button>`;
    }).join("");
    filtersWrap.querySelectorAll("[data-trend-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.trendFilter = btn.getAttribute("data-trend-filter");
        renderTrendChart(data);
      });
    });

    const filtered = (state.trendFilter === "__all__"
      ? allGrades
      : allGrades.filter((g) => g.subject_name === state.trendFilter)
    ).slice().sort((a, b) => (a.graded_at || "").localeCompare(b.graded_at || "") || (a.id - b.id));

    if (!filtered.length) {
      chartWrap.innerHTML = `<div class="muted" style="padding:10px 0">${tr("noGradesYet")}</div>`;
      return;
    }

    const W = 680, H = 200, padL = 34, padR = 16, padT = 16, padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const yOf = (val) => padT + (1 - Math.max(0, Math.min(20, val)) / 20) * plotH;
    const xOf = (i) => filtered.length === 1 ? padL + plotW / 2 : padL + (i / (filtered.length - 1)) * plotW;

    const y10 = yOf(10).toFixed(1);
    const y14 = yOf(14).toFixed(1);
    const y16 = yOf(16).toFixed(1);
    const bandH = (yOf(14) - yOf(16)).toFixed(1);

    const gridLines = [0, 5, 10, 14, 16, 20].map((tick) => {
      const y = yOf(tick).toFixed(1);
      const isGoal = tick === 14 || tick === 16;
      const isPass = tick === 10;
      const stroke = isGoal ? "rgba(201,162,94,0.55)" : (isPass ? "rgba(104,150,194,0.45)" : "rgba(203,213,225,0.12)");
      const dash = (isGoal || isPass) ? 'stroke-dasharray="4 3"' : "";
      const fill = isGoal ? "var(--brass)" : "var(--muted)";
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${stroke}" stroke-width="1" ${dash} />
        <text x="${padL - 6}" y="${Number(y) + 3.5}" text-anchor="end" fill="${fill}" font-size="10" font-weight="${isGoal ? "700" : "500"}">${tick}</text>`;
    }).join("");

    const pts = filtered.map((g, i) => ({
      x: xOf(i), y: yOf(Number(g.score_20)), g,
    }));

    // Running average line when viewing all subjects with >= 2 points
    let lineHtml = "";
    if (pts.length >= 2) {
      const linePts = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
      const areaPts = `${padL},${yOf(0).toFixed(1)} ` + linePts + ` ${pts[pts.length - 1].x.toFixed(1)},${yOf(0).toFixed(1)}`;
      lineHtml = `
        <defs>
          <linearGradient id="trendAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6896c2" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#6896c2" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <polygon points="${areaPts}" fill="url(#trendAreaGrad)" />
        <polyline fill="none" stroke="var(--steel)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${linePts}" />`;
    }

    const labelStep = Math.max(1, Math.ceil(pts.length / 7));
    const dotsHtml = pts.map((p, i) => {
      const s = Number(p.g.score_20);
      const col = s >= 14 ? "#58b091" : (s >= 10 ? "#c9a25e" : "#d6495c");
      const shortDate = (p.g.graded_at || "").slice(5);
      const xLbl = (i === 0 || i === pts.length - 1 || i % labelStep === 0)
        ? `<text x="${p.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="var(--muted)" font-size="9.5">${esc(shortDate || p.g.exam_title)}</text>`
        : "";
      const valLbl = `<text x="${p.x.toFixed(1)}" y="${Math.max(11, p.y - 8).toFixed(1)}" text-anchor="middle" fill="var(--text)" font-size="9.5" font-weight="700">${Number(s).toFixed(1).replace(/\.0$/, "")}</text>`;
      return `
        <g>
          <title>${esc(p.g.subject_name)} · ${esc(p.g.exam_title)} · ${esc(p.g.graded_at)}: ${fmt20(s)}</title>
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.8" fill="${col}" stroke="var(--surface-solid)" stroke-width="1.5" />
          ${pts.length <= 12 ? valLbl : ""}
          ${xLbl}
        </g>`;
    }).join("");

    const noteHtml = filtered.length < 2
      ? `<div class="tiny muted" style="margin-top:4px">${tr("goalNeedTwoPts")}</div>`
      : "";

    chartWrap.innerHTML = `
      <svg class="trend-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tr("trendChartTitle"))}">
        <rect x="${padL}" y="${y16}" width="${plotW}" height="${bandH}" fill="rgba(201,162,94,0.12)" rx="2" />
        ${gridLines}
        ${lineHtml}
        ${dotsHtml}
      </svg>
      <div class="trend-chart-legend">
        <span><b style="color:#58b091">●</b> ≥ 14/20</span>
        <span><b style="color:#c9a25e">●</b> 10–13.9</span>
        <span><b style="color:#d6495c">●</b> &lt; 10</span>
        <span>— 14–16/20</span>
      </div>
      ${noteHtml}`;
  }

  async function loadProgress() {
    const data = await api("/api/grades");
    renderProgress(data);
  }

  // =========================================================================
  // 4. TASKS (day-grouped) & MATERIALS VAULT (subject folders + real PDFs)
  // =========================================================================
  function fmtBytes(bytes) {
    const n = Math.max(0, Number(bytes) || 0);
    if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(n / 1024))} KB`;
  }

  function formatTaskDayShort(isoDate) {
    if (!isoDate || isoDate.length < 10) return "";
    const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
    const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
    return `${tr("days")[dow] || ""} ${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
  }

  async function openMaterialPdfViewer(fileMeta) {
    openModal(fileMeta.title || fileMeta.filename || "PDF", `<div class="muted" style="padding:18px 0;text-align:center">${esc(tr("matLoadingPdf"))}</div>`, { pdf: true });
    try {
      const isMobileLike = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") || window.innerWidth <= 700;
      const blob = await localApiBridge.fetchMaterialBlob(fileMeta.id);
      const blobUrl = URL.createObjectURL(blob);
      state.activePdfBlobUrl = blobUrl;
      const safeName = esc(fileMeta.filename || "material.pdf");
      if (isMobileLike) {
        document.getElementById("modal-body").innerHTML = `
          <div class="stack" style="gap:12px;padding:6px 0">
            <div class="tiny muted">${esc(fileMeta.subject_name || "")}${fileMeta.kind ? ` · ${esc(fileMeta.kind)}` : ""} · ${esc(fmtBytes(fileMeta.file_size))}</div>
            <div class="item-card" style="padding:14px;gap:10px">
              <div style="font-weight:700;overflow-wrap:anywhere">${safeName}</div>
              <div class="tiny muted" style="line-height:1.45">${esc(tr("matMobilePdfHint"))}</div>
              <div class="btn-row" style="gap:8px;flex-wrap:wrap">
                <a class="btn btn-primary" id="btn-pdf-ext-open" href="${esc(blobUrl)}" target="_blank" rel="noopener">${esc(tr("matOpenNewTab"))}</a>
                <a class="btn btn-ghost" id="btn-pdf-ext-dl" href="${esc(blobUrl)}" download="${safeName}">${esc(tr("matDownloadBtn"))}</a>
              </div>
            </div>
          </div>
        `;
        return;
      }
      document.getElementById("modal-body").innerHTML = `
        <div class="pdf-viewer-toolbar">
          <div class="tiny muted">${esc(fileMeta.subject_name || "")}${fileMeta.kind ? ` · ${esc(fileMeta.kind)}` : ""} · ${esc(fmtBytes(fileMeta.file_size))}</div>
          <div class="btn-row" style="gap:6px">
            <a class="btn btn-sm btn-ghost" id="btn-pdf-ext-open" href="${esc(blobUrl)}" target="_blank" rel="noopener">${esc(tr("matOpenNewTab"))}</a>
            <a class="btn btn-sm btn-primary" id="btn-pdf-ext-dl" href="${esc(blobUrl)}" download="${safeName}">${esc(tr("matDownloadBtn"))}</a>
          </div>
        </div>
        <iframe class="pdf-viewer-frame" src="${blobUrl}#view=FitH" title="${esc(fileMeta.title || "PDF")}"></iframe>
      `;
    } catch (err) {
      document.getElementById("modal-body").innerHTML = `<div class="warn-box">${esc(err.message)}</div>`;
    }
  }

  async function uploadPdfFilesToSubject(subjectId, fileList, optionalTitle = "", optionalKind = "") {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    showToast(tr("matUploading"));
    let added = 0;
    for (const f of files) {
      const fd = new FormData();
      fd.append("file", f, f.name || "material.pdf");
      fd.append("subject_id", String(subjectId));
      if (optionalTitle && files.length === 1) fd.append("title", optionalTitle);
      if (optionalKind) fd.append("kind", optionalKind);
      try {
        const res = await api("/api/materials/files", { method: "POST", body: fd });
        if (res.duplicate) {
          showToast(tr("matDuplicateToast"));
        } else {
          added += 1;
          showToast(tr("matUploadedToast")(res.file?.title || f.name));
        }
      } catch (err) {
        showToast(err.message);
      }
    }
    if (added > 0) {
      state.openMaterialFolders.add(String(subjectId));
      triggerUiHaptic("commit");
    }
    await loadTasksAndMaterials();
  }

  function renderTaskExpandCard(t, listEl) {
    const card = document.createElement("div");
    card.className = "item-card task-expand-card";
    card.dataset.taskId = String(t.id);
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-expanded", "false");
    const sHtml = t.subject_id
      ? `<button type="button" class="subject-link" data-open-subj="${t.subject_id}">${esc(t.subject_name || "")}</button> · `
      : "";
    const dueTxt = t.due_at ? ` · ${esc(t.due_at.replace("T", " ").slice(0, 16))}` : "";
    const timePrefix = t.effective_start && t.effective_start.length >= 16 ? `${t.effective_start.slice(11, 16)} · ` : "";
    const pct = Number(t.progress_pct || 0);
    card.innerHTML = `
      <div class="task-expand-head">
        <b class="task-expand-title">${sHtml}${esc(t.title)}</b>
        <div class="task-head-right">
          <span class="badge task-badge ${pct >= 100 ? "ok" : pct > 0 ? "warn" : ""}">${pct}% · ~${fmtMin(t.remaining_min)}</span>
          <span class="task-chevron" aria-hidden="true">▾</span>
        </div>
      </div>
      <div class="tiny muted">${esc(timePrefix)}${esc(t.done_criterion || t.action_text || "")}${dueTxt}</div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="task-drawer">
        <div class="task-drawer-inner">
          <div class="task-drawer-body">
            <div class="task-drawer-controls">
              <input type="range" class="progress-slider" min="0" max="100" step="5" value="${pct}" aria-label="Progress %" />
              <input type="number" class="input pct-input" min="0" max="100" step="5" value="${pct}" aria-label="Percent" />
              <button type="button" class="btn btn-sm btn-primary task-done-btn">100% ✓</button>
            </div>
          </div>
        </div>
      </div>
    `;
    const sb = card.querySelector("[data-open-subj]");
    if (sb) sb.addEventListener("click", (e) => {
      e.stopPropagation();
      openSubjectDetailModal(t.subject_id, t.subject_name);
    });
    const drawerBody = card.querySelector(".task-drawer-body");
    drawerBody.addEventListener("click", (e) => e.stopPropagation());
    const slider = card.querySelector(".progress-slider");
    const pctIn = card.querySelector(".pct-input");
    const doneBtn = card.querySelector(".task-done-btn");
    const fillEl = card.querySelector(".progress-fill");
    const badgeEl = card.querySelector(".task-badge");

    const toggleOpen = () => {
      if (card.classList.contains("is-vanishing")) return;
      const nextOpen = !card.classList.contains("is-open");
      card.classList.toggle("is-open", nextOpen);
      card.setAttribute("aria-expanded", nextOpen ? "true" : "false");
    };
    card.addEventListener("click", toggleOpen);
    card.addEventListener("keydown", (e) => {
      if (e.target !== card) return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleOpen(); }
    });

    const previewPct = (val) => {
      const clamped = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
      slider.value = String(clamped);
      pctIn.value = String(clamped);
      fillEl.style.width = `${clamped}%`;
      const estMin = Number(t.estimated_min || 0);
      const estRem = clamped >= 100 ? 0 : Math.max(0, Math.round(estMin * (1 - clamped / 100)));
      badgeEl.textContent = `${clamped}% · ~${fmtMin(estRem)}`;
      badgeEl.className = `badge task-badge ${clamped >= 100 ? "ok" : clamped > 0 ? "warn" : ""}`;
    };
    slider.addEventListener("input", () => previewPct(slider.value));

    const vanishCard = () => {
      const removeAndCheckEmpty = () => {
        const groupEl = card.closest(".task-day-group");
        const drawerWrap = card.closest(".task-future-drawer");
        card.remove();
        if (groupEl && !groupEl.querySelector(".task-expand-card")) {
          groupEl.remove();
        }
        if (drawerWrap) {
          const left = drawerWrap.querySelectorAll(".task-expand-card").length;
          const tBtn = drawerWrap.previousElementSibling;
          if (left === 0) {
            if (tBtn && tBtn.classList.contains("task-future-toggle")) tBtn.remove();
            drawerWrap.remove();
          } else if (tBtn && tBtn.classList.contains("task-future-toggle")) {
            const isDoneDrawer = drawerWrap.classList.contains("task-done-drawer");
            const isOpenNow = isDoneDrawer ? state.showDoneTasks : state.showFutureTasks;
            const showFn = isDoneDrawer ? tr("tasksShowDone") : tr("tasksShowFuture");
            const hideFn = isDoneDrawer ? tr("tasksHideDone") : tr("tasksHideFuture");
            tBtn.innerHTML = `<span>${esc(isOpenNow ? hideFn(left) : showFn(left))}</span><span class="task-chevron" aria-hidden="true">▾</span>`;
          }
        }
        if (!listEl.querySelector(".task-expand-card")) {
          listEl.innerHTML = `<div class="muted">${tr("noTasks")}</div>`;
        }
      };
      if (reducedMotion.matches) {
        removeAndCheckEmpty();
        return;
      }
      const h = card.offsetHeight;
      card.style.overflow = "hidden";
      card.style.maxHeight = `${h}px`;
      card.classList.add("is-complete-flash");
      setTimeout(() => {
        card.classList.add("is-vanishing");
        card.style.transition = "opacity 0.3s ease, transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), max-height 0.34s cubic-bezier(0.22, 1, 0.36, 1), padding 0.34s ease, margin 0.34s ease, border-width 0.3s ease";
        card.style.maxHeight = "0px";
        card.style.paddingTop = "0px";
        card.style.paddingBottom = "0px";
        card.style.marginTop = "0px";
        card.style.marginBottom = "0px";
        card.style.borderWidth = "0px";
      }, 120);
      setTimeout(removeAndCheckEmpty, 480);
    };

    const commitPct = async (val) => {
      const clamped = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
      previewPct(clamped);
      try {
        const res = await api(`/api/tasks/${t.id}/progress`, {
          method: "POST",
          json: { progress_input: clamped },
        });
        const u = res.task;
        t.progress_pct = u.progress_pct;
        t.remaining_min = u.remaining_min;
        t.status = u.status;
        slider.value = String(u.progress_pct);
        pctIn.value = String(u.progress_pct);
        fillEl.style.width = `${u.progress_pct}%`;
        badgeEl.textContent = `${u.progress_pct}% · ~${fmtMin(u.remaining_min)}`;
        badgeEl.className = `badge task-badge ${u.progress_pct >= 100 ? "ok" : u.progress_pct > 0 ? "warn" : ""}`;
        state.tabLoadedAt.today = 0;
        state.tabLoadedAt.week = 0;
        triggerUiHaptic(u.progress_pct >= 100 ? "commit" : "light");
        if (u.progress_pct >= 100 && state.taskFilter !== "done") {
          showToast(`✓ 100% — ${t.title}`);
          vanishCard();
        } else if (u.progress_pct < 100 && state.taskFilter === "done") {
          vanishCard();
        }
      } catch (err) {
        showToast(err.message);
      }
    };

    slider.addEventListener("change", () => commitPct(slider.value));
    pctIn.addEventListener("change", () => commitPct(pctIn.value));
    doneBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      commitPct(100);
    });
    return card;
  }

  async function loadTasksAndMaterials() {
    const [tData, fData, sData] = await Promise.all([
      api("/api/tasks"),
      api("/api/materials/folders"),
      api("/api/subjects"),
    ]);
    state.subjects = sData.subjects || [];
    state.materialFolders = fData.folders || [];
    const list = document.getElementById("tasks-full-list");
    let tasks = tData.tasks || [];
    if (state.taskFilter === "open") tasks = tasks.filter((t) => !["done", "cancelled"].includes(t.status));
    else if (state.taskFilter !== "all") tasks = tasks.filter((t) => t.status === state.taskFilter);

    list.innerHTML = tasks.length ? "" : `<div class="muted">${tr("noTasks")}</div>`;
    if (tasks.length) {
      const todayIso = tData.today_date || (state.todayData && state.todayData.date) || new Date().toISOString().slice(0, 10);
      const tomorrowIso = shiftIsoDate(todayIso, 1);
      const groups = [];
      const groupMap = new Map();
      const pushToGroup = (key, label, cls, task) => {
        if (!groupMap.has(key)) {
          const g = { key, label, cls, items: [] };
          groupMap.set(key, g);
          groups.push(g);
        }
        groupMap.get(key).items.push(task);
      };
      tasks.forEach((t) => {
        const finished = t.status === "done" || t.status === "cancelled";
        const d = t.task_date || "";
        if (finished && state.taskFilter !== "done") {
          pushToGroup("done", tr("taskGroupDone"), "is-done", t);
        } else if (d && d < todayIso) {
          pushToGroup(`ov_${d}`, `${tr("taskGroupOverdue")} · ${formatTaskDayShort(d)}`, "is-overdue", t);
        } else if (d && d === todayIso) {
          pushToGroup(`td_${d}`, `${tr("taskGroupToday")} · ${formatTaskDayShort(d)}`, "is-today", t);
        } else if (d && d === tomorrowIso) {
          pushToGroup(`tm_${d}`, `${tr("taskGroupTomorrow")} · ${formatTaskDayShort(d)}`, "", t);
        } else if (d) {
          pushToGroup(`fu_${d}`, formatTaskDayShort(d), "", t);
        } else {
          pushToGroup("undated", tr("taskGroupUndated"), "", t);
        }
      });

      const appendGroup = (container, g) => {
        const sec = document.createElement("div");
        sec.className = "task-day-group";
        const head = document.createElement("div");
        head.className = `task-day-header${g.cls ? ` ${g.cls}` : ""}`;
        head.innerHTML = `<span>${esc(g.label)}</span><span class="task-day-count">${g.items.length}</span>`;
        sec.appendChild(head);
        g.items.forEach((t) => sec.appendChild(renderTaskExpandCard(t, list)));
        container.appendChild(sec);
      };

      const isFutureGroupKey = (k) => k.startsWith("tm_") || k.startsWith("fu_") || k === "undated";
      const immediateGroups = groups.filter((g) => !isFutureGroupKey(g.key) && g.key !== "done");
      const futureGroups = groups.filter((g) => isFutureGroupKey(g.key));
      const doneGroups = groups.filter((g) => g.key === "done");

      immediateGroups.forEach((g) => appendGroup(list, g));

      if (futureGroups.length) {
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = `btn btn-sm btn-ghost task-future-toggle${state.showFutureTasks ? " is-open" : ""}`;
        const wrap = document.createElement("div");
        wrap.className = `task-future-drawer${state.showFutureTasks ? " is-open" : ""}`;
        const inner = document.createElement("div");
        inner.className = "task-future-inner";
        const body = document.createElement("div");
        body.className = "task-future-body";
        futureGroups.forEach((g) => appendGroup(body, g));
        inner.appendChild(body);
        wrap.appendChild(inner);

        const syncBtnLabel = () => {
          const remaining = wrap.querySelectorAll(".task-expand-card").length;
          toggleBtn.innerHTML = `<span>${esc(state.showFutureTasks ? tr("tasksHideFuture")(remaining) : tr("tasksShowFuture")(remaining))}</span><span class="task-chevron" aria-hidden="true">▾</span>`;
          toggleBtn.setAttribute("aria-expanded", state.showFutureTasks ? "true" : "false");
        };
        syncBtnLabel();
        toggleBtn.addEventListener("click", () => {
          state.showFutureTasks = !state.showFutureTasks;
          toggleBtn.classList.toggle("is-open", state.showFutureTasks);
          wrap.classList.toggle("is-open", state.showFutureTasks);
          syncBtnLabel();
        });
        list.appendChild(toggleBtn);
        list.appendChild(wrap);
      }

      if (doneGroups.length) {
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = `btn btn-sm btn-ghost task-future-toggle is-done-toggle${state.showDoneTasks ? " is-open" : ""}`;
        const wrap = document.createElement("div");
        wrap.className = `task-future-drawer task-done-drawer${state.showDoneTasks ? " is-open" : ""}`;
        const inner = document.createElement("div");
        inner.className = "task-future-inner";
        const body = document.createElement("div");
        body.className = "task-future-body";
        doneGroups.forEach((g) => appendGroup(body, g));
        inner.appendChild(body);
        wrap.appendChild(inner);

        const syncBtnLabel = () => {
          const remaining = wrap.querySelectorAll(".task-expand-card").length;
          toggleBtn.innerHTML = `<span>${esc(state.showDoneTasks ? tr("tasksHideDone")(remaining) : tr("tasksShowDone")(remaining))}</span><span class="task-chevron" aria-hidden="true">▾</span>`;
          toggleBtn.setAttribute("aria-expanded", state.showDoneTasks ? "true" : "false");
        };
        syncBtnLabel();
        toggleBtn.addEventListener("click", () => {
          state.showDoneTasks = !state.showDoneTasks;
          toggleBtn.classList.toggle("is-open", state.showDoneTasks);
          wrap.classList.toggle("is-open", state.showDoneTasks);
          syncBtnLabel();
        });
        list.appendChild(toggleBtn);
        list.appendChild(wrap);
      }
    }

    const ml = document.getElementById("materials-list");
    const folders = state.materialFolders || [];
    ml.innerHTML = folders.length ? "" : `<div class="muted">${esc(tr("matNoSubjects"))}</div>`;
    folders.forEach((folder) => {
      const fKey = folder.subject_id != null ? String(folder.subject_id) : "__none__";
      const isOpen = state.openMaterialFolders.has(fKey);
      const isPinned = Boolean(folder.is_schedule_folder || folder.ue_code === "__SCHEDULE__");
      const card = document.createElement("div");
      card.className = `item-card mat-folder-card${isPinned ? " is-pinned" : ""}${isOpen ? " is-open" : ""}`;
      card.dataset.folderKey = fKey;
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.setAttribute("aria-expanded", isOpen ? "true" : "false");

      const files = folder.files || [];
      const count = Number(folder.file_count || files.length || 0);
      const displayFolderName = getFolderDisplayName(folder);
      const emptyMsg = isPinned ? tr("matScheduleEmpty") : tr("matEmptyFolder");
      const filesHtml = files.length
        ? renderGroupedMaterialFilesHtml(files, { folderKey: fKey })
        : `<div class="tiny muted">${esc(emptyMsg)}</div>`;

      const uploadHtml = folder.subject_id != null
        ? `<div class="mat-upload-row">
            <label class="btn btn-sm btn-ghost file-btn">
              <span>${esc(tr("matAddPdfBtn"))}</span>
              <input type="file" accept="application/pdf,.pdf" multiple hidden data-folder-upload="${folder.subject_id}" />
            </label>
          </div>`
        : "";

      card.innerHTML = `
        <div class="mat-folder-head">
          <b class="mat-folder-name">${isPinned ? `<span class="mat-pin-badge">${esc(tr("matSchedulePin"))}</span>` : ""}${esc(displayFolderName)}</b>
          <div class="mat-folder-right">
            <span class="mat-count-circle${count > 0 ? " has-files" : ""}">${count}</span>
            <span class="mat-chevron" aria-hidden="true">▾</span>
          </div>
        </div>
        <div class="mat-drawer">
          <div class="mat-drawer-inner">
            <div class="mat-drawer-body">
              ${filesHtml}
              ${uploadHtml}
            </div>
          </div>
        </div>
      `;

      const toggleFolder = () => {
        const nextOpen = !card.classList.contains("is-open");
        card.classList.toggle("is-open", nextOpen);
        card.setAttribute("aria-expanded", nextOpen ? "true" : "false");
        if (nextOpen) state.openMaterialFolders.add(fKey);
        else state.openMaterialFolders.delete(fKey);
      };
      card.addEventListener("click", toggleFolder);
      card.addEventListener("keydown", (e) => {
        if (e.target !== card) return;
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleFolder(); }
      });

      const drawerBody = card.querySelector(".mat-drawer-body");
      drawerBody.addEventListener("click", (e) => e.stopPropagation());
      card.querySelectorAll("[data-mat-kind-toggle]").forEach((hd) => {
        const flip = (e) => {
          e.stopPropagation();
          const kKey = hd.getAttribute("data-mat-kind-toggle");
          const grp = hd.closest(".mat-kind-group");
          if (!grp || !kKey) return;
          const next = !grp.classList.contains("is-open");
          grp.classList.toggle("is-open", next);
          hd.setAttribute("aria-expanded", next ? "true" : "false");
          if (next) state.openMaterialKinds.add(kKey);
          else state.openMaterialKinds.delete(kKey);
        };
        hd.addEventListener("click", flip);
        hd.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(e); }
        });
      });

      files.forEach((f) => {
        const row = card.querySelector(`[data-open-pdf="${f.id}"]`);
        if (row) row.addEventListener("click", () => openMaterialPdfViewer(f));
        const openBtn = card.querySelector(`[data-open-pdf-btn="${f.id}"]`);
        if (openBtn) openBtn.addEventListener("click", (e) => { e.stopPropagation(); openMaterialPdfViewer(f); });
        const delBtn = card.querySelector(`[data-del-pdf="${f.id}"]`);
        if (delBtn) delBtn.addEventListener("click", async (e) => {
          e.stopPropagation();
          try {
            await api(`/api/materials/files/${f.id}`, { method: "DELETE" });
            showToast(tr("matDeletedToast"));
            await loadTasksAndMaterials();
          } catch (err) {
            showToast(err.message);
          }
        });
      });

      const fileInput = card.querySelector("[data-folder-upload]");
      if (fileInput) {
        fileInput.addEventListener("change", async (e) => {
          const picked = e.target.files;
          if (picked && picked.length) {
            await uploadPdfFilesToSubject(folder.subject_id, picked);
          }
          e.target.value = "";
        });
      }

      ml.appendChild(card);
    });
  }

  // =========================================================================
  // 5. EXAMS & GEMINI HELIUM
  // =========================================================================
  async function loadExamsAndAi() {
    const [exData, aiData, propData] = await Promise.all([
      api("/api/exams/priorities"), api("/api/ai/status"), api("/api/proposals"),
    ]);
    document.getElementById("exam-collisions").innerHTML = (exData.collisions || []).map((c) => `<div class="warn-box">${esc(c)}</div>`).join("");
    document.getElementById("exam-list").innerHTML = (exData.items || []).length ? exData.items.map((e) => `
      <div class="item-card">
        <div class="card-row" style="margin:0">
          <b>${esc(e.title)}</b>
          <span class="badge ${e.in_exam_buffer ? "danger" : "warn"}">${esc(tr("daysLeft")(e.days_left, e.recommended_share_pct))}</span>
        </div>
        <div class="tiny muted">${esc(e.phase)}</div>
        <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, e.recommended_share_pct)}%"></div></div>
      </div>
    `).join("") : `<div class="muted">${tr("noExams")}</div>`;
    document.getElementById("exam-formula").textContent = exData.formula;

    const st = aiData.status;
    updateAiPill(st);
    document.getElementById("ai-budget-badge").textContent = `$${st.spent_usd.toFixed(4)} / $${st.monthly_budget_usd.toFixed(2)}`;
    document.getElementById("ai-budget-bar").style.width = `${Math.min(100, st.used_pct)}%`;
    document.getElementById("ai-budget-note").textContent = (st.ai_enabled && st.has_api_key ? "ON · " : "OFF · ") + `${st.model} (${st.thinking_level}) · ${st.requests_today}/${st.daily_request_cap}. ${tr("aiBudgetIntro")}`;

    const pl = document.getElementById("proposals-list");
    pl.innerHTML = (propData.proposals || []).length ? "" : `<div class="tiny muted">${tr("noProposals")}</div>`;
    (propData.proposals || []).forEach((p) => {
      const card = document.createElement("div");
      card.className = "item-card";
      const chList = p.changes || [];
      const shownCh = chList.length > 6 ? chList.slice(0, 5) : chList;
      const moreCh = chList.length > 6 ? `<div class="tiny muted">${esc(tr("chatMoreChanges")(chList.length - 5))}</div>` : "";
      card.innerHTML = `
        <b>${esc(p.summary)}</b>
        ${shownCh.map((c) => {
          const cfBadge = Array.isArray(c.conflicts) && c.conflicts.length
            ? `<span class="proposal-conflict-tag">${esc(tr("proposalConflictBadge")(c.conflicts.length))}</span>`
            : "";
          return `<div class="tiny muted">• ${esc(c.action)}: ${esc(c.title)} (${esc(c.old_start || "—")} → ${esc(c.new_start || tr("cancelled"))})${cfBadge}</div>`;
        }).join("")}${moreCh}
        <div class="btn-row">
          <button class="btn btn-sm btn-primary" data-apply>${tr("applyBtn")}</button>
          <button class="btn btn-sm btn-ghost" data-reject>${tr("rejectBtn")}</button>
        </div>
      `;
      card.querySelector("[data-apply]").addEventListener("click", async () => {
        if (p.requires_extra_confirm) {
          const msg = tr("proposalExtraConfirm")(chList.length, p.destructive_count || 0, p.conflict_count || 0);
          if (!confirm(msg)) return;
        }
        const res = await api(`/api/proposals/${p.id}/apply`, { method: "POST" });
        if (res.change_group_id) state.lastChangeGroupId = res.change_group_id;
        showToast(tr("chatApplied"));
        await refreshAll();
      });
      card.querySelector("[data-reject]").addEventListener("click", async () => {
        await api(`/api/proposals/${p.id}/reject`, { method: "POST" });
        await loadExamsAndAi();
      });
      pl.appendChild(card);
    });
  }

  // =========================================================================
  // 6. SETTINGS & HISTORY
  // =========================================================================
  function syncSettingsControls(form, s) {
    if (!form || !s) return;
    ["cm_attendance_default", "td_attendance_default", "tp_attendance_default"].forEach((key) => {
      const grp = form.querySelector(`[data-att-group="${key}"]`);
      if (!grp) return;
      const val = s[key] === "self_study" ? "self_study" : "in_person";
      const hidden = grp.querySelector(`input[name="${key}"]`);
      if (hidden) hidden.value = val;
      grp.querySelectorAll(".seg-btn").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.val === val);
      });
    });
    const thr = Number(s.absence_critical_threshold || 2);
    const thrHint = document.getElementById("absence-threshold-hint");
    if (thrHint) thrHint.textContent = tr("absThresholdHint")(thr);
    const sunChk = document.getElementById("toggle-sunday-prog");
    const sunLbl = document.getElementById("sunday-prog-status-label");
    const sunFields = document.getElementById("sunday-prog-fields");
    if (sunChk) {
      const enabled = s.sunday_programming_enabled !== false;
      sunChk.checked = enabled;
      if (sunLbl) sunLbl.textContent = enabled ? tr("sunStudyOn") : tr("sunStudyOff");
      if (sunFields) sunFields.classList.toggle("is-disabled", !enabled);
    }
  }

  async function loadSettings() {
    const [sData, hData, remData] = await Promise.all([
      api("/api/settings"),
      api("/api/history"),
      api("/api/backup/reminder").catch(() => null),
    ]);
    const remBanner = document.getElementById("backup-reminder-banner");
    if (remBanner) {
      if (remData && remData.should_remind) {
        remBanner.textContent = remData.last_backup_at
          ? tr("backupReminderOld")(remData.days_since_backup ?? 14)
          : tr("backupReminderNever");
        remBanner.classList.remove("hidden");
      } else {
        remBanner.classList.add("hidden");
      }
    }
    const form = document.getElementById("settings-form");
    const modelInput = form.elements.namedItem("ai_model");
    if (modelInput) modelInput.disabled = true;
    const s = sData.settings;
    state.settings = s;
    Array.from(form.elements).forEach((el) => {
      if (!el.name || s[el.name] === undefined) return;
      if (el.type === "checkbox") el.checked = Boolean(s[el.name]);
      else el.value = s[el.name];
    });
    syncSettingsControls(form, s);
    if (sData.chat) {
      syncGeneral(sData.chat);
      const setPill = document.getElementById("settings-ai-status-pill");
      if (setPill) {
        const hasKey = Boolean(sData.chat.available);
        if (sData.chat.locked) {
          setPill.textContent = tr("profileLockedPill")(sData.chat.provider_label || sData.chat.provider || "AI");
          setPill.className = "badge warn";
        } else if (hasKey) {
          setPill.textContent = `${sData.chat.provider_label || sData.chat.provider || "AI"} · ${sData.chat.model || ""}`.trim();
          setPill.className = `badge ${sData.chat.ai_user_enabled === false ? "warn" : "ok"}`;
        } else {
          setPill.textContent = tr("chatSettingsNoKeyPill");
          setPill.className = "badge warn";
        }
      }
      const setUnlockBtn = document.getElementById("btn-settings-ai-unlock");
      if (setUnlockBtn) setUnlockBtn.classList.toggle("hidden", !sData.chat.locked);
    }
    const hl = document.getElementById("history-list");
    const histItems = hData.history || [];
    const openTodayExamsBtn = document.getElementById("btn-today-open-exams");
  if (openTodayExamsBtn) openTodayExamsBtn.addEventListener("click", () => switchTab("exams"));
  const toggleTodayExamsBtn = document.getElementById("btn-today-exams-toggle");
  if (toggleTodayExamsBtn) toggleTodayExamsBtn.addEventListener("click", () => {
    todayExamsShowAll = !todayExamsShowAll;
    renderTodayExamsRows(lastTodayExamsData);
  });

  const clearHistBtn = document.getElementById("btn-clear-history");
    if (clearHistBtn) clearHistBtn.disabled = histItems.length === 0;
    const notifBody = document.getElementById("notif-matrix-body");
    if (notifBody) {
      try {
        const cap = await api("/api/notifications/capabilities");
        const valMap = {
          yes: tr("notifValYes"),
          limited: tr("notifValLimited"),
          no: tr("notifValNo"),
          no_server: tr("notifValNoServer"),
        };
        notifBody.innerHTML = (cap.platforms || []).map((row) => `
          <tr>
            <td><b>${esc(row.platform)}</b></td>
            <td>${esc(valMap[row.localOpenApp] || row.localOpenApp)}</td>
            <td>${esc(valMap[row.closedAppPush] || row.closedAppPush)}</td>
            <td>${esc(valMap[row.icsExport] || row.icsExport)}</td>
          </tr>
        `).join("");
      } catch {}
    }
    hl.innerHTML = histItems.length ? "" : `<div class="tiny muted">${tr("noHistory")}</div>`;
    histItems.forEach((h) => {
      const row = document.createElement("div");
      row.className = "item-card";
      row.innerHTML = `
        <div class="card-row" style="margin:0">
          <span class="tiny">${esc(h.description)}</span>
          ${h.undone ? `<span class="badge">${tr("undoneLbl")}</span>` : `<button class="chip-btn" data-undo>↺</button>`}
        </div>
      `;
      const ub = row.querySelector("[data-undo]");
      if (ub) ub.addEventListener("click", async () => {
        await api(`/api/history/${h.change_group_id}/undo`, { method: "POST" });
        await refreshAll();
      });
      hl.appendChild(row);
    });
  }

  // =========================================================================
  // 5.5 AI CHAT (Gemini Q&A + inline confirmable schedule proposals)
  // =========================================================================
const byId = id => document.getElementById(id);
  const localize = (ru, uk, fr, en) => ({ru, uk, fr, en})[state.lang] || en || ru;
  const linesByPet = {
    eiffel: [
      "Сверяю нагрузки…|Проверяю расчёты…|Смотрю, где нужен запас прочности…|Намечаю опоры…",
      "Звіряю навантаження…|Перевіряю розрахунки…|Шукаю запас міцності…|Намічаю опори…",
      "Je vérifie les charges…|Je refais mes calculs…|Je prévois une marge…|Je place les appuis…",
      "Checking the loads…|Rechecking calculations…|Adding a safety margin…|Placing the supports…"],
    eiffel_bot: [
      "Бип! Ищу закономерность…|Собираю схему…|Сверяю координаты…|Где мой циркуль?..",
      "Біп! Шукаю закономірність…|Складаю схему…|Звіряю координати…|Де мій циркуль?..",
      "Bip ! Je cherche un motif…|Je trace le schéma…|Je vérifie les repères…|Où est mon compas ?",
      "Beep! Finding the pattern…|Mapping the diagram…|Verifying coordinates…|Where is my compass?"],
    vader: [
      "Чувствую в этом замысел…|Порядок прежде всего…|Взвешиваю твои доводы…|Терпение, ученик…",
      "Відчуваю тут задум…|Порядок понад усе…|Зважую твої доводи…|Терпіння, учню…",
      "Je sens une intention…|L’ordre avant tout…|Je pèse tes arguments…|Patience, apprenti…",
      "I sense a design…|Order above all…|Weighing your options…|Patience, apprentice…"],
    chewie: [
      "Ррр… Дай прикинуть…|Ур-р! Где мой ключ?..|Грр… Подгоняю детали…|Ррра! Почти сходится…",
      "Ррр… Дай подумати…|Ур-р! Де мій ключ?..|Грр… Підганяю деталі…|Ррра! Майже сходиться…",
      "Grrr… Une seconde…|Rrr ! Où est ma clé ?|Grr… J’ajuste les pièces…|Rraah ! Ça prend forme…",
      "Grrr… Give me a sec…|Rrr! Where is my wrench?…|Grr… Fitting the parts…|Rraah! Almost aligned…"],
    mando: [
      "Выбираю путь…|Малыш, не трогай кнопки…|Ищу тихий маршрут…|Смотрю на горизонт…",
      "Обираю шлях…|Малий, не чіпай кнопки…|Шукаю тихий маршрут…|Дивлюся на обрій…",
      "Je choisis la voie…|Petit, pas les boutons…|Je cherche un passage sûr…|Je scrute l’horizon…",
      "Choosing the path…|Kid, stop touching buttons…|Scanning a quiet route…|Watching the horizon…"],
    boba: [
      "Прицениваюсь…|Ищу короткий путь…|Держу цель в поле зрения…|Взвешиваю риск…",
      "Прицінююся…|Шукаю короткий шлях…|Тримаю ціль у полі зору…|Зважую ризик…",
      "J’évalue le contrat…|Je cherche un raccourci…|Je garde la cible en vue…|Je mesure le risque…",
      "Assessing the contract…|Looking for a shortcut…|Target stays in sight…|Weighing the risk…"],
    knight: [
      "Опираюсь на клинок…|Проверяю печать…|Сверяю путь сквозь пепел…|Короткая передышка…",
      "Спираюся на клинок…|Перевіряю печатку…|Звіряю шлях крізь попіл…|Короткий перепочинок…",
      "Je m’appuie sur ma lame…|Je vérifie les marques…|Je cherche la voie dans la cendre…|Un instant de répit…",
      "Leaning on the blade…|Checking the seal…|Tracing the road in ash…|A brief respite…"],
    plague: [
      "Готовлю настой…|Сверяю симптомы…|Изучаю трактат…|Фиолетовый жар закипает…",
      "Готую настій…|Звіряю симптоми…|Вивчаю трактат…|Фіолетовий жар закипає…",
      "Je prépare la décoction…|J’examine les symptômes…|Je consulte le traité…|La fièvre violette monte…",
      "Brewing the tonic…|Checking the symptoms…|Reading the treatise…|Violet fever is rising…"]
  };
  let timer, active, lastLine, bag=[], retries=new Map();
  function rotateLine() {
    if (!active) return;
    if (!bag.length) {
      const pool = linesByPet[active.persona] || linesByPet.vader;
      bag = localize(...pool).split("|");
      for (let i=bag.length-1;i>0;i--) {
        const k=Math.floor(Math.random()*(i+1));
        [bag[k],bag[i]]=[bag[i],bag[k]];
      }
      if (bag.at(-1)===lastLine) bag.reverse();
    }
    lastLine=bag.pop();
    const label=byId("pet-thought");
    if (label) {
      label.textContent=lastLine;
      if (!reducedMotion.matches) label.animate?.([{opacity:0.25},{opacity:1}],300);
    }
    const waitMeta=byId("pet-wait-elapsed");
    if (waitMeta && active.startedAt) {
      const secs = Math.max(0, Math.floor((Date.now() - active.startedAt) / 1000));
      waitMeta.textContent = `${localize("Жду ответ","Чекаю на відповідь","En attente")} · ${active.level || ""} · ${secs}с`;
    }
  }
  function stopWaiting() {
    clearInterval(timer);
    active?.controller.abort();
    active=null;
    state.chatSending=false;
  }
  function interruptWait(reason) {
    if (!active) return;
    const job=active;
    stopWaiting();
    retries.set(job.id,job);
    const disconnected=reason==="network"||reason?.type==="offline";
    state.chatMessages.push({role:"model",persona:job.persona,retry:job.id,
      text:disconnected
        ?localize("Связь прервалась. Повтор проверит тот же запрос без дублирования.","Зв’язок перервався. Повтор перевірить той самий запит без дублювання.","Connexion interrompue. Réessayez pour vérifier la même demande sans la dupliquer.")
        :localize("Ожидание остановлено. Запрос мог завершиться на сервере.","Очікування зупинено. Запит міг завершитися на сервері.","Attente arrêtée. La demande peut avoir abouti.")});
    saveChatHistory();
    renderChatThread();
  }
  window.addEventListener("offline",interruptWait);
  window.addEventListener("pagehide",stopWaiting);
  async function pollChat(res,job) {
    const signal=job.controller.signal;
    const deadline=Date.now()+330000;
    while (res.pending) {
      await new Promise(resolve=>setTimeout(resolve,900));
      if (signal.aborted || Date.now()>deadline) throw Error();
      try {
        res=await api("/api/ai/chat/jobs/"+job.id,{signal});
      } catch (e) {
        if (signal.aborted || !navigator.onLine || ++job.errors>=3) throw e;
      }
    }
    if (res.failed) {
      if (res.reply || res.error) return res;
      throw Error("Не удалось получить ответ от модели.");
    }
    if (!res.reply && !res.error) throw Error("Пустой ответ от модели.");
    return res;
  }
  const dialog=byId("ai-dialog"), secret=byId("private-key"), modelBox=byId("profile-model"),
    levelBox=byId("profile-level"), notice=byId("profile-note"),
    providerBox=byId("profile-provider"), baseUrlWrap=byId("profile-baseurl-wrap"),
    baseUrlBox=byId("profile-baseurl"), customModelWrap=byId("profile-custom-model-wrap"),
    customModelBox=byId("profile-custom-model"),
    corsNoteEl=byId("profile-cors-note"),
    storageModeBox=byId("profile-storage-mode"),
    vaultPassWrap=byId("profile-vault-password-wrap"),
    vaultPassBox=byId("profile-vault-password"),
    idleLockBox=byId("profile-idle-lock"),
    unlockWrap=byId("profile-unlock-wrap"),
    unlockPassBox=byId("profile-unlock-password"),
    unlockBtn=byId("profile-unlock-btn"),
    resetVaultBtn=byId("profile-reset-vault-btn"),
    lockBtn=byId("profile-lock-btn"),
    enabledWrap=byId("profile-enabled-wrap"),
    enabledChk=byId("profile-ai-enabled"),
    historyChk=byId("profile-chat-history-toggle"),
    clearChatDlgBtn=byId("profile-clear-chat-btn"),
    revokeConsentDlgBtn=byId("profile-revoke-consent-btn");
  let profileData, profileSequence=0;
  function getProviderCorsInfo(provVal) {
    if (provVal === "anthropic") return { text: tr("provCorsAnthropic"), warn: false };
    if (provVal === "openai") return { text: tr("provCorsOpenai"), warn: true };
    if (provVal === "deepseek") return { text: tr("provCorsDeepseek"), warn: true };
    if (provVal === "custom") return { text: tr("provCorsCustom"), warn: false };
    return { text: tr("provCorsGoogle"), warn: false };
  }
  function syncProviderFields() {
    const provVal = providerBox ? providerBox.value : "auto";
    const isCustom = provVal === "custom";
    if (baseUrlWrap) baseUrlWrap.hidden = !isCustom;
    if (customModelWrap) customModelWrap.hidden = !isCustom;
    if (corsNoteEl) {
      const info = getProviderCorsInfo(provVal);
      corsNoteEl.textContent = info.text;
      corsNoteEl.classList.toggle("is-warn", Boolean(info.warn));
    }
  }
  function syncStorageModeFields() {
    const isEnc = storageModeBox && storageModeBox.value === "encrypted";
    if (vaultPassWrap) vaultPassWrap.hidden = !isEnc;
  }
  if (providerBox) providerBox.onchange = syncProviderFields;
  if (storageModeBox) storageModeBox.onchange = syncStorageModeFields;
  function levelsFor(select,levels,value) {
    const list = Array.isArray(levels) && levels.length ? levels : ["OFF","LOW","MEDIUM","HIGH"];
    select.replaceChildren(...list.map(l=>new Option(l,l)));
    if (!list.includes(value)) {
      select.value = list[0];
      return false;
    }
    select.value=value;
    return true;
  }
  function showProfile(info) {
    profileData=info;
    const modelEntries = Object.keys(info.models || {});
    secret.disabled=false;
    byId("profile-delete").disabled=!info.personal;
    secret.placeholder = info.personal ? tr("profileKeyReplacePh") : tr("profileKeyPh");
    if (info.locked) {
      byId("profile-summary").textContent = tr("profileLockedPill")(info.provider_label || info.provider || "AI");
    } else if (info.personal && info.available) {
      const label = info.provider_label || info.provider || "AI";
      byId("profile-summary").textContent = info.storage_mode === "encrypted"
        ? tr("profileEncryptedPill")(label)
        : tr("profileSessionPill")(label);
    } else if (info.corrupted) {
      byId("profile-summary").textContent = tr("profileSummaryBroken");
    } else {
      byId("profile-summary").textContent = tr("profileSummaryNone");
    }
    if (unlockWrap) unlockWrap.classList.toggle("hidden", !info.locked);
    if (lockBtn) lockBtn.classList.toggle("hidden", !(info.storage_mode === "encrypted" && info.unlocked));
    if (enabledWrap) enabledWrap.hidden = !info.personal;
    if (enabledChk) enabledChk.checked = info.ai_user_enabled !== false;
    if (historyChk) {
      const histOn = Boolean(info.chat_history_enabled);
      historyChk.checked = histOn;
      state.chatHistoryEnabled = histOn;
      try {
        if (histOn) localStorage.setItem("sp_ai_chat_optin", "1");
        else { localStorage.removeItem("sp_ai_chat_optin"); localStorage.removeItem("sp_ai_chat"); }
      } catch {}
    }
    if (storageModeBox) {
      storageModeBox.value = info.storage_mode === "encrypted" ? "encrypted" : "session";
      syncStorageModeFields();
    }
    if (idleLockBox && info.idle_lock_min) {
      const val = String(info.idle_lock_min);
      if (!Array.from(idleLockBox.options).some((o) => o.value === val)) {
        idleLockBox.add(new Option(`${val} min`, val));
      }
      idleLockBox.value = val;
    }
    if (providerBox) {
      providerBox.value = info.provider || "auto";
      syncProviderFields();
    }
    if (baseUrlBox) baseUrlBox.value = info.base_url || "";
    if (modelEntries.length) {
      modelBox.replaceChildren(...modelEntries.map(m=>new Option(m,m)));
      if (info.models[info.model]) modelBox.value=info.model;
      else modelBox.value = modelEntries[0];
      if (customModelBox) customModelBox.value = "";
      levelsFor(levelBox, info.models[modelBox.value], info.level);
    } else if (info.model) {
      modelBox.replaceChildren(new Option(info.model, info.model));
      levelsFor(levelBox, ["OFF","MINIMAL","LOW","MEDIUM","HIGH","XHIGH"], info.level || "LOW");
    } else {
      modelBox.replaceChildren(new Option(tr("profileCheckFirst"), ""));
      levelsFor(levelBox, ["OFF","MINIMAL","LOW","MEDIUM","HIGH","XHIGH"], info.level || "LOW");
    }
  }
  modelBox.onchange=()=>{
    const lvls = (profileData && profileData.models && profileData.models[modelBox.value]) || ["OFF","LOW","MEDIUM","HIGH"];
    notice.textContent=levelsFor(levelBox,lvls,levelBox.value)?"":tr("profileLevelAdjusted");
  };
  levelBox.onchange=()=>{if(levelBox.value) notice.textContent="";};
  function forgetKey(){
    secret.value="";
    if (vaultPassBox) vaultPassBox.value="";
    if (unlockPassBox) unlockPassBox.value="";
    profileSequence++;
  }
  dialog.onclose=forgetKey;
  window.addEventListener("pagehide",forgetKey);
  async function syncAiUiAfterProfile(info) {
    const {status}=await api("/api/ai/status");
    updateAiPill(status);
    const chatMeta = byId("chat-meta");
    if (chatMeta) {
      chatMeta.textContent = status.has_api_key
        ? `${status.provider_label || status.provider} · ${status.model} · ${status.thinking_level}`
        : tr("chatAiOffMeta");
    }
    if (state.tab==="settings") syncGeneral(info);
  }
  async function editProfile(action, extraPayload = {}) {
    const sequence=++profileSequence;
    const controls=dialog.querySelector("fieldset");
    if (!action) {
      profileData=null;
      secret.value="";
      secret.disabled=true;
    }
    controls.disabled=true;
    notice.textContent=tr("profileWait");
    try {
      const pickedModel = (providerBox && providerBox.value === "custom" && customModelBox && customModelBox.value.trim())
        ? customModelBox.value.trim()
        : modelBox.value;
      const modeVal = storageModeBox ? storageModeBox.value : "session";
      const idleVal = idleLockBox ? Number(idleLockBox.value || 15) : 15;
      const payload = action ? {
        action,
        key: action==="delete" ? "" : secret.value,
        model: pickedModel,
        level: levelBox.value,
        provider: providerBox ? providerBox.value : "auto",
        base_url: baseUrlBox ? baseUrlBox.value.trim() : "",
        storage_mode: modeVal,
        password: vaultPassBox ? vaultPassBox.value : "",
        idle_lock_min: idleVal,
        models: profileData?.models || undefined,
        ...extraPayload,
      } : null;
      const info=await api("/api/chat-profile", action ? { method:"POST", json: payload } : {});
      if(sequence!==profileSequence||!dialog.open)return;
      if (action==="check") {
        notice.textContent=tr("profileChecked")(info.provider_label || info.provider, Object.keys(info.models || {}).length);
      } else {
        notice.textContent = info.available ? "" : (info.locked ? tr("profileLockedPill")(info.provider_label || info.provider || "AI") : tr("profileOffHint"));
      }
      showProfile(info);
      if (action==="save" || action==="delete" || action==="unlock" || action==="lock" || action==="toggle_enabled") {
        if (action==="save" || action==="delete") {
          secret.value="";
          if (vaultPassBox) vaultPassBox.value="";
          if (action==="save" || action==="delete") dialog.close();
        }
        if (action==="unlock" && unlockPassBox) unlockPassBox.value="";
        await syncAiUiAfterProfile(info);
        if (action==="unlock") showToast(tr("profileVaultUnlockedToast"));
        else if (action==="lock") showToast(tr("profileVaultLockedToast"));
        else if (action==="save" || action==="delete") showToast(tr("settingsSaved"));
      }
    } catch (e) {
      if(sequence===profileSequence&&dialog.open)notice.textContent=e.message;
    } finally {
      if(sequence===profileSequence)controls.disabled=!action&&!profileData;
    }
  }
  function syncGeneral(info) {
    const form=byId("settings-form");
    if (!form) return;
    if (form.elements.ai_model) form.elements.ai_model.value=info.available ? (info.model || "") : "";
    const lvls = (info.available && info.models && info.models[info.model]) ? info.models[info.model] : ["OFF","MINIMAL","LOW","MEDIUM","HIGH","XHIGH"];
    if (form.elements.ai_thinking_level) levelsFor(form.elements.ai_thinking_level, lvls, info.level);
  }
  document.querySelectorAll("[data-profile]").forEach(b=>b.onclick=()=>{
    dialog.showModal();
    editProfile();
  });
  byId("profile-test").onclick=()=>editProfile("check");
  byId("profile-save").onclick=()=>{
    const isEnc = storageModeBox && storageModeBox.value === "encrypted";
    if (isEnc && (!profileData?.has_stored_vault || secret.value.trim())) {
      const pw = vaultPassBox ? vaultPassBox.value : "";
      if (pw.length < 6) {
        notice.textContent = tr("profilePassTooShort");
        return;
      }
    }
    if (providerBox && providerBox.value === "custom" && customModelBox && customModelBox.value.trim()) {
      editProfile("save");
      return;
    }
    if (levelBox.value && modelBox.value) editProfile("save");
    else if (secret.value.trim()) editProfile("save");
    else notice.textContent=tr("profileNeedCheck");
  };
  byId("profile-delete").onclick=()=>{if(confirm(tr("profileConfirmDelete")))editProfile("delete");};
  byId("profile-close").onclick=()=>dialog.close();
  if (unlockBtn) unlockBtn.onclick=()=>editProfile("unlock", { password: unlockPassBox ? unlockPassBox.value : "" });
  if (resetVaultBtn) resetVaultBtn.onclick=()=>{ if(confirm(tr("profileResetVaultConfirm"))) editProfile("delete"); };
  if (lockBtn) lockBtn.onclick=()=>editProfile("lock");
  if (enabledChk) enabledChk.onchange=()=>editProfile("toggle_enabled", { enabled: enabledChk.checked });
  if (historyChk) historyChk.onchange=async()=>{
    const enabled = Boolean(historyChk.checked);
    state.chatHistoryEnabled = enabled;
    try {
      if (enabled) localStorage.setItem("sp_ai_chat_optin", "1");
      else { localStorage.removeItem("sp_ai_chat_optin"); localStorage.removeItem("sp_ai_chat"); }
    } catch {}
    await api("/api/chat-profile", { method:"POST", json:{ action:"toggle_history", enabled } }).catch(()=>{});
    if (enabled) saveChatHistory();
  };
  if (clearChatDlgBtn) clearChatDlgBtn.onclick=()=>{
    state.chatMessages = [];
    try { localStorage.removeItem("sp_ai_chat"); } catch {}
    renderChatThread();
    showToast(tr("settingsSaved"));
  };
  const revokeConsentAction = async () => {
    await api("/api/ai/consent", { method:"POST", json:{ revoke:true } }).catch(()=>{});
    showToast(tr("profileConsentRevokedToast"));
  };
  if (revokeConsentDlgBtn) revokeConsentDlgBtn.onclick=revokeConsentAction;
  const setUnlockBtnEl = byId("btn-settings-ai-unlock");
  if (setUnlockBtnEl) setUnlockBtnEl.onclick=()=>{ dialog.showModal(); editProfile(); };
  const setRevokeConsentBtn = byId("btn-settings-ai-revoke-consent");
  if (setRevokeConsentBtn) setRevokeConsentBtn.onclick=revokeConsentAction;

  function scrubChatText(raw) {
    return String(raw || "")
      .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted]")
      .replace(/sk-ant-[A-Za-z0-9_-]{16,}/g, "[redacted]")
      .replace(/sk-[A-Za-z0-9_-]{16,}/g, "[redacted]");
  }
  function saveChatHistory() {
    if (!state.chatHistoryEnabled) {
      try { localStorage.removeItem("sp_ai_chat"); } catch {}
      return;
    }
    try {
      const compact = state.chatMessages.slice(-30).map((m) => ({
        role: m.role,
        text: scrubChatText(m.text || ""),
        meta: m.meta || "",
        persona: m.persona || "",
        attachName: m.attachName || "",
        attachTags: Array.isArray(m.attachTags) ? m.attachTags : [],
        proposal: m.proposal || null,
      }));
      localStorage.setItem("sp_ai_chat", JSON.stringify(compact));
    } catch {}
  }

  function promptAiConsent(consentInfo, onAllow) {
    if (!consentInfo) return;
    const html = `
      <p class="tiny muted">${esc(tr("aiConsentLead"))}</p>
      <div class="ai-consent-list">
        <div class="ai-consent-row"><b>${esc(tr("aiConsentProviderLbl"))}:</b> ${esc(consentInfo.provider_label || consentInfo.provider || "")} (${esc(consentInfo.host || "")})</div>
        <div class="ai-consent-row"><b>${esc(tr("aiConsentDataLbl"))}:</b> ${esc(tr("aiConsentDataDesc"))}</div>
        <div class="ai-consent-row"><b>${esc(tr("aiConsentPurposeLbl"))}:</b> ${esc(tr("aiConsentPurposeDesc"))}</div>
        <div class="ai-consent-row"><b>${esc(tr("aiConsentCostLbl"))}:</b> ${esc(tr("aiConsentCostDesc"))}</div>
      </div>
      <div class="btn-row" style="justify-content:flex-end;gap:8px">
        <button type="button" class="btn btn-ghost" id="btn-ai-consent-cancel">${esc(tr("aiConsentCancelBtn"))}</button>
        <button type="button" class="btn btn-primary" id="btn-ai-consent-allow">${esc(tr("aiConsentAllowBtn"))}</button>
      </div>
    `;
    openModal(tr("aiConsentTitle"), html);
    const cancelBtn = byId("btn-ai-consent-cancel");
    const allowBtn = byId("btn-ai-consent-allow");
    if (cancelBtn) cancelBtn.onclick = () => closeModal();
    if (allowBtn) allowBtn.onclick = async () => {
      allowBtn.disabled = true;
      try {
        await api("/api/ai/consent", {
          method: "POST",
          json: { provider_key: consentInfo.provider_key, host: consentInfo.host || "" },
        });
        closeModal();
        if (typeof onAllow === "function") await onAllow();
      } catch (err) {
        allowBtn.disabled = false;
        showToast(err.message);
      }
    };
  }

  function getPendingVaultSelection() {
    if (!state.chatPendingMaterials) {
      state.chatPendingMaterials = { subject_ids: [], subject_kinds: [], file_ids: [] };
    }
    return state.chatPendingMaterials;
  }
  function hasPendingVaultMaterials() {
    const m = getPendingVaultSelection();
    return Boolean((m.subject_ids && m.subject_ids.length) || (m.subject_kinds && m.subject_kinds.length) || (m.file_ids && m.file_ids.length));
  }
  function clearPendingVaultMaterials() {
    state.chatPendingMaterials = { subject_ids: [], subject_kinds: [], file_ids: [] };
    renderChatAttachmentPreview();
  }
  function buildPendingVaultChips() {
    const m = getPendingVaultSelection();
    const folders = state.materialFolders || [];
    const bySid = new Map();
    const fileMap = new Map();
    folders.forEach((f) => {
      const sidKey = f.subject_id != null ? String(f.subject_id) : "__orphan__";
      const fname = getFolderDisplayName(f);
      bySid.set(sidKey, { folder: f, name: fname });
      (f.files || []).forEach((file) => fileMap.set(Number(file.id), { file, subjectName: fname }));
    });
    const chips = [];
    (m.subject_ids || []).forEach((sid) => {
      const key = sid === null || sid === "__orphan__" ? "__orphan__" : String(sid);
      const entry = bySid.get(key);
      chips.push({ type: "subject", value: sid, label: entry ? `${entry.name}` : `#${sid}` });
    });
    (m.subject_kinds || []).forEach((pair) => {
      const key = pair.subject_id === null || pair.subject_id === "__orphan__" ? "__orphan__" : String(pair.subject_id);
      const entry = bySid.get(key);
      chips.push({
        type: "kind",
        subject_id: pair.subject_id,
        kind: pair.kind,
        label: `${entry ? entry.name : `#${pair.subject_id}`} · ${getMatKindLabel(pair.kind)}`,
      });
    });
    (m.file_ids || []).forEach((fid) => {
      const entry = fileMap.get(Number(fid));
      chips.push({
        type: "file",
        value: Number(fid),
        label: entry ? entry.file.title : `PDF #${fid}`,
      });
    });
    return chips;
  }
  function renderChatAttachmentPreview() {
    const box = document.getElementById("chat-attach-preview");
    if (!box) return;
    const f = state.chatPendingFile;
    const chips = buildPendingVaultChips();
    if (!f && !chips.length) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    box.classList.remove("hidden");
    let html = "";
    if (f) {
      const sizeKb = Math.max(1, Math.round(f.size / 1024));
      const iconHtml = (f.type || "").startsWith("audio/") ? themeIcon("mic") : ((f.type === "application/pdf" || (f.name || "").toLowerCase().endsWith(".pdf")) ? themeIcon("file") : themeIcon("image"));
      html += `
        ${state.chatPendingThumbUrl ? `<img class="chat-attach-thumb" src="${state.chatPendingThumbUrl}" alt="" />` : `<span style="display:inline-flex;color:var(--brass)">${iconHtml}</span>`}
        <div class="chat-attach-meta">
          <span class="chat-attach-name">${esc(f.name || "attachment")}</span>
          <span class="tiny muted">${sizeKb} KB · ${esc(tr("chatAttachReady"))}</span>
        </div>
        <button type="button" class="chip-btn" id="btn-chat-attach-clear">✕</button>
      `;
    }
    if (chips.length) {
      html += `<div class="chat-attach-chips">` + chips.map((c, i) => `
        <span class="chat-attach-chip">
          <span class="chat-attach-chip-label">${esc(c.label)}</span>
          <button type="button" data-rm-mat-chip="${i}" aria-label="Remove">✕</button>
        </span>`).join("") + `</div>`;
    }
    box.innerHTML = html;
    const clr = document.getElementById("btn-chat-attach-clear");
    if (clr) clr.addEventListener("click", clearChatAttachment);
    box.querySelectorAll("[data-rm-mat-chip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-rm-mat-chip"));
        const c = chips[idx];
        const m = getPendingVaultSelection();
        if (!c) return;
        if (c.type === "subject") m.subject_ids = m.subject_ids.filter((x) => String(x) !== String(c.value));
        else if (c.type === "kind") m.subject_kinds = m.subject_kinds.filter((x) => !(String(x.subject_id) === String(c.subject_id) && x.kind === c.kind));
        else if (c.type === "file") m.file_ids = m.file_ids.filter((x) => Number(x) !== Number(c.value));
        renderChatAttachmentPreview();
      });
    });
  }

  function renderChatAttachPickerTree() {
    const tree = document.getElementById("chat-attach-tree");
    const countEl = document.getElementById("chat-attach-count");
    if (!tree) return;
    const m = getPendingVaultSelection();
    const folders = state.materialFolders || [];
    const totalSel = (m.subject_ids || []).length + (m.subject_kinds || []).length + (m.file_ids || []).length;
    if (countEl) countEl.textContent = tr("attachSelectedCount")(totalSel);
    if (!folders.length) {
      tree.innerHTML = `<div class="tiny muted">${esc(tr("attachNoVaultFiles"))}</div>`;
      return;
    }
    tree.innerHTML = "";
    folders.forEach((f) => {
      const sidToken = f.subject_id != null ? f.subject_id : "__orphan__";
      const sidKey = String(sidToken);
      const isPinned = Boolean(f.is_schedule_folder || f.ue_code === "__SCHEDULE__");
      const fname = getFolderDisplayName(f);
      const files = sortMatFiles(f.files || []);
      const kindsMap = new Map();
      files.forEach((fl) => {
        const k = inferMatKind(fl);
        if (!kindsMap.has(k)) kindsMap.set(k, []);
        kindsMap.get(k).push(fl);
      });
      const subjPicked = (m.subject_ids || []).some((x) => String(x) === sidKey);
      const hasKindPicked = (m.subject_kinds || []).some((p) => String(p.subject_id) === sidKey);
      const fileIdSet = new Set(files.map((fl) => Number(fl.id)));
      const hasFilePicked = (m.file_ids || []).some((fid) => fileIdSet.has(Number(fid)));
      const hasAnyPicked = subjPicked || hasKindPicked || hasFilePicked;
      const isOpen = state.openAttachFolders.has(sidKey);

      const card = document.createElement("div");
      card.className = `chat-picker-folder${isPinned ? " is-pinned" : ""}${isOpen ? " is-open" : ""}${hasAnyPicked ? " has-picked" : ""}`;

      const head = document.createElement("div");
      head.className = "chat-picker-folder-head";
      head.setAttribute("role", "button");
      head.setAttribute("tabindex", "0");
      head.setAttribute("aria-expanded", isOpen ? "true" : "false");
      head.innerHTML = `
        <b class="chat-picker-folder-name">${isPinned ? `<span class="mat-pin-badge">${esc(tr("matSchedulePin"))}</span>` : ""}${esc(fname)}</b>
        <span class="chat-picker-head-right">
          ${hasAnyPicked ? `<span class="chat-picker-picked-dot" aria-hidden="true">✓</span>` : ""}
          <span class="mat-count-circle${files.length > 0 ? " has-files" : ""}">${files.length}</span>
          <span class="mat-chevron" aria-hidden="true">▾</span>
        </span>
      `;
      const toggleFolder = () => {
        const nextOpen = !card.classList.contains("is-open");
        card.classList.toggle("is-open", nextOpen);
        head.setAttribute("aria-expanded", nextOpen ? "true" : "false");
        if (nextOpen) state.openAttachFolders.add(sidKey);
        else state.openAttachFolders.delete(sidKey);
      };
      head.addEventListener("click", toggleFolder);
      head.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleFolder(); }
      });
      card.appendChild(head);

      const drawer = document.createElement("div");
      drawer.className = "chat-picker-drawer";
      const drawerInner = document.createElement("div");
      drawerInner.className = "chat-picker-drawer-inner";
      const drawerBody = document.createElement("div");
      drawerBody.className = "chat-picker-drawer-body";
      drawerBody.addEventListener("click", (e) => e.stopPropagation());

      if (!files.length) {
        drawerBody.innerHTML = `<div class="tiny muted">${esc(isPinned ? tr("matScheduleEmpty") : tr("matEmptyFolder"))}</div>`;
      } else {
        const topRow = document.createElement("div");
        topRow.className = "chat-picker-kinds";
        const allBtn = document.createElement("button");
        allBtn.type = "button";
        allBtn.className = `chat-picker-btn${subjPicked ? " is-picked" : ""}`;
        allBtn.textContent = tr("attachAllSubject")(fname, files.length);
        allBtn.addEventListener("click", () => {
          if (subjPicked) m.subject_ids = m.subject_ids.filter((x) => String(x) !== sidKey);
          else m.subject_ids.push(sidToken);
          renderChatAttachPickerTree();
          renderChatAttachmentPreview();
        });
        topRow.appendChild(allBtn);
        drawerBody.appendChild(topRow);

        MAT_KIND_ORDER.filter((k) => kindsMap.has(k)).forEach((k) => {
          const items = kindsMap.get(k);
          const kindPicked = (m.subject_kinds || []).some((p) => String(p.subject_id) === sidKey && p.kind === k);
          const block = document.createElement("div");
          block.className = "chat-picker-kind-block";
          const kHead = document.createElement("div");
          kHead.className = "chat-picker-kind-head";
          const kb = document.createElement("button");
          kb.type = "button";
          kb.className = `chat-picker-btn${kindPicked ? " is-picked" : ""}`;
          kb.textContent = `${getMatKindLabel(k)} (${items.length})`;
          kb.addEventListener("click", () => {
            if (kindPicked) m.subject_kinds = m.subject_kinds.filter((p) => !(String(p.subject_id) === sidKey && p.kind === k));
            else m.subject_kinds.push({ subject_id: sidToken, kind: k });
            renderChatAttachPickerTree();
            renderChatAttachmentPreview();
          });
          kHead.appendChild(kb);
          block.appendChild(kHead);

          items.forEach((fl) => {
            const fid = Number(fl.id);
            const picked = (m.file_ids || []).includes(fid);
            const fb = document.createElement("button");
            fb.type = "button";
            fb.className = `chat-picker-file${picked ? " is-picked" : ""}`;
            fb.innerHTML = `<span class="chat-picker-file-title">${esc(fl.title)}</span><span class="mat-kind-tag kind-${k.toLowerCase()}">${esc(k)}</span>`;
            fb.addEventListener("click", () => {
              if (picked) m.file_ids = m.file_ids.filter((x) => Number(x) !== fid);
              else m.file_ids.push(fid);
              renderChatAttachPickerTree();
              renderChatAttachmentPreview();
            });
            block.appendChild(fb);
          });
          drawerBody.appendChild(block);
        });
      }

      drawerInner.appendChild(drawerBody);
      drawer.appendChild(drawerInner);
      card.appendChild(drawer);
      tree.appendChild(card);
    });
  }
  async function openChatAttachDialog() {
    const dlg = document.getElementById("chat-attach-dialog");
    if (!dlg) return;
    state.openAttachFolders.clear();
    try {
      const fData = await api("/api/materials/folders");
      state.materialFolders = fData.folders || [];
    } catch {}
    renderChatAttachPickerTree();
    if (!dlg.open) dlg.showModal();
  }

  function clearChatAttachment() {
    if (state.chatPendingThumbUrl && state.chatPendingThumbUrl.startsWith("blob:")) {
      try { URL.revokeObjectURL(state.chatPendingThumbUrl); } catch {}
    }
    state.chatPendingFile = null;
    state.chatPendingThumbUrl = null;
    const fi = document.getElementById("chat-file-input");
    if (fi) fi.value = "";
    renderChatAttachmentPreview();
  }

  function setChatAttachment(file) {
    if (!file) return;
    clearChatAttachment();
    state.chatPendingFile = file;
    if ((file.type || "").startsWith("image/")) {
      try { state.chatPendingThumbUrl = URL.createObjectURL(file); } catch { state.chatPendingThumbUrl = null; }
    }
    renderChatAttachmentPreview();
  }

  function renderChatThread(aiStatus = null) {
    const thread = document.getElementById("chat-thread");
    if (!thread) return;
    if (aiStatus) {
      updateAiPill(aiStatus);
      const badge = document.getElementById("chat-budget-badge");
      if (badge) badge.textContent = `$${aiStatus.spent_usd.toFixed(4)} / $${aiStatus.monthly_budget_usd.toFixed(2)}`;
      const meta = document.getElementById("chat-meta");
      if (meta) {
        meta.textContent = aiStatus.has_api_key
          ? `${aiStatus.provider_label ? aiStatus.provider_label + " · " : ""}${aiStatus.model} · ${aiStatus.thinking_level} · ${aiStatus.requests_today}/${aiStatus.daily_request_cap}`
          : tr("chatAiOffMeta");
      }
    }
    thread.innerHTML = "";
    if (!state.chatMessages.length) {
      const spec = getChatPersonaSpec();
      const welcome = document.createElement("div");
      welcome.className = "chat-msg";
      const spk = document.createElement("div");
      spk.className = "chat-msg-speaker";
      spk.textContent = spec.name;
      const wTxt = document.createElement("div");
      wTxt.textContent = spec.welcome;
      welcome.appendChild(spk);
      welcome.appendChild(wTxt);
      thread.appendChild(welcome);
      return;
    }

    state.chatMessages.forEach((m, idx) => {
      const bubble = document.createElement("div");
      bubble.className = `chat-msg ${m.role === "user" ? "user" : ""}`;
      if (m.role !== "user" && m.persona) {
        const spk = document.createElement("div");
        spk.className = "chat-msg-speaker";
        spk.textContent = getChatPersonaSpec(m.persona).name;
        bubble.appendChild(spk);
      }
      if (m.imgPreviewUrl) {
        const img = document.createElement("img");
        img.className = "chat-msg-img";
        img.src = m.imgPreviewUrl;
        img.alt = m.attachName || "image";
        bubble.appendChild(img);
      } else if (m.attachName) {
        const tag = document.createElement("div");
        tag.className = "chat-msg-file";
        tag.innerHTML = `${themeIcon("attach")} <span>${esc(m.attachName)}</span>`;
        bubble.appendChild(tag);
      }
      if (Array.isArray(m.attachTags) && m.attachTags.length) {
        const chipsWrap = document.createElement("div");
        chipsWrap.className = "chat-msg-mat-chips";
        m.attachTags.forEach((lbl) => {
          const sp = document.createElement("span");
          sp.className = "chat-msg-mat-chip";
          sp.textContent = lbl;
          chipsWrap.appendChild(sp);
        });
        bubble.appendChild(chipsWrap);
      }
      const textNode = document.createElement("div");
      textNode.textContent = m.text || "";
      bubble.appendChild(textNode);

      if (m.meta) {
        const metaEl = document.createElement("div");
        metaEl.className = "chat-msg-meta";
        metaEl.textContent = m.meta;
        bubble.appendChild(metaEl);
      }

      if (m.proposal && m.proposal.proposal_id) {
        const p = m.proposal;
        const box = document.createElement("div");
        box.className = "chat-proposal";
        const chList = p.changes || [];
        const shownCh = chList.length > 6 ? chList.slice(0, 5) : chList;
        const moreCh = chList.length > 6 ? `<div class="chat-proposal-change muted">${esc(tr("chatMoreChanges")(chList.length - 5))}</div>` : "";
        const changesHtml = shownCh.map((c) => {
          const cfBadge = Array.isArray(c.conflicts) && c.conflicts.length
            ? `<span class="proposal-conflict-tag">${esc(tr("proposalConflictBadge")(c.conflicts.length))}</span>`
            : "";
          return `<div class="chat-proposal-change">• ${esc(c.action)}: <b>${esc(c.title || "")}</b> (${esc(c.old_start || "—")} → ${esc(c.new_start || tr("cancelled"))}${c.new_room ? `, ${tr("roomPrefix")} ${esc(c.new_room)}` : ""})${cfBadge}</div>`;
        }).join("") + moreCh;
        box.innerHTML = `<div class="chat-proposal-title">${esc(p.summary || "")}</div>${changesHtml}`;
        if (p.status === "applied") {
          const stRow = document.createElement("div");
          stRow.className = "chat-proposal-status";
          stRow.style.cssText = "color:var(--ok);display:flex;align-items:center;gap:8px;flex-wrap:wrap";
          stRow.innerHTML = `${themeIcon("check")} <span>${esc(tr("chatApplied"))}</span>`;
          if (p.change_group_id) {
            const undoBtn = document.createElement("button");
            undoBtn.type = "button";
            undoBtn.className = "chip-btn";
            undoBtn.textContent = `↺ ${tr("proposalUndoBtn")}`;
            undoBtn.addEventListener("click", async () => {
              undoBtn.disabled = true;
              try {
                await api(`/api/history/${encodeURIComponent(p.change_group_id)}/undo`, { method: "POST" });
                state.chatMessages[idx].proposal.status = "pending";
                state.chatMessages[idx].proposal.change_group_id = null;
                saveChatHistory();
                showToast(tr("proposalUndoneToast"));
                renderChatThread();
                await refreshAll();
              } catch (err) {
                undoBtn.disabled = false;
                showToast(err.message);
              }
            });
            stRow.appendChild(undoBtn);
          }
          box.appendChild(stRow);
        } else if (p.status === "rejected") {
          box.innerHTML += `<div class="chat-proposal-status muted" style="display:flex;align-items:center;gap:5px">${themeIcon("cross")} <span>${esc(tr("chatRejected"))}</span></div>`;
        } else {
          const row = document.createElement("div");
          row.className = "btn-row";
          const btnOk = document.createElement("button");
          btnOk.type = "button";
          btnOk.className = "btn btn-sm btn-primary";
          btnOk.innerHTML = `${themeIcon("check")} <span>${esc(tr("applyBtn"))}</span>`;
          btnOk.addEventListener("click", async () => {
            if (p.requires_extra_confirm) {
              const msg = tr("proposalExtraConfirm")(chList.length, p.destructive_count || 0, p.conflict_count || 0);
              if (!confirm(msg)) return;
            }
            btnOk.disabled = true;
            try {
              const applyRes = await api(`/api/proposals/${p.proposal_id}/apply`, { method: "POST" });
              state.chatMessages[idx].proposal.status = "applied";
              state.chatMessages[idx].proposal.change_group_id = applyRes.change_group_id || null;
              saveChatHistory();
              showToast(tr("chatApplied"));
              renderChatThread();
              await refreshAll();
            } catch (err) {
              btnOk.disabled = false;
              showToast(err.message);
            }
          });
          const btnNo = document.createElement("button");
          btnNo.type = "button";
          btnNo.className = "btn btn-sm btn-ghost";
          btnNo.innerHTML = `${themeIcon("cross")} <span>${esc(tr("rejectBtn"))}</span>`;
          btnNo.addEventListener("click", async () => {
            btnNo.disabled = true;
            try {
              const {rejected}=await api(`/api/proposals/${p.proposal_id}/reject`, { method: "POST" });
              if(!rejected){await loadChat();return;}
              state.chatMessages[idx].proposal.status = "rejected";
              saveChatHistory();
              showToast(tr("chatRejected"));
              renderChatThread();
            } catch (err) {
              btnNo.disabled = false;
              showToast(err.message);
            }
          });
          row.appendChild(btnOk);
          row.appendChild(btnNo);
          box.appendChild(row);
        }
        bubble.appendChild(box);
      }
      if (m.needs_api_key || m.needs_unlock) {
        const cfgBtn = document.createElement("button");
        cfgBtn.type = "button";
        cfgBtn.className = "btn btn-sm btn-primary retry";
        cfgBtn.textContent = m.needs_unlock ? tr("chatConnectUnlockBtn") : tr("chatConnectKeyShort");
        cfgBtn.onclick = () => { dialog.showModal(); editProfile(); };
        bubble.appendChild(cfgBtn);
      }
      if (m.retry && retries.has(m.retry) && idx===state.chatMessages.length-1 && !state.chatSending &&
          (!m.proposal||["pending","rejected"].includes(m.proposal.status))) {
        const retry=document.createElement("button");
        retry.className="chip-btn retry";
        const replace=m.proposal?.status==="pending";
        retry.textContent=replace
          ?localize("Отклонить этот вариант и повторить","Відхилити цей варіант і повторити","Refuser cette proposition et réessayer")
          :localize("Повторить","Повторити","Réessayer");
        retry.onclick=async()=>{
          const prev=retries.get(m.retry);
          if (!prev || state.chatSending) return;
          if(replace){
            retry.disabled=true;
            try{
              const result=await api(`/api/proposals/${m.proposal.proposal_id}/reject`, { method:"POST" });
              if(!result.rejected){await loadChat();return;}
              m.proposal.status="rejected";
              saveChatHistory();
            }catch(err){retry.disabled=false;showToast(err.message);return;}
          }
          if(state.chatSending||state.chatMessages.at(-1)!==m)return;
          state.chatMessages.pop();
          sendChatMessage(prev.text,prev.file,prev);
        };
        bubble.appendChild(retry);
      }
      thread.appendChild(bubble);
    });

    if (state.chatSending) {
      const wait = document.createElement("div");
      wait.className = "chat-msg loading";
      const phrase=document.createElement("span");
      phrase.id="pet-thought";
      phrase.textContent=lastLine;
      const stop=document.createElement("button");
      stop.className="chip-btn";
      stop.textContent=localize("Стоп","Стоп","Arrêter");
      stop.onclick=interruptWait;
      const label=document.createElement("small");
      label.id="pet-wait-elapsed";
      const secs = active?.startedAt ? Math.max(0, Math.floor((Date.now() - active.startedAt) / 1000)) : 0;
      label.textContent=localize("Жду ответ","Чекаю на відповідь","En attente")+" · "+(active?.level||"")+` · ${secs}с`;
      const content=document.createElement("div");
      content.append(label,phrase);
      wait.append(content,stop);
      thread.appendChild(wait);
    }
    thread.scrollTop = thread.scrollHeight;
  }

  async function loadChat() {
    try {
      const [aiData, propData] = await Promise.all([api("/api/ai/status"), api("/api/proposals?status=")]);
      const statusMap = {};
      (propData.proposals || []).forEach((p) => { statusMap[Number(p.id)] = p.status; });
      let changed = false;
      state.chatMessages.forEach((m) => {
        if (m.proposal && m.proposal.proposal_id && statusMap[Number(m.proposal.proposal_id)]) {
          const liveSt = statusMap[Number(m.proposal.proposal_id)];
          if (m.proposal.status !== liveSt) { m.proposal.status = liveSt; changed = true; }
        }
      });
      if (changed) saveChatHistory();
      renderChatThread(aiData.status);
    } catch {
      renderChatThread();
    }
  }

  async function sendChatMessage(rawText, attachedFile = null, previous=null) {
    const fileToSend = previous ? previous.file : attachedFile || state.chatPendingFile;
    const matPayload = previous
      ? previous.attachedMaterials
      : (hasPendingVaultMaterials() ? JSON.parse(JSON.stringify(getPendingVaultSelection())) : null);
    const matLabels = previous
      ? (previous.attachTags || [])
      : (matPayload ? buildPendingVaultChips().map((c) => c.label) : []);
    const isAudio = Boolean(fileToSend && (fileToSend.type || "").startsWith("audio/"));
    const text = String(rawText || "").trim();
    if ((!text && !fileToSend && !matPayload) || state.chatSending) return;
    const historyPayload = previous?.history || state.chatMessages.slice(-12).map((m) => ({
      role: m.role === "user" ? "user" : "model",
      text: m.text || "",
    }));
    const displayText = text || (isAudio ? tr("chatDefaultAudioMsg") : (fileToSend ? tr("chatDefaultImgMsg") : tr("chatDefaultMatMsg")));
    if (!previous) {
      let previewUrl = null;
      if (fileToSend && (fileToSend.type || "").startsWith("image/")) {
        try { previewUrl = URL.createObjectURL(fileToSend); } catch { previewUrl = null; }
      }
      state.chatMessages.push({
        role: "user",
        text: displayText,
        attachName: fileToSend ? (fileToSend.name || "attachment") : "",
        attachTags: matLabels,
        imgPreviewUrl: previewUrl,
      });
      if (!attachedFile && state.chatPendingFile) clearChatAttachment();
      if (matPayload) clearPendingVaultMaterials();
    }
    retries.clear();
    const activePersona=previous?.persona || getActivePetId();
    const job=active={id:previous?.id || crypto.randomUUID(),controller:new AbortController(),
      errors:0,startedAt:Date.now(),persona:activePersona,level:state.aiStatus?.thinking_level,text,file:fileToSend,attachedMaterials:matPayload,attachTags:matLabels,history:historyPayload};
    const signal=job.controller.signal;
    bag=[];
    state.chatSending = true;

    try {
      rotateLine();
      timer=setInterval(rotateLine,1000);
      saveChatHistory();
      renderChatThread();
      let res;
      const watchdog=setTimeout(()=>{if(active===job)interruptWait();},345000);
      signal.addEventListener("abort",()=>clearTimeout(watchdog),{once:true});
      if (fileToSend) {
        const fd = new FormData();
        fd.append("file", fileToSend, fileToSend.name || "attachment");
        fd.append("message", text);
        fd.append("history_json", JSON.stringify(historyPayload));
        fd.append("persona", activePersona);
        fd.append("request_id",job.id);
        if (matPayload) fd.append("attached_materials_json", JSON.stringify(matPayload));
        res = await api("/api/ai/chat/upload", { signal, method: "POST", body: fd });
      } else {
        const bodyJson = { request_id:job.id, message: text, history: historyPayload, persona: activePersona };
        if (matPayload) bodyJson.attached_materials = matPayload;
        res = await api("/api/ai/chat", {
          method: "POST",
          signal, json: bodyJson,
        });
      }
      res=await pollChat(res,job);
      if (active!==job) return;
      if (res.needs_consent && res.consent_info) {
        stopWaiting();
        renderChatThread();
        promptAiConsent(res.consent_info, () => sendChatMessage(text, fileToSend, { ...job, id: null }));
        return;
      }
      const metaParts = [];
      if (res.ai_used && res.usage) metaParts.push(`${res.model} · ${res.thinking_level}${res.downgraded_from ? ` (↓ с ${res.downgraded_from})` : ""} · ~$${res.usage.cost_usd.toFixed(4)}`);
      else if (res.needs_api_key) metaParts.push(tr("chatAiOffNeedKeyMeta"));
      else if (res.ai_unavailable) metaParts.push(localize("Ответ недоступен","Відповідь недоступна","Réponse indisponible"));
      if (res.ai_unavailable && !res.needs_api_key && !res.undone_changes && !res.settings_updated) {
        retries.set(job.id,{...job,id:null});
      }
      if (res.settings_updated && typeof res.settings_updated === "object") {
        const keys = Object.keys(res.settings_updated);
        if (keys.length) metaParts.push(`SETTINGS UPDATED: ${keys.join(", ")}`);
      }
      if (Array.isArray(res.undone_changes) && res.undone_changes.length) {
        metaParts.push(`↩ ${tr("undoneLbl")} (${res.undone_changes.length})`);
      }
      if (Array.isArray(res.used_materials) && res.used_materials.length) {
        metaParts.push(`${tr("matUsedInChat")}: ${res.used_materials.map((x) => x.title).join(", ")}`);
      }
      const meta = metaParts.join(" · ");
      state.chatMessages.push({
        role: "model",
        retry:retries.has(job.id)?job.id:null,
        needs_api_key: Boolean(res.needs_api_key),
        needs_unlock: Boolean(res.needs_unlock),
        text: res.reply || res.error || "OK",
        meta,
        persona: res.persona || activePersona,
        proposal: res.proposal || null,
      });
      saveChatHistory();
      stopWaiting();
      renderChatThread();
      api("/api/ai/status").then(({status})=>{
        if (active) return;
        updateAiPill(status);
        const chatMeta = byId("chat-meta");
        if (chatMeta) {
          chatMeta.textContent = status.has_api_key
            ? `${status.provider_label ? status.provider_label + " · " : ""}${status.model} · ${status.thinking_level} · ${status.requests_today}/${status.daily_request_cap}`
            : tr("chatAiOffMeta");
        }
        byId("chat-budget-badge").textContent="$"+status.spent_usd.toFixed(4)+" / $"+status.monthly_budget_usd.toFixed(2);
      }).catch(()=>{});
      let didRefresh = false;
      if (Array.isArray(res.undone_changes) && res.undone_changes.length) {
        const descSummary = res.undone_changes.map((u) => u.description).join("; ");
        showToast(`↺ ${tr("undoneLbl")}: ${descSummary}`);
        if (res.settings_updated && res.settings_updated.ui_lang) applyLang(res.settings_updated.ui_lang);
        invalidateViewCaches();
        refreshAll().catch(() => {});
        didRefresh = true;
      }
      if (res.settings_updated && typeof res.settings_updated === "object" && Object.keys(res.settings_updated).length) {
        if (res.settings_updated.ui_lang) applyLang(res.settings_updated.ui_lang);
        if (!didRefresh) {
          showToast(`${tr("settingsSaved")}: ${Object.keys(res.settings_updated).join(", ")}`);
          invalidateViewCaches();
          refreshAll().catch(() => {});
        }
      }
    } catch (err) {
      if (active===job) interruptWait("network");
    }
  }

  function syncNavTabIndicator(animate = true) {
    const nav = document.querySelector(".nav-tabs");
    const ind = document.getElementById("nav-tab-indicator");
    const btn = nav && nav.querySelector(".nav-tab.active");
    if (!nav || !ind || !btn || !btn.offsetWidth) return;
    nav.classList.add("has-indicator");
    if (!animate) ind.classList.add("no-anim");
    else ind.classList.remove("no-anim");
    ind.style.width = `${btn.offsetWidth}px`;
    ind.style.transform = `translate3d(${btn.offsetLeft}px, 0, 0)`;
    ind.classList.add("is-ready");
    if (!animate) {
      void ind.offsetWidth;
      ind.classList.remove("no-anim");
    }
  }

  function previewNavTabIndicator(targetTabName, progress) {
    const nav = document.querySelector(".nav-tabs");
    const ind = document.getElementById("nav-tab-indicator");
    const curBtn = nav && nav.querySelector(".nav-tab.active");
    const tgtBtn = nav && nav.querySelector(`.nav-tab[data-tab="${targetTabName}"]`);
    if (!nav || !ind || !curBtn || !tgtBtn || !curBtn.offsetWidth) return;
    const p = Math.max(0, Math.min(0.55, progress));
    const left = curBtn.offsetLeft + (tgtBtn.offsetLeft - curBtn.offsetLeft) * p;
    const width = curBtn.offsetWidth + (tgtBtn.offsetWidth - curBtn.offsetWidth) * p;
    nav.classList.add("has-indicator");
    ind.classList.add("no-anim", "is-ready");
    ind.style.width = `${width}px`;
    ind.style.transform = `translate3d(${left}px, 0, 0)`;
  }

  function switchTab(tabName, swipeDir = null) {
    if (tabName !== "week") cleanupWeekSlide(false);
    if (tabName !== "semesters") cleanupMonthSlide();
    state.tab = tabName;
    document.querySelectorAll(".nav-tab").forEach((b) => {
      const isAct = b.dataset.tab === tabName;
      b.classList.toggle("active", isAct);
      if (isAct && typeof b.scrollIntoView === "function") {
        b.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    });
    syncNavTabIndicator(true);
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.remove("swipe-in-next", "swipe-in-prev");
      const isAct = v.id === `view-${tabName}`;
      v.classList.toggle("active", isAct);
      if (isAct && (swipeDir === "next" || swipeDir === "prev")) {
        void v.offsetWidth;
        v.classList.add(swipeDir === "next" ? "swipe-in-next" : "swipe-in-prev");
      }
    });
    if (tabName === "week") layoutWeekDays();
    if (tabName === "chat") wakeChatAvatar();
  }

  async function loadActiveTab(force = false) {
    if (!state.todayData && state.tab !== "today") {
      await loadToday();
      state.tabLoadedAt.today = Date.now();
    }
    if (!force && state.tabLoadedAt[state.tab] && (Date.now() - state.tabLoadedAt[state.tab] < 30000)) {
      return;
    }
    if (state.tab === "today") await loadToday();
    else if (state.tab === "week") await loadWeek();
    else if (state.tab === "semesters") await loadMonthAndSemesters(force);
    else if (state.tab === "progress") await loadProgress();
    else if (state.tab === "tasks") await loadTasksAndMaterials();
    else if (state.tab === "exams") await loadExamsAndAi();
    else if (state.tab === "chat") await loadChat();
    else if (state.tab === "settings") await loadSettings();
    state.tabLoadedAt[state.tab] = Date.now();
  }

  async function refreshAll() {
    invalidateViewCaches();
    await loadToday();
    state.tabLoadedAt.today = Date.now();
    if (state.tab === "week") await loadWeek();
    else if (state.tab === "semesters") await loadMonthAndSemesters(true);
    else if (state.tab === "progress") await loadProgress();
    else if (state.tab === "tasks") await loadTasksAndMaterials();
    else if (state.tab === "exams") await loadExamsAndAi();
    else if (state.tab === "chat") await loadChat();
    else if (state.tab === "settings") await loadSettings();
    state.tabLoadedAt[state.tab] = Date.now();
  }

  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const chatFileInput = document.getElementById("chat-file-input");
  const chatMicBtn = document.getElementById("btn-chat-mic");
  const resizeChatInput = () => {
    if (!chatInput) return;
    chatInput.style.height = "auto";
    const minH = window.innerWidth <= 540 ? 36 : 40;
    chatInput.style.height = `${Math.max(minH, Math.min(110, chatInput.scrollHeight))}px`;
  };
  let stopActiveDictation = () => {};
  if (chatForm && chatInput) {
    chatInput.addEventListener("input", resizeChatInput);
    chatForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (state.chatSending) return;
      stopActiveDictation();
      const val = chatInput.value;
      if (!val.trim() && !state.chatPendingFile && !hasPendingVaultMaterials()) return;
      chatInput.value = "";
      chatInput.style.height = "";
      await sendChatMessage(val);
    });
    chatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        chatForm.dispatchEvent(new Event("submit", { cancelable: true }));
      }
    });
    chatInput.addEventListener("paste", (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const it of items) {
        if (it.type && it.type.startsWith("image/")) {
          const blob = it.getAsFile();
          if (blob) {
            const ext = (blob.type.split("/")[1] || "png").replace(/[^a-z0-9]/gi, "");
            const named = new File([blob], `screenshot-${Date.now()}.${ext}`, { type: blob.type });
            setChatAttachment(named);
            e.preventDefault();
            break;
          }
        }
      }
    });
  }
  const attachMenuBtn = document.getElementById("btn-chat-attach-menu");
  const attachDlg = document.getElementById("chat-attach-dialog");
  if (attachMenuBtn) attachMenuBtn.addEventListener("click", () => { openChatAttachDialog(); });
  if (attachDlg) {
    const closeBtn = document.getElementById("chat-attach-close");
    const doneBtn = document.getElementById("btn-attach-done");
    const clrBtn = document.getElementById("btn-attach-clear-mats");
    const devBtn = document.getElementById("btn-attach-from-device");
    if (closeBtn) closeBtn.addEventListener("click", () => attachDlg.close());
    if (doneBtn) doneBtn.addEventListener("click", () => attachDlg.close());
    if (clrBtn) clrBtn.addEventListener("click", () => {
      clearPendingVaultMaterials();
      renderChatAttachPickerTree();
    });
    if (devBtn && chatFileInput) devBtn.addEventListener("click", () => {
      attachDlg.close();
      chatFileInput.click();
    });
  }
  if (chatFileInput) {
    chatFileInput.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) setChatAttachment(f);
    });
  }
  if (chatMicBtn) {
    const SpeechRecCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    let speechRec = null;
    let speechBroken = false;
    let mediaRec = null;
    let recChunks = [];
    let recStream = null;
    let transcribing = false;
    const stopStream = () => {
      if (recStream) {
        recStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
        recStream = null;
      }
    };
    const dictBar = document.getElementById("chat-dictation-bar");
    const dictLabel = document.getElementById("chat-dictation-label");
    const dictDoneBtn = document.getElementById("btn-chat-dictation-done");
    const setMicState = (recording, busy = false) => {
      chatMicBtn.classList.toggle("is-recording", Boolean(recording));
      chatMicBtn.classList.toggle("is-transcribing", Boolean(busy));
      chatMicBtn.disabled = Boolean(busy);
      chatMicBtn.innerHTML = `<span class="t-ico-slot" data-theme-icon="mic">${themeIcon(recording ? "stop" : "mic")}</span>`;
      if (dictBar) dictBar.classList.toggle("hidden", !recording && !busy);
      if (dictLabel) {
        dictLabel.textContent = busy
          ? tr("chatDictationBusy")
          : tr("chatDictationSpeakStop");
      }
      if (dictDoneBtn) dictDoneBtn.hidden = !recording;
    };
    if (dictDoneBtn) {
      dictDoneBtn.addEventListener("click", () => { stopActiveDictation(); });
    }
    const appendDictatedText = (text) => {
      if (!chatInput || !text) return;
      const prev = chatInput.value;
      const sep = prev && !/\s$/.test(prev) ? " " : "";
      chatInput.value = prev + sep + text;
      resizeChatInput();
      chatInput.scrollTop = chatInput.scrollHeight;
      chatInput.focus();
      try {
        const end = chatInput.value.length;
        chatInput.setSelectionRange(end, end);
      } catch {}
    };
    const getSpeechLang = () => {
      if (state.lang === "uk") return "uk-UA";
      if (state.lang === "fr") return "fr-FR";
      if (state.lang === "en") return "en-US";
      return "ru-RU";
    };
    const startRecorderDictation = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
        showToast(tr("chatMicNoSupport"));
        return;
      }
      try {
        recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recChunks = [];
        const mimePref = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
        mediaRec = mimePref ? new MediaRecorder(recStream, { mimeType: mimePref }) : new MediaRecorder(recStream);
        mediaRec.addEventListener("dataavailable", (ev) => { if (ev.data && ev.data.size > 0) recChunks.push(ev.data); });
        mediaRec.addEventListener("stop", async () => {
          stopStream();
          const finalMime = (mediaRec && mediaRec.mimeType) || mimePref || "audio/webm";
          const ext = finalMime.includes("mp4") ? "m4a" : (finalMime.includes("ogg") ? "ogg" : "webm");
          const blob = new Blob(recChunks, { type: finalMime.split(";")[0] });
          recChunks = [];
          mediaRec = null;
          if (blob.size <= 100) {
            setMicState(false, false);
            return;
          }
          const voiceFile = new File([blob], `dictation-${Date.now()}.${ext}`, { type: blob.type || "audio/webm" });
          const fd = new FormData();
          fd.append("file", voiceFile);
          fd.append("lang", state.lang || "ru");
          transcribing = true;
          setMicState(false, true);
          showToast(tr("chatTranscribing"));
          try {
            const res = await api("/api/ai/transcribe", { method: "POST", body: fd });
            if (res && res.needs_consent && res.consent_info) {
              promptAiConsent(res.consent_info, () => showToast(tr("chatMicEmpty")));
              return;
            }
            const text = String((res && res.text) || "").trim();
            if (text) appendDictatedText(text);
            else showToast(tr("chatMicEmpty"));
          } catch (err) {
            showToast((err && err.message) || tr("chatMicDenied"));
          } finally {
            transcribing = false;
            setMicState(false, false);
          }
        });
        mediaRec.start();
        setMicState(true, false);
        showToast(tr("chatRecording"));
      } catch {
        stopStream();
        mediaRec = null;
        setMicState(false, false);
        showToast(tr("chatMicDenied"));
      }
    };
    const startSpeechDictation = () => {
      const prefix = chatInput ? chatInput.value : "";
      const sep = prefix && !/\s$/.test(prefix) ? " " : "";
      let fellBack = false;
      let sawSpeech = false;
      let userStopped = false;
      const startedAt = Date.now();
      let sr;
      try {
        sr = new SpeechRecCtor();
      } catch {
        speechBroken = true;
        startRecorderDictation();
        return;
      }
      speechRec = sr;
      sr._markStopped = () => { userStopped = true; };
      sr.lang = getSpeechLang();
      sr.continuous = true;
      sr.interimResults = true;
      sr.onresult = (event) => {
        let fin = "";
        let interim = "";
        for (let i = 0; i < event.results.length; i += 1) {
          const res = event.results[i];
          const chunk = res && res[0] ? res[0].transcript : "";
          if (res.isFinal) fin += chunk;
          else interim += chunk;
        }
        const spoken = (fin + interim).trimStart();
        if (spoken) sawSpeech = true;
        if (chatInput) {
          chatInput.value = spoken ? (prefix + sep + spoken) : prefix;
          resizeChatInput();
          chatInput.scrollTop = chatInput.scrollHeight;
        }
      };
      sr.onerror = (ev) => {
        const code = ev && ev.error;
        if (code === "aborted") return;
        if (code === "no-speech") {
          if (!sawSpeech) showToast(tr("chatMicEmpty"));
          return;
        }
        if (code === "not-allowed") {
          showToast(tr("chatMicDenied"));
          return;
        }
        if (code === "service-not-allowed" || code === "network" || code === "language-not-supported" || code === "audio-capture") {
          speechBroken = true;
          fellBack = true;
          speechRec = null;
          setMicState(false, false);
          startRecorderDictation();
        }
      };
      sr.onend = () => {
        if (fellBack) return;
        const quickStubExit = !sawSpeech && !userStopped && (Date.now() - startedAt < 700);
        speechRec = null;
        setMicState(false, false);
        if (quickStubExit) {
          speechBroken = true;
          startRecorderDictation();
          return;
        }
        if (chatInput) chatInput.focus();
      };
      try {
        sr.start();
        setMicState(true, false);
      } catch {
        speechRec = null;
        speechBroken = true;
        setMicState(false, false);
        startRecorderDictation();
      }
    };
    stopActiveDictation = () => {
      if (speechRec) {
        if (typeof speechRec._markStopped === "function") speechRec._markStopped();
        try { speechRec.stop(); } catch {}
        speechRec = null;
        setMicState(false, false);
      }
      if (mediaRec && mediaRec.state === "recording") {
        try { mediaRec.stop(); } catch {}
      }
    };
    chatMicBtn.addEventListener("click", async () => {
      if (transcribing) return;
      if (speechRec) {
        if (typeof speechRec._markStopped === "function") speechRec._markStopped();
        try { speechRec.stop(); } catch {}
        return;
      }
      if (mediaRec && mediaRec.state === "recording") {
        try { mediaRec.stop(); } catch {}
        return;
      }
      if (SpeechRecCtor && !speechBroken) {
        startSpeechDictation();
      } else {
        await startRecorderDictation();
      }
    });
  }
  document.querySelectorAll("[data-chat-q]").forEach((btn) => {
    btn.addEventListener("click", () => sendChatMessage(btn.getAttribute("data-chat-q")));
  });
  const chatClearBtn = document.getElementById("btn-chat-clear");
  if (chatClearBtn) {
    chatClearBtn.addEventListener("click", () => {
      stopWaiting(); retries.clear();
      state.chatMessages = [];
      saveChatHistory();
      renderChatThread();
    });
  }

  function initTouchSwipeNavigation() {
    const viewsEl = document.querySelector(".views");
    if (!viewsEl) return;
    const hintEl = document.getElementById("swipe-tab-hint");
    const IGNORE_SELECTOR = "input, textarea, select, [contenteditable='true'], .progress-slider, .progress-controls, .mobile-day-strip, .nav-tabs, .semester-tabs, .week-nav, .chat-quick-row, .trend-chart-wrap, .ev-move-btn, .ev-del-btn";

    function getTabOrder() {
      return Array.from(document.querySelectorAll(".nav-tab")).map((b) => ({
        name: b.dataset.tab,
        label: b.textContent.trim(),
      }));
    }

    function getSwipePreview(mode, dir) {
      if (mode === "week-day") {
        const days = state.weekData && state.weekData.days;
        if (!days || !days.length) return { canMove: false };
        const nextIdx = state.mobileDayIdx + dir;
        if (nextIdx >= 0 && nextIdx < days.length) {
          const nd = days[nextIdx];
          return {
            canMove: true,
            sameWeek: true,
            nextIdx,
            label: `${tr("days")[nd.weekday]} ${nd.date.slice(8)}.${nd.date.slice(5, 7)}`,
          };
        }
        const curDay = days[Math.max(0, Math.min(days.length - 1, state.mobileDayIdx))];
        const nextIso = shiftIsoDate(curDay.date, dir);
        const [ny, nm, nday] = nextIso.split("-").map(Number);
        const nextDow = (new Date(Date.UTC(ny, nm - 1, nday)).getUTCDay() + 6) % 7;
        return {
          canMove: true,
          sameWeek: false,
          label: `${tr("days")[nextDow]} ${nextIso.slice(8)}.${nextIso.slice(5, 7)}`,
        };
      }
      if (mode === "month") {
        let nextYear = Number(state.monthYear);
        let nextMonth = Number(state.monthNum) + dir;
        if (nextMonth < 1) { nextMonth = 12; nextYear -= 1; }
        else if (nextMonth > 12) { nextMonth = 1; nextYear += 1; }
        const monthName = (tr("months") || [])[nextMonth - 1] || `${nextMonth}`;
        return {
          canMove: true,
          nextYear,
          nextMonth,
          monthName,
          label: `${monthName} ${nextYear}`,
        };
      }
      const tabs = getTabOrder();
      const idx = tabs.findIndex((t) => t.name === state.tab);
      const targetIdx = idx + dir;
      if (idx < 0 || targetIdx < 0 || targetIdx >= tabs.length) {
        return { canMove: false };
      }
      return {
        canMove: true,
        tabName: tabs[targetIdx].name,
        label: tabs[targetIdx].label,
      };
    }

    function getSwipeTargetEl(mode) {
      if (mode === "week-day") return document.querySelector("#week-grid .day-col:not(.mobile-hidden)");
      if (mode === "month") return document.getElementById("month-grid");
      return document.getElementById(`view-${state.tab}`);
    }

    function isBlockedNow() {
      const modal = document.getElementById("modal-backdrop");
      if (modal && !modal.classList.contains("hidden")) return true;
      if (touchDragState || state.draggingEvent || conveyor.active || conveyor.snapping) return true;
      if (document.body.classList.contains("is-touch-dragging")) return true;
      return false;
    }

    let sw = null;
    let springTimer = null;

    function hideHint() {
      if (!hintEl) return;
      hintEl.classList.add("hidden");
      hintEl.classList.remove("is-ready", "side-left", "side-right");
    }

    function clearInlineStyles(el) {
      if (!el) return;
      el.style.transition = "";
      el.style.transform = "";
      el.style.opacity = "";
      el.style.willChange = "";
    }

    function springBackTarget(el) {
      if (!el) return;
      clearTimeout(springTimer);
      el.style.transition = "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease";
      el.style.transform = "translate3d(0, 0, 0)";
      el.style.opacity = "1";
      springTimer = setTimeout(() => {
        clearInlineStyles(el);
        springTimer = null;
      }, 230);
    }

    function cancelSwipe(shouldSpring = true) {
      if (!sw) return;
      if (sw.rafId) {
        cancelAnimationFrame(sw.rafId);
        sw.rafId = null;
      }
      const prevEl = sw.targetEl;
      const wasHoriz = sw.axis === "x";
      const prevMode = sw.mode;
      sw = null;
      hideHint();
      if (wasHoriz && prevMode === "tab") syncNavTabIndicator(true);
      if (wasHoriz && shouldSpring) springBackTarget(prevEl);
      else clearInlineStyles(prevEl);
    }

    function renderSwipeFrame() {
      if (!sw) return;
      sw.rafId = null;
      const dx = sw.pendingDx;
      const adx = Math.abs(dx);
      const dir = sw.dir;
      const preview = sw.preview;
      const el = sw.targetEl;

      if (el && !(sw.mode === "week-day" && reducedMotion.matches)) {
        el.style.transition = "none";
        const shift = (preview && preview.canMove)
          ? Math.max(-72, Math.min(72, dx * 0.42))
          : Math.max(-22, Math.min(22, dx * 0.14));
        el.style.transform = `translate3d(${shift}px, 0, 0)`;
        el.style.opacity = (preview && preview.canMove) ? String(Math.max(0.76, 1 - adx / 560)) : "1";
      }

      if (preview && preview.canMove && preview.label) {
        const isReady = adx >= 56;
        const sideCls = dir > 0 ? "side-right" : "side-left";
        const nextText = dir > 0 ? `${preview.label} →` : `← ${preview.label}`;
        if (hintEl && (sw.lastHintText !== nextText || sw.lastHintSide !== sideCls || sw.lastHintReady !== isReady)) {
          sw.lastHintText = nextText;
          sw.lastHintSide = sideCls;
          sw.lastHintReady = isReady;
          hintEl.textContent = nextText;
          hintEl.classList.remove("hidden", "side-left", "side-right");
          hintEl.classList.add(sideCls);
          hintEl.classList.toggle("is-ready", isReady);
        }
        if (isReady && !sw.readyFired) {
          sw.readyFired = true;
          triggerUiHaptic("ready");
        }
        if (sw.mode === "tab" && preview.tabName) {
          previewNavTabIndicator(preview.tabName, Math.min(1, adx / 95) * 0.50);
        }
      } else {
        if (sw.lastHintText !== "") {
          sw.lastHintText = "";
          sw.lastHintSide = "";
          sw.lastHintReady = false;
          hideHint();
        }
        if (adx >= 28 && !sw.edgeFired) {
          sw.edgeFired = true;
          triggerUiHaptic("edge");
        }
      }
    }

    viewsEl.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1 || isBlockedNow()) { cancelSwipe(true); return; }
      const target = e.target;
      if (!target || typeof target.closest !== "function") return;
      if (target.closest(IGNORE_SELECTOR)) return;

      let mode = "tab";
      if (state.tab === "week" && window.innerWidth <= 900 && target.closest("#week-edge-wrap")) {
        mode = "week-day";
      } else if (state.tab === "semesters" && target.closest("#month-edge-wrap")) {
        mode = "month";
      }

      const t = e.touches[0];
      clearTimeout(springTimer);
      springTimer = null;
      sw = {
        mode,
        startX: t.clientX,
        startY: t.clientY,
        lastX: t.clientX,
        pendingDx: 0,
        startTime: Date.now(),
        axis: null,
        dir: 0,
        preview: null,
        readyFired: false,
        edgeFired: false,
        rafId: null,
        lastHintText: "",
        lastHintSide: "",
        lastHintReady: false,
        targetEl: null,
      };
    }, { passive: true });

    viewsEl.addEventListener("touchmove", (e) => {
      if (!sw) return;
      if (e.touches.length !== 1 || isBlockedNow()) { cancelSwipe(true); return; }
      const t = e.touches[0];
      const dx = t.clientX - sw.startX;
      const dy = t.clientY - sw.startY;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);
      sw.lastX = t.clientX;

      if (!sw.axis) {
        if (ady > 10 && ady >= adx * 0.9) {
          sw.axis = "y";
          return;
        }
        if (adx >= 14 && adx > ady * 1.35) {
          sw.axis = "x";
          sw.targetEl = getSwipeTargetEl(sw.mode);
          clearInlineStyles(sw.targetEl);
          if (sw.targetEl) sw.targetEl.style.willChange = "transform";
        } else {
          return;
        }
      }
      if (sw.axis !== "x") return;

      e.preventDefault();
      const dir = dx < 0 ? 1 : -1;
      if (dir !== sw.dir) {
        sw.dir = dir;
        sw.readyFired = false;
        sw.edgeFired = false;
        sw.preview = getSwipePreview(sw.mode, dir);
      }
      sw.pendingDx = dx;
      if (!sw.rafId) {
        sw.rafId = requestAnimationFrame(renderSwipeFrame);
      }
    }, { passive: false });

    viewsEl.addEventListener("touchend", () => {
      if (!sw) return;
      const cur = sw;
      if (cur.rafId) {
        cancelAnimationFrame(cur.rafId);
        cur.rafId = null;
      }
      sw = null;
      hideHint();
      if (cur.axis !== "x" || isBlockedNow()) {
        clearInlineStyles(cur.targetEl);
        return;
      }
      const dx = cur.lastX - cur.startX;
      const adx = Math.abs(dx);
      const dt = Date.now() - cur.startTime;
      const preview = cur.preview;
      const commit = Boolean(preview && preview.canMove && (adx >= 56 || (adx >= 36 && dt < 260)));
      if (!commit) {
        if (cur.mode === "tab") syncNavTabIndicator(true);
        springBackTarget(cur.targetEl);
        return;
      }

      state.justDraggedAt = Date.now();
      triggerUiHaptic("commit");

      const dir = cur.dir;
      if (cur.mode === "tab") {
        clearInlineStyles(cur.targetEl);
        switchTab(preview.tabName, dir > 0 ? "next" : "prev");
        loadActiveTab().catch((err) => showToast(err.message));
      } else if (cur.mode === "week-day") {
        if (preview.sameWeek) {
          ++weekRequest;
          selectWeekDay(preview.nextIdx, dir);
          clearInlineStyles(cur.targetEl);
        } else if (state.weekData && state.weekData.monday) {
          weekSlide.pendingBase = null;
          state.weekStart = shiftIsoDate(state.weekData.monday, dir * 7);
          state.weekRef = state.weekStart;
          state.mobileDayIdx = dir > 0 ? 0 : 6;
          state.weekSlideDir = dir > 0 ? "next" : "prev";
          state.lastWeekShiftDir = dir;
          loadWeek().catch((err) => { clearInlineStyles(cur.targetEl); showToast(err.message); });
        }
      } else if (cur.mode === "month") {
        state.monthPinned = true;
        state.monthYear = preview.nextYear;
        state.monthNum = preview.nextMonth;
        state.monthSlideDir = dir > 0 ? "next" : "prev";
        renderMonthDisplay(document.getElementById("month-label"), preview.monthName, preview.nextYear);
        loadMonthAndSemesters().catch((err) => showToast(err.message));
      }
    }, { passive: true });

    viewsEl.addEventListener("touchcancel", () => cancelSwipe(true), { passive: true });
  }

  // Event bindings
  bindEdgeZones();
  initTouchSwipeNavigation();

  document.querySelectorAll("[data-cal-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.getAttribute("data-cal-filter");
      state.filters[k] = !state.filters[k];
      syncFilterButtons();
      state.tabLoadedAt.week = 0;
      state.tabLoadedAt.semesters = 0;
      if (state.tab === "week") loadWeek();
      if (state.tab === "semesters") loadMonthAndSemesters();
    });
  });

  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", async () => {
      triggerUiHaptic("light");
      switchTab(btn.dataset.tab);
      await loadActiveTab();
    });
  });

  document.getElementById("btn-prev-today").addEventListener("click", () => {
    const cur = state.todayRef || state.todayData?.date || initNow.toISOString().slice(0, 10);
    state.todayRef = shiftIsoDate(cur, -1);
    loadToday();
  });
  document.getElementById("btn-next-today").addEventListener("click", () => {
    const cur = state.todayRef || state.todayData?.date || initNow.toISOString().slice(0, 10);
    state.todayRef = shiftIsoDate(cur, 1);
    loadToday();
  });
  document.getElementById("btn-jump-today").addEventListener("click", () => {
    state.todayRef = null;
    loadToday();
  });

  document.querySelectorAll(".theme-btn[data-theme-pick]").forEach((btn) => {
    btn.addEventListener("click", () => {
      triggerUiHaptic("light");
      applyTheme(btn.dataset.themePick, true);
    });
  });
  const PET_LINES = {
    vader: {
      bonk: ["Ай! Возмущение Силы!", "Не тыкай в шлем!", "Кхх-пшш... Осторожнее!"],
      annoyed: ["Недостаток веры тревожит...", "Ещё раз — достану меч!", "Остановись, падаван!"],
      attack: ["Убери мышку, смертный!", "Получай, курсор!", "Кхх-пшш... Не нарывайся!"],
      dizzy: ["Перезагрузка модуля дыхания...", "Навигатор сбился..."],
      pet: ["Кхх... Ладно, продолжай.", "Тёмная сторона довольна.", "Хмм... неплохо, смертный."],
      choke: ["Недостаток твоей веры тревожит...", "Извинения приняты, генерал.", "Не подавись своими амбициями..."],
      deflect: ["Попробуй ещё раз.", "Бластеры бесполезны.", "Кхх-пшш... слишком медленно."],
      holo: ["Отчёт по Звезде Смерти принят.", "Император будет доволен.", "План сектора загружен."],
      meditate: ["Кхх... медитирую в Силе...", "Я чувствую возмущение..."],
      cape: ["Тёмная сторона сильна.", "Взгляни на мощь Империи!"],
      greet: ["Империя на связи."],
      sleepPoke: ["Кхх... сплю..."],
      drag: ["Положи меня, смертный!", "Возмущение гравитации!"],
      struggle: ["Кхх-пшш! Сейчас пожалеешь!", "Отпусти лорда ситхов!"],
      escape: ["Достаточно! Свобода!", "Думаешь, удержишь Вейдера?"],
      drop: ["Кхх... Достойно уважения.", "Больше так не делай."],
    },
    chewie: {
      bonk: ["Уррр-ай!", "РРР! За гриву не хватай!", "Арргх! Больно же!"],
      annoyed: ["ГРРР-РАААР!!", "Ещё раз — достану боукастер!", "Хватит тыкать, эй!"],
      attack: ["ГРРР-БАХ! Получай, мышка!", "РРР! Не зли вуки!", "БАХ-БАХ!"],
      dizzy: ["Ууу... звёздочки Татуина...", "Грр... голова кругом..."],
      pet: ["Мррр-урр!", "Вуки любит поглаживания!", "Уррр... хороший человек."],
      bowcaster: ["ГРРР-БАХ! Точно в цель!", "Вуки не промахивается!", "Арргх! Получай!"],
      wrench: ["Гипердвигатель почти готов!", "Хан, опять реле искрит!", "Уррр... ещё один оборот!"],
      roar: ["РРРРАААРРР-УУУРР!!", "За Альянс! УРРР!!", "ГРРР-АААРР!"],
      porg: ["Уррр... ладно, не съем.", "Чирик! Это мой приятель."],
      chess: ["Выигрывать у вуки опасно!", "Хм... мой ход в дежарик."],
      greet: ["Уррр! Привет!"],
      sleepPoke: ["Хррр-урр..."],
      drag: ["УРРР-ЭЙ! Куда тащишь?!", "Ай! За шерсть не хватай!"],
      struggle: ["ГРРР-РАААР! ОТПУСТИ!", "РРР! Сейчас укушу мышку!"],
      escape: ["РРР-БАХ! Свобода вуки!", "УРРР! Не удержишь!"],
      drop: ["Урр... мягкая посадка.", "Грр... чуть причёску не помял."],
    },
    eiffel_bot: {
      bonk: ["Бонк! Шапочку не помни!", "Ой! Сбросил формулу!", "Ай! Кисточка запуталась!"],
      annoyed: ["Ставлю 0/20 за поведение!", "Ещё раз — оболью реагентом!", "Сейчас вызову декана!"],
      attack: ["БЗЗЗТ! Экзотермический удар!", "Ошибка: курсор нейтрализован!", "Лови титрование!"],
      dizzy: ["Ошибка 418: перегрев знаний...", "Δt = ∞... перезагрузка..."],
      pet: ["20/20 за ласку!", "Merci! Так приятно!", "Бип-буп... мурр!"],
      flask: ["Реакция пошла! ΔH < 0", "Титрование идеально!", "Экзотермический синтез!"],
      formulas: ["∫ f(x)dx = 20/20!", "Максвелл бы гордился!", "Считаю интегралы..."],
      tower: ["Université Gustave Eiffel!", "Кампус на связи!", "Парижский сигнал: 100%!"],
      captoss: ["Сессия закрыта! Ура!", "Бонжур, диплом!"],
      coffee: ["Эспрессо-перерыв!", "Кофеин +100% к фокусу."],
      greet: ["Бип-буп! Готов учиться!"],
      sleepPoke: ["Zzz... перерыв..."],
      drag: ["Ой! Нарушение равновесия!", "Эй, я не слайдер!"],
      struggle: ["Предупреждение: перегрев!", "Отпустите, пролью реактив!"],
      escape: ["БЗЗЗТ! Аварийный сброс!", "Свобода! Возвращаюсь на ось X."],
      drop: ["Посадка выполнена: 18/20.", "Бип-буп... фух!"],
    },
    eiffel: {
      bonk: ["Сакре блё! Не по цилиндру!", "Аккуратнее, чертёж помнёте!", "Осторожно с пенсне!"],
      annoyed: ["Невежливо, месье!", "Ещё раз — пущу в ход трость!", "Перестаньте, у меня дедлайн 1889!"],
      attack: ["БАМ! Вот вам тростью, месье!", "Получай по курсору, невежа!", "Урок парижских манер!"],
      dizzy: ["Mon Dieu... голова кругом...", "Заклёпки рассыпались..."],
      pet: ["Merci, мой друг!", "Прекрасный вкус в инженерии!", "Браво, отлично трудитесь!"],
      blueprint: ["Проверяю расчёт нагрузок!", "Идеальная арка, n'est-ce pas?", "Добавим ещё заклёпок!"],
      tower: ["324 метра чистого железа!", "Париж будет в восторге!", "Символ выставки 1889!"],
      hattip: ["Bonjour, месье!", "Шляпу долой перед наукой!", "Удачной сессии в UGE!"],
      rivet: ["Тюк-тюк! Держится намертво!", "18 038 деталей из железа!"],
      watch: ["Время не ждёт — учитесь!", "Точно к открытию выставки!"],
      greet: ["Enchanté! Гюстав Эйфель."],
      sleepPoke: ["Zzz... снится Париж..."],
      drag: ["Сакре блё! Не болтайте меня!", "Осторожно, я не отвес!"],
      struggle: ["Месье, это неэтично!", "Осторожнее с моей тростью!"],
      escape: ["БАМ! Вот и всё!", "Свобода инженеру!"],
      drop: ["Пардон... шляпа цела?", "Уфф... стою прочно."],
    },
    mando: {
      bonk: ["Эй! Бескар не мнётся!", "Осторожно, не разбуди малыша!", "Не трогай шлем."],
      annoyed: ["Таков путь... перестань.", "Ещё раз — достану Тёмный меч!", "Убери руку, пока не поздно."],
      attack: ["Таков путь. Вжих!", "Не трогай малыша!", "Бескар и Тёмный меч против мыши!"],
      dizzy: ["Сенсоры шлема сбились...", "Малыш, держись..."],
      pet: ["Грогу одобряет.", "Тихо... малышу нравится.", "Таков путь."],
      darksaber: ["Тёмный меч наготове.", "Сталь Мандалора!", "Таков путь."],
      grogu: ["Грогу! Положи шарик!", "Ох уж эта Сила...", "Не ешь запчасти!"],
      birds: ["Свистящие птички — пошла!", "Цель захвачена.", "Держим оборону!"],
      frog: ["Грогу, это не игрушка!", "Ква... малыш доволен!"],
      rifle: ["Оружие — часть религии.", "Дисциплина прежде всего."],
      greet: ["Таков путь."],
      sleepPoke: ["Тсс... Грогу спит."],
      drag: ["Эй! Осторожно с малышом!", "Поставь меня на место."],
      struggle: ["Отпусти — достану Тёмный меч!", "Плохая идея, наёмник."],
      escape: ["Вжих! Не удержишь!", "Таков путь. Отстань."],
      drop: ["...норм. Грогу цел.", "Ладно, забыли."],
    },
    boba: {
      bonk: ["Вмятина тут уже была.", "Нарываешься на контракт?", "Не лапай броню."],
      annoyed: ["Моя награда — твоя тишина.", "Ещё раз — спалю огнемётом!", "Плохая идея."],
      attack: ["ПОДЖАРЮ КУРСОР!", "Огнемёт передаёт привет!", "Контракт выполнен."],
      dizzy: ["Прицел сбился...", "Дайте отдохнуть после Сарлакка..."],
      pet: ["Хм. Неплохо.", "Зачёт. Не болтай об этом.", "У меня репутация, знаешь ли."],
      jetpack: ["Взлетаю!", "Проверим тягу Z-6.", "Воздух чист."],
      target: ["Цель на прицеле.", "Дальномер активирован.", "Не двигайся."],
      flamer: ["Осторожно, горячо!", "Огнемёт готов.", "Не стой близко."],
      rocket: ["Ракета с ранца — пошла!", "Берегись сверху!"],
      whipcord: ["Не убежишь!", "Трос готов к захвату."],
      greet: ["Я простой человек с заказом."],
      sleepPoke: ["...не мешай отдыхать."],
      drag: ["Эй, руки прочь от брони!", "Таскать Фетта? Смело."],
      struggle: ["Ракетный ранец прогревается!", "Ещё секунда — поджарю!"],
      escape: ["ПОШЕЛ! Огонь!", "За мной не угнаться."],
      drop: ["Хм. Целый.", "В следующий раз без рук."],
    },
    knight: {
      bonk: ["Эй, броня не для тычков.", "По шлему не стучи.", "Спокойнее, путник."],
      annoyed: ["Хватит. Не нарывайся.", "Я устал, не испытывай терпение.", "Убери руку."],
      attack: ["Сам напросился!", "Почувствуй сталь!", "Отстань от меня!"],
      dizzy: ["…Туман в глазах…", "Слишком долгий день…"],
      pet: ["…Неплохо. Спасибо.", "Передышка не помешает.", "Редкая доброта в этих краях."],
      arrows: ["Ах… больно! Чёртова стрела… передохну.", "Кх… в плечо! …надо перевести дух.", "Ай! Вытащу… и обопрусь на меч."],
      kneel: ["Слишком долгий бой… присяду.", "Опрусь на клинок… сил почти нет.", "Короткий привал в тумане…"],
      aura: ["Держу стойку.", "Стою до конца.", "Ветер крепчает…"],
      cleave: ["Тяжёлый удар!", "Сталь тяжела."],
      greatsword: ["Держи дистанцию!", "Взмах двуручника!"],
      greet: ["…Привет, путник."],
      sleepPoke: ["…Дай поспать у костра…"],
      drag: ["Не тащи доспехи!", "Поставь на землю."],
      struggle: ["Отпусти — иначе достану меч!", "Плохая затея."],
      escape: ["Довольно! Отстань!", "Свободен!"],
      drop: ["…Тяжёлый клинок.", "Снова на ногах."],
    },
    plague: {
      bonk: ["Аккуратнее, клюв хрупкий!", "Склянки разобьёшь!", "Не касайся маски."],
      annoyed: ["Выпишу тебе пиявок!", "Сейчас нашлю гниль!", "Пожалеешь, больной!"],
      attack: ["Лови сгусток гнили!", "Миазмы поглотят курсор!", "Хе-хе… фиолетовая хворь!"],
      dizzy: ["Кажется, надышался паров…", "Пробирки кружатся…"],
      pet: ["Хм… пульс ровный.", "Благодарю, пациент.", "Редкая любезность."],
      summon: ["Восстаньте, кости!", "Послужите лекарю, скелеты!", "Земля отдаёт своих!"],
      blight: ["Прими сгусток гнили!", "Фиолетовый яд летит!", "Неизлечимо!"],
      censer: ["Очищающий дым…", "Дыши глубже, пациент."],
      alchemy: ["Интересный осадок…", "Булькает — значит работает!"],
      ledger: ["Запишу этот случай…", "Симптомы сходятся."],
      greet: ["Кхм… на осмотр?"],
      sleepPoke: ["Zzz… рецепт снится…"],
      drag: ["Эй! Пробирки прольются!", "Не тряси лекаря!"],
      struggle: ["Выпущу миазмы!", "Осторожно, заразно!"],
      escape: ["Хе-хе… сквозь туман!", "Не поймаешь!"],
      drop: ["Уф… клюв цел.", "Какая грубость…"],
    },
  };

  const PET_LINES_I18N = {
    uk: {
      vader: {
        bonk: ["Ай! Збурення Сили!", "Не тицяй у шолом!", "Кхх-пшш… Обережніше!"],
        annoyed: ["Нестача віри тривожить…", "Ще раз — дістану меч!", "Зупинись, падаване!"],
        attack: ["Прибери мишку, смертний!", "Отримуй, курсоре!", "Кхх-пшш… Не наривайся!"],
        dizzy: ["Перезавантаження модуля дихання…", "Навігатор збився…"],
        pet: ["Кхх… Гаразд, продовжуй.", "Темний бік задоволений.", "Хмм… непогано, смертний."],
        choke: ["Нестача твоєї віри тривожить…", "Вибачення прийнято, генерале.", "Не захлинися власними амбіціями…"],
        deflect: ["Спробуй ще раз.", "Бластери марні.", "Кхх-пшш… надто повільно."],
        holo: ["Звіт по Зірці Смерті прийнято.", "Імператор буде задоволений.", "План сектора завантажено."],
        meditate: ["Кхх… медитую у Силі…", "Я відчуваю збурення…"],
        cape: ["Темний бік сильний.", "Поглянь на міць Імперії!"],
        greet: ["Імперія на зв’язку."],
        sleepPoke: ["Кхх… сплю…"],
        drag: ["Поклади мене, смертний!", "Збурення гравітації!"],
        struggle: ["Кхх-пшш! Зараз пошкодуєш!", "Відпусти лорда ситхів!"],
        escape: ["Досить! Свобода!", "Думаєш, втримаєш Вейдера?"],
        drop: ["Кхх… Гідно поваги.", "Більше так не роби."],
      },
      chewie: {
        bonk: ["Уррр-ай!", "РРР! За гриву не хапай!", "Арргх! Боляче ж!"],
        annoyed: ["ГРРР-РАААР!!", "Ще раз — дістану боукастер!", "Годі тицяти, гей!"],
        attack: ["ГРРР-БАХ! Отримуй, мишко!", "РРР! Не зли вукі!", "БАХ-БАХ!"],
        dizzy: ["Ууу… зірочки Татуїна…", "Грр… голова обертом…"],
        pet: ["Мррр-урр!", "Вукі любить погладжування!", "Уррр… хороша людина."],
        bowcaster: ["ГРРР-БАХ! Точно в ціль!", "Вукі не промахується!", "Арргх! Отримуй!"],
        wrench: ["Гіпердвигун майже готовий!", "Хан, знову реле іскрить!", "Уррр… ще один оберт!"],
        roar: ["РРРРАААРРР-УУУРР!!", "За Альянс! УРРР!!", "ГРРР-АААРР!"],
        porg: ["Уррр… гаразд, не з’їм.", "Чирик! Це мій приятель."],
        chess: ["Вигравати у вукі небезпечно!", "Хм… мій хід у дежарик."],
        greet: ["Уррр! Привіт!"],
        sleepPoke: ["Хррр-урр…"],
        drag: ["УРРР-ГЕЙ! Куди тягнеш?!", "Ай! За шерсть не хапай!"],
        struggle: ["ГРРР-РАААР! ВІДПУСТИ!", "РРР! Зараз вкушу мишку!"],
        escape: ["РРР-БАХ! Свобода вукі!", "УРРР! Не втримаєш!"],
        drop: ["Урр… м’яка посадка.", "Грр… ледь зачіску не зім’яв."],
      },
      eiffel_bot: {
        bonk: ["Бонк! Шапочку не помни!", "Ой! Скинув формулу!", "Ай! Китиця заплуталась!"],
        annoyed: ["Ставлю 0/20 за поведінку!", "Ще раз — обіллю реагентом!", "Зараз покличу декана!"],
        attack: ["БЗЗЗТ! Екзотермічний удар!", "Помилка: курсор нейтралізовано!", "Лови титрування!"],
        dizzy: ["Помилка 418: перегрів знань…", "Δt = ∞… перезавантаження…"],
        pet: ["20/20 за ласку!", "Merci! Так приємно!", "Біп-буп… мурр!"],
        flask: ["Реакція пішла! ΔH < 0", "Титрування ідеальне!", "Екзотермічний синтез!"],
        formulas: ["∫ f(x)dx = 20/20!", "Максвелл би пишався!", "Рахую інтеграли…"],
        tower: ["Université Gustave Eiffel!", "Кампус на зв’язку!", "Паризький сигнал: 100%!"],
        captoss: ["Сесію закрито! Ура!", "Бонжур, диплом!"],
        coffee: ["Еспресо-перерва!", "Кофеїн +100% до фокусу."],
        greet: ["Біп-буп! Готовий вчитися!"],
        sleepPoke: ["Zzz… перерва…"],
        drag: ["Ой! Порушення рівноваги!", "Гей, я не слайдер!"],
        struggle: ["Попередження: перегрів!", "Відпустіть, проллю реактив!"],
        escape: ["БЗЗЗТ! Аварійне скидання!", "Свобода! Повертаюся на вісь X."],
        drop: ["Посадку виконано: 18/20.", "Біп-буп… фух!"],
      },
      eiffel: {
        bonk: ["Сакре бльо! Не по циліндру!", "Обережніше, креслення зімнете!", "Обережно з пенсне!"],
        annoyed: ["Неввічливо, месьє!", "Ще раз — пущу в хід тростину!", "Перестаньте, у мене дедлайн 1889!"],
        attack: ["БАМ! Ось вам тростиною, месьє!", "Отримуй по курсору, невігласе!", "Урок паризьких манер!"],
        dizzy: ["Mon Dieu… голова обертом…", "Заклепки розсипалися…"],
        pet: ["Merci, мій друже!", "Чудовий смак в інженерії!", "Браво, чудово працюєте!"],
        blueprint: ["Перевіряю розрахунок навантажень!", "Ідеальна арка, n’est-ce pas?", "Додамо ще заклепок!"],
        tower: ["324 метри чистого заліза!", "Париж буде в захваті!", "Символ виставки 1889!"],
        hattip: ["Bonjour, месьє!", "Капелюх додолу перед наукою!", "Вдалої сесії в UGE!"],
        rivet: ["Тюк-тюк! Тримається намертво!", "18 038 деталей із заліза!"],
        watch: ["Час не чекає — вчіться!", "Точно до відкриття виставки!"],
        greet: ["Enchanté! Гюстав Ейфель."],
        sleepPoke: ["Zzz… сниться Париж…"],
        drag: ["Сакре бльо! Не теліпайте мене!", "Обережно, я не висок!"],
        struggle: ["Месьє, це неетично!", "Обережніше з моєю тростиною!"],
        escape: ["БАМ! От і все!", "Свобода інженеру!"],
        drop: ["Пардон… капелюх цілий?", "Уфф… стою міцно."],
      },
      mando: {
        bonk: ["Гей! Бескар не гнеться!", "Обережно, не розбуди малого!", "Не чіпай шолом."],
        annoyed: ["Такий шлях… перестань.", "Ще раз — дістану Темний меч!", "Прибери руку, поки не пізно."],
        attack: ["Такий шлях. Вжих!", "Не чіпай малого!", "Бескар і Темний меч проти миші!"],
        dizzy: ["Сенсори шолома збилися…", "Малий, тримайся…"],
        pet: ["Грогу схвалює.", "Тихо… малому подобається.", "Такий шлях."],
        darksaber: ["Темний меч напоготові.", "Сталь Мандалору!", "Такий шлях."],
        grogu: ["Грогу! Поклади кульку!", "Ох уже ця Сила…", "Не їж запчастини!"],
        birds: ["Свистячі пташки — пішла!", "Ціль захоплено.", "Тримаємо оборону!"],
        frog: ["Грогу, це не іграшка!", "Ква… малий задоволений!"],
        rifle: ["Зброя — частина релігії.", "Дисципліна понад усе."],
        greet: ["Такий шлях."],
        sleepPoke: ["Тсс… Грогу спить."],
        drag: ["Гей! Обережно з малим!", "Постав мене на місце."],
        struggle: ["Відпусти — дістану Темний меч!", "Погана ідея, найманцю."],
        escape: ["Вжих! Не втримаєш!", "Такий шлях. Відстань."],
        drop: ["…норм. Грогу цілий.", "Гаразд, забули."],
      },
      boba: {
        bonk: ["Вм’ятина тут уже була.", "Нариваєшся на контракт?", "Не лапай броню."],
        annoyed: ["Моя нагорода — твоя тиша.", "Ще раз — спалю вогнеметом!", "Погана ідея."],
        attack: ["ПІДСМАЖУ КУРСОР!", "Вогнемет передає привіт!", "Контракт виконано."],
        dizzy: ["Приціл збився…", "Дайте відпочити після Сарлакка…"],
        pet: ["Хм. Непогано.", "Залік. Не базікай про це.", "У мене репутація, знаєш."],
        jetpack: ["Злітаю!", "Перевіримо тягу Z-6.", "Повітря чисте."],
        target: ["Ціль на прицілі.", "Далекомір активовано.", "Не рухайся."],
        flamer: ["Обережно, гаряче!", "Вогнемет готовий.", "Не стій близько."],
        rocket: ["Ракета з ранця — пішла!", "Стережись згори!"],
        whipcord: ["Не втечеш!", "Трос готовий до захоплення."],
        greet: ["Я проста людина з замовленням."],
        sleepPoke: ["…не заважай відпочивати."],
        drag: ["Гей, руки геть від броні!", "Тягати Фетта? Сміливо."],
        struggle: ["Ракетний ранець прогрівається!", "Ще секунда — підсмажу!"],
        escape: ["ПІШОВ! Вогонь!", "За мною не вгнатися."],
        drop: ["Хм. Цілий.", "Наступного разу без рук."],
      },
      knight: {
        bonk: ["Гей, броня не для стусанів.", "По шолому не стукай.", "Спокійніше, мандрівнику."],
        annoyed: ["Годі. Не наривайся.", "Я втомився, не випробовуй терпіння.", "Прибери руку."],
        attack: ["Сам напросився!", "Відчуй сталь!", "Відчепись від мене!"],
        dizzy: ["…Туман в очах…", "Надто довгий день…"],
        pet: ["…Непогано. Дякую.", "Перепочинок не завадить.", "Рідкісна доброта в цих краях."],
        arrows: ["Ах… боляче! Клята стріла… перепочину.", "Кх… у плече! …треба перевести дух.", "Ай! Витягну… і зіпруся на меч."],
        kneel: ["Надто довгий бій… присяду.", "Зіпруся на клинок… сил майже немає.", "Короткий привал у тумані…"],
        aura: ["Тримаю стійку.", "Стою до кінця.", "Вітер дужчає…"],
        cleave: ["Важкий удар!", "Сталь важка."],
        greatsword: ["Тримай дистанцію!", "Помах дворучника!"],
        greet: ["…Привіт, мандрівнику."],
        sleepPoke: ["…Дай поспати біля вогнища…"],
        drag: ["Не тягни обладунки!", "Постав на землю."],
        struggle: ["Відпусти — інакше дістану меч!", "Погана затія."],
        escape: ["Доволі! Відстань!", "Вільний!"],
        drop: ["…Важкий клинок.", "Знову на ногах."],
      },
      plague: {
        bonk: ["Обережніше, дзьоб крихкий!", "Склянки розіб’єш!", "Не торкайся маски."],
        annoyed: ["Випишу тобі п’явок!", "Зараз нашлю гниль!", "Пошкодуєш, хворий!"],
        attack: ["Лови згусток гнилі!", "Міазми поглинуть курсор!", "Хе-хе… фіолетова хвороба!"],
        dizzy: ["Здається, надихався парів…", "Пробірки кружляють…"],
        pet: ["Хм… пульс рівний.", "Дякую, пацієнте.", "Рідкісна люб’язність."],
        summon: ["Повстаньте, кістки!", "Послужіть лікарю, скелети!", "Земля віддає своїх!"],
        blight: ["Прийми згусток гнилі!", "Фіолетова отрута летить!", "Невиліковно!"],
        censer: ["Очисний дим…", "Дихай глибше, пацієнте."],
        alchemy: ["Цікавий осад…", "Булькає — значить працює!"],
        ledger: ["Запишу цей випадок…", "Симптоми збігаються."],
        greet: ["Кхм… на огляд?"],
        sleepPoke: ["Zzz… рецепт сниться…"],
        drag: ["Гей! Пробірки проллються!", "Не труси лікаря!"],
        struggle: ["Випущу міазми!", "Обережно, заразно!"],
        escape: ["Хе-хе… крізь туман!", "Не спіймаєш!"],
        drop: ["Уф… дзьоб цілий.", "Яка грубість…"],
      },
    },
    fr: {
      vader: {
        bonk: ["Aïe ! Perturbation dans la Force !", "Ne touche pas mon casque !", "Khh-pshh… Prudence !"],
        annoyed: ["Ton manque de foi me consterne…", "Encore un coup et je sors le sabre !", "Arrête, padawan !"],
        attack: ["Écarte ton curseur, mortel !", "Prends ça, souris !", "Khh-pshh… Mauvaise idée !"],
        dizzy: ["Redémarrage du respirateur…", "Navigation déréglée…"],
        pet: ["Khh… Bien, continue.", "Le côté obscur approuve.", "Hmm… acceptable, mortel."],
        choke: ["Ton manque de foi me consterne…", "Excuses acceptées, général.", "Ne t’étouffe pas avec tes ambitions…"],
        deflect: ["Essaie encore.", "Les blasters sont inutiles.", "Khh-pshh… trop lent."],
        holo: ["Rapport de l’Étoile de la Mort reçu.", "L’Empereur sera satisfait.", "Plan du secteur chargé."],
        meditate: ["Khh… je médite dans la Force…", "Je sens une perturbation…"],
        cape: ["Le côté obscur est puissant.", "Contemple la puissance de l’Empire !"],
        greet: ["L’Empire est en ligne."],
        sleepPoke: ["Khh… je dors…"],
        drag: ["Repose-moi, mortel !", "Perturbation gravitationnelle !"],
        struggle: ["Khh-pshh ! Tu vas le regretter !", "Lâche le seigneur Sith !"],
        escape: ["Assez ! Liberté !", "Tu crois retenir Vador ?"],
        drop: ["Khh… Honorable.", "Ne recommence pas."],
      },
      chewie: {
        bonk: ["Grrr-aïe !", "RRR ! Pas ma fourrure !", "Arrgh ! Ça fait mal !"],
        annoyed: ["GRRR-RAAAR !!", "Encore un clic et je sors l’arbalète !", "Arrête de me piquer !"],
        attack: ["GRRR-BAM ! Prends ça, curseur !", "RRR ! N’énerve pas un Wookiee !", "BAM-BAM !"],
        dizzy: ["Ouh… les étoiles de Tatooine…", "Grr… la tête me tourne…"],
        pet: ["Mrrr-rrr !", "Le Wookiee aime les caresses !", "Urrr… bon humain."],
        bowcaster: ["GRRR-BAM ! En plein mille !", "Un Wookiee ne rate jamais !", "Arrgh ! Tiens !"],
        wrench: ["L’hyperdrive est presque prêt !", "Han, le relais étincelle encore !", "Urrr… un dernier tour !"],
        roar: ["RRRAAARRR-UUURR !!", "Pour l’Alliance ! URRR !!", "GRRR-AAARR !"],
        porg: ["Urrr… bon, je ne le mange pas.", "Cuicui ! C’est mon copain."],
        chess: ["Battre un Wookiee est risqué !", "Hmm… à moi au deixaric."],
        greet: ["Urrr ! Salut !"],
        sleepPoke: ["Rrrr-urrr…"],
        drag: ["URRR-HEIN ! Où tu m’emmènes ?!", "Aïe ! Pas par les poils !"],
        struggle: ["GRRR-RAAAR ! LÂCHE !", "RRR ! Je mords la souris !"],
        escape: ["RRR-BAM ! Liberté Wookiee !", "URRR ! Impossible de me tenir !"],
        drop: ["Urr… atterrissage doux.", "Grr… ma coiffure !"],
      },
      eiffel_bot: {
        bonk: ["Bonk ! Ne froisse pas ma toque !", "Oups ! Formule effacée !", "Aïe ! Mon pompon !"],
        annoyed: ["0/20 en comportement !", "Encore une fois — douche de réactif !", "J’appelle le doyen !"],
        attack: ["BZZZT ! Frappe exothermique !", "Erreur : curseur neutralisé !", "Tiens, un titrage !"],
        dizzy: ["Erreur 418 : surchauffe cognitive…", "Δt = ∞… redémarrage…"],
        pet: ["20/20 pour la caresse !", "Merci ! Quelle douceur !", "Bip-boup… ronron !"],
        flask: ["Réaction lancée ! ΔH < 0", "Titrage parfait !", "Synthèse exothermique !"],
        formulas: ["∫ f(x)dx = 20/20 !", "Maxwell serait fier !", "Calcul d’intégrales…"],
        tower: ["Université Gustave Eiffel !", "Campus connecté !", "Signal Paris : 100 % !"],
        captoss: ["Partiels validés ! Hourra !", "Bonjour le diplôme !"],
        coffee: ["Pause espresso !", "Caféine +100 % focus."],
        greet: ["Bip-boup ! Prêt à réviser !"],
        sleepPoke: ["Zzz… pause…"],
        drag: ["Oups ! Perte d’équilibre !", "Hé, je ne suis pas un curseur !"],
        struggle: ["Alerte : surchauffe !", "Lâchez, je vais renverser !"],
        escape: ["BZZZT ! Éjection d’urgence !", "Libre ! Retour sur l’axe X."],
        drop: ["Atterrissage : 18/20.", "Bip-boup… ouf !"],
      },
      eiffel: {
        bonk: ["Sacrebleu ! Pas mon haut-de-forme !", "Attention au plan !", "Doucement avec mon lorgnon !"],
        annoyed: ["Impoli, monsieur !", "Encore un geste et je sors ma canne !", "Assez, j’ai une échéance 1889 !"],
        attack: ["BAM ! Un coup de canne, monsieur !", "Tiens sur le curseur, rustre !", "Leçon de savoir-vivre parisien !"],
        dizzy: ["Mon Dieu… la tête me tourne…", "Mes rivets s’éparpillent…"],
        pet: ["Merci, mon ami !", "Excellent goût d’ingénieur !", "Bravo, beau travail !"],
        blueprint: ["Vérifions la descente de charges !", "Arche parfaite, n’est-ce pas ?", "Ajoutons encore un rivet !"],
        tower: ["324 mètres de pur fer !", "Paris va s’émerveiller !", "Symbole de l’Expo 1889 !"],
        hattip: ["Bonjour, monsieur !", "Chapeau bas devant la science !", "Bonne session à l’UGE !"],
        rivet: ["Toc-toc ! Solide pour un siècle !", "18 038 pièces en fer !"],
        watch: ["Le temps presse — étudiez !", "À l’heure pour l’inauguration !"],
        greet: ["Enchanté ! Gustave Eiffel."],
        sleepPoke: ["Zzz… je rêve de Paris…"],
        drag: ["Sacrebleu ! Ne me secouez pas !", "Je ne suis pas un fil à plomb !"],
        struggle: ["Monsieur, c’est peu élégant !", "Attention à ma canne !"],
        escape: ["BAM ! Et voilà !", "Liberté à l’ingénieur !"],
        drop: ["Pardon… mon chapeau est intact ?", "Ouf… me voilà d’aplomb."],
      },
      mando: {
        bonk: ["Hé ! Le beskar ne se cabosse pas !", "Doucement, ne réveille pas l’enfant !", "Ne touche pas mon casque."],
        annoyed: ["Telle est la voie… arrête.", "Encore un coup et je tire le sabre noir !", "Retire ta main."],
        attack: ["Telle est la voie. Vzhh !", "Ne touche pas l’enfant !", "Beskar et sabre noir contre la souris !"],
        dizzy: ["Capteurs du casque déréglés…", "Petit, tiens bon…"],
        pet: ["Grogu approuve.", "Chut… l’enfant aime bien.", "Telle est la voie."],
        darksaber: ["Sabre noir paré.", "Acier de Mandalore !", "Telle est la voie."],
        grogu: ["Grogu ! Pose cette boule !", "Ah, cette Force…", "Ne mange pas les pièces !"],
        birds: ["Oiseaux siffleurs — feu !", "Cible verrouillée.", "Tenons la position !"],
        frog: ["Grogu, ce n’est pas un jouet !", "Croa… l’enfant est ravi !"],
        rifle: ["Les armes font partie de ma religion.", "Discipline avant tout."],
        greet: ["Telle est la voie."],
        sleepPoke: ["Chut… Grogu dort."],
        drag: ["Hé ! Doucement avec l’enfant !", "Repose-moi ici."],
        struggle: ["Lâche — ou je sors le sabre noir !", "Mauvaise idée, chasseur."],
        escape: ["Vzhh ! Impossible de me tenir !", "Telle est la voie. Dégage."],
        drop: ["…correct. Grogu va bien.", "Bon, oublions."],
      },
      boba: {
        bonk: ["Cette bosse y était déjà.", "Tu veux un contrat sur ta tête ?", "Pas les mains sur l’armure."],
        annoyed: ["Ma prime, c’est ton silence.", "Encore un coup — lance-flammes !", "Mauvaise idée."],
        attack: ["GRILLER LE CURSEUR !", "Le lance-flammes te salue !", "Contrat rempli."],
        dizzy: ["Visée décalée…", "Laisse-moi souffler après le Sarlacc…"],
        pet: ["Hmm. Pas mal.", "Validé. N’en parle à personne.", "J’ai une réputation."],
        jetpack: ["Décollage !", "Test de poussée Z-6.", "Voie libre."],
        target: ["Cible acquise.", "Télémètre activé.", "Ne bouge pas."],
        flamer: ["Attention, c’est chaud !", "Lance-flammes prêt.", "Recule un peu."],
        rocket: ["Roquette dorsale — lancée !", "Attention au ciel !"],
        whipcord: ["Tu ne fuiras pas !", "Câble prêt."],
        greet: ["Je suis un homme simple avec un contrat."],
        sleepPoke: ["…laisse-moi me reposer."],
        drag: ["Hé, bas les pattes !", "Porter Fett ? Audacieux."],
        struggle: ["Le jetpack chauffe !", "Encore une seconde et je brûle !"],
        escape: ["FEU !", "Tu ne me rattraperas pas."],
        drop: ["Hmm. Intact.", "La prochaine fois, sans les mains."],
      },
      knight: {
        bonk: ["Hé, cette armure a déjà assez souffert.", "Ne tape pas sur mon heaume.", "Doucement, voyageur."],
        annoyed: ["Assez. Ne me pousse pas.", "Je suis las, garde tes distances.", "Retire ta main."],
        attack: ["Tu l’as cherché !", "Goûte mon acier !", "Laisse-moi !"],
        dizzy: ["…La brume me voile les yeux…", "Trop longue journée…"],
        pet: ["…Pas mal. Merci.", "Un répit est bienvenu.", "Rare bonté en ces terres."],
        arrows: ["Ah… maudite flèche… je reprends souffle.", "Khh… à l’épaule ! …un instant.", "Aïe ! Je l’arrache… et m’appuie sur l’épée."],
        kneel: ["Combat trop long… je m’assois.", "Appuyé sur ma lame… presque à bout.", "Courte halte dans la brume…"],
        aura: ["Je tiens la garde.", "Debout jusqu’au bout.", "Le vent se lève…"],
        cleave: ["Frappe lourde !", "L’acier pèse."],
        greatsword: ["Tiens tes distances !", "Arc de l’espadon !"],
        greet: ["…Salut, voyageur."],
        sleepPoke: ["…Laisse-moi dormir près du feu…"],
        drag: ["Ne traîne pas mon armure !", "Pose-moi au sol."],
        struggle: ["Lâche — ou je tire ma lame !", "Mauvaise idée."],
        escape: ["Assez ! Recule !", "Libre !"],
        drop: ["…Lame lourde.", "De nouveau debout."],
      },
      plague: {
        bonk: ["Doucement, mon bec est fragile !", "Tu vas casser mes fioles !", "Ne touche pas mon masque."],
        annoyed: ["Je te prescris des sangsues !", "Je vais invoquer la peste !", "Tu vas le regretter, patient !"],
        attack: ["Attrape ce fléau violet !", "Les miasmes avaleront le curseur !", "Hé-hé… fièvre violette !"],
        dizzy: ["J’ai trop respiré mes vapeurs…", "Les éprouvettes tournent…"],
        pet: ["Hmm… pouls régulier.", "Merci, patient.", "Quelle rare courtoisie."],
        summon: ["Levez-vous, ossements !", "Servez le guérisseur, squelettes !", "La terre rend ses morts !"],
        blight: ["Reçois la corruption !", "Poison violet lancé !", "Incurable !"],
        censer: ["Fumée purifiante…", "Respire profondément, patient."],
        alchemy: ["Précipité fascinant…", "Ça bout — donc ça marche !"],
        ledger: ["Je note ce symptôme…", "Le diagnostic concorde."],
        greet: ["Hmm… pour une consultation ?"],
        sleepPoke: ["Zzz… je rêve d’un remède…"],
        drag: ["Hé ! Mes fioles vont couler !", "Ne secoue pas le médecin !"],
        struggle: ["Je libère les miasmes !", "Attention, contagieux !"],
        escape: ["Hé-hé… dans la brume !", "Tu ne m’attraperas pas !"],
        drop: ["Ouf… mon bec est entier.", "Quelle rudesse…"],
      },
    },
  };
  const CROSSOVER_LINES_I18N = {
    uk: {
      vader_boba: { vader: "Без дезінтеграцій.", boba: "Як скажете, лорде." },
      chewie_mando: { chewie: "Гррр! Тихіше, малий.", mando: "Грогу, не їж порга!" },
      eiffel_uge: { eiffel: "Міцний каркас, колего!", eiffel_bot: "ΔE = 0. ККД 99%!" },
      vader_mando: { vader: "Віддай Темний меч.", mando: "Такий шлях." },
      mando_boba: { mando: "Броня — честь клану.", boba: "Я йду своїм шляхом." },
      chewie_vader: { chewie: "Рррр-аррргх!", vader: "Непогано, вукі." },
      eiffel_vader: { eiffel: "1889. Сталь без вад.", vader: "Вежа… вражає." },
      chewie_uge: { chewie: "Аррргх! Тримай ключ.", eiffel_bot: "Обережно, реактив!" },
      vader_uge: { vader: "Доповідай ККД сектора.", eiffel_bot: "ΔE = 0. Усе за розкладом!" },
      boba_chewie: { boba: "Спокійно, вукі. Контракту немає.", chewie: "Гррр! Я за тобою стежу!" },
      boba_eiffel: { boba: "Міцна конструкція.", eiffel: "Merci! 18 038 деталей!" },
      boba_uge: { boba: "Схема чиста, дроїде.", eiffel_bot: "Аналіз завершено на 100%!" },
      mando_eiffel: { mando: "Грогу подобається вежа.", eiffel: "Юний цінитель архітектури!" },
      mando_uge: { mando: "Дроїде, тримай формули.", eiffel_bot: "∫ f(x)dx — малому сподобається!" },
      chewie_eiffel: { chewie: "Ууу-ррр! Підкрутити болт?", eiffel: "Très bien, сильний помічнику!" },
      knight_plague: { plague: "Повстаньте, кістки! Розберіть його!", knight: "Слабке чаклунство, лікарю." },
      knight_vader: { knight: "Твій клинок проти моєї сталі.", vader: "Сталь без страху… цікаво." },
      plague_uge: { plague: "Скуштуй мою настоянку, дроїде.", eiffel_bot: "Увага: pH небезпечний! ΔH < 0!" },
    },
    fr: {
      vader_boba: { vader: "Pas de désintégrations.", boba: "Comme vous voudrez, seigneur." },
      chewie_mando: { chewie: "Grrr ! Doucement, petit.", mando: "Grogu, ne mange pas le porg !" },
      eiffel_uge: { eiffel: "Solide charpente, collègue !", eiffel_bot: "ΔE = 0. Rendement 99 % !" },
      vader_mando: { vader: "Donne-moi le sabre noir.", mando: "Telle est la voie." },
      mando_boba: { mando: "L’armure fait l’honneur du clan.", boba: "Je trace ma propre route." },
      chewie_vader: { chewie: "Rrrr-arrgh !", vader: "Pas mal, Wookiee." },
      eiffel_vader: { eiffel: "1889. Acier sans défaut.", vader: "Cette tour… impressionne." },
      chewie_uge: { chewie: "Arrgh ! Tiens la clé.", eiffel_bot: "Attention au réactif !" },
      vader_uge: { vader: "Rapport sur le rendement.", eiffel_bot: "ΔE = 0. Tout est dans les temps !" },
      boba_chewie: { boba: "Calme, Wookiee. Aucun contrat.", chewie: "Grrr ! Je t’ai à l’œil !" },
      boba_eiffel: { boba: "Construction solide.", eiffel: "Merci ! 18 038 pièces !" },
      boba_uge: { boba: "Schéma net, droïde.", eiffel_bot: "Analyse terminée à 100 % !" },
      mando_eiffel: { mando: "Grogu aime la tour.", eiffel: "Jeune amateur d’architecture !" },
      mando_uge: { mando: "Droïde, garde ces formules.", eiffel_bot: "∫ f(x)dx — le petit va adorer !" },
      chewie_eiffel: { chewie: "Ouh-rrr ! Je serre un boulon ?", eiffel: "Très bien, solide assistant !" },
      knight_plague: { plague: "Levez-vous, ossements ! Mettez-le en pièces !", knight: "Faible sorcellerie, médecin." },
      knight_vader: { knight: "Ta lame contre mon acier.", vader: "De l’acier sans peur… curieux." },
      plague_uge: { plague: "Goûte ma décoction, droïde.", eiffel_bot: "Alerte : pH critique ! ΔH < 0 !" },
    },
  };
  const SHIFT_LINES_I18N = {
    uk: {
      "vader->boba": ["Твоя зміна, Фетт.", "Прийнято, лорде."],
      "boba->vader": ["Сектор чистий, лорде.", "Я прийму пост."],
      "chewie->mando": ["Ууу-ррр! Твоя черга, друже!", "Прийняв зміну. Такий шлях."],
      "mando->chewie": ["Твоя зміна, вукі.", "Ррр-арр! Я на посту!"],
      "eiffel_bot->eiffel": ["Зміну передано, метре!", "Merci! Продовжу розрахунки."],
      "eiffel->eiffel_bot": ["Ваша черга, колего!", "Прийнято! ККД 100%."],
      "knight->plague": ["Пост твій, лікарю. Не напускай гнилі.", "Кхм… займуся пацієнтами."],
      "plague->knight": ["Моя зміна скінчилася, лицарю.", "Меч знову на варті."],
    },
    fr: {
      "vader->boba": ["À toi le tour, Fett.", "Reçu, seigneur."],
      "boba->vader": ["Secteur clair, seigneur.", "Je prends la garde."],
      "chewie->mando": ["Ouh-rrr ! À toi, l’ami !", "Relève prise. Telle est la voie."],
      "mando->chewie": ["À toi la garde, Wookiee.", "Rrr-arr ! Je veille !"],
      "eiffel_bot->eiffel": ["Relève passée, maître !", "Merci ! Je poursuis les calculs."],
      "eiffel->eiffel_bot": ["À votre tour, collègue !", "Reçu ! Rendement 100 %."],
      "knight->plague": ["Le poste est à toi. Évite la peste.", "Hmm… je m’occupe des patients."],
      "plague->knight": ["Ma garde est finie, chevalier.", "L’épée reprend sa veille."],
    },
  };
  const SAM_HOST_LINES_I18N = {
    uk: {
      vader: "Кхх… У нього є хватка.", chewie: "Ууу-ррр! Гаразд, йду вчитися!",
      eiffel_bot: "Прийнято! ККД +100%!", eiffel: "Très bien! До роботи, колего!",
      mando: "Грогу вже готовий. Такий шлях.", boba: "Контракт прийнято.",
      knight: "…Я прийму цей бій.", plague: "Кхм… запишу в трактат.",
    },
    fr: {
      vader: "Khh… Il a de la poigne.", chewie: "Ouh-rrr ! Bon, je vais étudier !",
      eiffel_bot: "Reçu ! Rendement +100 % !", eiffel: "Très bien ! Au travail, collègue !",
      mando: "Grogu est prêt. Telle est la voie.", boba: "Contrat accepté.",
      knight: "…J’accepte ce défi.", plague: "Hmm… je le note dans mon traité.",
    },
  };
  function trSceneLine(sceneKey, actorId, fallback) {
    const pack = CROSSOVER_LINES_I18N[state.lang];
    return (pack && pack[sceneKey] && pack[sceneKey][actorId]) || fallback;
  }
  function trShiftLine(pairKey, isIncoming, fallback) {
    const pack = SHIFT_LINES_I18N[state.lang];
    const pair = pack && pack[pairKey];
    return (pair && pair[isIncoming ? 1 : 0]) || fallback;
  }
  function trSamLine(hostId, fallback) {
    const pack = SAM_HOST_LINES_I18N[state.lang];
    return (pack && pack[hostId]) || fallback;
  }

  function initHeliumPetRoam() {
    const zone = document.getElementById("ai-pill");
    const track = document.getElementById("pet-track");
    const walker = document.getElementById("pet-walker");
    const bubble = document.getElementById("pet-bubble");
    const guestEl = document.getElementById("pet-guest");
    const guestSpriteEl = document.getElementById("pet-guest-sprite");
    const guestBubbleEl = document.getElementById("pet-guest-bubble");
    const clashFxEl = document.getElementById("pet-clash-fx");
    const duelBoltsEl = document.getElementById("pet-duel-bolts");
    const samEl = document.getElementById("pet-uncle-sam");
    const samBubbleEl = document.getElementById("pet-sam-bubble");
    const generalEl = document.getElementById("pet-general");
    const cursorHitEl = document.getElementById("pet-cursor-hit");
    if (!zone || !track || !walker || !bubble) return;

    const WALKER_W = 56;
    const IDLE_CLASSES = [
      "is-walking", "is-idle-study", "is-idle-wave", "is-idle-hop",
      "is-vader-deflect", "is-vader-choke", "is-vader-holo", "is-vader-meditate", "is-vader-cape",
      "is-chewie-bowcaster", "is-chewie-wrench", "is-chewie-roar", "is-chewie-porg", "is-chewie-chess",
      "is-uge-flask", "is-uge-formulas", "is-uge-tower", "is-uge-captoss", "is-uge-coffee",
      "is-eiffel-blueprint", "is-eiffel-tower", "is-eiffel-hattip", "is-eiffel-rivet", "is-eiffel-watch",
      "is-mando-darksaber", "is-mando-grogu", "is-mando-birds", "is-mando-frog", "is-mando-rifle",
      "is-boba-jetpack", "is-boba-target", "is-boba-flamer", "is-boba-rocket", "is-boba-whipcord",
      "is-duel-vader", "is-duel-mando",
      "is-chewie-duel-shoot", "is-vader-duel-deflect",
      "is-boba-brief", "is-vader-inspect", "is-mando-nod",
      "is-knight-arrow-aura", "is-knight-kneel", "is-knight-aura", "is-knight-cleave", "is-knight-greatsword", "is-knight-duel-slay", "is-knight-duel-lose", "is-knight-bandit", "is-bandit-taunt", "is-bandit-lunge", "is-bandit-duel", "is-bandit-headless",
      "is-plague-summon", "is-plague-blight", "is-plague-censer", "is-plague-alchemy", "is-plague-ledger", "is-plague-duel-cast", "is-plague-duel-win", "is-plague-patient", "is-patient-cough", "is-patient-panic",
    ];
    const NO_FLIP_CLASSES = new Set(["is-eiffel-hattip", "is-uge-formulas"]);
    const CROSSOVER_SCENES = {
      // Same-theme pairs (3 total, organic cadence 30-35 min)
      vader_boba: {
        actors: {
          vader: { cls: "is-vader-holo", line: "Без дезинтеграций." },
          boba: { cls: "is-boba-brief", line: "Как скажете, лорд." },
        },
        order: ["vader", "boba"],
        sameTheme: true,
        gap: 78,
        dur: 3000,
      },
      chewie_mando: {
        actors: {
          chewie: { cls: "is-chewie-porg", line: "Гррр! Тише, малыш." },
          mando: { cls: "is-mando-grogu", line: "Грогу, не ешь порга!" },
        },
        order: ["chewie", "mando"],
        sameTheme: true,
        gap: 78,
        dur: 3100,
      },
      eiffel_uge: {
        actors: {
          eiffel: { cls: "is-eiffel-blueprint", line: "Крепкий каркас, коллега!" },
          eiffel_bot: { cls: "is-uge-formulas", line: "ΔE = 0. КПД 99%!" },
        },
        order: ["eiffel", "eiffel_bot"],
        sameTheme: true,
        gap: 78,
        dur: 3100,
      },
      // Cross-universe pairs (12 total, rare organic cadence 4-5 h)
      vader_mando: {
        actors: {
          vader: { cls: "is-duel-vader", line: "Отдай Тёмный меч." },
          mando: { cls: "is-duel-mando", line: "Таков путь." },
        },
        order: ["vader", "mando"],
        sameTheme: false,
        gap: 50,
        clash: "duel",
        dur: 3200,
      },
      mando_boba: {
        actors: {
          mando: { cls: "is-mando-nod", line: "Броня — честь клана." },
          boba: { cls: "is-boba-brief", line: "Я иду своим путём." },
        },
        order: ["mando", "boba"],
        sameTheme: false,
        gap: 74,
        dur: 2900,
      },
      chewie_vader: {
        actors: {
          chewie: { cls: "is-chewie-duel-shoot", line: "Рррр-аррргх!" },
          vader: { cls: "is-vader-duel-deflect", line: "Неплохо, вуки." },
        },
        order: ["chewie", "vader"],
        sameTheme: false,
        gap: 92,
        clash: "deflect",
        dur: 3150,
      },
      eiffel_vader: {
        actors: {
          eiffel: { cls: "is-eiffel-hattip", line: "1889. Сталь без изъяна." },
          vader: { cls: "is-vader-inspect", line: "Башня… впечатляет." },
        },
        order: ["eiffel", "vader"],
        sameTheme: false,
        gap: 78,
        dur: 3000,
      },
      chewie_uge: {
        actors: {
          chewie: { cls: "is-chewie-wrench", line: "Аррргх! Держи ключ." },
          eiffel_bot: { cls: "is-uge-flask", line: "Осторожно, реактив!" },
        },
        order: ["chewie", "eiffel_bot"],
        sameTheme: false,
        gap: 80,
        dur: 3000,
      },
      vader_uge: {
        actors: {
          vader: { cls: "is-vader-inspect", line: "Доложи КПД сектора." },
          eiffel_bot: { cls: "is-uge-formulas", line: "ΔE = 0. Всё по расписанию!" },
        },
        order: ["vader", "eiffel_bot"],
        sameTheme: false,
        gap: 78,
        dur: 3000,
      },
      boba_chewie: {
        actors: {
          boba: { cls: "is-boba-brief", line: "Спокойно, вуки. Контракта нет." },
          chewie: { cls: "is-chewie-roar", line: "Гррр! Я за тобой слежу!" },
        },
        order: ["boba", "chewie"],
        sameTheme: false,
        gap: 82,
        dur: 2900,
      },
      boba_eiffel: {
        actors: {
          boba: { cls: "is-boba-brief", line: "Прочная конструкция." },
          eiffel: { cls: "is-eiffel-hattip", line: "Merci! 18 038 деталей!" },
        },
        order: ["boba", "eiffel"],
        sameTheme: false,
        gap: 78,
        dur: 3000,
      },
      boba_uge: {
        actors: {
          boba: { cls: "is-boba-brief", line: "Схема чистая, дроид." },
          eiffel_bot: { cls: "is-uge-flask", line: "Анализ завершён на 100%!" },
        },
        order: ["boba", "eiffel_bot"],
        sameTheme: false,
        gap: 78,
        dur: 3000,
      },
      mando_eiffel: {
        actors: {
          mando: { cls: "is-mando-grogu", line: "Грогу нравится башня." },
          eiffel: { cls: "is-eiffel-blueprint", line: "Юный ценитель архитектуры!" },
        },
        order: ["mando", "eiffel"],
        sameTheme: false,
        gap: 78,
        dur: 3100,
      },
      mando_uge: {
        actors: {
          mando: { cls: "is-mando-grogu", line: "Дроид, держи формулы." },
          eiffel_bot: { cls: "is-uge-formulas", line: "∫ f(x)dx — малышу понравится!" },
        },
        order: ["mando", "eiffel_bot"],
        sameTheme: false,
        gap: 78,
        dur: 3100,
      },
      chewie_eiffel: {
        actors: {
          chewie: { cls: "is-chewie-wrench", line: "Ууу-ррр! Подкрутить болт?" },
          eiffel: { cls: "is-eiffel-hattip", line: "Très bien, сильный помощник!" },
        },
        order: ["chewie", "eiffel"],
        sameTheme: false,
        gap: 78,
        dur: 3000,
      },
      knight_plague: {
        actors: {
          plague: { cls: "is-plague-duel-cast", line: "Восстаньте, кости! Разберите его!" },
          knight: { cls: "is-knight-duel-slay", line: "Слабое колдовство, лекарь." },
        },
        order: ["knight", "plague"],
        sameTheme: true,
        gap: 280,
        clash: "medieval_battle",
        dur: 6800,
      },
      knight_vader: {
        actors: {
          knight: { cls: "is-knight-aura", line: "Твой клинок против моей стали." },
          vader: { cls: "is-vader-inspect", line: "Сталь без страха… любопытно." },
        },
        order: ["knight", "vader"],
        sameTheme: false,
        gap: 78,
        dur: 3200,
      },
      plague_uge: {
        actors: {
          plague: { cls: "is-plague-alchemy", line: "Попробуй мою настойку, дроид." },
          eiffel_bot: { cls: "is-uge-flask", line: "Внимание: pH опасен! ΔH < 0!" },
        },
        order: ["plague", "eiffel_bot"],
        sameTheme: false,
        gap: 78,
        dur: 3100,
      },
    };
    const HOST_CROSSOVERS = {
      vader: ["vader_boba", "vader_mando", "chewie_vader", "eiffel_vader", "vader_uge", "knight_vader"],
      boba: ["vader_boba", "mando_boba", "boba_chewie", "boba_eiffel", "boba_uge"],
      chewie: ["chewie_mando", "chewie_vader", "chewie_uge", "boba_chewie", "chewie_eiffel"],
      mando: ["chewie_mando", "vader_mando", "mando_boba", "mando_eiffel", "mando_uge"],
      eiffel_bot: ["eiffel_uge", "chewie_uge", "vader_uge", "boba_uge", "mando_uge", "plague_uge"],
      eiffel: ["eiffel_uge", "eiffel_vader", "boba_eiffel", "mando_eiffel", "chewie_eiffel"],
      knight: ["knight_plague", "knight_vader"],
      plague: ["knight_plague", "plague_uge"],
    };
    const SHIFT_HANDOFFS = {
      "vader->boba": { out: { cls: "is-vader-inspect", line: "Твоя смена, Фетт." }, in: { cls: "is-boba-brief", line: "Принято, лорд." } },
      "boba->vader": { out: { cls: "is-boba-brief", line: "Сектор чист, лорд." }, in: { cls: "is-vader-inspect", line: "Я приму пост." } },
      "chewie->mando": { out: { cls: "is-idle-wave", line: "Ууу-ррр! Твоя очередь, друг!" }, in: { cls: "is-mando-nod", line: "Принял смену. Таков путь." } },
      "mando->chewie": { out: { cls: "is-mando-nod", line: "Твоя смена, вуки." }, in: { cls: "is-idle-wave", line: "Ррр-арр! Я на посту!" } },
      "eiffel_bot->eiffel": { out: { cls: "is-idle-wave", line: "Смена передана, мэтр!" }, in: { cls: "is-eiffel-hattip", line: "Merci! Продолжу расчёты." } },
      "eiffel->eiffel_bot": { out: { cls: "is-eiffel-hattip", line: "Ваш черёд, коллега!" }, in: { cls: "is-idle-wave", line: "Принято! КПД 100%." } },
      "knight->plague": { out: { cls: "is-knight-kneel", line: "Пост твой, лекарь. Не напусти гнили." }, in: { cls: "is-plague-censer", line: "Кхм… займусь пациентами." } },
      "plague->knight": { out: { cls: "is-plague-ledger", line: "Моя смена окончена, рыцарь." }, in: { cls: "is-knight-aura", line: "Меч снова на страже." } },
    };
    const GENERAL_CLASSES = ["is-entering", "is-standing", "is-choked", "is-dropped", "is-leaving"];
    const REACT_CLASSES = [
      "is-bonked", "is-annoyed", "is-dizzy", "is-petted", "is-waving", "is-stirring",
      "is-dragged", "is-drag-struggle", "is-drag-land",
      "is-vader-attack-cursor", "is-boba-attack-cursor", "is-chewie-attack-cursor",
      "is-uge-attack-cursor", "is-eiffel-attack-cursor", "is-mando-attack-cursor",
      "is-knight-attack-cursor", "is-plague-attack-cursor",
    ];
    const ATTACK_CLASS_MAP = {
      vader: "is-vader-attack-cursor",
      boba: "is-boba-attack-cursor",
      chewie: "is-chewie-attack-cursor",
      eiffel_bot: "is-uge-attack-cursor",
      eiffel: "is-eiffel-attack-cursor",
      mando: "is-mando-attack-cursor",
      knight: "is-knight-attack-cursor",
      plague: "is-plague-attack-cursor",
    };
    const SIGNATURE_BEHAVIORS = {
      vader: [
        { cls: "is-vader-deflect", quote: "deflect", dur: 3450, flip: true },
        { cls: "is-vader-choke", quote: "choke", dur: 0, flip: false, custom: "choke" },
        { cls: "is-vader-holo", quote: "holo", dur: 2900, flip: true },
        { cls: "is-vader-meditate", quote: "meditate", dur: 2800, flip: false },
        { cls: "is-vader-cape", quote: "cape", dur: 2600, flip: true },
      ],
      chewie: [
        { cls: "is-chewie-bowcaster", quote: "bowcaster", dur: 2700, flip: true },
        { cls: "is-chewie-wrench", quote: "wrench", dur: 2800, flip: true },
        { cls: "is-chewie-roar", quote: "roar", dur: 2000, flip: false },
        { cls: "is-chewie-porg", quote: "porg", dur: 2600, flip: true },
        { cls: "is-chewie-chess", quote: "chess", dur: 2800, flip: true },
      ],
      eiffel_bot: [
        { cls: "is-uge-flask", quote: "flask", dur: 2900, flip: true },
        { cls: "is-uge-formulas", quote: "formulas", dur: 2800, flip: false },
        { cls: "is-uge-tower", quote: "tower", dur: 2800, flip: true },
        { cls: "is-uge-captoss", quote: "captoss", dur: 2200, flip: false },
        { cls: "is-uge-coffee", quote: "coffee", dur: 2300, flip: true },
      ],
      eiffel: [
        { cls: "is-eiffel-blueprint", quote: "blueprint", dur: 2800, flip: true },
        { cls: "is-eiffel-tower", quote: "tower", dur: 2900, flip: true },
        { cls: "is-eiffel-hattip", quote: "hattip", dur: 2300, flip: false },
        { cls: "is-eiffel-rivet", quote: "rivet", dur: 2500, flip: true },
        { cls: "is-eiffel-watch", quote: "watch", dur: 2400, flip: true },
      ],
      mando: [
        { cls: "is-mando-darksaber", quote: "darksaber", dur: 2900, flip: true },
        { cls: "is-mando-grogu", quote: "grogu", dur: 2900, flip: false },
        { cls: "is-mando-birds", quote: "birds", dur: 2600, flip: true },
        { cls: "is-mando-frog", quote: "frog", dur: 2600, flip: false },
        { cls: "is-mando-rifle", quote: "rifle", dur: 2600, flip: true },
      ],
      boba: [
        { cls: "is-boba-jetpack", quote: "jetpack", dur: 2900, flip: false },
        { cls: "is-boba-target", quote: "target", dur: 2700, flip: true },
        { cls: "is-boba-flamer", quote: "flamer", dur: 2200, flip: true },
        { cls: "is-boba-rocket", quote: "rocket", dur: 2400, flip: false },
        { cls: "is-boba-whipcord", quote: "whipcord", dur: 2200, flip: true },
      ],
      knight: [
        { cls: "is-knight-arrow-aura", quote: "arrows", dur: 5600, flip: true },
        { cls: "is-knight-kneel", quote: "kneel", dur: 3800, flip: true },
        { cls: "is-knight-aura", quote: "aura", dur: 2900, flip: true },
        { cls: "is-knight-cleave", quote: "cleave", dur: 2500, flip: true },
        { cls: "is-knight-greatsword", quote: "greatsword", dur: 3150, flip: true },
      ],
      plague: [
        { cls: "is-plague-summon", quote: "summon", dur: 3200, flip: false },
        { cls: "is-plague-blight", quote: "blight", dur: 2700, flip: true },
        { cls: "is-plague-censer", quote: "censer", dur: 2600, flip: true },
        { cls: "is-plague-alchemy", quote: "alchemy", dur: 2800, flip: true },
        { cls: "is-plague-ledger", quote: "ledger", dur: 2800, flip: false },
      ],
    };
    const SAM_LAST_DATE_KEY = "sp_uncle_sam_last_date";
    const SAM_HOST_REACTIONS = {
      vader: { cls: "is-vader-inspect", line: "Кхх… У него есть хватка." },
      chewie: { cls: "is-chewie-roar", line: "Ууу-ррр! Ладно, иду учиться!" },
      eiffel_bot: { cls: "is-uge-captoss", line: "Принято! КПД +100%!" },
      eiffel: { cls: "is-eiffel-hattip", line: "Très bien! За работу, коллега!" },
      mando: { cls: "is-mando-grogu", line: "Грогу уже готов. Таков путь." },
      boba: { cls: "is-boba-brief", line: "Контракт принят." },
      knight: { cls: "is-knight-aura", line: "…Я приму этот бой." },
      plague: { cls: "is-plague-censer", line: "Кхм… запишу в трактат." },
    };
    const PATROL_MIN_MS = 5000;
    const PATROL_MAX_MS = 10000;
    const REGULAR_ANIM_MIN_MS = 50000;
    const REGULAR_ANIM_MAX_MS = 70000;
    const SIG_MIN_MS = 3 * 60 * 1000;
    const SIG_MAX_MS = 4 * 60 * 1000;
    const MINI_GUEST_MIN_MS = 12 * 60 * 1000;
    const MINI_GUEST_MAX_MS = 18 * 60 * 1000;
    const SHIFT_MIN_MS = 60 * 60 * 1000;
    const SHIFT_MAX_MS = 90 * 60 * 1000;
    const SAME_CAMEO_MIN_MS = 45 * 60 * 1000;
    const SAME_CAMEO_MAX_MS = 60 * 60 * 1000;
    const FOREIGN_CAMEO_MIN_MS = 360 * 60 * 1000;
    const FOREIGN_CAMEO_MAX_MS = 480 * 60 * 1000;

    function randBetween(minMs, maxMs) {
      return minMs + Math.floor(Math.random() * Math.max(1, maxMs - minMs));
    }
    const nextIdleDelay = () => randBetween(PATROL_MIN_MS, PATROL_MAX_MS);
    const SAM_BOOT_DELAY_MS = randBetween(120 * 1000, 180 * 1000);
    function saveNextTs(storageKey, ts) {
      try { localStorage.setItem(storageKey, String(ts)); } catch {}
      return ts;
    }
    function loadOrInitNextTs(storageKey, minMs, maxMs) {
      const now = Date.now();
      try {
        const parsed = Number(localStorage.getItem(storageKey) || "");
        if (Number.isFinite(parsed) && parsed > 0 && parsed <= now + maxMs * 1.5) {
          return parsed;
        }
      } catch {}
      return saveNextTs(storageKey, now + randBetween(minMs, maxMs));
    }

    let lastSigIdx = -1;
    let lastCameoKey = "";
    let patrolDir = 1;
    let nextRegularAnimAt = Date.now() + randBetween(REGULAR_ANIM_MIN_MS, REGULAR_ANIM_MAX_MS);
    let nextSignatureAt = Date.now() + randBetween(SIG_MIN_MS, SIG_MAX_MS);
    let nextMiniGuestAt = loadOrInitNextTs("sp_pet_next_mini_guest_at_v2", MINI_GUEST_MIN_MS, MINI_GUEST_MAX_MS);
    let nextShiftAt = loadOrInitNextTs("sp_pet_next_shift_at_v2", SHIFT_MIN_MS, SHIFT_MAX_MS);
    let nextSameCameoAt = loadOrInitNextTs("sp_pet_next_same_cameo_at_v2", SAME_CAMEO_MIN_MS, SAME_CAMEO_MAX_MS);
    let nextForeignCameoAt = loadOrInitNextTs("sp_pet_next_foreign_cameo_at_v2", FOREIGN_CAMEO_MIN_MS, FOREIGN_CAMEO_MAX_MS);
    let guestBubbleTimer = null;
    let samBubbleTimer = null;
    let samRetryTimer = null;
    const pageBootAt = Date.now();
    let isCrossoverActive = false;
    let isDragging = false;
    let dragPending = false;
    let dragPointerId = null;
    let dragStartClientX = 0;
    let dragStartPetX = 0;
    let dragPrevClientX = 0;
    let dragStartedAt = 0;
    let dragTravelPx = 0;
    let dragStage = 0;
    let dragHoldTimer = null;
    let dragJustEndedAt = 0;
    let dragLastClientX = null;
    let dragLastClientY = null;

    let curX = 24;
    let isAwake = false;
    let isHovering = false;
    let isReacting = false;
    let roamTimer = null;
    let sceneTimers = [];
    let reactTimer = null;
    let bubbleTimer = null;
    let pokeCount = 0;
    let pokeResetTimer = null;
    let lastPetEndAt = 0;
    let lastPetTriggerAt = 0;
    let lastClickClientX = null;
    let lastClickClientY = null;

    // Rub-to-pet tracker (count horizontal direction reversals)
    let rubLastX = null;
    let rubLastDir = 0;
    let rubReversals = 0;
    let rubWindowStart = 0;

    const getCurAiStatus = () => state.aiStatus || {
      ai_enabled: false, has_api_key: false, model: "gemini-helium",
      thinking_level: "XHIGH", daily_request_cap: 0, requests_today: 0,
      monthly_budget_usd: 0, remaining_usd: 0,
    };

    function getMaxX() {
      return Math.max(0, (track.clientWidth || 160) - WALKER_W);
    }

    function readVisualX() {
      try {
        const tf = getComputedStyle(walker).transform;
        if (tf && tf !== "none") {
          const m = tf.match(/matrix\(([^)]+)\)/);
          if (m) {
            const parts = m[1].split(",");
            const x = parseFloat(parts[4]);
            if (Number.isFinite(x)) return x;
          }
          const m3 = tf.match(/matrix3d\(([^)]+)\)/);
          if (m3) {
            const parts = m3[1].split(",");
            const x = parseFloat(parts[12]);
            if (Number.isFinite(x)) return x;
          }
        }
      } catch (_) {}
      return curX;
    }

    function clampAndPlace(x) {
      if(pixelMode) PetStage.stop(walker);
      const maxX = getMaxX();
      curX = Math.max(0, Math.min(maxX, x));
      walker.style.transition = "transform 0ms linear";
      walker.style.transform = `translate3d(${curX.toFixed(1)}px, 0, 0)`;
      void walker.offsetWidth;
    }

    // Every walking event uses the same phase-locked gait for host and guest.
    function moveActor(el,from,to,ms,fixedTime=false){
      if(pixelMode) return PetStage.move(el,from,to,ms,fixedTime);
      el.style.transition="transform "+ms+"ms linear, opacity 220ms ease";
      el.style.transform="translate3d("+to.toFixed(1)+"px,0,0)";
      return ms;
    }

    function addSceneTimer(fn, ms) {
      const id = setTimeout(fn, ms);
      sceneTimers.push(id);
      return id;
    }

    function mountGuestMascot(guestId) {
      if (!guestSpriteEl) return false;
      const clone = cloneMascotSvg(guestId, "g_");
      if (!clone) return false;
      guestSpriteEl.innerHTML = "";
      guestSpriteEl.appendChild(clone);
      return true;
    }

    function fitCaption(el) {
      el.style.removeProperty("bottom");
      el.style.removeProperty("max-width");
      if (!pixelMode) return;
      const r=el.parentElement.getBoundingClientRect();
      const host=el===bubble;
      const margin=6;
      const offset=host&&isCrossoverActive?-1:host?0:1;
      const topbar=zone.closest(".topbar");
      const brand=topbar?.querySelector(".brand-group")?.getBoundingClientRect();
      const tools=topbar?.querySelector(".topbar-actions")?.getBoundingClientRect();
      const sameRowBrand=brand && brand.bottom>r.top && brand.top<r.bottom && brand.right<r.right;
      const sameRowTools=tools && tools.bottom>r.top && tools.top<r.bottom && tools.left>r.left;
      const besideTools=tools && tools.bottom<=r.top && tools.bottom>r.top-48 &&
        window.innerWidth-tools.right>=130;
      const joiningSam=host && samEl && !samEl.classList.contains("hidden");
      const joiningGeneral=host && generalEl && !generalEl.classList.contains("hidden");
      const sideReply=joiningGeneral||joiningSam;
      const rowLeft=isCrossoverActive&&sameRowBrand?brand.right+8:margin;
      const rowRight=isCrossoverActive&&sameRowTools?tools.left-8:window.innerWidth-margin;
      const minX=besideTools&&!sideReply?tools.right+10:rowLeft;
      const maxXBound=Math.max(minX+80,rowRight);
      if(besideTools) el.style.maxWidth=Math.min(176,window.innerWidth-minX-2*margin)+"px";
      else if(isCrossoverActive&&(sameRowBrand||sameRowTools)) el.style.maxWidth=Math.min(176,Math.max(96,rowRight-rowLeft))+"px";
      const toRight=joiningSam?samEl.getBoundingClientRect().left-r.right-18:maxXBound-r.right-8;
      const toLeft=r.left-minX-8;
      if(sideReply) el.style.maxWidth=Math.min(176,Math.max(66,toLeft,joiningSam?toRight:0))+"px";
      const space=r.bottom-el.offsetHeight-64;
      const minLeft=minX-r.left;
      const maxLeft=maxXBound-el.offsetWidth-r.left;
      // Use the area beside the actor if the bar sits at the top of the screen.
      const right=joiningGeneral?false:joiningSam?toRight>toLeft:offset?
        (offset>0 ? toRight>=el.offsetWidth : toLeft<el.offsetWidth):toRight>toLeft;
      const above=!sideReply&&(space>=4||besideTools);
      let desired=above ? 28-el.offsetWidth/2 : right ? 64 : -8-el.offsetWidth;
      if(isCrossoverActive && guestEl && !guestEl.classList.contains("hidden") && !above){
        const otherRect=(host?guestEl:walker).getBoundingClientRect();
        const midGap=host?(otherRect.left-r.right):(r.left-otherRect.right);
        if(midGap>=96){
          el.style.maxWidth=Math.min(168,Math.max(88,Math.floor(midGap-10)))+"px";
          desired=host?60:-4-el.offsetWidth;
        }else if(host){
          el.style.maxWidth=Math.min(168,Math.max(92,Math.floor(toLeft)))+"px";
          desired=-8-el.offsetWidth;
        }else{
          el.style.maxWidth=Math.min(168,Math.max(92,Math.floor(toRight)))+"px";
          desired=64;
        }
      }
      const maxLeft2=maxXBound-el.offsetWidth-r.left;
      el.style.left=Math.max(minLeft,Math.min(maxLeft2,desired))+"px";
      el.style.right="auto";
      el.style.setProperty("--bx","0%");
      el.style.bottom=(above ? besideTools?Math.max(64,r.bottom-tools.bottom):64 :
        isCrossoverActive && guestEl && !guestEl.classList.contains("hidden") && (walker.classList.contains("is-knight-duel-slay")||guestEl.classList.contains("is-knight-duel-slay")||walker.classList.contains("is-knight-duel-lose")||guestEl.classList.contains("is-knight-duel-lose")) ? 34 :
        Math.max(3,Math.min(30-el.offsetHeight/2,r.bottom-el.offsetHeight-4)))+"px";
    }

    function showGuestBubble(text, guestX, ms = 1900) {
      if (!guestBubbleEl) return;
      clearTimeout(guestBubbleTimer);
      const maxX = getMaxX();
      guestBubbleEl.classList.remove("bubble-left", "bubble-right");
      if (maxX > 20 && guestX < 68) guestBubbleEl.classList.add("bubble-left");
      else if (maxX > 20 && guestX > maxX - 68) guestBubbleEl.classList.add("bubble-right");
      guestBubbleEl.textContent = text;
      guestBubbleEl.classList.remove("hidden");
      fitCaption(guestBubbleEl);
      guestBubbleTimer = setTimeout(() => {
        guestBubbleEl.classList.add("hidden");
      }, ms);
    }

    function getLocalTodayKey() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    function needsDailyUncleSam() {
      try {
        return localStorage.getItem(SAM_LAST_DATE_KEY) !== getLocalTodayKey();
      } catch {
        return false;
      }
    }

    function markDailyUncleSamDone() {
      try { localStorage.setItem(SAM_LAST_DATE_KEY, getLocalTodayKey()); } catch {}
    }

    function showSamBubble(text, samX, ms = 2900) {
      if (!samBubbleEl) return;
      clearTimeout(samBubbleTimer);
      const maxX = getMaxX();
      samBubbleEl.classList.remove("bubble-left", "bubble-right");
      if (maxX <= 68 || samX > maxX - 68) samBubbleEl.classList.add("bubble-right");
      else if (samX < 40) samBubbleEl.classList.add("bubble-left");
      samBubbleEl.textContent = text;
      samBubbleEl.classList.remove("hidden");
      fitCaption(samBubbleEl);
      samBubbleTimer = setTimeout(() => {
        samBubbleEl.classList.add("hidden");
      }, ms);
    }

    function cancelActiveScene() {
      if(pixelMode) {
        PetStage.stop(walker);
        if(guestEl) PetStage.stop(guestEl);
        for(const actor of [samEl,generalEl]){
          if(!actor)continue;
          PetStage.stop(actor);
          actor.querySelector("canvas.live-pet")?.remove();
        }
      }
      walker.classList.remove("is-looking");
      if (zone.dataset.preview) {
        delete zone.dataset.preview;
        zone.dataset.pet=getActivePetId();
        zone.classList.toggle("is-awake",isAwake);
        zone.classList.toggle("is-sleeping",!isAwake);
      }
      isCrossoverActive = false;
      sceneTimers.forEach((id) => clearTimeout(id));
      sceneTimers = [];
      clearTimeout(guestBubbleTimer);
      guestBubbleTimer = null;
      clearTimeout(samBubbleTimer);
      samBubbleTimer = null;
      if (generalEl) {
        generalEl.classList.remove(...GENERAL_CLASSES);
        generalEl.classList.add("hidden");
      }
      walker.classList.remove("is-fading");
      if (guestEl) {
        guestEl.classList.remove(...IDLE_CLASSES, "is-facing-left", "is-fading");
        guestEl.style.transition = "transform 0ms linear, opacity 0.28s ease";
        guestEl.classList.add("hidden");
      }
      if (guestBubbleEl) guestBubbleEl.classList.add("hidden");
      if (guestSpriteEl) guestSpriteEl.innerHTML = "";
      if (samEl) {
        samEl.classList.remove("is-walking", "is-sam-point", "is-facing-left", "is-fading");
        samEl.style.transition = "transform 0ms linear, opacity 0.24s ease";
        samEl.classList.add("hidden");
      }
      if (samBubbleEl) samBubbleEl.classList.add("hidden");
      if (clashFxEl) {
        clashFxEl.classList.remove("is-clashing", "is-deflect-clashing");
        clashFxEl.classList.add("hidden");
      }
      if (duelBoltsEl) {
        duelBoltsEl.classList.remove("is-firing");
        duelBoltsEl.classList.add("hidden");
      }
      if (cursorHitEl) {
        cursorHitEl.classList.remove("is-hitting");
        cursorHitEl.classList.add("hidden");
      }
    }

    function freezeWalker() {
      clearTimeout(roamTimer);
      roamTimer = null;
      cancelActiveScene();
      clampAndPlace(readVisualX());
      walker.classList.remove(...IDLE_CLASSES);
    }

    function pickQuote(kind) {
      const petId = getActivePetId();
      const langPack = PET_LINES_I18N[state.lang] && PET_LINES_I18N[state.lang][petId];
      const pack = langPack || PET_LINES[petId] || PET_LINES.vader;
      const fallback = PET_LINES[petId] || PET_LINES.vader;
      const list = pack[kind] || fallback[kind] || pack.bonk || fallback.bonk;
      return list[Math.floor(Math.random() * list.length)];
    }

    function showBubble(text, ms = 2100) {
      clearTimeout(bubbleTimer);
      const maxX = getMaxX();
      bubble.classList.remove("bubble-left", "bubble-right");
      if (maxX > 20 && curX < 68) bubble.classList.add("bubble-left");
      else if (maxX > 20 && curX > maxX - 68) bubble.classList.add("bubble-right");
      bubble.textContent = text;
      bubble.classList.remove("hidden");
      fitCaption(bubble);
      bubbleTimer = setTimeout(() => {
        bubble.classList.add("hidden");
      }, ms);
    }

    function scheduleNext(delayMs = 500) {
      clearTimeout(roamTimer);
      roamTimer = null;
      if (reducedMotion.matches || !isAwake || isReacting || isHovering) {
        if(reducedMotion.matches) roamTimer=setTimeout(()=>walker.classList.remove(...IDLE_CLASSES,"is-looking"),delayMs);
        return;
      }
      roamTimer = setTimeout(runNextBehavior, delayMs);
    }

    function runKnightBanditScene() {
      if (!pixelMode || !guestEl || !guestSpriteEl) {
        scheduleNext(450);
        return;
      }
      cancelActiveScene();
      if (!mountGuestMascot("bandit")) {
        scheduleNext(450);
        return;
      }
      isCrossoverActive = true;
      isReacting = true;
      walker.classList.remove(...REACT_CLASSES, ...IDLE_CLASSES, "is-facing-left");
      const maxX = getMaxX();
      const gap = Math.max(58, Math.min(72, maxX));
      const hostX = Math.max(0, Math.round((maxX - gap) / 2));
      const guestX = Math.min(maxX, hostX + gap);
      const guestSpawnX = maxX + 26;

      guestEl.classList.remove(...IDLE_CLASSES, "hidden");
      guestEl.classList.add("is-facing-left", "is-fading");
      guestEl.style.transition = "transform 0ms linear, opacity 0.24s ease";
      guestEl.style.transform = `translate3d(${guestSpawnX.toFixed(1)}px, 0, 0)`;
      void guestEl.offsetWidth;

      const hostDist = Math.abs(hostX - curX);
      let hostWalkMs = hostDist > 5 ? Math.max(360, Math.round((hostDist / 56) * 1000)) : 0;
      let guestWalkMs = Math.max(540, Math.round(((guestSpawnX - guestX) / 62) * 1000));
      if (hostWalkMs > 0) {
        walker.classList.toggle("is-facing-left", hostX < curX);
        walker.classList.add("is-walking");
        hostWalkMs = moveActor(walker, curX, hostX, hostWalkMs);
        curX = hostX;
      } else clampAndPlace(hostX);
      guestEl.classList.remove("is-fading");
      guestEl.classList.add("is-walking");
      guestWalkMs = moveActor(guestEl, guestSpawnX, guestX, guestWalkMs);
      const arriveMs = Math.max(hostWalkMs, guestWalkMs);

      addSceneTimer(() => {
        walker.classList.remove("is-walking", "is-facing-left");
        guestEl.classList.remove("is-walking");
        guestEl.classList.add("is-facing-left");
        void walker.offsetWidth;
        void guestEl.offsetWidth;
        walker.classList.add("is-knight-bandit");
        guestEl.classList.add("is-bandit-duel");
        addSceneTimer(() => showGuestBubble(localize("Кошелёк или жизнь, железяка!", "Гаманець або життя, залізяко!", "La bourse ou la vie, tas de fer !"), guestX, 1300), 100);
        // Attack #1 dash & rebound (Clash #1 @ 1.15s)
        addSceneTimer(() => {
          const x1 = Math.max(hostX + 44, guestX - 10);
          guestEl.style.transition = "transform 300ms ease-in";
          guestEl.style.transform = `translate3d(${x1.toFixed(1)}px, 0, 0)`;
        }, 780);
        addSceneTimer(() => {
          guestEl.style.transition = "transform 260ms ease-out";
          guestEl.style.transform = `translate3d(${guestX.toFixed(1)}px, 0, 0)`;
        }, 1240);
        // Clash #2 @ 2.15s: Knight heavy cleave knocks Bandit back
        addSceneTimer(() => showBubble(localize("Неплохо. Но клинок короток.", "Непогано. Але клинок закороткий.", "Pas mal. Mais ta lame est trop courte."), 1350), 1900);
        addSceneTimer(() => {
          const x2 = Math.min(maxX, guestX + 6);
          guestEl.style.transition = "transform 240ms ease-out";
          guestEl.style.transform = `translate3d(${x2.toFixed(1)}px, 0, 0)`;
        }, 2150);
        // Clash #3 @ 2.85s: Bandit leaping counter-slash & rebound
        addSceneTimer(() => {
          const x3 = Math.max(hostX + 44, guestX - 10);
          guestEl.style.transition = "transform 320ms ease-in";
          guestEl.style.transform = `translate3d(${x3.toFixed(1)}px, 0, 0)`;
        }, 2480);
        addSceneTimer(() => {
          const x3r = Math.min(maxX, guestX + 4);
          guestEl.style.transition = "transform 240ms ease-out";
          guestEl.style.transform = `translate3d(${x3r.toFixed(1)}px, 0, 0)`;
        }, 2920);
        // Clash #4 @ 3.45s: Final charge -> guard break!
        addSceneTimer(() => showGuestBubble(localize("Не сдамся!", "Не здамся!", "Jamais !"), guestX, 900), 3050);
        addSceneTimer(() => {
          const x4 = Math.max(hostX + 44, guestX - 8);
          guestEl.style.transition = "transform 220ms ease-in";
          guestEl.style.transform = `translate3d(${x4.toFixed(1)}px, 0, 0)`;
        }, 3220);
        addSceneTimer(() => {
          const x4r = Math.min(maxX, guestX + 4);
          guestEl.style.transition = "transform 280ms ease-out";
          guestEl.style.transform = `translate3d(${x4r.toFixed(1)}px, 0, 0)`;
          const kAdv = Math.min(guestX - 44, hostX + 8);
          walker.style.transition = "transform 360ms ease-out";
          walker.style.transform = `translate3d(${kAdv.toFixed(1)}px, 0, 0)`;
        }, 3500);
        // Decisive Finisher @ 4.10s!
        addSceneTimer(() => {
          guestEl.classList.remove("is-bandit-duel");
          guestEl.classList.add("is-bandit-headless");
          if (guestBubbleEl) guestBubbleEl.classList.add("hidden");
          const knockX = Math.min(maxX, guestX + 16);
          guestEl.style.transition = "transform 500ms ease-out";
          guestEl.style.transform = `translate3d(${knockX.toFixed(1)}px, 0, 0)`;
        }, 4100);
        addSceneTimer(() => showBubble(localize("…Дрался смело. Но зря.", "…Бився сміливо. Та дарма.", "…Il s’est bien battu. En vain."), 1200), 4850);
        addSceneTimer(() => { guestEl.classList.add("hidden"); }, 5250);
        addSceneTimer(() => {
          walker.classList.remove("is-knight-bandit");
          curX = hostX;
          isReacting = false;
          cancelActiveScene();
          scheduleNext(nextIdleDelay());
        }, 6000);
      }, arriveMs + 80);
    }

    function runPlaguePatientScene() {
      if (!pixelMode || !guestEl || !guestSpriteEl) {
        scheduleNext(450);
        return;
      }
      cancelActiveScene();
      if (!mountGuestMascot("patient")) {
        scheduleNext(450);
        return;
      }
      isCrossoverActive = true;
      isReacting = true;
      walker.classList.remove(...REACT_CLASSES, ...IDLE_CLASSES, "is-facing-left");
      const maxX = getMaxX();
      const gap = Math.max(66, Math.min(88, maxX));
      const hostX = Math.max(0, Math.round((maxX - gap) / 2));
      const guestX = Math.min(maxX, hostX + gap);
      const guestSpawnX = maxX + 26;

      guestEl.classList.remove(...IDLE_CLASSES, "hidden");
      guestEl.classList.add("is-facing-left", "is-fading");
      guestEl.style.transition = "transform 0ms linear, opacity 0.24s ease";
      guestEl.style.transform = `translate3d(${guestSpawnX.toFixed(1)}px, 0, 0)`;
      void guestEl.offsetWidth;

      const hostDist = Math.abs(hostX - curX);
      let hostWalkMs = hostDist > 5 ? Math.max(360, Math.round((hostDist / 52) * 1000)) : 0;
      let guestWalkMs = Math.max(620, Math.round(((guestSpawnX - guestX) / 46) * 1000));
      if (hostWalkMs > 0) {
        walker.classList.toggle("is-facing-left", hostX < curX);
        walker.classList.add("is-walking");
        hostWalkMs = moveActor(walker, curX, hostX, hostWalkMs);
        curX = hostX;
      } else clampAndPlace(hostX);
      guestEl.classList.remove("is-fading");
      guestEl.classList.add("is-walking");
      guestWalkMs = moveActor(guestEl, guestSpawnX, guestX, guestWalkMs);
      const arriveMs = Math.max(hostWalkMs, guestWalkMs);

      addSceneTimer(() => {
        walker.classList.remove("is-walking", "is-facing-left");
        guestEl.classList.remove("is-walking");
        guestEl.classList.add("is-facing-left");
        void walker.offsetWidth;
        void guestEl.offsetWidth;
        walker.classList.add("is-plague-patient");
        guestEl.classList.add("is-patient-cough");
        addSceneTimer(() => showGuestBubble(localize("Кхм… лекарь, совсем худо…", "Кхм… лікарю, зовсім зле…", "Hmm… médecin, je suis au plus mal…"), guestX, 1450), 200);
        addSceneTimer(() => showBubble(localize("Не дыши — сейчас вылечу!", "Не дихай — зараз вилікую!", "Ne respire pas — je te soigne !"), 1250), 1450);
        addSceneTimer(() => {
          guestEl.classList.remove("is-patient-cough", "is-facing-left");
          guestEl.classList.add("is-patient-panic");
          showGuestBubble(localize("ААА! Это не лекарство!!", "ААА! Це не ліки!!", "AAA ! Ce n’est pas un remède !!"), guestX, 1100);
        }, 2550);
        addSceneTimer(() => {
          const fleeX = maxX + 30;
          const fleeMs = Math.max(360, Math.round(((fleeX - guestX) / 165) * 1000));
          guestEl.classList.add("is-walking");
          const actualFlee = moveActor(guestEl, guestX, fleeX, fleeMs);
          addSceneTimer(() => guestEl.classList.add("is-fading"), Math.max(120, actualFlee - 180));
          addSceneTimer(() => guestEl.classList.add("hidden"), actualFlee + 60);
        }, 2780);
        addSceneTimer(() => showBubble(localize("Хе-хе… и монеты оставил.", "Хе-хе… і монети залишив.", "Hé-hé… il a laissé sa bourse."), 1300), 3100);
        addSceneTimer(() => {
          walker.classList.remove("is-plague-patient");
          isReacting = false;
          cancelActiveScene();
          scheduleNext(nextIdleDelay());
        }, 4300);
      }, arriveMs + 80);
    }

    function runVaderChokeScene() {
      if (!generalEl) {
        scheduleNext(450);
        return;
      }
      cancelActiveScene();
      const maxX = getMaxX();
      const edgeStopX = Math.max(0, maxX - 48);
      const chokeX = Math.max(0, maxX - 72);

      // Step A: General enters at the right edge while Vader walks toward the edge
      generalEl.classList.remove(...GENERAL_CLASSES, "hidden");
      if(pixelMode) generalEl.append(PetStage.make("general"));
      void generalEl.offsetWidth;
      generalEl.classList.add("is-entering");
      if(pixelMode) moveActor(generalEl,26,0,450);
      addSceneTimer(() => {
        if (!generalEl) return;
        generalEl.classList.remove("is-entering");
        generalEl.classList.add("is-standing");
        if(pixelMode) generalEl.style.transform="translate3d(0,0,0)";
      }, reducedMotion.matches?0:460);

      const walkDist = Math.abs(edgeStopX - curX);
      let walkMs = 0;
      if (walkDist > 6) {
        walkMs = Math.max(360, Math.round((walkDist / 48) * 1000));
        walker.classList.toggle("is-facing-left", edgeStopX < curX);
        walker.classList.add("is-walking");
        walkMs=moveActor(walker,curX,edgeStopX,walkMs,true);
        curX = edgeStopX;
      }
      if(pixelMode && !reducedMotion.matches) walkMs=Math.max(walkMs,460);

      // Step B: Turn to face the General, pause menacingly, then step slightly back
      addSceneTimer(() => {
        walker.classList.remove("is-walking", "is-facing-left");
        addSceneTimer(() => {
          const backDist = curX - chokeX;
          let backMs = backDist > 6 ? 420 : 0;
          if (backMs > 0) {
            walker.classList.add("is-walking");
            backMs=moveActor(walker,curX,chokeX,backMs,true);
            curX = chokeX;
          }

          // Step C: Vader raises pinched glove; General levitates, clutches throat, kicks boots
          addSceneTimer(() => {
            walker.classList.remove("is-walking","is-facing-left");
            void walker.offsetWidth;
            walker.classList.add("is-vader-choke");
            generalEl.classList.remove(...GENERAL_CLASSES);
            void generalEl.offsetWidth;
            generalEl.classList.add("is-choked");
            showBubble(pickQuote("choke"), 2300);

            // Step D: Release Force grip — General drops and coughs
            addSceneTimer(() => {
              walker.classList.remove("is-vader-choke");
              generalEl.classList.remove(...GENERAL_CLASSES);
              void generalEl.offsetWidth;
              generalEl.classList.add("is-dropped");

              // Step E: General retreats off the right edge
              addSceneTimer(() => {
                generalEl.classList.remove(...GENERAL_CLASSES);
                void generalEl.offsetWidth;
                generalEl.classList.add("is-leaving");
                if(pixelMode) moveActor(generalEl,0,28,420);
                addSceneTimer(() => {
                  cancelActiveScene();
                  scheduleNext(nextIdleDelay());
                }, 450);
              }, 950);
            }, 2350);
          }, backMs + 60);
        }, 240);
      }, walkMs + 80);
    }

    function runCrossoverScene(forceSceneKey, opts = {}) {
      if (!guestEl || !guestSpriteEl) {
        scheduleNext(450);
        return;
      }
      const filterMode = opts && opts.filterMode ? String(opts.filterMode) : "";
      const isManual = Boolean(opts && opts.isManual);
      const hostId = opts.preview || getActivePetId();
      const pool = HOST_CROSSOVERS[hostId] || [];
      let sceneKey = forceSceneKey && CROSSOVER_SCENES[forceSceneKey] ? forceSceneKey : "";
      if (!sceneKey) {
        let filtered = pool;
        if (filterMode === "same") {
          filtered = pool.filter((k) => CROSSOVER_SCENES[k] && CROSSOVER_SCENES[k].sameTheme);
        } else if (filterMode === "foreign") {
          filtered = pool.filter((k) => CROSSOVER_SCENES[k] && !CROSSOVER_SCENES[k].sameTheme);
        }
        if (!filtered.length) {
          if (filterMode === "same") {
            nextSameCameoAt = saveNextTs("sp_pet_next_same_cameo_at_v2", Date.now() + randBetween(SAME_CAMEO_MIN_MS, SAME_CAMEO_MAX_MS));
          } else if (filterMode === "foreign") {
            nextForeignCameoAt = saveNextTs("sp_pet_next_foreign_cameo_at_v2", Date.now() + randBetween(FOREIGN_CAMEO_MIN_MS, FOREIGN_CAMEO_MAX_MS));
          }
          scheduleNext(450);
          return;
        }
        const candidates = filtered.length > 1 ? filtered.filter((k) => k !== lastCameoKey) : filtered;
        sceneKey = candidates[Math.floor(Math.random() * candidates.length)];
      }
      const scene = CROSSOVER_SCENES[sceneKey];
      if (!scene) {
        scheduleNext(450);
        return;
      }
      const guestId = scene.order.find((id) => id !== hostId) || scene.order[1];
      const hostActor = scene.actors[hostId];
      const guestActor = scene.actors[guestId];
      if (!hostActor || !guestActor) {
        scheduleNext(450);
        return;
      }

      // Clear any previous choreography before mounting the new guest.
      cancelActiveScene();
      if (!mountGuestMascot(guestId)) {
        scheduleNext(450);
        return;
      }
      if (opts.preview) {
        zone.dataset.pet=hostId;
        refreshSkin();
        zone.dataset.preview="1";
        zone.classList.add("is-awake");
        zone.classList.remove("is-sleeping");
      }
      isCrossoverActive = true;
      lastCameoKey = sceneKey;
      if (!isManual) {
        const nowTs = Date.now();
        if (scene.sameTheme) {
          nextSameCameoAt = saveNextTs("sp_pet_next_same_cameo_at_v2", nowTs + randBetween(SAME_CAMEO_MIN_MS, SAME_CAMEO_MAX_MS));
        } else {
          nextForeignCameoAt = saveNextTs("sp_pet_next_foreign_cameo_at_v2", nowTs + randBetween(FOREIGN_CAMEO_MIN_MS, FOREIGN_CAMEO_MAX_MS));
        }
      }
      walker.classList.remove(...IDLE_CLASSES);

      const maxX = getMaxX();
      const desiredGap = pixelMode&&scene.clash==="duel" ? PetMotion.duelGap : scene.clash==="medieval_battle" ? Math.max(150, Math.round(maxX * 0.94)) : scene.clash==="deflect" ? Math.max(150, Math.round(maxX * 0.90)) : scene.gap || 78;
      const gap = Math.max(44, Math.min(desiredGap, maxX));
      const hostX = Math.max(0, Math.round((maxX - gap) / 2));
      const guestX = Math.min(maxX, hostX + gap);
      const guestSpawnX = maxX + 26;

      // Stage 1: Simultaneous entrance — guest walks smoothly onto the floor edge while host takes its mark
      guestEl.classList.remove(...IDLE_CLASSES, "hidden");
      guestEl.classList.add("is-facing-left", "is-fading");
      guestEl.style.transition = "transform 0ms linear, opacity 0.24s ease";
      guestEl.style.transform = `translate3d(${guestSpawnX.toFixed(1)}px, 0, 0)`;
      void guestEl.offsetWidth;

      const hostDist = Math.abs(hostX - curX);
      let hostWalkMs = hostDist > 5 ? Math.max(380, Math.round((hostDist / 56) * 1000)) : 0;
      let guestWalkMs = Math.max(540, Math.round(((guestSpawnX - guestX) / 64) * 1000));

      if (hostWalkMs > 0) {
        walker.classList.toggle("is-facing-left", hostX < curX);
        walker.classList.add("is-walking");
        hostWalkMs=moveActor(walker,curX,hostX,hostWalkMs);
        curX = hostX;
      } else clampAndPlace(hostX);
      guestEl.classList.remove("is-fading");
      guestEl.classList.add("is-walking");
      guestWalkMs=moveActor(guestEl,guestSpawnX,guestX,guestWalkMs);
      const arriveMs = Math.max(hostWalkMs, guestWalkMs);

      // Stage 2: Face each other, fire synchronized animations, clash sparks & sequential bubbles
      addSceneTimer(() => {
        walker.classList.remove("is-walking");
        guestEl.classList.remove("is-walking");
        walker.classList.toggle("is-facing-left", false);
        guestEl.classList.toggle("is-facing-left", !NO_FLIP_CLASSES.has(guestActor.cls));
        if (NO_FLIP_CLASSES.has(hostActor.cls)) walker.classList.remove("is-facing-left");
        void walker.offsetWidth;
        void guestEl.offsetWidth;
        walker.classList.add(hostActor.cls);
        guestEl.classList.add(guestActor.cls);

        if (scene.clash === "duel" && clashFxEl && !pixelMode) {
          const clashX = (hostX + guestX + WALKER_W) / 2;
          clashFxEl.style.left = `${clashX.toFixed(1)}px`;
          clashFxEl.style.top = "15px";
          clashFxEl.classList.remove("hidden", "is-clashing", "is-deflect-clashing");
          void clashFxEl.offsetWidth;
          clashFxEl.classList.add("is-clashing");
        } else if (scene.clash === "deflect" && !pixelMode) {
          const chewieIsLeft = hostId === "chewie";
          const chewieX = chewieIsLeft ? hostX : guestX;
          const vaderX = chewieIsLeft ? guestX : hostX;
          const backDir = chewieIsLeft ? -1 : 1;
          // The pixel artwork uses a logical centre x=24 and ground y=63.
          const muzzleX = chewieX + WALKER_W/2 - backDir*(pixelMode ? 30 : 22.5);
          const saberX = vaderX + WALKER_W/2 + backDir*(pixelMode ? 20 : 16.5);
          const impactY=pixelMode?track.clientHeight-32:20;
          if (duelBoltsEl) {
            duelBoltsEl.style.setProperty("--bx0", `${muzzleX.toFixed(1)}px`);
            duelBoltsEl.style.setProperty("--by0", pixelMode ? (track.clientHeight-20)+"px" : "30px");
            duelBoltsEl.style.setProperty("--bx1", `${saberX.toFixed(1)}px`);
            duelBoltsEl.style.setProperty("--by1a", pixelMode ? impactY+"px" : "20px");
            duelBoltsEl.style.setProperty("--by1b", pixelMode ? impactY+"px" : "25px");
            duelBoltsEl.style.setProperty("--by1c", pixelMode ? impactY+"px" : "14px");
            duelBoltsEl.style.setProperty("--bx2a", `${(saberX + backDir * 52).toFixed(1)}px`);
            duelBoltsEl.style.setProperty("--by2a", "-14px");
            duelBoltsEl.style.setProperty("--bx2b", `${(saberX + backDir * 48).toFixed(1)}px`);
            duelBoltsEl.style.setProperty("--by2b", "42px");
            duelBoltsEl.style.setProperty("--bx2c", `${(saberX + backDir * 56).toFixed(1)}px`);
            duelBoltsEl.style.setProperty("--by2c", "-16px");
            duelBoltsEl.style.setProperty("--ang-in", chewieIsLeft ? "0deg" : "180deg");
            duelBoltsEl.style.setProperty("--ang-out-a", chewieIsLeft ? "-142deg" : "-38deg");
            duelBoltsEl.style.setProperty("--ang-out-b", chewieIsLeft ? "148deg" : "32deg");
            duelBoltsEl.style.setProperty("--ang-out-c", chewieIsLeft ? "-148deg" : "-32deg");
            duelBoltsEl.classList.remove("hidden", "is-firing");
            void duelBoltsEl.offsetWidth;
            duelBoltsEl.classList.add("is-firing");
          }
          if (clashFxEl) {
            clashFxEl.style.left = `${saberX.toFixed(1)}px`;
            clashFxEl.style.top = impactY+"px";
            clashFxEl.classList.remove("hidden", "is-clashing", "is-deflect-clashing");
            void clashFxEl.offsetWidth;
            clashFxEl.classList.add("is-deflect-clashing");
          }
        }

        if (scene.clash === "medieval_battle") {
          const knightEl = hostId === "knight" ? walker : guestEl;
          const knightStartX = hostId === "knight" ? hostX : guestX;
          const knightDir = hostId === "knight" ? 1 : -1;
          const maxAdvance = Math.max(0, Math.abs(guestX - hostX) - 76);
          // 3 smooth real world-space forward glides synchronized with knightSlayKeys & bone shatters
          addSceneTimer(() => {
            const nx = Math.max(0, Math.min(maxX, knightStartX + knightDir * Math.min(maxAdvance, 36)));
            knightEl.style.transition = "transform 440ms cubic-bezier(0.28, 0.08, 0.30, 1)";
            knightEl.style.transform = `translate3d(${nx.toFixed(1)}px, 0, 0)`;
            if (hostId === "knight") curX = nx;
          }, 2120);
          addSceneTimer(() => {
            const nx = Math.max(0, Math.min(maxX, knightStartX + knightDir * Math.min(maxAdvance, 62)));
            knightEl.style.transition = "transform 420ms cubic-bezier(0.28, 0.08, 0.30, 1)";
            knightEl.style.transform = `translate3d(${nx.toFixed(1)}px, 0, 0)`;
            if (hostId === "knight") curX = nx;
          }, 3650);
          addSceneTimer(() => {
            const nx = Math.max(0, Math.min(maxX, knightStartX + knightDir * Math.min(maxAdvance, 86)));
            knightEl.style.transition = "transform 420ms ease-out";
            knightEl.style.transform = `translate3d(${nx.toFixed(1)}px, 0, 0)`;
            if (hostId === "knight") curX = nx;
          }, 4450);
          const plagueIsHost = hostId === "plague";
          const plagueLine = trSceneLine(sceneKey, "plague", scene.actors.plague.line);
          const knightLine = trSceneLine(sceneKey, "knight", scene.actors.knight.line);
          const fleeTxt = localize("Все пали?! Проклятье, бегу!", "Усі впали?! Прокляття, тікаю!", "Tous tombés ?! Malédiction, je fuis !");
          const winTxt = localize("Вот и вся дуэль…", "Ось і вся дуель…", "Ainsi s’achève le duel…");
          addSceneTimer(() => {
            if (plagueIsHost) showBubble(plagueLine, 1450);
            else showGuestBubble(plagueLine, guestX, 1450);
          }, 200);
          addSceneTimer(() => {
            if (plagueIsHost) showGuestBubble(knightLine, guestX, 1400);
            else showBubble(knightLine, 1400);
          }, 1750);
          addSceneTimer(() => {
            if (plagueIsHost) showBubble(fleeTxt, 1350);
            else showGuestBubble(fleeTxt, guestX, 1350);
          }, 5050);
          addSceneTimer(() => {
            if (plagueIsHost) showGuestBubble(winTxt, guestX, 1250);
            else showBubble(winTxt, 1250);
          }, 5950);
        } else if (scene.clash === "deflect") {
          const vaderIsHost = hostId === "vader";
          const vaderEl = vaderIsHost ? walker : guestEl;
          const vaderStartX = vaderIsHost ? hostX : guestX;
          const backDir = vaderIsHost ? -1 : 1;
          addSceneTimer(() => {
            const cLine = localize("Ррр-аррргх! Держись подальше!", "Ррр-аррргх! Тримайся подалі!", "Rrr-arrgh ! Reste à distance !");
            if (vaderIsHost) showGuestBubble(cLine, guestX, 1400);
            else showBubble(cLine, 1400);
          }, 180);
          addSceneTimer(() => {
            if (vaderIsHost) showBubble(localize("Жалкие выстрелы, вуки.", "Жалюгідні постріли, вукі.", "Piètres tirs, Wookiee."), 1350);
            else showGuestBubble(localize("Неплохо… но сегодня я отступлю.", "Непогано… але сьогодні я відступлю.", "Pas mal… mais je me retire pour aujourd’hui."), guestX, 1450);
          }, 1500);
          // When Chewie hosts, Vader calmly steps back a touch (never knocked down!)
          if (!vaderIsHost) {
            addSceneTimer(() => {
              const nx = Math.max(0, Math.min(maxX, vaderStartX + 10));
              vaderEl.style.transition = "transform 420ms ease-out";
              vaderEl.style.transform = `translate3d(${nx.toFixed(1)}px, 0, 0)`;
            }, 2200);
            addSceneTimer(() => {
              showBubble(localize("Аррр! Вейдер отступает!", "Аррр! Вейдер відступає!", "Arrr ! Vador recule !"), 1100);
            }, 2400);
          } else {
            addSceneTimer(() => {
              const nx = Math.min(maxX, guestX + 10);
              guestEl.style.transition = "transform 360ms ease-out";
              guestEl.style.transform = `translate3d(${nx.toFixed(1)}px, 0, 0)`;
              showGuestBubble(localize("Ууу-ррр… отступаю!", "Ууу-ррр… відступаю!", "Ouh-rrr… je recule !"), guestX, 1100);
            }, 2250);
          }
        } else if (scene.clash === "duel") {
          const vaderIsHost = hostId === "vader";
          const vaderEl = vaderIsHost ? walker : guestEl;
          const mandoEl = vaderIsHost ? guestEl : walker;
          addSceneTimer(() => {
            const vLine = trSceneLine(sceneKey, "vader", "Отдай Тёмный меч.");
            if (vaderIsHost) showBubble(vLine, 1300);
            else showGuestBubble(vLine, guestX, 1300);
          }, 180);
          addSceneTimer(() => {
            const mLine = trSceneLine(sceneKey, "mando", "Таков путь.");
            if (vaderIsHost) showGuestBubble(mLine, guestX, 1250);
            else showBubble(mLine, 1250);
          }, 1250);
          if (vaderIsHost) {
            // Vader overpowers Mando; Mando staggers back & withdraws
            addSceneTimer(() => {
              const mx = Math.min(maxX, guestX + 14);
              mandoEl.style.transition = "transform 380ms ease-out";
              mandoEl.style.transform = `translate3d(${mx.toFixed(1)}px, 0, 0)`;
              showBubble(localize("Тёмный меч всё равно будет моим.", "Темний меч усе одно буде моїм.", "Le sabre noir sera mien."), 1350);
            }, 2200);
            addSceneTimer(() => {
              showGuestBubble(localize("…На этот раз отступлю.", "…Цього разу відступлю.", "…Cette fois, je me retire."), guestX, 1050);
            }, 2350);
          } else {
            // Mando holds his ground; Vader NEVER defeated — calmly withdraws!
            addSceneTimer(() => {
              const vx = Math.min(maxX, guestX + 10);
              vaderEl.style.transition = "transform 420ms ease-out";
              vaderEl.style.transform = `translate3d(${vx.toFixed(1)}px, 0, 0)`;
              showGuestBubble(localize("Впечатляет… Я отступаю, но это не конец.", "Вражає… Я відступаю, але це не кінець.", "Impressionnant… Je me retire, mais ce n’est pas fini."), guestX, 1450);
            }, 2200);
            addSceneTimer(() => {
              showBubble(localize("Он лишь отступил.", "Він лише відступив.", "Il s’est seulement retiré."), 1100);
            }, 2400);
          }
        } else {
          const firstIsHost = scene.order[0] === hostId;
          const firstActorId = firstIsHost ? hostId : guestId;
          const secondActorId = firstIsHost ? guestId : hostId;
          const firstLine = trSceneLine(sceneKey, firstActorId, (firstIsHost ? hostActor : guestActor).line);
          const secondLine = trSceneLine(sceneKey, secondActorId, (firstIsHost ? guestActor : hostActor).line);
          addSceneTimer(() => {
            if (firstIsHost) showBubble(firstLine, 1550);
            else showGuestBubble(firstLine, guestX, 1550);
          }, 180);
          addSceneTimer(() => {
            if (firstIsHost) showGuestBubble(secondLine, guestX, 1550);
            else showBubble(secondLine, 1550);
          }, 1620);
        }

        // Stage 3: Clean lower-weapons beat, then guest walks (or Plague Doctor flees!) off-stage
        addSceneTimer(() => {
          walker.classList.remove(hostActor.cls);
          guestEl.classList.remove(guestActor.cls);
          if (clashFxEl) {
            clashFxEl.classList.remove("is-clashing", "is-deflect-clashing");
            clashFxEl.classList.add("hidden");
          }
          if (duelBoltsEl) {
            duelBoltsEl.classList.remove("is-firing");
            duelBoltsEl.classList.add("hidden");
          }
          addSceneTimer(() => {
            const plagueIsHost = scene.clash === "medieval_battle" && hostId === "plague";
            const plagueIsGuest = scene.clash === "medieval_battle" && guestId === "plague";
            if (plagueIsHost) {
              const fleeMs = Math.max(360, Math.round((hostX / 145) * 1000));
              walker.classList.add("is-facing-left", "is-walking");
              const actualFlee = moveActor(walker, hostX, 0, fleeMs);
              curX = 0;
              const guestExitX = maxX + 26;
              let exitMs = Math.max(680, Math.round(((guestExitX - guestX) / 58) * 1000));
              guestEl.classList.remove("is-facing-left", "is-fading");
              guestEl.classList.add("is-walking");
              exitMs = moveActor(guestEl, guestX, guestExitX, exitMs);
              addSceneTimer(() => { walker.classList.remove("is-walking"); }, actualFlee + 40);
              addSceneTimer(() => { guestEl.classList.add("is-fading"); }, Math.max(120, exitMs - 200));
              addSceneTimer(() => {
                cancelActiveScene();
                scheduleNext(nextIdleDelay());
              }, Math.max(actualFlee, exitMs) + 80);
              return;
            }
            const vaderRetreat = (scene.clash === "deflect" || scene.clash === "duel") && guestId === "vader";
            const fleeSpeed = plagueIsGuest ? 165 : vaderRetreat ? 50 : 62;
            const guestExitX = maxX + 26;
            let exitMs = Math.max(plagueIsGuest ? 360 : 680, Math.round(((guestExitX - guestX) / fleeSpeed) * 1000));
            guestEl.classList.remove("is-facing-left", "is-fading");
            guestEl.classList.add("is-walking");
            exitMs=moveActor(guestEl,guestX,guestExitX,exitMs);
            // Fade softly ONLY during the final step off the right floor edge (no mid-stage vanish!)
            addSceneTimer(() => {
              guestEl.classList.add("is-fading");
            }, Math.max(120, exitMs - 200));
            addSceneTimer(() => {
              cancelActiveScene();
              scheduleNext(nextIdleDelay());
            }, exitMs + 80);
          }, 180);
        }, scene.dur);
      }, arriveMs + 80);
    }

    function runThemeShiftHandoff(previewPartner=null) {
      if ((!previewPartner && state.petChoice !== "auto") || !guestEl || !guestSpriteEl) {
        scheduleNext(450);
        return;
      }
      const theme = state.theme === "light" || state.theme === "uge" || state.theme === "medieval" ? state.theme : "dark";
      const pair = THEME_PET_PAIRS[theme] || THEME_PET_PAIRS.dark;
      const hostId = getActivePetId();
      const nextId = previewPartner || pair.find((id) => id !== hostId) || pair[0];
      if (!nextId || nextId === hostId) {
        scheduleNext(450);
        return;
      }
      const handoff = SHIFT_HANDOFFS[`${hostId}->${nextId}`] || {
        out: { cls: "is-idle-wave", line: "Смена!" },
        in: { cls: "is-idle-wave", line: "На посту!" },
      };

      cancelActiveScene();
      if (!mountGuestMascot(nextId)) {
        scheduleNext(450);
        return;
      }
      isCrossoverActive = true;
      const shiftNow = Date.now();
      if (!previewPartner) nextShiftAt = saveNextTs("sp_pet_next_shift_at_v2", shiftNow + randBetween(SHIFT_MIN_MS, SHIFT_MAX_MS));
      if (!previewPartner && nextSameCameoAt < shiftNow + 15 * 60 * 1000) {
        nextSameCameoAt = saveNextTs("sp_pet_next_same_cameo_at_v2", shiftNow + 15 * 60 * 1000);
      }
      walker.classList.remove(...IDLE_CLASSES, "is-fading");

      const isMedievalDuelShift = (hostId === "knight" && nextId === "plague") || (hostId === "plague" && nextId === "knight");
      const maxX = getMaxX();
      const gap = isMedievalDuelShift
        ? Math.max(150, Math.min(280, Math.round(maxX * 0.94)))
        : Math.max(46, Math.min(72, maxX));
      const hostX = Math.max(0, Math.round((maxX - gap) / 2));
      const guestX = Math.min(maxX, hostX + gap);
      const guestSpawnX = maxX + 26;

      // Beat 1: Incoming shift partner steps smoothly onto the platform edge while host takes its mark
      guestEl.classList.remove(...IDLE_CLASSES, "hidden");
      guestEl.classList.add("is-facing-left", "is-fading");
      guestEl.style.transition = "transform 0ms linear, opacity 0.24s ease";
      guestEl.style.transform = `translate3d(${guestSpawnX.toFixed(1)}px, 0, 0)`;
      void guestEl.offsetWidth;

      const hostDist = Math.abs(hostX - curX);
      let hostWalkMs = hostDist > 5 ? Math.max(360, Math.round((hostDist / 56) * 1000)) : 0;
      let guestWalkMs = Math.max(540, Math.round(((guestSpawnX - guestX) / 64) * 1000));

      if (hostWalkMs > 0) {
        walker.classList.toggle("is-facing-left", hostX < curX);
        walker.classList.add("is-walking");
        hostWalkMs=moveActor(walker,curX,hostX,hostWalkMs);
        curX = hostX;
      } else clampAndPlace(hostX);
      guestEl.classList.remove("is-fading");
      guestEl.classList.add("is-walking");
      guestWalkMs=moveActor(guestEl,guestSpawnX,guestX,guestWalkMs);
      const arriveMs = Math.max(hostWalkMs, guestWalkMs);

      // Beat 2: Brief in-character shift greeting (or full branching winner duel for Knight <-> Plague!)
      addSceneTimer(() => {
        walker.classList.remove("is-walking");
        guestEl.classList.remove("is-walking");
        walker.classList.toggle("is-facing-left", false);
        guestEl.classList.toggle("is-facing-left", !NO_FLIP_CLASSES.has(handoff.in.cls));
        if (NO_FLIP_CLASSES.has(handoff.out.cls)) walker.classList.remove("is-facing-left");
        void walker.offsetWidth;
        void guestEl.offsetWidth;
        if (isMedievalDuelShift) {
          const plagueWins = nextId === "plague";
          const outCls = plagueWins ? "is-knight-duel-lose" : "is-plague-duel-cast";
          const inCls = plagueWins ? "is-plague-duel-win" : "is-knight-duel-slay";
          const duelDur = plagueWins ? 5400 : 6800;
          walker.classList.add(outCls);
          guestEl.classList.add(inCls);
          if (plagueWins) {
            addSceneTimer(() => showGuestBubble(localize("Кости, взять его! Гниль!", "Кістки, взяти його! Гниль!", "Ossements, attaquez ! Fléau !"), guestX, 1500), 200);
            addSceneTimer(() => showBubble(localize("Попробуй пробить сталь!", "Спробуй пробити сталь!", "Essaie de percer mon acier !"), 1350), 1750);
            addSceneTimer(() => showBubble(localize("…Сил не осталось. Пост твой, лекарь.", "…Сил не лишилось. Пост твій, лікарю.", "…Plus de force. Le poste est à toi."), 1500), 3350);
            addSceneTimer(() => showGuestBubble(localize("Хе-хе… туман и пост теперь мои!", "Хе-хе… туман і пост тепер мої!", "Hé-hé… la brume et la garde sont à moi !"), guestX, 1450), 4250);
          } else {
            const knightAdv = Math.max(0, Math.abs(guestX - hostX) - 76);
            addSceneTimer(() => {
              const nx = Math.max(0, Math.min(maxX, guestX - Math.min(knightAdv, 36)));
              guestEl.style.transition = "transform 440ms cubic-bezier(0.28, 0.08, 0.30, 1)";
              guestEl.style.transform = `translate3d(${nx.toFixed(1)}px, 0, 0)`;
            }, 2120);
            addSceneTimer(() => {
              const nx = Math.max(0, Math.min(maxX, guestX - Math.min(knightAdv, 62)));
              guestEl.style.transition = "transform 420ms cubic-bezier(0.28, 0.08, 0.30, 1)";
              guestEl.style.transform = `translate3d(${nx.toFixed(1)}px, 0, 0)`;
            }, 3650);
            addSceneTimer(() => {
              const nx = Math.max(0, Math.min(maxX, guestX - Math.min(knightAdv, 86)));
              guestEl.style.transition = "transform 420ms ease-out";
              guestEl.style.transform = `translate3d(${nx.toFixed(1)}px, 0, 0)`;
            }, 4450);
            addSceneTimer(() => showBubble(localize("Восстаньте, кости! Разберите его!", "Повстаньте, кістки! Розберіть його!", "Levez-vous, ossements ! Mettez-le en pièces !"), 1450), 200);
            addSceneTimer(() => showGuestBubble(localize("Слабое колдовство, лекарь.", "Слабке чаклунство, лікарю.", "Faible sorcellerie, médecin."), guestX, 1400), 1750);
            addSceneTimer(() => showBubble(localize("Все пали?! Проклятье, бегу!", "Усі впали?! Прокляття, тікаю!", "Tous tombés ?! Malédiction, je fuis !"), 1350), 5050);
            addSceneTimer(() => showGuestBubble(localize("Вот и вся дуэль… пост мой.", "Ось і вся дуель… пост мій.", "Ainsi s’achève le duel… la garde est mienne."), guestX, 1250), 5950);
          }
          addSceneTimer(() => {
            walker.classList.remove(outCls);
            guestEl.classList.remove(inCls);
            const exitX = plagueWins ? maxX + 26 : -26;
            const exitSpeed = plagueWins ? 54 : 165;
            let exitMs = Math.max(plagueWins ? 720 : 380, Math.round((Math.abs(exitX - hostX) / exitSpeed) * 1000));
            walker.classList.toggle("is-facing-left", !plagueWins);
            walker.classList.remove("is-fading");
            walker.classList.add("is-walking");
            exitMs = moveActor(walker, hostX, exitX, exitMs);
            addSceneTimer(() => walker.classList.add("is-fading"), Math.max(120, exitMs - 200));
            addSceneTimer(() => {
              const finalX = plagueWins ? guestX : Math.max(0, Math.min(maxX, guestX - Math.min(Math.max(0, Math.abs(guestX - hostX) - 76), 86)));
              const guestFacesLeft = guestEl.classList.contains("is-facing-left");
              if (previewPartner) {
                walker.classList.remove("is-walking", "is-fading");
                clampAndPlace(finalX);
                cancelActiveScene();
                zone.dataset.preview = "1";
                zone.dataset.pet = nextId;
                addSceneTimer(() => { cancelActiveScene(); scheduleNext(); }, 1600);
                return;
              }
              if (!state.autoPetByTheme) state.autoPetByTheme = {};
              state.autoPetByTheme[theme] = nextId;
              try { localStorage.setItem("sp_pet_auto_by_theme", JSON.stringify(state.autoPetByTheme)); } catch {}
              zone.dataset.pet = nextId;
              lastPetId = nextId;
              lastSigIdx = -1;
              walker.classList.remove("is-walking", "is-fading");
              walker.classList.toggle("is-facing-left", guestFacesLeft);
              walker.style.transition = "transform 0ms linear, opacity 0ms linear";
              walker.style.transform = `translate3d(${finalX.toFixed(1)}px, 0, 0)`;
              curX = finalX;
              void walker.offsetWidth;
              walker.style.transition = "";
              cancelActiveScene();
              syncPetPickerUI();
              if (state.aiStatus) updateAiPill(state.aiStatus);
              else zone.title = (PET_META[nextId] && PET_META[nextId].name) || "";
              scheduleNext(nextIdleDelay());
            }, exitMs + 60);
          }, duelDur);
          return;
        }
        const shiftPairKey = `${hostId}->${nextId}`;
        walker.classList.add(handoff.out.cls);
        guestEl.classList.add(handoff.in.cls);
        addSceneTimer(() => showBubble(trShiftLine(shiftPairKey, false, handoff.out.line), 1300), 160);
        addSceneTimer(() => showGuestBubble(trShiftLine(shiftPairKey, true, handoff.in.line), guestX, 1350), 1200);

        // Beat 3: Outgoing mascot walks past partner cleanly off the right edge
        addSceneTimer(() => {
          walker.classList.remove(handoff.out.cls);
          guestEl.classList.remove(handoff.in.cls);
          const exitX = maxX + 26;
          let exitMs = Math.max(680, Math.round(((exitX - hostX) / 68) * 1000));
          walker.classList.remove("is-facing-left", "is-fading");
          walker.classList.add("is-walking");
          exitMs=moveActor(walker,hostX,exitX,exitMs);
          addSceneTimer(() => {
            walker.classList.add("is-fading");
          }, Math.max(120, exitMs - 200));

          // Beat 4: Seamless zero-flicker swap — main walker assumes incoming partner's exact spot & persona
          addSceneTimer(() => {
            const guestFacesLeft = guestEl.classList.contains("is-facing-left");
            if (previewPartner) {
              walker.classList.remove("is-walking","is-fading");
              clampAndPlace(guestX);
              cancelActiveScene();
              zone.dataset.preview="1";
              zone.dataset.pet=nextId;
              addSceneTimer(()=>{cancelActiveScene();scheduleNext();},1600);
              return;
            }
            if (!state.autoPetByTheme) state.autoPetByTheme = {};
            state.autoPetByTheme[theme] = nextId;
            try { localStorage.setItem("sp_pet_auto_by_theme", JSON.stringify(state.autoPetByTheme)); } catch {}
            zone.dataset.pet = nextId;
            lastPetId = nextId;
            lastSigIdx = -1;
            walker.classList.remove("is-walking", "is-fading");
            walker.classList.toggle("is-facing-left", guestFacesLeft);
            walker.style.transition = "transform 0ms linear, opacity 0ms linear";
            walker.style.transform = `translate3d(${guestX.toFixed(1)}px, 0, 0)`;
            curX = guestX;
            void walker.offsetWidth;
            walker.style.transition = "";
            cancelActiveScene();
            syncPetPickerUI();
            if (state.aiStatus) updateAiPill(state.aiStatus);
            else zone.title = (PET_META[nextId] && PET_META[nextId].name) || "";
            scheduleNext(nextIdleDelay());
          }, exitMs + 60);
        }, 2350);
      }, arriveMs + 80);
    }

    function runUncleSamVisit(isManual = false) {
      if (!samEl) {
        if (isAwake) scheduleNext(450);
        return;
      }
      clearTimeout(samRetryTimer);
      samRetryTimer = null;
      cancelActiveScene();
      isCrossoverActive = true;
      if (!isManual) markDailyUncleSamDone();

      const maxX = getMaxX();
      const hostId = getActivePetId();
      const hostReact = SAM_HOST_REACTIONS[hostId] || SAM_HOST_REACTIONS.vader;
      const samSpawnX = maxX + 28;
      const samX = maxX >= 64 ? Math.max(44, maxX - 4) : Math.max(0, maxX - 2);
      const hostSpotX = maxX >= 64 ? Math.max(0, Math.min(curX, maxX - 66)) : curX;

      if (isAwake) {
        walker.classList.remove(...IDLE_CLASSES);
      }

      // Stage 1: Uncle Sam marches in from the right edge (works awake OR sleeping!)
      samEl.classList.remove("is-walking", "is-sam-point", "is-fading", "hidden");
      if(pixelMode) samEl.querySelector(".pet-sprite-wrap").append(PetStage.make("sam"));
      samEl.classList.add("is-facing-left", "is-fading");
      samEl.style.transition = "transform 0ms linear, opacity 0.24s ease";
      samEl.style.transform = `translate3d(${samSpawnX.toFixed(1)}px, 0, 0)`;
      void samEl.offsetWidth;

      let hostWalkMs = 0;
      if (isAwake && maxX >= 64) {
        const hostDist = Math.abs(hostSpotX - curX);
        if (hostDist > 6) {
          hostWalkMs = Math.max(320, Math.round((hostDist / 60) * 1000));
          walker.classList.toggle("is-facing-left", hostSpotX < curX);
          walker.classList.add("is-walking");
          hostWalkMs=moveActor(walker,curX,hostSpotX,hostWalkMs,true);
          curX = hostSpotX;
        }
      }

      const samWalkMs = reducedMotion.matches ? 0 : Math.max(580, Math.round(((samSpawnX - samX) / 62) * 1000));
      const arriveMs = Math.max(samWalkMs, hostWalkMs);
      samEl.classList.remove("is-fading");
      samEl.classList.add("is-walking");
      moveActor(samEl,samSpawnX,samX,samWalkMs);

      // Stage 2: Stop, point boldly across the platform, deliver "I NEED YOU!", and host reacts uniquely
      addSceneTimer(() => {
        samEl.classList.remove("is-walking");
        samEl.classList.add("is-facing-left");
        void samEl.offsetWidth;
        samEl.classList.add("is-sam-point");
        if (isAwake) {
          walker.classList.remove("is-walking", "is-facing-left");
          void walker.offsetWidth;
        }
        addSceneTimer(() => {
          showSamBubble("I NEED YOU!", samX, 2900);
        }, 120);
        if (isAwake) {
          addSceneTimer(() => {
            if (!isAwake || isDragging) return;
            walker.classList.remove(...IDLE_CLASSES);
            if (NO_FLIP_CLASSES.has(hostReact.cls)) walker.classList.remove("is-facing-left");
            else walker.classList.toggle("is-facing-left", false);
            void walker.offsetWidth;
            walker.classList.add(hostReact.cls);
            showBubble(trSamLine(hostId, hostReact.line), 2100);
          }, 1450);
        }

        // Stage 3: Turn right and march cleanly off the platform edge (fade only final 200ms)
        addSceneTimer(() => {
          if (isAwake) walker.classList.remove(hostReact.cls);
          samEl.classList.remove("is-sam-point", "is-facing-left");
          const exitX = maxX + 30;
          const exitMs = reducedMotion.matches?0:Math.max(660, Math.round(((exitX - samX) / 68) * 1000));
          samEl.classList.add("is-walking");
          moveActor(samEl,samX,exitX,exitMs);
          addSceneTimer(() => {
            samEl.classList.add("is-fading");
          }, Math.max(120, exitMs - 200));
          addSceneTimer(() => {
            cancelActiveScene();
            if (isAwake) scheduleNext(nextIdleDelay());
          }, exitMs + 60);
        }, 3650);
      }, arriveMs + 80);
    }

    function maybeTriggerDailyUncleSam() {
      if (!samEl || !needsDailyUncleSam()) return false;
      if (Date.now() - pageBootAt < SAM_BOOT_DELAY_MS) return false;
      if (document.hidden) return false;
      if (isDragging || isReacting || isCrossoverActive) {
        clearTimeout(samRetryTimer);
        samRetryTimer = setTimeout(maybeTriggerDailyUncleSam, 6000);
        return false;
      }
      if (isAwake) {
        freezeWalker();
        walker.classList.remove(...REACT_CLASSES);
      }
      runUncleSamVisit(false);
      return true;
    }

    function runNextBehavior(manual="",index=0) {
      if (!manual && (reducedMotion.matches || !isAwake || isReacting || isHovering)) return;
      walker.classList.remove(...IDLE_CLASSES,"is-looking");
      const maxX = getMaxX();
      const nowTs = Date.now();

      // 0. Guaranteed once-per-day Uncle Sam recruitment cameo ("I NEED YOU!")
      if (!manual && maybeTriggerDailyUncleSam()) return;

      // 1. Automatic theme-based mascot shift rotation (60-90 min, "По теме" / auto mode only)
      if (!manual && state.petChoice === "auto" && maxX >= 48 && guestEl && nowTs >= nextShiftAt) {
        runThemeShiftHandoff();
        return;
      }

      // 2. Rare cross-universe visitor cameo (6-8 h)
      if (!manual && maxX >= 48 && guestEl && nowTs >= nextForeignCameoAt) {
        runCrossoverScene(null, { filterMode: "foreign" });
        return;
      }

      // 3. Same-theme partner visit (45-60 min)
      if (!manual && maxX >= 48 && guestEl && nowTs >= nextSameCameoAt) {
        runCrossoverScene(null, { filterMode: "same" });
        return;
      }

      // 4. Mini-guest scenes (Bandit / Patient / General, 12-18 min cooldown)
      if (!manual && nowTs >= nextMiniGuestAt) {
        const pid = getActivePetId();
        if (pid === "knight" && maxX >= 96) {
          nextMiniGuestAt = saveNextTs("sp_pet_next_mini_guest_at_v2", nowTs + randBetween(MINI_GUEST_MIN_MS, MINI_GUEST_MAX_MS));
          runKnightBanditScene();
          return;
        }
        if (pid === "plague" && maxX >= 96) {
          nextMiniGuestAt = saveNextTs("sp_pet_next_mini_guest_at_v2", nowTs + randBetween(MINI_GUEST_MIN_MS, MINI_GUEST_MAX_MS));
          runPlaguePatientScene();
          return;
        }
        if (pid === "vader" && generalEl) {
          nextMiniGuestAt = saveNextTs("sp_pet_next_mini_guest_at_v2", nowTs + randBetween(MINI_GUEST_MIN_MS, MINI_GUEST_MAX_MS));
          runVaderChokeScene();
          return;
        }
      }

      // 5. Character-specific bespoke signature animations (3-4 min cooldown)
      const wantSig = manual === "signature" || (!manual && nowTs >= nextSignatureAt);
      if (wantSig) {
        const petId = getActivePetId();
        const rawPool = SIGNATURE_BEHAVIORS[petId] || SIGNATURE_BEHAVIORS.vader;
        const pool = manual ? rawPool : rawPool.filter((s) => s.custom !== "choke");
        let idx = Math.floor(Math.random() * pool.length);
        if (pool.length > 1 && idx === lastSigIdx) {
          idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
        }
        if (manual) idx = index;
        lastSigIdx = idx;
        const spec = pool[idx];
        if (!manual) nextSignatureAt = nowTs + randBetween(SIG_MIN_MS, SIG_MAX_MS);
        if (spec.custom === "choke") {
          runVaderChokeScene();
          return;
        }
        const faceOpenSide = maxX > 40 ? curX > maxX * 0.62 : false;
        const canTurn = spec.flip || (pixelMode && spec.cls === "is-boba-rocket");
        walker.classList.toggle("is-facing-left", canTurn ? faceOpenSide : false);
        void walker.offsetWidth;
        walker.classList.add(spec.cls);
        if (Math.random() < 0.65) showBubble(pickQuote(spec.quote), Math.min(2200, spec.dur - 200));
        roamTimer = setTimeout(() => {
          walker.classList.remove(spec.cls);
          scheduleNext(nextIdleDelay());
        }, spec.dur);
        return;
      }

      // 6. Regular autonomous animations (~1 min cadence; calm patrol walks fill the time between!)
      if (manual || nowTs >= nextRegularAnimAt) {
        if (!manual) nextRegularAnimAt = nowTs + randBetween(REGULAR_ANIM_MIN_MS, REGULAR_ANIM_MAX_MS);
        const r = ({ walk: 0.1, study: 0.45, look: 0.65, wave: 0.80, hop: 0.95 })[manual] ?? Math.random();

        if (maxX > 36 && r < 0.34) {
          // Walk smoothly across the ledge
          let targetX = Math.random() * maxX;
          let tries = 0;
          while (Math.abs(targetX - curX) < Math.min(34, maxX * 0.45) && tries < 6) {
            targetX = Math.random() * maxX;
            tries += 1;
          }
          const dist = Math.abs(targetX - curX);
          const speed = pixelMode ? PetMotion.rigs[getActivePetId()].speed * (0.85 + 0.12 * Math.random()) : 34 + Math.random() * 14;
          let durMs = Math.max(480, Math.round((dist / speed) * 1000));
          patrolDir = targetX >= curX ? 1 : -1;
          walker.classList.toggle("is-facing-left", targetX < curX);
          walker.classList.add("is-walking");
          durMs = moveActor(walker, curX, targetX, durMs);
          curX = targetX;
          roamTimer = setTimeout(() => {
            walker.classList.remove("is-walking");
            scheduleNext(nextIdleDelay());
          }, durMs + 60);
          return;
        }

        if (r < 0.56) {
          walker.classList.remove("is-facing-left");
          walker.classList.add("is-idle-study");
          roamTimer = setTimeout(() => {
            walker.classList.remove("is-idle-study");
            scheduleNext(nextIdleDelay());
          }, 2800 + Math.random() * 1400);
          return;
        }

        if (r < 0.74) {
          if (pixelMode) walker.classList.add("is-looking");
          walker.classList.toggle("is-facing-left", Math.random() < 0.5);
          roamTimer = setTimeout(() => {
            if (!manual && (reducedMotion.matches || !isAwake || isReacting || isHovering)) return;
            walker.classList.toggle("is-facing-left");
            roamTimer = setTimeout(() => {
              walker.classList.remove("is-looking");
              scheduleNext(nextIdleDelay());
            }, 900 + Math.random() * 500);
          }, 750 + Math.random() * 450);
          return;
        }

        if (r < 0.88) {
          walker.classList.remove("is-facing-left");
          walker.classList.add("is-idle-wave");
          roamTimer = setTimeout(() => {
            walker.classList.remove("is-idle-wave");
            scheduleNext(nextIdleDelay());
          }, 1600 + Math.random() * 600);
          return;
        }

        walker.classList.remove("is-facing-left");
        void walker.offsetWidth;
        walker.classList.add("is-idle-hop");
        roamTimer = setTimeout(() => {
          walker.classList.remove("is-idle-hop");
          scheduleNext(nextIdleDelay());
        }, 850);
        return;
      }

      // 7. Calm left-right patrol walking between animations so the mascot feels alive
      if (maxX > 24) {
        if (curX < maxX * 0.25) patrolDir = 1;
        else if (curX > maxX * 0.75) patrolDir = -1;
        else patrolDir = -patrolDir;
        const room = patrolDir > 0 ? (maxX - curX) : curX;
        const minStep = Math.min(room, Math.max(24, maxX * 0.30));
        const maxStep = Math.min(room, Math.max(minStep, maxX * 0.72));
        const step = minStep + Math.random() * Math.max(0, maxStep - minStep);
        const targetX = Math.max(0, Math.min(maxX, curX + patrolDir * step));
        if (Math.abs(targetX - curX) >= 12) {
          const dist = Math.abs(targetX - curX);
          const rigSpeed = pixelMode && PetMotion.rigs[getActivePetId()] ? PetMotion.rigs[getActivePetId()].speed : 42;
          const speed = rigSpeed * 0.76;
          let durMs = Math.max(650, Math.round((dist / speed) * 1000));
          walker.classList.toggle("is-facing-left", targetX < curX);
          walker.classList.add("is-walking");
          durMs = moveActor(walker, curX, targetX, durMs);
          curX = targetX;
          roamTimer = setTimeout(() => {
            walker.classList.remove("is-walking");
            scheduleNext(nextIdleDelay());
          }, durMs + 90);
          return;
        }
      }
      scheduleNext(nextIdleDelay());
    }

    function playReaction(cls, quoteKind, durMs, hapticLevel, extraText) {
      if(pixelMode && cls==="is-vader-attack-cursor")durMs=3200;
      if(pixelMode && cls==="is-knight-attack-cursor")durMs=2250;
      if(pixelMode && cls==="is-plague-attack-cursor")durMs=1850;
      freezeWalker();
      isReacting = true;
      walker.classList.remove(...REACT_CLASSES);
      walker.classList.remove("is-facing-left");
      void walker.offsetWidth;
      walker.classList.add(cls);
      if (pixelMode && cls === "is-knight-attack-cursor") {
        // Real world-space forward sprint across #pet-track synchronized with knightComboKeys (0.34..1.05s)
        const dir = lastClickClientX != null && lastClickClientX < (walker.getBoundingClientRect().left + walker.getBoundingClientRect().width / 2) ? -1 : 1;
        const rawDist = lastClickClientX != null ? Math.abs(lastClickClientX - (walker.getBoundingClientRect().left + walker.getBoundingClientRect().width / 2)) : 52;
        const stepDist = Math.min(72, Math.max(28, rawDist - 22));
        const dashX = Math.max(0, Math.min(getMaxX(), curX + dir * stepDist));
        setTimeout(() => {
          if (!isReacting || isDragging || !walker.classList.contains("is-knight-attack-cursor")) return;
          walker.style.transition = "transform 680ms cubic-bezier(0.28, 0.08, 0.30, 1)";
          walker.style.transform = `translate3d(${dashX.toFixed(1)}px, 0, 0)`;
          curX = dashX;
        }, 320);
      }
      if (hapticLevel) triggerUiHaptic(hapticLevel);
      showBubble(extraText || pickQuote(quoteKind), Math.max(1600, durMs + 450));
      clearTimeout(reactTimer);
      reactTimer = setTimeout(() => {
        walker.classList.remove(cls);
        isReacting = false;
        if (isHovering && isAwake) walker.classList.add("is-waving");
        else scheduleNext(nextIdleDelay());
      }, durMs);
    }

    function showCursorSlashHit(faceLeft, petId) {
      if(pixelMode && (petId==="mando"||petId==="knight"||petId==="eiffel"||PetFlight.supported(ATTACK_CLASS_MAP[petId]))){
        PetStage.aim(walker,lastClickClientX,lastClickClientY,faceLeft);
        return;
      }
      if (!cursorHitEl) return;
      cursorHitEl.dataset.hit = petId || getActivePetId();
      const trackRect = track.getBoundingClientRect();
      const walkerRect = walker.getBoundingClientRect();
      const defaultX = (walkerRect.left - trackRect.left) + (faceLeft ? -6 : WALKER_W + 6);
      const defaultY = (walkerRect.top - trackRect.top) + 12;
      const relX = lastClickClientX != null ? (lastClickClientX - trackRect.left) : defaultX;
      const relY = lastClickClientY != null ? (lastClickClientY - trackRect.top) : defaultY;
      cursorHitEl.style.left = `${Math.max(-4, Math.min(trackRect.width + 4, relX)).toFixed(1)}px`;
      cursorHitEl.style.top = `${Math.max(-6, Math.min(trackRect.height, relY)).toFixed(1)}px`;
      cursorHitEl.classList.remove("hidden", "is-hitting");
      void cursorHitEl.offsetWidth;
      cursorHitEl.classList.add("is-hitting");
      addSceneTimer(() => {
        if (!cursorHitEl) return;
        cursorHitEl.classList.remove("is-hitting");
        cursorHitEl.classList.add("hidden");
      }, pixelMode&&petId==="vader"?3200:1720);
    }

    function handlePoke() {
      const info = computeAiPetState(getCurAiStatus());
      if (!info.isAwake) {
        const prefix = pickQuote("sleepPoke");
        playReaction("is-stirring", "sleepPoke", 750, "light", `${prefix} ${info.reason}`);
        return;
      }
      const petId = getActivePetId();
      pokeCount += 1;
      clearTimeout(pokeResetTimer);
      pokeResetTimer = setTimeout(() => { pokeCount = 0; }, 3200);
      if (pokeCount <= 2) {
        playReaction("is-bonked", "bonk", 680, "medium");
      } else if (pokeCount === 3) {
        playReaction("is-annoyed", "annoyed", 820, "heavy");
      } else if (pokeCount === 4) {
        // Every mascot snaps with its own signature cursor counterattack!
        const walkerRect = walker.getBoundingClientRect();
        const faceLeft = lastClickClientX != null
          ? lastClickClientX < (walkerRect.left + walkerRect.width / 2)
          : false;
        const atkCls = ATTACK_CLASS_MAP[petId] || "is-vader-attack-cursor";
        playReaction(atkCls, "attack", 1700, "heavy");
        walker.classList.toggle("is-facing-left", faceLeft);
        showCursorSlashHit(faceLeft, petId);
      } else {
        pokeCount = 0;
        playReaction("is-dizzy", "dizzy", 1750, "heavy");
      }
    }

    function handleRub(clientX) {
      const now = Date.now();
      if (now - rubWindowStart > 1100) {
        rubWindowStart = now;
        rubReversals = 0;
        rubLastDir = 0;
        rubLastX = clientX;
        return;
      }
      if (rubLastX === null) {
        rubLastX = clientX;
        return;
      }
      const dx = clientX - rubLastX;
      if (Math.abs(dx) < 4) return;
      const dir = dx > 0 ? 1 : -1;
      if (rubLastDir !== 0 && dir !== rubLastDir) {
        rubReversals += 1;
        if (rubReversals >= 3 && now - lastPetTriggerAt > 1250) {
          lastPetTriggerAt = now;
          lastPetEndAt = now;
          rubReversals = 0;
          pokeCount = 0;
          playReaction("is-petted", "pet", 1700, "light");
        }
      }
      rubLastDir = dir;
      rubLastX = clientX;
    }

    function releaseDragCapture() {
      if (dragPointerId != null) {
        try {
          if (walker.hasPointerCapture && walker.hasPointerCapture(dragPointerId)) {
            walker.releasePointerCapture(dragPointerId);
          }
        } catch {}
      }
      dragPointerId = null;
    }

    function beginDrag(clientX, clientY) {
      if (isDragging) return;
      const info = computeAiPetState(getCurAiStatus());
      if (!info.isAwake) {
        dragPending = false;
        showBubble(pickQuote("sleepPoke"), 1500);
        return;
      }
      dragPending = false;
      isDragging = true;
      isReacting = true;
      dragStartClientX = clientX;
      dragStartPetX = readVisualX();
      dragPrevClientX = clientX;
      dragStartedAt = Date.now();
      dragTravelPx = 0;
      dragStage = 1;
      dragLastClientX = clientX;
      dragLastClientY = clientY;
      clearTimeout(reactTimer);
      freezeWalker();
      walker.classList.remove(...REACT_CLASSES);
      walker.classList.add("is-dragged");
      walker.style.transition = "transform 0ms linear";
      walker.style.setProperty("--drag-tilt", "0deg");
      if (dragPointerId != null) {
        try { walker.setPointerCapture(dragPointerId); } catch {}
      }
      triggerUiHaptic("light");
      showBubble(pickQuote("drag"), 1600);
    }

    function triggerDragEscape(clientX, clientY) {
      clearTimeout(dragHoldTimer);
      dragHoldTimer = null;
      isDragging = false;
      dragPending = false;
      dragStage = 0;
      dragJustEndedAt = Date.now();
      releaseDragCapture();
      walker.classList.remove("is-dragged", "is-drag-struggle");
      walker.style.removeProperty("--drag-tilt");
      const petId = getActivePetId();
      const maxX = getMaxX();
      const goLeft = curX > maxX * 0.5;
      const escapeX = Math.max(0, Math.min(maxX, curX + (goLeft ? -85 : 85)));
      lastClickClientX = clientX != null ? clientX : dragLastClientX;
      lastClickClientY = clientY != null ? clientY : dragLastClientY;
      const walkerRect = walker.getBoundingClientRect();
      const faceLeft = lastClickClientX != null
        ? lastClickClientX < (walkerRect.left + walkerRect.width / 2)
        : !goLeft;
      const atkCls = ATTACK_CLASS_MAP[petId] || "is-vader-attack-cursor";
      playReaction(atkCls, "escape", 1700, "heavy");
      walker.classList.toggle("is-facing-left", faceLeft);
      showCursorSlashHit(faceLeft, petId);
      const evadeDelay=pixelMode?(petId==="mando"?720:petId==="knight"?1180:PetFlight.supported(atkCls)?1190:0):0;
      walker.style.transition = "transform 260ms cubic-bezier(0.22, 1, 0.36, 1) "+evadeDelay+"ms";
      walker.style.transform = `translate3d(${escapeX.toFixed(1)}px, 0, 0)`;
      curX = escapeX;
      setTimeout(() => {
        if (!isDragging) walker.style.transition = "";
      }, 290+evadeDelay);
    }

    function finishDragDrop() {
      clearTimeout(dragHoldTimer);
      dragHoldTimer = null;
      isDragging = false;
      dragPending = false;
      dragStage = 0;
      dragJustEndedAt = Date.now();
      releaseDragCapture();
      walker.classList.remove("is-dragged", "is-drag-struggle");
      walker.style.removeProperty("--drag-tilt");
      walker.style.transition = "";
      playReaction("is-drag-land", "drop", 520, "light");
    }

    walker.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      isHovering = true;
      if (!isAwake || isReacting || isCrossoverActive || isDragging) return;
      freezeWalker();
      walker.classList.remove("is-facing-left");
      walker.classList.add("is-waving");
    });

    walker.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      if (isDragging) return;
      isHovering = false;
      rubLastX = null;
      rubLastDir = 0;
      rubReversals = 0;
      walker.classList.remove("is-waving");
      if (isAwake && !isReacting && !isCrossoverActive) scheduleNext(nextIdleDelay());
    });

    walker.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (!isAwake) return;
      dragPending = true;
      dragPointerId = e.pointerId;
      dragStartClientX = e.clientX;
      dragStartPetX = readVisualX();
      dragLastClientX = e.clientX;
      dragLastClientY = e.clientY;
      clearTimeout(dragHoldTimer);
      dragHoldTimer = setTimeout(() => {
        if (dragPending) beginDrag(dragStartClientX, dragLastClientY);
      }, 220);
    });

    walker.addEventListener("pointermove", (e) => {
      if (dragPending && Math.abs(e.clientX - dragStartClientX) > 6) {
        clearTimeout(dragHoldTimer);
        dragHoldTimer = null;
        beginDrag(e.clientX, e.clientY);
      }
      if (isDragging) {
        const maxX = getMaxX();
        const nextX = Math.max(0, Math.min(maxX, dragStartPetX + (e.clientX - dragStartClientX)));
        const vx = e.clientX - dragPrevClientX;
        dragPrevClientX = e.clientX;
        dragLastClientX = e.clientX;
        dragLastClientY = e.clientY;
        dragTravelPx += Math.abs(vx);
        curX = nextX;
        walker.style.transition = "transform 0ms linear";
        walker.style.transform = `translate3d(${curX.toFixed(1)}px, 0, 0)`;
        const tilt = Math.max(-18, Math.min(18, -vx * 1.15));
        walker.style.setProperty("--drag-tilt", `${tilt.toFixed(1)}deg`);
        if (Math.abs(vx) > 3.5) walker.classList.toggle("is-facing-left", vx < 0);
        const elapsed = Date.now() - dragStartedAt;
        if (dragStage === 1 && (elapsed >= 1500 || dragTravelPx >= 240)) {
          dragStage = 2;
          walker.classList.add("is-drag-struggle");
          triggerUiHaptic("medium");
          showBubble(pickQuote("struggle"), 1700);
        } else if (dragStage >= 2 && (elapsed >= 3200 || dragTravelPx >= 520)) {
          triggerDragEscape(e.clientX, e.clientY);
        }
        return;
      }
      if (!dragPending && (e.buttons & 1) === 0) {
        handleRub(e.clientX);
      }
    });

    function onDragEnd() {
      clearTimeout(dragHoldTimer);
      dragHoldTimer = null;
      if (isDragging) {
        finishDragDrop();
      } else {
        dragPending = false;
        releaseDragCapture();
      }
    }
    walker.addEventListener("pointerup", onDragEnd);
    walker.addEventListener("pointercancel", onDragEnd);

    walker.addEventListener("touchmove", (e) => {
      if (isDragging || dragPending) return;
      if (e.touches && e.touches[0]) handleRub(e.touches[0].clientX);
    }, { passive: true });

    walker.addEventListener("click", (e) => {
      e.stopPropagation();
      if (Date.now() - dragJustEndedAt < 400) return;
      if (Date.now() - lastPetEndAt < 450) return;
      lastClickClientX = e.clientX;
      lastClickClientY = e.clientY;
      handlePoke();
    });

    walker.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handlePoke();
      }
    });

    // Right-click ONLY on local demo toggles sleeping Zzz preview (left-click never toggles Helium!)
    zone.addEventListener("contextmenu", (e) => {
      const curSt = getCurAiStatus();
      const info = computeAiPetState(curSt);
      if (!info.isLocalDemo) return;
      e.preventDefault();
      state.petDemoAwake = !info.isAwake;
      updateAiPill(curSt);
      if (state.petDemoAwake) {
        playReaction("is-idle-hop", "pet", 800, "light", "Демо: проснулся и гуляю!");
      } else {
        freezeWalker();
        walker.classList.remove(...REACT_CLASSES, "is-facing-left");
        showBubble("Демо: режим сна (ПКМ — разбудить)", 1900);
      }
    });

    let priorTrackWidth=track.clientWidth, resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer=setTimeout(()=>{
        if(track.clientWidth===priorTrackWidth)return;
        priorTrackWidth=track.clientWidth;
        if (isCrossoverActive) {
          freezeWalker();
          scheduleNext(500);
        } else if (curX > getMaxX()) clampAndPlace(getMaxX());
        if(!bubble.classList.contains("hidden"))fitCaption(bubble);
      },180);
    });

    // Character picker popover wiring
    const pickerBtn = document.getElementById("btn-pet-picker");
    const pickerMenu = document.getElementById("pet-picker-menu");
    const gallery=byId("scenes");
    byId("open-scenes").onclick=e=>{
      e.stopPropagation();
      closePetMenu();
      gallery.showModal();
    };
    byId("close-scenes").onclick=()=>gallery.close();
    const totalScenes = Object.keys(CROSSOVER_SCENES).length;
    const scCnt = document.getElementById("open-scenes-count");
    if (scCnt) scCnt.textContent = String(totalScenes);
    const renderScenesGallery = () => {
      const scTitle = document.getElementById("scenes-title");
      if (scTitle) scTitle.textContent = `${tr("petScenesBtn")} · ${totalScenes}`;
      const sl = byId("scene-list");
      if (!sl) return;
      sl.innerHTML = "";
      for (const [key, scene] of Object.entries(CROSSOVER_SCENES)) {
        const row = document.createElement("button");
        row.className = "duo";
        const names = document.createElement("span");
        names.textContent = scene.order.map((id) => getPetMeta(id).label).join("  ×  ");
        const quote = document.createElement("small");
        quote.textContent = scene.order.map((id) => trSceneLine(key, id, scene.actors[id].line)).join("  /  ");
        const portraits = document.createElement("div");
        for (const id of scene.order) portraits.append(portrait(id));
        row.append(portraits, names, quote);
        row.onclick = () => {
          gallery.close();
          freezeWalker();
          walker.classList.remove(...REACT_CLASSES);
          isReacting = false;
          runCrossoverScene(key, { isManual: true, preview: scene.order[0] });
        };
        sl.append(row);
      }
    };
    renderScenesGallery();
    window.__spRefreshScenesGallery = renderScenesGallery;
    reducedMotion.addEventListener("change",()=>{freezeWalker();scheduleNext();});
    function closePetMenu() {
      if (!pickerMenu || !pickerBtn) return;
      pickerMenu.classList.add("hidden");
      pickerBtn.setAttribute("aria-expanded", "false");
    }
    if (pickerBtn && pickerMenu) {
      pickerBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        triggerUiHaptic("light");
        const willOpen = pickerMenu.classList.contains("hidden");
        pickerMenu.classList.toggle("hidden", !willOpen);
        pickerBtn.setAttribute("aria-expanded", String(willOpen));
      });
      pickerMenu.querySelectorAll(".pet-opt[data-pet-pick]").forEach((opt) => {
        opt.addEventListener("click", (e) => {
          e.stopPropagation();
          const chosen = opt.dataset.petPick || "auto";
          const wasAuto = state.petChoice === "auto";
          state.petChoice = chosen;
          try { localStorage.setItem("sp_pet_character", chosen); } catch {}
          closePetMenu();
          triggerUiHaptic("light");
          if (chosen === "auto" && wasAuto && isAwake && getMaxX() >= 48) {
            freezeWalker();
            walker.classList.remove(...REACT_CLASSES);
            isReacting = false;
            runThemeShiftHandoff();
            return;
          }
          const curSt = getCurAiStatus();
          zone.dataset.pet = getActivePetId();
          syncPetPickerUI();
          if (state.aiStatus) updateAiPill(state.aiStatus);
          else zone.title = (PET_META[getActivePetId()] && PET_META[getActivePetId()].name) || "";
          freezeWalker();
          walker.classList.remove(...REACT_CLASSES);
          pokeCount = 0;
          lastSigIdx = -1;
          lastPetId = getActivePetId();
          if (isAwake) {
            playReaction("is-idle-hop", "greet", 760, null, pickQuote("greet"));
          } else {
            showBubble(pickQuote("sleepPoke"), 1600);
          }
        });
      });
      const cameoBtn = document.getElementById("btn-pet-cameo");
      if (cameoBtn) {
        cameoBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          closePetMenu();
          triggerUiHaptic("light");
          if (!isAwake) {
            showBubble(tr("wakeFirstMsg"), 1600);
            return;
          }
          freezeWalker();
          walker.classList.remove(...REACT_CLASSES);
          isReacting = false;
          runCrossoverScene(null, { isManual: true });
        });
      }
      const samBtn = document.getElementById("btn-pet-sam");
      if (samBtn) {
        samBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          closePetMenu();
          triggerUiHaptic("light");
          if (isAwake) {
            freezeWalker();
            walker.classList.remove(...REACT_CLASSES);
            isReacting = false;
          }
          runUncleSamVisit(true);
        });
      }
      document.addEventListener("click", (e) => {
        if (!pickerMenu.classList.contains("hidden") && !pickerMenu.contains(e.target) && e.target !== pickerBtn) {
          closePetMenu();
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !pickerMenu.classList.contains("hidden")) closePetMenu();
      });
    }

    let lastPetId = getActivePetId();
    zone.dataset.pet = lastPetId;
    syncPetPickerUI();
    window.__spSyncPetRoam = function (nextAwake) {
      const changed = nextAwake !== isAwake;
      const curPetId = getActivePetId();
      const petChanged = curPetId !== lastPetId;
      lastPetId = curPetId;
      if (zone.dataset.preview && !petChanged) return;
      zone.dataset.pet = curPetId;
      syncPetPickerUI();
      isAwake = nextAwake;
      if (!isAwake) {
        freezeWalker();
        walker.classList.remove("is-facing-left", "is-waving");
        return;
      }
      if (petChanged) {
        freezeWalker();
        walker.classList.remove(...REACT_CLASSES);
        scheduleNext(320);
        return;
      }
      if (changed) {
        clampAndPlace(Math.min(getMaxX(), Math.max(0, getMaxX() * 0.35)));
        scheduleNext(350);
      }
    };

    const hostWrap=byId("pet-sprite-wrap");
    function refreshSkin(){
      const id=zone.dataset.pet || getActivePetId();
      const old=hostWrap.querySelector("canvas");
      zone.classList.toggle("pixel-mode",pixelMode);
      zone.classList.toggle("classic-mode",!pixelMode);
      if(!pixelMode || old?.dataset.actor===id)return;
      const canvas=PetStage.make(id);
      if(old)old.replaceWith(canvas);
      else hostWrap.append(canvas);
    }
    new MutationObserver(refreshSkin).observe(zone,{attributes:true,attributeFilter:["data-pet"]});
    refreshSkin();
    if(pixelMode) PetStage.start(zone,()=>state.chatSending,reducedMotion);

    // Start roaming immediately based on current state
    const startInfo = computeAiPetState(getCurAiStatus());
    zone.classList.toggle("is-awake", startInfo.isAwake);
    zone.classList.toggle("is-sleeping", !startInfo.isAwake);
    isAwake = startInfo.isAwake;
    clampAndPlace(Math.min(getMaxX(), Math.max(0, getMaxX() * 0.35)));
    if (isAwake) scheduleNext(380);
    setTimeout(maybeTriggerDailyUncleSam, SAM_BOOT_DELAY_MS + 1000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && needsDailyUncleSam()) {
        clearTimeout(samRetryTimer);
        samRetryTimer = setTimeout(maybeTriggerDailyUncleSam, 3000);
      }
    });
  }
  initHeliumPetRoam();
  const fsBtnEl = document.getElementById("btn-fullscreen");
  if (fsBtnEl) {
    fsBtnEl.addEventListener("click", () => {
      if (platform && typeof platform.toggleFullscreen === "function") {
        platform.toggleFullscreen();
      }
      syncPlatformViewport();
    });
  }
  document.getElementById("btn-lang").addEventListener("click", async () => {
    const idx = LANG_ORDER.indexOf(state.lang);
    const next = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
    applyLang(next);
    api("/api/settings", { method: "PUT", json: { ui_lang: next } }).catch(() => {});
    await refreshAll();
  });
  document.getElementById("modal-close").addEventListener("click", closeModal);
  document.getElementById("modal-backdrop").addEventListener("click", (e) => { if (e.target.id === "modal-backdrop") closeModal(); });
  document.getElementById("btn-new-semester").addEventListener("click", openNewSemesterModal);
  document.getElementById("btn-sem-create-inline").addEventListener("click", openNewSemesterModal);
  document.getElementById("btn-add-event").addEventListener("click", openAddEventModal);

  function openVacationModal() {
    const startDef = (state.weekData && state.weekData.monday) || state.weekRef || new Date().toISOString().slice(0, 10);
    const endDef = shiftIsoDate(startDef, 6);
    openModal(tr("vacationTitle"), `
      <form id="vacation-form" class="stack">
        <p class="tiny muted" style="margin:0">${esc(tr("vacationNote"))}</p>
        <div class="form-grid">
          <label>${esc(tr("vacationStartLbl"))}<input class="input" name="start_date" type="date" value="${esc(startDef)}" required /></label>
          <label>${esc(tr("vacationEndLbl"))}<input class="input" name="end_date" type="date" value="${esc(endDef)}" required /></label>
          <label>${esc(tr("vacationHoursLbl"))}<input class="input" name="hours_per_day" type="number" min="1" max="10" step="0.5" value="6" required /></label>
          <label style="display:flex;align-items:center;gap:8px;padding-top:18px;flex-direction:row">
            <input type="checkbox" name="rest_sunday" checked style="width:18px;height:18px;accent-color:var(--brass)" />
            <span>${esc(tr("vacationRestSunLbl"))}</span>
          </label>
        </div>
        <button class="btn btn-primary" type="submit">${esc(tr("vacationFillBtn"))}</button>
      </form>
    `);
    document.getElementById("vacation-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const res = await api("/api/plan/vacation", {
          method: "POST",
          json: {
            start_date: fd.get("start_date"),
            end_date: fd.get("end_date"),
            hours_per_day: Number(fd.get("hours_per_day") || 6),
            rest_sunday: Boolean(fd.get("rest_sunday")),
          },
        });
        if (res.change_group_id) state.lastChangeGroupId = res.change_group_id;
        showToast(tr("vacationDoneToast")(res.days_filled, res.created_count));
        state.weekStart = res.start_date;
        state.weekRef = res.start_date;
        closeModal();
        await refreshAll();
      } catch (err) { showToast(err.message); }
    });
  }

  const vacWkBtn = document.getElementById("btn-vacation-week");
  if (vacWkBtn) vacWkBtn.addEventListener("click", openVacationModal);
  const vacMoBtn = document.getElementById("btn-vacation-month");
  if (vacMoBtn) vacMoBtn.addEventListener("click", openVacationModal);

  async function openAutoPlanModal() {
    if (!state.subjects || !state.subjects.length) {
      try {
        const sData = await api("/api/subjects");
        state.subjects = sData.subjects || [];
      } catch {}
    }
    const subjects = state.subjects || [];
    const buildOptions = (selectedId = "") => {
      const noneOpt = `<option value="">— Без доп. фокуса —</option>`;
      const opts = subjects.map((s) =>
        `<option value="${esc(s.id)}"${String(selectedId) === String(s.id) ? " selected" : ""}>${esc(s.name)}</option>`
      ).join("");
      return noneOpt + opts;
    };
    openModal(tr("autoPlanBtn"), `
      <div class="stack">
        <div class="autoplan-rule-box">
          <b>Базовое правило (всегда):</b> автоматически ставить минимум <b>2 ч подготовки после каждого CM и TD</b> на неделе.
        </div>
        <div class="tiny muted" style="margin-top:2px">Что хочешь дополнительно подучить, если останется свободное время?</div>
        <div id="autoplan-focus-rows" class="stack"></div>
        <div class="btn-row" style="justify-content:space-between">
          <button type="button" class="btn btn-sm btn-ghost" id="btn-ap-add-row">+ Добавить предмет</button>
          <button type="button" class="btn btn-primary" id="btn-ap-run">Запустить Автоплан</button>
        </div>
      </div>
    `);
    const rowsWrap = document.getElementById("autoplan-focus-rows");
    const addFocusRow = (defaultMin = 120) => {
      const row = document.createElement("div");
      row.className = "autoplan-focus-row";
      row.innerHTML = `
        <div class="autoplan-focus-main">
          <select class="input ap-subj">${buildOptions()}</select>
          <input class="input ap-min" type="number" min="15" max="1200" step="15" value="${defaultMin}" aria-label="Minutes" />
          <button type="button" class="chip-btn ap-rm" title="Убрать" aria-label="Remove">✕</button>
        </div>
        <div class="quick-chips">
          <button type="button" class="chip-btn ap-preset" data-min="60">60 мин</button>
          <button type="button" class="chip-btn ap-preset" data-min="120">120 мин</button>
          <button type="button" class="chip-btn ap-preset" data-min="240">240 мин</button>
          <button type="button" class="chip-btn ap-preset" data-min="400">400 мин</button>
        </div>
      `;
      const minIn = row.querySelector(".ap-min");
      row.querySelectorAll(".ap-preset").forEach((b) => {
        b.addEventListener("click", () => {
          minIn.value = b.dataset.min;
        });
      });
      row.querySelector(".ap-rm").addEventListener("click", () => row.remove());
      rowsWrap.appendChild(row);
    };
    addFocusRow(120);
    document.getElementById("btn-ap-add-row").addEventListener("click", () => addFocusRow(120));
    document.getElementById("btn-ap-run").addEventListener("click", async () => {
      const extraFocus = [];
      rowsWrap.querySelectorAll(".autoplan-focus-row").forEach((row) => {
        const sel = row.querySelector(".ap-subj");
        const minIn = row.querySelector(".ap-min");
        const sidVal = sel ? sel.value : "";
        const mins = Math.max(0, Math.round(Number(minIn ? minIn.value : 0) || 0));
        if (sidVal && mins >= 15) {
          const opt = sel.options[sel.selectedIndex];
          extraFocus.push({
            subject_id: Number(sidVal),
            subject_name: opt ? opt.textContent.trim() : "",
            minutes: Math.min(1200, mins),
          });
        }
      });
      const runBtn = document.getElementById("btn-ap-run");
      if (runBtn) runBtn.disabled = true;
      try {
        const res = await api(`/api/plan/auto-week?target_date=${state.weekRef}`, {
          method: "POST",
          json: { extra_focus: extraFocus },
        });
        closeModal();
        showAutoPlan(res);
        await refreshAll();
      } catch (err) {
        if (runBtn) runBtn.disabled = false;
        showToast(err.message);
      }
    });
  }

  document.getElementById("btn-auto-plan").addEventListener("click", openAutoPlanModal);

  document.getElementById("btn-clear-demo").addEventListener("click", async () => {
    await api("/api/demo/clear", { method: "POST" });
    showToast(tr("demoCleared"));
    await refreshAll();
  });
  function bindDayShiftArrow(btnId, edgeKind) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    const dir = edgeKind === "next-week" ? 1 : -1;
    let holdTimer = null;
    let held = false;
    let glideStarted = false;

    const endHold = () => {
      if (!held) return;
      held = false;
      clearTimeout(holdTimer);
      holdTimer = null;
      if (glideStarted) {
        glideStarted = false;
        snapConveyorToNearestDay(false);
      } else {
        triggerEdgeAction(edgeKind, { byDay: true });
      }
    };

    btn.addEventListener("pointerdown", (e) => {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      held = true;
      glideStarted = false;
      conveyor.prefetchPromise = null;
      conveyor.days = [];
      holdTimer = setTimeout(() => {
        if (!held) return;
        glideStarted = true;
        prefetchWeekConveyor();
        startWeekConveyor(dir, null, () => held);
      }, 280);
    });
    btn.addEventListener("pointerup", endHold);
    btn.addEventListener("pointercancel", () => {
      held = false;
      clearTimeout(holdTimer);
      holdTimer = null;
      if (glideStarted) {
        glideStarted = false;
        snapConveyorToNearestDay(false);
      }
    });
    btn.addEventListener("pointerleave", () => {
      if (held && glideStarted) {
        held = false;
        glideStarted = false;
        snapConveyorToNearestDay(false);
      }
    });
  }

  document.getElementById("btn-prev-week").addEventListener("click", () => triggerEdgeAction("prev-week"));
  document.getElementById("btn-next-week").addEventListener("click", () => triggerEdgeAction("next-week"));
  bindDayShiftArrow("btn-prev-day-week", "prev-week");
  bindDayShiftArrow("btn-next-day-week", "next-week");
  document.getElementById("btn-prev-month").addEventListener("click", () => triggerEdgeAction("prev-month"));
  document.getElementById("btn-next-month").addEventListener("click", () => triggerEdgeAction("next-month"));

  const confirmReschedule = async (extended = false) => {
    if (!state.todayData) return;
    const d = state.todayData.date;
    const res = await api(`/api/checkin/${d}/confirm`, {
      method: "POST",
      json: { allow_extended_sunday: extended, idempotency_key: `web_confirm_${d}_${Date.now()}` },
    });
    state.lastChangeGroupId = res.change_group_id;
    showToast(res.applied ? `${tr("movedToast")}: ${res.moved_count}` : tr("noTasks"));
    await refreshAll();
  };
  document.getElementById("btn-confirm-reschedule").addEventListener("click", () => confirmReschedule(false));
  document.getElementById("btn-extend-sunday").addEventListener("click", () => confirmReschedule(true));
  document.getElementById("btn-sick-day").addEventListener("click", async () => {
    if (!state.todayData) return;
    const res = await api(`/api/checkin/${state.todayData.date}/sick-day`, { method: "POST" });
    state.lastChangeGroupId = res.change_group_id;
    showToast(res.message);
    await refreshAll();
  });
  document.getElementById("btn-min-day").addEventListener("click", async () => {
    if (!state.todayData) return;
    const res = await api(`/api/checkin/${state.todayData.date}/minimum-day`);
    showToast(res.message);
  });
  document.getElementById("btn-undo-last").addEventListener("click", async () => {
    if (!state.lastChangeGroupId) {
      const h = await api("/api/history?limit=10");
      const open = (h.history || []).find((x) => !x.undone);
      if (!open) return showToast(tr("noHistory"));
      state.lastChangeGroupId = open.change_group_id;
    }
    const res = await api(`/api/history/${state.lastChangeGroupId}/undo`, { method: "POST" });
    state.lastChangeGroupId = null;
    showToast(`${tr("undoneLbl")}: ${res.description}`);
    await refreshAll();
  });

  document.querySelectorAll("#task-filters .chip-btn").forEach((b) => {
    b.addEventListener("click", () => {
      state.taskFilter = b.dataset.filter;
      document.querySelectorAll("#task-filters .chip-btn").forEach((x) => x.classList.toggle("active", x === b));
      loadTasksAndMaterials();
    });
  });

  const gradeExamSel = document.getElementById("grade-exam-select");
  const gradeExamCust = document.getElementById("grade-exam-custom");
  if (gradeExamSel && gradeExamCust) {
    gradeExamSel.addEventListener("change", () => {
      const show = gradeExamSel.value === "__custom__";
      gradeExamCust.classList.toggle("hidden", !show);
      if (show) gradeExamCust.focus();
    });
  }

  const gradeForm = document.getElementById("grade-add-form");
  if (gradeForm) {
    gradeForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(gradeForm);
      const subName = String(fd.get("subject_name") || "").trim();
      const scoreVal = Number(fd.get("score"));
      const exType = String(fd.get("exam_type") || "Partiel");
      const exTitle = exType === "__custom__" ? String(fd.get("exam_custom") || "").trim() : exType;
      try {
        const res = await api("/api/grades", {
          method: "POST",
          json: {
            subject_name: subName,
            score: scoreVal,
            max_score: 20,
            exam_title: exTitle,
            weight: Number(fd.get("weight") || 1),
            graded_at: String(fd.get("graded_at") || "") || null,
          },
        });
        showToast(tr("gradeSaved"));
        document.getElementById("grade-score-input").value = "";
        if (gradeExamCust) gradeExamCust.value = "";
        document.getElementById("grade-score-input").focus();
        renderProgress(res.progress);
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  document.getElementById("btn-open-task-modal").addEventListener("click", () => {
    openModal(tr("addTaskBtn"), `
      <form id="task-form" class="stack">
        <label>Title<input class="input" name="title" required placeholder="TD3 Électronique" /></label>
        <div class="form-grid">
          <label>${tr("minLabel")}<input class="input" name="estimated_min" type="number" value="45" min="5" /></label>
          <label>Category
            <select class="input" name="category">
              <option value="self_study">Self-study</option><option value="review">Review</option>
              <option value="homework">Homework / CR</option><option value="extra_course">Extra</option>
            </select>
          </label>
        </div>
        <label>Done criterion<input class="input" name="done_criterion" placeholder="Sans aide" /></label>
        <button class="btn btn-primary" type="submit">${tr("addTaskBtn")}</button>
      </form>
    `);
    document.getElementById("task-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await api("/api/tasks", {
        method: "POST",
        json: { title: fd.get("title"), estimated_min: Number(fd.get("estimated_min")), category: fd.get("category"), done_criterion: fd.get("done_criterion") },
      });
      closeModal();
      await refreshAll();
    });
  });

  document.getElementById("btn-open-material-modal").addEventListener("click", async () => {
    let folders = state.materialFolders || [];
    if (!folders.length) {
      try {
        const res = await api("/api/materials/folders");
        folders = res.folders || [];
        state.materialFolders = folders;
      } catch {}
    }
    const subjFolders = folders.filter((f) => f.subject_id != null);
    if (!subjFolders.length) {
      showToast(tr("matNoSubjects"));
      return;
    }
    const optsHtml = subjFolders.map((f) => `<option value="${esc(f.subject_id)}">${esc(getFolderDisplayName(f))}</option>`).join("");
    openModal(tr("matAddPdfBtn"), `
      <form id="mat-upload-form" class="stack">
        <label>${esc(tr("matSelectSubject"))}
          <select class="input" name="subject_id" required>${optsHtml}</select>
        </label>
        <label>${esc(tr("matSelectFile"))}
          <input class="input" name="file" type="file" accept="application/pdf,.pdf" required />
        </label>
        <label>${esc(tr("matOptionalTitle"))}
          <input class="input" name="title" placeholder="TD 3 — Quadripôles" />
        </label>
        <button class="btn btn-primary" type="submit">${esc(tr("matAddPdfBtn"))}</button>
      </form>
    `);
    document.getElementById("mat-upload-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const f = fd.get("file");
      const sid = Number(fd.get("subject_id"));
      const customTitle = String(fd.get("title") || "").trim();
      if (!f || !sid) return;
      closeModal();
      await uploadPdfFilesToSubject(sid, [f], customTitle);
    });
  });

  document.getElementById("btn-open-exam-modal").addEventListener("click", () => {
    openModal(tr("addExamBtn"), `
      <form id="exam-form" class="stack">
        <label>Title<input class="input" name="title" required placeholder="Partiel Physique" /></label>
        <div class="form-grid">
          <label>${tr("dateLbl")}<input class="input" name="date" type="date" value="${esc(state.weekRef)}" required /></label>
          <label>${tr("startLbl")}<input class="input" name="time" type="time" value="09:00" required /></label>
          <label>Coeff<input class="input" name="weight" type="number" step="0.5" placeholder="2.0" /></label>
          <label>Buffer (days)<input class="input" name="buffer_days" type="number" value="3" /></label>
        </div>
        <button class="btn btn-primary" type="submit">${tr("addExamBtn")}</button>
      </form>
    `);
    document.getElementById("exam-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await api("/api/exams", {
        method: "POST",
        json: { title: fd.get("title"), exam_at: `${fd.get("date")}T${fd.get("time")}`, weight: fd.get("weight") ? Number(fd.get("weight")) : null, buffer_days: Number(fd.get("buffer_days")) },
      });
      closeModal();
      await loadExamsAndAi();
    });
  });

  document.getElementById("btn-ai-parse-text").addEventListener("click", async () => {
    const txt = document.getElementById("ai-text-input").value.trim();
    if (!txt) return;
    const box = document.getElementById("ai-result-box");
    const runParse = async () => {
      box.classList.remove("hidden");
      box.textContent = "...";
      try {
        const res = await api("/api/ai/parse-text", { method: "POST", json: { text: txt, source_type: "text" } });
        if (res.needs_consent && res.consent_info) {
          box.textContent = res.error || "";
          promptAiConsent(res.consent_info, runParse);
          return;
        }
        box.textContent = res.ai_used
          ? `${res.model} · ${res.thinking_level} (~$${res.usage.cost_usd.toFixed(4)})`
          : (res.error || "Offline parser used.");
        await loadExamsAndAi();
      } catch (err) { box.textContent = err.message; }
    };
    await runParse();
  });

  const aiTextInputEl = document.getElementById("ai-text-input");
  if (aiTextInputEl) {
    aiTextInputEl.addEventListener("paste", async (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const it of items) {
        if (it.type && it.type.startsWith("image/")) {
          const blob = it.getAsFile();
          if (!blob) continue;
          e.preventDefault();
          const ext = (blob.type.split("/")[1] || "png").replace(/[^a-z0-9]/gi, "");
          const fd = new FormData();
          fd.append("file", new File([blob], `paste-${Date.now()}.${ext}`, { type: blob.type }));
          fd.append("note", aiTextInputEl.value.trim());
          const box = document.getElementById("ai-result-box");
          const runPasteParse = async () => {
            box.classList.remove("hidden");
            box.textContent = "...";
            try {
              const res = await api("/api/ai/parse-file", { method: "POST", body: fd });
              if (res.needs_consent && res.consent_info) {
                box.textContent = res.error || "";
                promptAiConsent(res.consent_info, runPasteParse);
                return;
              }
              box.textContent = res.duplicate ? res.message : (res.ai_used ? `${res.model} · ${res.thinking_level}` : (res.error || res.message || "OK"));
              await loadExamsAndAi();
            } catch (err) { box.textContent = err.message; }
          };
          await runPasteParse();
          break;
        }
      }
    });
  }

  document.getElementById("ai-file-input").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const fd = new FormData();
    fd.append("file", f);
    const box = document.getElementById("ai-result-box");
    const runFileParse = async () => {
      box.classList.remove("hidden");
      box.textContent = "...";
      try {
        const res = await api("/api/ai/parse-file", { method: "POST", body: fd });
        if (res.needs_consent && res.consent_info) {
          box.textContent = res.error || "";
          promptAiConsent(res.consent_info, runFileParse);
          return;
        }
        box.textContent = res.duplicate ? res.message : (res.ai_used ? `${res.model}` : (res.error || res.message || "OK"));
        await loadExamsAndAi();
      } catch (err) { box.textContent = err.message; }
    };
    await runFileParse();
    e.target.value = "";
  });

  const settingsFormEl = document.getElementById("settings-form");
  settingsFormEl.querySelectorAll("[data-att-group]").forEach((grp) => {
    const key = grp.dataset.attGroup;
    const hidden = grp.querySelector(`input[name="${key}"]`);
    grp.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (hidden) hidden.value = btn.dataset.val;
        grp.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
      });
    });
  });
  settingsFormEl.querySelectorAll("[data-step-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const inp = settingsFormEl.elements.namedItem(btn.dataset.stepTarget);
      if (!inp) return;
      const delta = Number(btn.dataset.step || 0);
      const next = Math.max(1, Math.min(20, (Number(inp.value) || 2) + delta));
      inp.value = String(next);
      const hint = document.getElementById("absence-threshold-hint");
      if (hint) hint.textContent = tr("absThresholdHint")(next);
    });
  });
  const thrInput = settingsFormEl.elements.namedItem("absence_critical_threshold");
  if (thrInput) {
    thrInput.addEventListener("input", () => {
      const v = Math.max(1, Math.min(20, Number(thrInput.value) || 2));
      const hint = document.getElementById("absence-threshold-hint");
      if (hint) hint.textContent = tr("absThresholdHint")(v);
    });
  }
  const sunToggle = document.getElementById("toggle-sunday-prog");
  if (sunToggle) {
    sunToggle.addEventListener("change", () => {
      const sunLbl = document.getElementById("sunday-prog-status-label");
      const sunFields = document.getElementById("sunday-prog-fields");
      if (sunLbl) sunLbl.textContent = sunToggle.checked ? tr("sunStudyOn") : tr("sunStudyOff");
      if (sunFields) sunFields.classList.toggle("is-disabled", !sunToggle.checked);
    });
  }
  settingsFormEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    const numKeys = new Set([
      "commute_to_min", "commute_home_min", "post_commute_rest_min",
      "weekday_study_limit_min", "saturday_study_limit_min",
      "sunday_soft_reserve_min", "sunday_exam_max_min",
      "sunday_programming_min", "sunday_programming_load_threshold_min",
      "default_block_min", "default_break_min",
      "leave_home_lead_min", "study_start_lead_min",
      "absence_critical_threshold", "ai_daily_request_cap",
      "ai_monthly_budget_usd",
    ]);
    const fd = new FormData(e.target);
    const patch = {};
    for (const [k, v] of fd.entries()) {
      if (k === "sunday_programming_enabled") continue;
      patch[k] = numKeys.has(k) ? Number(v) : v;
    }
    patch.sunday_programming_enabled = Boolean(sunToggle ? sunToggle.checked : fd.has("sunday_programming_enabled"));
    try {
      const res = await api("/api/settings", { method: "PUT", json: patch });
      if (res && res.settings) state.settings = res.settings;
      showToast(tr("settingsSaved"));
      await refreshAll();
    } catch (err) { showToast(err.message); }
  });

  function confirmBackup(message) {
    if (platform && typeof platform.confirmDialog === "function") {
      return platform.confirmDialog(message);
    }
    return Promise.resolve(window.confirm(message));
  }

  function backupNotice(message) {
    if (platform && typeof platform.alertDialog === "function") {
      platform.alertDialog(message);
      return;
    }
    window.alert(message);
  }

  async function runBackupExport(button, password = null) {
    button.disabled = true;
    button.textContent = tr("backupBusy");
    try {
      const data = password
        ? await api("/api/backup/export", { method: "POST", json: { password } })
        : await api("/api/backup/export");
      if (data.format !== "study-planner-s4-backup" && data.format !== "study-planner-s4-backup-encrypted") {
        throw new Error(tr("backupFailed"));
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const suffix = password ? "-encrypted" : "";
      const fname = "study-planner-backup-" + new Date().toISOString().slice(0, 10) + suffix + ".json";
      if (platform && typeof platform.downloadBlob === "function") {
        platform.downloadBlob(blob, fname);
      }
      const remBanner = document.getElementById("backup-reminder-banner");
      if (remBanner) remBanner.classList.add("hidden");
      showToast(tr("backupDownload"));
    } catch (err) {
      backupNotice(err.message || tr("backupFailed"));
    } finally {
      button.disabled = false;
      button.textContent = tr("exportJsonBtn");
    }
  }

  document.getElementById("btn-export-backup").addEventListener("click", (event) => {
    const button = event.currentTarget;
    if (button.disabled) return;
    openModal(tr("backupExportModalTitle"), `
      <div class="stack" style="gap:10px">
        <p class="tiny muted" style="margin:0">${esc(tr("backupNoKeysNote"))}</p>
        <label>
          <span class="tiny">${esc(tr("backupEncryptLabel"))}</span>
          <input type="password" class="input" id="backup-export-pwd" autocomplete="new-password" placeholder="${esc(tr("backupEncryptPh"))}" />
        </label>
        <div class="btn-row" style="justify-content:flex-end;flex-wrap:wrap">
          <button type="button" class="btn btn-ghost" id="btn-backup-export-plain">${esc(tr("backupPlainBtn"))}</button>
          <button type="button" class="btn btn-primary" id="btn-backup-export-enc">${esc(tr("backupEncryptBtn"))}</button>
        </div>
      </div>
    `);
    document.getElementById("btn-backup-export-plain")?.addEventListener("click", () => {
      closeModal();
      runBackupExport(button, null);
    });
    document.getElementById("btn-backup-export-enc")?.addEventListener("click", () => {
      const pwd = document.getElementById("backup-export-pwd")?.value || "";
      if (pwd.length < 6) {
        showToast(tr("backupPasswordTooShort"));
        return;
      }
      closeModal();
      runBackupExport(button, pwd);
    });
  });

  function showBackupPreviewModal(rawJson, preview, password = null) {
    const rowsHtml = Object.entries(preview.counts || {})
      .filter(([, n]) => n > 0)
      .map(([tbl, n]) => `<div class="card-row" style="margin:2px 0"><span class="tiny">${esc(tbl)}</span><span class="badge">${n}</span></div>`)
      .join("");
    openModal(tr("backupPreviewTitle"), `
      <div class="stack" style="gap:10px">
        <div class="warn-box tiny">${esc(tr("backupPreviewSummary")(preview.version, preview.total_records))}</div>
        <div style="max-height:200px;overflow:auto">${rowsHtml}</div>
        <div class="btn-row" style="justify-content:flex-end">
          <button type="button" class="btn btn-ghost" id="btn-backup-cancel-restore">${esc(tr("cancelBtn"))}</button>
          <button type="button" class="btn btn-danger-solid" id="btn-backup-do-restore">${esc(tr("backupConfirmRestoreBtn"))}</button>
        </div>
      </div>
    `);
    document.getElementById("btn-backup-cancel-restore")?.addEventListener("click", closeModal);
    document.getElementById("btn-backup-do-restore")?.addEventListener("click", async (ev) => {
      ev.currentTarget.disabled = true;
      try {
        await api("/api/backup/restore", { method: "POST", json: { backup: rawJson, password } });
        closeModal();
        await refreshAll();
        showToast(tr("backupRestored"));
      } catch (err) {
        ev.currentTarget.disabled = false;
        showToast(err.message);
      }
    });
  }

  document.getElementById("backup-file-input").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const rawJson = JSON.parse(await f.text());
      const preview = await api("/api/backup/preview", { method: "POST", json: { backup: rawJson } });
      if (preview.requires_password) {
        openModal(tr("backupPreviewTitle"), `
          <div class="stack" style="gap:10px">
            <p class="tiny" style="margin:0">${esc(tr("backupPasswordPrompt"))}</p>
            <input type="password" class="input" id="backup-unlock-pwd" autocomplete="current-password" />
            <div class="btn-row" style="justify-content:flex-end">
              <button type="button" class="btn btn-ghost" id="btn-backup-unlock-cancel">${esc(tr("cancelBtn"))}</button>
              <button type="button" class="btn btn-primary" id="btn-backup-unlock-go">${esc(tr("backupUnlockBtn"))}</button>
            </div>
          </div>
        `);
        document.getElementById("btn-backup-unlock-cancel")?.addEventListener("click", closeModal);
        document.getElementById("btn-backup-unlock-go")?.addEventListener("click", async () => {
          const pwd = document.getElementById("backup-unlock-pwd")?.value || "";
          try {
            const decPreview = await api("/api/backup/preview", { method: "POST", json: { backup: rawJson, password: pwd } });
            showBackupPreviewModal(rawJson, decPreview, pwd);
          } catch (err) {
            showToast(err.message);
          }
        });
      } else {
        showBackupPreviewModal(rawJson, preview, null);
      }
    } catch (err) { showToast(err.message); }
    finally { e.target.value = ""; }
  });

  const exportIcsBtn = document.getElementById("btn-export-ics");
  if (exportIcsBtn) exportIcsBtn.addEventListener("click", async () => {
    try {
      const res = await api("/api/schedule/export-ics");
      const blob = new Blob([res.content], { type: res.mime_type || "text/calendar;charset=utf-8" });
      if (platform && typeof platform.downloadBlob === "function") {
        platform.downloadBlob(blob, res.filename);
      }
      showToast(tr("icsExportedToast")(res.count, res.filename));
    } catch (err) {
      showToast(err.message);
    }
  });
  const openObBtn = document.getElementById("btn-open-onboarding");
  if (openObBtn) openObBtn.addEventListener("click", () => {
    if (typeof window.__SP_OPEN_ONBOARDING__ === "function") window.__SP_OPEN_ONBOARDING__();
  });
  const mascotsChk = document.getElementById("toggle-mascots");
  const mascotsLbl = document.getElementById("mascots-status-label");
  function applyMascotsVisibility(enabled) {
    const on = Boolean(enabled);
    document.documentElement.dataset.mascots = on ? "on" : "off";
    if (mascotsChk) mascotsChk.checked = on;
    if (mascotsLbl) mascotsLbl.textContent = on ? tr("mascotsOn") : tr("mascotsOff");
    if (!on) {
      const menu = document.getElementById("pet-picker-menu");
      if (menu) menu.classList.add("hidden");
      if (typeof window.__spSyncPetRoam === "function") window.__spSyncPetRoam(false);
    }
  }
  const initialMascotsOn = (() => {
    try { return localStorage.getItem("sp_mascots_enabled") === "1"; } catch { return false; }
  })();
  applyMascotsVisibility(initialMascotsOn);
  if (mascotsChk) {
    mascotsChk.addEventListener("change", () => {
      const on = Boolean(mascotsChk.checked);
      try { localStorage.setItem("sp_mascots_enabled", on ? "1" : "0"); } catch {}
      applyMascotsVisibility(on);
    });
  }

  const exportSchedBtn = document.getElementById("btn-export-schedule");
  if (exportSchedBtn) exportSchedBtn.addEventListener("click", () => {
    openModal(tr("scheduleExportTitle"), `
      <div class="stack" style="gap:10px">
        <p class="tiny muted" style="margin:0">${esc(tr("scheduleExportHint"))}</p>
        <input type="text" class="input" id="schedule-group-input" placeholder="${esc(tr("scheduleGroupLabelPh"))}" />
        <div class="btn-row" style="justify-content:flex-end">
          <button type="button" class="btn btn-ghost" id="btn-sched-exp-cancel">${esc(tr("cancelBtn"))}</button>
          <button type="button" class="btn btn-primary" id="btn-sched-exp-go">${esc(tr("scheduleExportBtn"))}</button>
        </div>
      </div>
    `);
    document.getElementById("btn-sched-exp-cancel")?.addEventListener("click", closeModal);
    document.getElementById("btn-sched-exp-go")?.addEventListener("click", async () => {
      const grp = document.getElementById("schedule-group-input")?.value || "";
      try {
        const res = await api(`/api/schedule/export?group=${encodeURIComponent(grp)}`);
        const blob = new Blob([JSON.stringify(res.payload, null, 2)], { type: "application/json" });
        if (platform && typeof platform.downloadBlob === "function") {
          platform.downloadBlob(blob, res.filename);
        }
        closeModal();
        showToast(tr("scheduleExportedToast")(res.payload.events.length, res.filename));
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  const schedImpInput = document.getElementById("schedule-import-input");
  if (schedImpInput) schedImpInput.addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const fd = new FormData();
      fd.append("file", f, f.name);
      const preview = await api("/api/schedule/import/preview", { method: "POST", body: fd });
      const c = preview.counts || { added: 0, updated: 0, duplicates: 0, exams_added: 0 };
      const warningsHtml = (preview.warnings || []).map((w) => `<div class="warn-box tiny">${esc(w)}</div>`).join("");
      const itemsHtml = [
        ...(preview.added || []).map((ev) => `<label class="card-row" style="gap:8px;margin:4px 0"><input type="checkbox" class="sched-imp-chk" value="${esc(ev.key)}" checked /><span class="tiny" style="flex:1"><b>+ ${esc(ev.title)}</b> · ${esc(ev.start_at.slice(0, 16).replace("T", " "))}${ev.room ? ` (${esc(ev.room)})` : ""}</span></label>`),
        ...(preview.updated || []).map((u) => `<label class="card-row" style="gap:8px;margin:4px 0"><input type="checkbox" class="sched-imp-chk" value="${esc(u.key)}" checked /><span class="tiny" style="flex:1"><b>~ ${esc(u.after.title)}</b> · ${esc(u.changed_fields.join(", "))}</span></label>`),
        ...(preview.exams_added || []).map((ex) => `<label class="card-row" style="gap:8px;margin:4px 0"><input type="checkbox" class="sched-imp-chk" value="${esc(ex.key)}" checked /><span class="tiny" style="flex:1"><b>★ ${esc(ex.title)}</b> · ${esc(ex.exam_at.slice(0, 16).replace("T", " "))}</span></label>`),
      ].join("");
      const hasChanges = c.added + c.updated + c.exams_added > 0;
      openModal(tr("scheduleDiffTitle"), `
        <div class="stack" style="gap:10px">
          <div class="tiny" style="font-weight:700">${esc(tr("scheduleDiffSummary")(c.added, c.updated, c.duplicates, c.exams_added))}</div>
          ${warningsHtml}
          <p class="tiny muted" style="margin:0">${esc(tr("scheduleNotesSafeHint"))}</p>
          <div style="max-height:240px;overflow:auto">${itemsHtml || `<div class="tiny muted">${esc(tr("scheduleNothingNew"))}</div>`}</div>
          <div class="btn-row" style="justify-content:flex-end">
            <button type="button" class="btn btn-ghost" id="btn-sched-imp-cancel">${esc(tr("cancelBtn"))}</button>
            ${hasChanges ? `<button type="button" class="btn btn-primary" id="btn-sched-imp-apply">${esc(tr("scheduleApplyBtn"))}</button>` : ""}
          </div>
        </div>
      `);
      document.getElementById("btn-sched-imp-cancel")?.addEventListener("click", closeModal);
      document.getElementById("btn-sched-imp-apply")?.addEventListener("click", async (ev) => {
        ev.currentTarget.disabled = true;
        const selectedKeys = Array.from(document.querySelectorAll(".sched-imp-chk:checked")).map((el) => el.value);
        try {
          const res = await api("/api/schedule/import/apply", { method: "POST", json: { preview, selected_keys: selectedKeys } });
          closeModal();
          await refreshAll();
          showToast(tr("scheduleImportedToast")(res.added_count, res.updated_count, res.exams_added_count));
        } catch (err) {
          ev.currentTarget.disabled = false;
          showToast(err.message);
        }
      });
    } catch (err) { showToast(err.message); }
    finally { e.target.value = ""; }
  });

  const openTodayExamsBtn = document.getElementById("btn-today-open-exams");
  if (openTodayExamsBtn) openTodayExamsBtn.addEventListener("click", () => switchTab("exams"));
  const toggleTodayExamsBtn = document.getElementById("btn-today-exams-toggle");
  if (toggleTodayExamsBtn) toggleTodayExamsBtn.addEventListener("click", () => {
    todayExamsShowAll = !todayExamsShowAll;
    renderTodayExamsRows(lastTodayExamsData);
  });

  const clearHistBtn = document.getElementById("btn-clear-history");
  if (clearHistBtn) clearHistBtn.addEventListener("click", () => {
    openModal(tr("clearHistoryTitle"), `
      <div class="stack">
        <p style="font-size:13px;line-height:1.45;margin:0">${esc(tr("clearHistoryDesc"))}</p>
        <div class="btn-row" style="justify-content:flex-end;margin-top:6px">
          <button type="button" class="btn btn-ghost" id="btn-cancel-clear-hist">${esc(tr("cancelBtn"))}</button>
          <button type="button" class="btn btn-primary" id="btn-confirm-clear-hist">${esc(tr("clearHistoryConfirmBtn"))}</button>
        </div>
      </div>
    `);
    const cancelBtn = document.getElementById("btn-cancel-clear-hist");
    const confirmBtn = document.getElementById("btn-confirm-clear-hist");
    if (cancelBtn) cancelBtn.addEventListener("click", closeModal);
    if (confirmBtn) confirmBtn.addEventListener("click", async () => {
      confirmBtn.disabled = true;
      try {
        await api("/api/history/clear", { method: "POST" });
        closeModal();
        await refreshAll();
        showToast(tr("historyClearedToast"));
      } catch (err) {
        confirmBtn.disabled = false;
        showToast(err.message);
      }
    });
  });

  document.getElementById("btn-wipe-all").addEventListener("click", () => {
    const items = (I18N[state.lang] || I18N.ru).wipeModalItems || I18N.ru.wipeModalItems;
    openModal(tr("wipeModalTitle"), `
      <div class="stack">
        <div class="wipe-modal-alert">
          <strong>${esc(tr("wipeModalLead"))}</strong>
          <ul class="wipe-modal-list">${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        </div>
        <p class="tiny muted" style="margin:0">${esc(tr("wipeModalBackupHint"))}</p>
        <div class="btn-row" style="justify-content:flex-end;margin-top:6px">
          <button type="button" class="btn btn-ghost" id="btn-cancel-wipe">${esc(tr("cancelBtn"))}</button>
          <button type="button" class="btn btn-danger-solid" id="btn-confirm-wipe">${esc(tr("wipeModalConfirmBtn"))}</button>
        </div>
      </div>
    `);
    const cancelBtn = document.getElementById("btn-cancel-wipe");
    const confirmBtn = document.getElementById("btn-confirm-wipe");
    if (cancelBtn) cancelBtn.addEventListener("click", closeModal);
    if (confirmBtn) confirmBtn.addEventListener("click", async () => {
      confirmBtn.disabled = true;
      try {
        await api("/api/backup/wipe", { method: "POST" });
        closeModal();
        await refreshAll();
        showToast(tr("wipedAllToast"));
      } catch (err) {
        confirmBtn.disabled = false;
        showToast(err.message);
      }
    });
  });

  // Boot
  applyTheme(state.theme);
  applyLang(state.lang);
  syncPlatformViewport();
  syncFilterButtons();
  requestAnimationFrame(() => syncNavTabIndicator(false));
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
    document.fonts.ready.then(() => syncNavTabIndicator(false)).catch(() => {});
  }
  let resizeIndTimer = null;
  let lastResizeWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    clearTimeout(resizeIndTimer);
    resizeIndTimer = setTimeout(() => {
      syncNavTabIndicator(false);
      if (window.innerWidth !== lastResizeWidth) {
        lastResizeWidth = window.innerWidth;
        cleanupMonthSlide();
      }
    }, 90);
  });
  const urlTab = new URLSearchParams(window.location.search).get("tab");
  if (["chat","week"].includes(urlTab)) switchTab(urlTab);
  if (urlTab === "checkin") switchTab("today");
  api("/api/settings")
    .then((s) => {
      if (s && s.settings) state.settings = s.settings;
      if (s && s.settings && LANG_ORDER.includes(s.settings.ui_lang) && s.settings.ui_lang !== state.lang) {
        applyLang(s.settings.ui_lang);
      }
    })
    .catch(() => {})
    .finally(() => refreshAll().catch((err) => showToast(`${err.message}`)));
}
