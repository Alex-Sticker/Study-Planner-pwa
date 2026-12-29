/**
 * 7-step first-run onboarding wizard (Master Prompt §15).
 *   1. Language (ru / uk / fr / en — auto-detected from device)
 *   2. Theme (dark Empire / light Alliance / uge University / medieval Dark Medieval)
 *   3. Daily routine (wake, sleep, commute, study limit, groups)
 *   4. Import schedule or start empty / load demo week
 *   5. Optional BYOK AI connection (skippable)
 *   6. Install-to-home-screen guide (iOS / Android / Desktop + beforeinstallprompt)
 *   7. Local storage & backup notice
 *
 * ZERO email, phone, account, or Telegram ID required.
 */
import { canTriggerInstallPrompt, triggerInstallPrompt } from "../platform/pwaUpdate.js";
import { nowIso } from "../domain/timeUtils.js";

export const ONBOARDING_META_KEY = "onboarding_done_v1";

const OB_COPY = {
  ru: {
    stepOf: (i, n) => `Шаг ${i} из ${n}`,
    skip: "Пропустить",
    skipAll: "Пропустить всё",
    back: "Назад",
    next: "Далее",
    finish: "Понятно, начать",
    s1Title: "Выберите язык",
    s1Desc: "Язык интерфейса определился автоматически по устройству — его можно изменить в любой момент.",
    s2Title: "Выберите тему оформления",
    s2Desc: "Все 4 оригинальные темы Study Planner сохранены.",
    tDark: "Empire (тёмная)",
    tLight: "Alliance (светлая)",
    tUge: "University (UGE)",
    tMedieval: "Dark Medieval",
    s3Title: "Настройте режим дня",
    s3Desc: "Эти параметры нужны для расчёта времени выхода, дороги и дневной нагрузки (работает офлайн).",
    wake: "Обычный подъём",
    sleep: "Обычный отбой",
    commuteTo: "Дорога в универ (мин)",
    commuteHome: "Дорога домой (мин)",
    limit: "Лимит учёбы в будни (мин)",
    groups: "Мои группы (необязательно)",
    s4Title: "Импорт расписания",
    s4Desc: "Импортируйте файл группы (JSON / ICS / CSV / PDF), загрузите демо-неделю или начните с пустого календаря.",
    impBtn: "Импортировать файл",
    demoBtn: "Загрузить демо-неделю",
    emptyBtn: "Начать с пустого календаря",
    demoLoaded: "Демо-неделя загружена!",
    s5Title: "AI-ассистент (опционально)",
    s5Desc: "Приложение полностью работает без ИИ и без интернета. По желанию можно подключить личный API-ключ (BYOK).",
    openAiBtn: "Настроить личный API-ключ",
    s6Title: "Установка на главный экран",
    s6Desc: "Установите Study Planner как автономное приложение — без App Store, Google Play и Telegram.",
    installBtn: "Установить сейчас",
    iosTip: "На iPhone / iPad (Safari): нажмите «Поделиться» → «На экран «Домой»».",
    androidTip: "На Android (Chrome): меню (⋮) → «Установить приложение» / «Добавить на главный экран».",
    desktopTip: "На ПК (Chrome / Edge): нажмите иконку установки в адресной строке браузера.",
    s7Title: "Локальное хранение и резервные копии",
    s7Desc: "Все данные хранятся только на вашем устройстве в IndexedDB. Регистрация, email, телефон и Telegram не нужны.",
    s7Warn: "Очистка данных сайта, удаление PWA или потеря телефона удалят локальные данные без резервной копии. Периодически экспортируйте JSON в «Настройках».",
  },
  uk: {
    stepOf: (i, n) => `Крок ${i} з ${n}`,
    skip: "Пропустити",
    skipAll: "Пропустити все",
    back: "Назад",
    next: "Далі",
    finish: "Зрозуміло, почати",
    s1Title: "Оберіть мову",
    s1Desc: "Мова інтерфейсу визначена автоматично за пристроєм — її можна змінити будь-коли.",
    s2Title: "Оберіть тему оформлення",
    s2Desc: "Усі 4 оригінальні теми Study Planner збережено.",
    tDark: "Empire (темна)",
    tLight: "Alliance (світла)",
    tUge: "University (UGE)",
    tMedieval: "Dark Medieval",
    s3Title: "Налаштуйте режим дня",
    s3Desc: "Ці параметри потрібні для розрахунку часу виходу, дороги та денного навантаження (працює офлайн).",
    wake: "Звичайний підйом",
    sleep: "Звичайний відбій",
    commuteTo: "Дорога до універу (хв)",
    commuteHome: "Дорога додому (хв)",
    limit: "Ліміт навчання в будні (хв)",
    groups: "Мої групи (необов'язково)",
    s4Title: "Імпорт розкладу",
    s4Desc: "Імпортуйте файл групи (JSON / ICS / CSV / PDF), завантажте демо-тиждень або почніть із порожнього календаря.",
    impBtn: "Імпортувати файл",
    demoBtn: "Завантажити демо-тиждень",
    emptyBtn: "Почати з порожнього календаря",
    demoLoaded: "Демо-тиждень завантажено!",
    s5Title: "AI-асистент (опціонально)",
    s5Desc: "Застосунок повністю працює без ШІ та без інтернету. За бажанням можна підключити власний API-ключ (BYOK).",
    openAiBtn: "Налаштувати особистий API-ключ",
    s6Title: "Встановлення на головний екран",
    s6Desc: "Встановіть Study Planner як автономний застосунок — без App Store, Google Play і Telegram.",
    installBtn: "Встановити зараз",
    iosTip: "На iPhone / iPad (Safari): натисніть «Поділитися» → «На початковий екран».",
    androidTip: "На Android (Chrome): меню (⋮) → «Встановити застосунок» / «Додати на головний екран».",
    desktopTip: "На ПК (Chrome / Edge): натисніть піктограму встановлення в адресному рядку.",
    s7Title: "Локальне зберігання та резервні копії",
    s7Desc: "Усі дані зберігаються лише на вашому пристрої в IndexedDB. Реєстрація, email, телефон і Telegram не потрібні.",
    s7Warn: "Очищення даних сайту, видалення PWA або втрата телефону видалять локальні дані без резервної копії. Періодично експортуйте JSON у «Налаштуваннях».",
  },
  fr: {
    stepOf: (i, n) => `Étape ${i} sur ${n}`,
    skip: "Passer",
    skipAll: "Tout passer",
    back: "Retour",
    next: "Suivant",
    finish: "Compris, commencer",
    s1Title: "Choisissez la langue",
    s1Desc: "La langue a été détectée selon votre appareil et reste modifiable à tout moment.",
    s2Title: "Choisissez le thème",
    s2Desc: "Les 4 thèmes originaux de Study Planner sont conservés.",
    tDark: "Empire (sombre)",
    tLight: "Alliance (clair)",
    tUge: "University (UGE)",
    tMedieval: "Dark Medieval",
    s3Title: "Configurez votre rythme",
    s3Desc: "Utilisé pour calculer l'heure de départ, le trajet et la charge quotidienne (100 % hors ligne).",
    wake: "Réveil habituel",
    sleep: "Coucher habituel",
    commuteTo: "Trajet aller (min)",
    commuteHome: "Trajet retour (min)",
    limit: "Limite d'étude semaine (min)",
    groups: "Mes groupes (optionnel)",
    s4Title: "Importer l'emploi du temps",
    s4Desc: "Importez le fichier de votre groupe (JSON / ICS / CSV / PDF), chargez la semaine démo ou partez de zéro.",
    impBtn: "Importer un fichier",
    demoBtn: "Charger la démo",
    emptyBtn: "Calendrier vide",
    demoLoaded: "Semaine démo chargée !",
    s5Title: "Assistant IA (optionnel)",
    s5Desc: "L'application fonctionne entièrement sans IA ni internet. Vous pouvez connecter votre propre clé API (BYOK).",
    openAiBtn: "Configurer ma clé API",
    s6Title: "Installer sur l'écran d'accueil",
    s6Desc: "Installez Study Planner comme app autonome — sans App Store, Google Play ni Telegram.",
    installBtn: "Installer maintenant",
    iosTip: "Sur iPhone / iPad (Safari) : appuyez sur « Partager » → « Sur l'écran d'accueil ».",
    androidTip: "Sur Android (Chrome) : menu (⋮) → « Installer l'application ».",
    desktopTip: "Sur ordinateur (Chrome / Edge) : cliquez sur l'icône d'installation dans la barre d'adresse.",
    s7Title: "Stockage local et sauvegardes",
    s7Desc: "Toutes vos données restent sur votre appareil dans IndexedDB. Aucun compte, email, téléphone ni Telegram requis.",
    s7Warn: "Effacer les données du site, supprimer la PWA ou perdre l'appareil efface vos données sans sauvegarde. Exportez régulièrement un JSON dans Réglages.",
  },
  en: {
    stepOf: (i, n) => `Step ${i} of ${n}`,
    skip: "Skip",
    skipAll: "Skip all",
    back: "Back",
    next: "Next",
    finish: "Got it, start",
    s1Title: "Choose language",
    s1Desc: "Detected from your device language — you can change it anytime.",
    s2Title: "Choose theme",
    s2Desc: "All 4 original Study Planner themes are preserved.",
    tDark: "Empire (dark)",
    tLight: "Alliance (light)",
    tUge: "University (UGE)",
    tMedieval: "Dark Medieval",
    s3Title: "Set your daily routine",
    s3Desc: "Used locally to compute departure time, commute buffers, and daily study load (works offline).",
    wake: "Regular wake time",
    sleep: "Regular bedtime",
    commuteTo: "Commute to campus (min)",
    commuteHome: "Commute home (min)",
    limit: "Weekday study limit (min)",
    groups: "My groups (optional)",
    s4Title: "Import schedule",
    s4Desc: "Import a shared group file (JSON / ICS / CSV / PDF), load a demo week, or start with an empty calendar.",
    impBtn: "Import file",
    demoBtn: "Load demo week",
    emptyBtn: "Start empty",
    demoLoaded: "Demo week loaded!",
    s5Title: "AI assistant (optional)",
    s5Desc: "Everything works fully offline without AI. Connect your own API key (BYOK) anytime if you wish.",
    openAiBtn: "Configure personal API key",
    s6Title: "Install to home screen",
    s6Desc: "Install Study Planner as a standalone app — no App Store, Google Play, or Telegram required.",
    installBtn: "Install now",
    iosTip: "On iPhone / iPad (Safari): tap Share → Add to Home Screen.",
    androidTip: "On Android (Chrome): open menu (⋮) → Install app / Add to Home Screen.",
    desktopTip: "On Desktop (Chrome / Edge): click the install icon in the address bar.",
    s7Title: "Local storage & backups",
    s7Desc: "All data stays strictly on your device in IndexedDB. Zero email, phone number, account, or Telegram ID required.",
    s7Warn: "Clearing site data, uninstalling the PWA, or losing your device removes local data unless you keep a backup. Export JSON regularly from Settings.",
  },
};

