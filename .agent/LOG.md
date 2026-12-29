# Журнал Codex и AntiGravity
Подготовлен общий план. Основа Telegram S4 — снимок 4aefbe39100b2391e7a91166197dad444b8b0bd4. Работа по очереди.


## 2026-12-29 · AntiGravity · Етап 1 (повний аудит, правила, Node.js LTS)
- **Файли:** `.agent/MASTER_PROMPT.md`, `AGENTS.md`, `GEMINI.md`, `.agent/PARITY.md`, `.agent/MASTER_PLAN.md`, `.agent/PROGRESS.md`, `.agent/HANDOFF.md`.
- **Рішення:**
  - Повний аудит реального коду `reference/`: `app/api.py` (77 маршрутів, 1502 рядки), `app/db.py` (16 таблиць + `chat_profiles`/`chat_jobs`), 21 сервіс у `app/services/`, `webapp/app.js` (11 458 рядків, лише **2 точки виклику `fetch()`** і **19 властивостей `Telegram.WebApp`**), `index.html` (1926 рядків), `styles.css` (5012 рядків, 4 теми), 4 маскот-скрипти.
  - Повторне використання оригінального vanilla HTML/CSS/JS у `pwa/` (Vite + Dexie + Vitest + pdfjs-dist) без переписування на React/Vue.
  - Збережено локальну гілку `student` і папку `pwa/`, `reference/` не змінювався, `git remote -v` порожній, `push` не виконувався.
- **Перевірки та результати:**
  - `winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements` → успішно (`Node.js v26.15.1`).
  - `git remote -v` → порожній (GitHub не підключено).
  - Примітка: PowerShell ExecutionPolicy блокує `npm.ps1`, тому використовуємо `npm.cmd` / `npx.cmd`.
- **Проблеми:** немає блокуючих.
- **Наступний крок:** Етап 2 — `npm.cmd install` у `pwa/`, порт `index.html`, `styles.css`, `app.js` (без Telegram SDK + повна локалізація `en`), `localApi.js`, unit-тести й production build.


## 2026-12-29 · AntiGravity · Етап 2 (каркас `pwa/`, UI, 4 теми, 4 мови, адаптер)
- **Файли:** `pwa/package.json`, `pwa/vite.config.js`, `pwa/index.html`, `pwa/public/manifest.webmanifest`, `pwa/public/icons/*.png`, `pwa/public/vendor/*.js`, `pwa/src/main.js`, `pwa/src/platform/adapter.js`, `pwa/src/db/database.js`, `pwa/src/localApi.js`, `pwa/src/styles/styles.css`, `pwa/src/styles/pwa.css`, `pwa/src/ui/app.js`, `pwa/src/ui/i18nEn.js`, `pwa/tests/unit/stage2-ui-parity.test.js`, `.agent/PARITY.md`, `.agent/PROGRESS.md`, `.agent/HANDOFF.md`.
- **Рішення:**
  - Усунуто всі залежності від `Telegram.WebApp` / `telegram-web-app.js` та всі 2 виклики `fetch()` у `src/ui/app.js`, замінено на `src/platform/adapter.js` і `src/localApi.js` (IndexedDB через Dexie).
  - Збережено всі 4 теми (`dark`, `light`, `uge`, `medieval`), 8 маскотів і 15 кросовер-сцен, додано `pwa.css` із `env(safe-area-inset-*)`, splash screen, offline-індикатором і банером оновлення.
  - Додано повний словник `src/ui/i18nEn.js` (`LANG_ORDER = ["ru", "uk", "fr", "en"]`), автовизначення мови пристрою та англійські фрази маскотів.
  - Ізольована таблиця `vault_keys` виключена з `/api/backup/export`.
- **Перевірки та результати:**
  - `npm.cmd test` → `5 passed (5)` (2.32s).
  - `npm.cmd run build` → `dist/` зібрано за 796ms (exit 0).
  - Повна перевірка `I18N` у Node: `ru=413`, `uk=413`, `fr=413`, `en=413`, `missing in EN: []`.
  - Перевірка `pwa/dist/`: `telegram.org: false`, `manifest.webmanifest: true`, `telegram` у JS-бандлі: `false`.
  - `git remote -v` порожній, `reference/` не змінено.
- **Проблеми:**
  - Немає блокуючих. `npm.cmd install` дав попередження про `install-scripts` для `esbuild`, але `vite build` і `vitest run` відпрацювали без помилок.
  - Частина доменних методів у `src/localApi.js` (`auto-week`, `vacation`, `checkin`, `sunday-programming`, `seed_demo`, `undo`) — базовий каркас для Етапу 2; точний 1:1 перенос алгоритмів із порівняльними тестами Python vs JS заплановано на Етап 3.
- **Наступний крок:** Етап 3 — створити модулі `pwa/src/domain/*` (`timeUtils`, `semesters`, `commute`, `events`, `progressParser`, `checkin`, `autoPlan`, `vacation`, `examPriority`, `grades`, `sundayProgramming`, `reminders`, `digest`, `motivation`, `personaVoice`, `seedDemo`), підключити їх у `src/localApi.js`, додати `src/db/storageHealth.js`, згенерувати еталонні фікстури з Python 3.13 (`reference/app/` тільки читання) і пройти порівняльні тести Vitest.