function getCopy(lang) {
  return OB_COPY[lang] || OB_COPY.en;
}

export async function isOnboardingDone(db) {
  try {
    const row = await db.app_meta.get(ONBOARDING_META_KEY);
    return Boolean(row && row.value === true);
  } catch {
    return false;
  }
}

export async function markOnboardingDone(db) {
  try {
    await db.app_meta.put({ key: ONBOARDING_META_KEY, value: true, updated_at: nowIso() });
  } catch {
    // Non-fatal
  }
}

export function showOnboardingWizard({
  localApi,
  initialLang = "en",
  initialTheme = "dark",
  onLangChange = null,
  onThemeChange = null,
  onComplete = null,
} = {}) {
  const existing = document.getElementById("sp-onboarding-backdrop");
  if (existing) existing.remove();

  let step = 1;
  const totalSteps = 7;
  let lang = OB_COPY[initialLang] ? initialLang : "en";
  let theme = initialTheme || "dark";
  let routine = {
    normal_wake_time: "08:00",
    normal_sleep_start: "00:00",
    commute_to_min: 40,
    commute_home_min: 30,
    weekday_study_limit_min: 240,
    student_groups: "",
  };
  let statusMsg = "";

  const backdrop = document.createElement("div");
  backdrop.id = "sp-onboarding-backdrop";
  backdrop.className = "ob-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-labelledby", "ob-step-title");

  async function closeAndFinish() {
    await markOnboardingDone(localApi.db);
    backdrop.remove();
    if (typeof onComplete === "function") await onComplete();
  }

  function render() {
    const c = getCopy(lang);
    let bodyHtml = "";
    if (step === 1) {
      const langs = [
        ["en", "English"],
        ["fr", "Français"],
        ["uk", "Українська"],
        ["ru", "Русский"],
      ];
      bodyHtml = `
        <div class="ob-choice-grid">
          ${langs
            .map(
              ([code, label]) =>
                `<button type="button" class="ob-choice${lang === code ? " is-active" : ""}" data-ob-lang="${code}">${label}</button>`
            )
            .join("")}
        </div>
      `;
    } else if (step === 2) {
      const themes = [
        ["dark", c.tDark],
        ["light", c.tLight],
        ["uge", c.tUge],
        ["medieval", c.tMedieval],
      ];
      bodyHtml = `
        <div class="ob-choice-grid">
          ${themes
            .map(
              ([id, label]) =>
                `<button type="button" class="ob-choice${theme === id ? " is-active" : ""}" data-ob-theme="${id}">${label}</button>`
            )
            .join("")}
        </div>
      `;
    } else if (step === 3) {
      bodyHtml = `
        <div class="form-grid">
          <label><span>${c.wake}</span><input class="input" type="time" id="ob-wake" value="${routine.normal_wake_time}" /></label>
          <label><span>${c.sleep}</span><input class="input" type="time" id="ob-sleep" value="${routine.normal_sleep_start}" /></label>
          <label><span>${c.commuteTo}</span><input class="input" type="number" min="0" id="ob-cto" value="${routine.commute_to_min}" /></label>
          <label><span>${c.commuteHome}</span><input class="input" type="number" min="0" id="ob-chome" value="${routine.commute_home_min}" /></label>
          <label><span>${c.limit}</span><input class="input" type="number" min="0" step="15" id="ob-limit" value="${routine.weekday_study_limit_min}" /></label>
          <label><span>${c.groups}</span><input class="input" type="text" id="ob-groups" value="${routine.student_groups}" placeholder="TD3, TP B" /></label>
        </div>
      `;
    } else if (step === 4) {
      bodyHtml = `
        <div class="ob-action-stack">
          <button type="button" class="btn btn-primary" id="ob-import-btn">${c.impBtn}</button>
          <button type="button" class="btn btn-ghost" id="ob-demo-btn">${c.demoBtn}</button>
          <button type="button" class="btn btn-ghost" id="ob-empty-btn">${c.emptyBtn}</button>
          ${statusMsg ? `<small class="ob-status">${statusMsg}</small>` : ""}
        </div>
      `;
    } else if (step === 5) {
      bodyHtml = `
        <div class="ob-action-stack">
          <button type="button" class="btn btn-primary" id="ob-open-ai">${c.openAiBtn}</button>
        </div>
      `;
    } else if (step === 6) {
      const hasNative = canTriggerInstallPrompt();
      bodyHtml = `
        <div class="ob-action-stack">
          ${hasNative ? `<button type="button" class="btn btn-primary" id="ob-install-btn">${c.installBtn}</button>` : ""}
          <div class="ob-tip-card">${c.iosTip}</div>
          <div class="ob-tip-card">${c.androidTip}</div>
          <div class="ob-tip-card">${c.desktopTip}</div>
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="ai-security-warn" style="margin:6px 0 12px">${c.s7Warn}</div>
      `;
    }

    const titles = [c.s1Title, c.s2Title, c.s3Title, c.s4Title, c.s5Title, c.s6Title, c.s7Title];
    const descs = [c.s1Desc, c.s2Desc, c.s3Desc, c.s4Desc, c.s5Desc, c.s6Desc, c.s7Desc];
    const isOptional = step >= 3 && step <= 6;

    backdrop.innerHTML = `
      <div class="ob-card glass">
        <div class="ob-head">
          <span class="badge">${c.stepOf(step, totalSteps)}</span>
          <button type="button" class="chip-btn" id="ob-skip-all">${c.skipAll}</button>
        </div>
        <div class="ob-dots">${Array.from({ length: totalSteps }, (_, i) => `<span class="ob-dot${i + 1 === step ? " is-active" : i + 1 < step ? " is-done" : ""}"></span>`).join("")}</div>
        <h2 id="ob-step-title" class="ob-title">${titles[step - 1]}</h2>
        <p class="tiny muted ob-desc">${descs[step - 1]}</p>
        <div class="ob-body">${bodyHtml}</div>
        <div class="ob-foot">
          <button type="button" class="btn btn-ghost" id="ob-back"${step === 1 ? " disabled" : ""}>${c.back}</button>
          <div class="btn-row" style="gap:8px">
            ${isOptional ? `<button type="button" class="btn btn-ghost" id="ob-skip-step">${c.skip}</button>` : ""}
            <button type="button" class="btn btn-primary" id="ob-next">${step === totalSteps ? c.finish : c.next}</button>
          </div>
        </div>
      </div>
    `;

    backdrop.querySelectorAll("[data-ob-lang]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        lang = btn.dataset.obLang;
        try {
          localStorage.setItem("sp_lang", lang);
        } catch {}
        await localApi.request("/api/settings", { method: "PUT", json: { ui_lang: lang } }).catch(() => {});
        if (typeof onLangChange === "function") onLangChange(lang);
        render();
      });
    });

    backdrop.querySelectorAll("[data-ob-theme]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        theme = btn.dataset.obTheme;
        try {
          localStorage.setItem("sp_theme", theme);
        } catch {}
        document.documentElement.dataset.theme = theme;
        await localApi.request("/api/settings", { method: "PUT", json: { theme } }).catch(() => {});
        if (typeof onThemeChange === "function") onThemeChange(theme);
        render();
      });
    });

    backdrop.querySelector("#ob-import-btn")?.addEventListener("click", () => {
      const inp = document.getElementById("schedule-import-input");
      if (inp) inp.click();
    });
    backdrop.querySelector("#ob-demo-btn")?.addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      await localApi.request("/api/demo/seed", { method: "POST", json: {} }).catch(() => {});
      statusMsg = c.demoLoaded;
      render();
    });
    backdrop.querySelector("#ob-empty-btn")?.addEventListener("click", () => {
      step = 5;
      render();
    });
    backdrop.querySelector("#ob-open-ai")?.addEventListener("click", () => {
      const aiDlg = document.getElementById("ai-dialog");
      if (aiDlg && typeof aiDlg.showModal === "function") aiDlg.showModal();
      const profBtn = document.querySelector("[data-profile]");
      if (profBtn && !aiDlg?.open) profBtn.click();
    });
    backdrop.querySelector("#ob-install-btn")?.addEventListener("click", async () => {
      await triggerInstallPrompt();
      render();
    });

    backdrop.querySelector("#ob-skip-all")?.addEventListener("click", closeAndFinish);
    backdrop.querySelector("#ob-back")?.addEventListener("click", () => {
      if (step > 1) {
        step -= 1;
        render();
      }
    });
    backdrop.querySelector("#ob-skip-step")?.addEventListener("click", () => {
      if (step < totalSteps) {
        step += 1;
        render();
      }
    });
    backdrop.querySelector("#ob-next")?.addEventListener("click", async () => {
      if (step === 3) {
        routine = {
          normal_wake_time: backdrop.querySelector("#ob-wake")?.value || "08:00",
          normal_sleep_start: backdrop.querySelector("#ob-sleep")?.value || "00:00",
          commute_to_min: Math.max(0, Number(backdrop.querySelector("#ob-cto")?.value ?? 40)),
          commute_home_min: Math.max(0, Number(backdrop.querySelector("#ob-chome")?.value ?? 30)),
          weekday_study_limit_min: Math.max(0, Number(backdrop.querySelector("#ob-limit")?.value ?? 240)),
          student_groups: String(backdrop.querySelector("#ob-groups")?.value || "").trim(),
        };
        await localApi.request("/api/settings", { method: "PUT", json: routine }).catch(() => {});
      }
      if (step < totalSteps) {
        step += 1;
        statusMsg = "";
        render();
      } else {
        await closeAndFinish();
      }
    });
  }

  document.body.appendChild(backdrop);
  render();
}
