# Архітектура Study Planner S4 Standalone PWA

## 1. Високорівнева схема
```text
Browser / Installed PWA (Android, iOS, Windows, macOS, Linux)
├── Service Worker (dist/sw.js)     — precache оболонки, network-only для AI API, оновлення по кліку
├── UI Shell (index.html + app.js)  — 8 вкладок, 4 теми, 4 мови, 7-кроковий onboarding, тумблер маскотів (OFF)
├── Platform Adapter (adapter.js)   — safe-area, theme-color, vibrate, offline pill, Blob download
├── Local API Router (localApi.js)  — заміна FastAPI `/api/*` у браузері (0 мережевих запитів)
├── Domain Layer (src/domain/*)     — 17 детермінованих модулів (1:1 з Python)
├── Workers (pdfExtractWorker.js)   — локальне вилучення тексту PDF через pdfjs-dist
├── Import/Export (importExport/*)  — JSON/ICS/CSV/PDF, diff, бекапи JSON v3, .ics + VALARM
├── Security (security/*)           — keyVault.js (RAM / AES-256-GCM), cryptoBackup.js, redactSecrets
├── AI BYOK Layer (src/ai/*)        — providers.js, budgetGuard.js, proposals.js, chatEngine.js
└── IndexedDB (Dexie v2)            — 16 основних таблиць + ізольовані `vault_keys` і `app_meta`
```

## 2. Повторне використання UI без фреймворків
Аудит `reference/webapp/app.js` показав лише **2 виклики `fetch()`** і **19 звернень до `Telegram.WebApp`**. Замість переписування на React/Vue оригінальні HTML/CSS/vanilla JS перенесено напряму в `pwa/`, що зменшує складність, зберігає дизайн і пришвидшує збірку (`vite build` ~3.8 с).

## 3. Схема IndexedDB (`StudyPlannerPWA`, v2)
- **Основні 16 таблиць (експортуються у резервні копії JSON):** `semesters`, `settings`, `subjects`, `calendar_events`, `tasks`, `exams`, `grades`, `materials`, `material_files`, `reminders`, `change_history`, `idempotency_keys`, `documents`, `pending_proposals`, `ai_usage_log`, `checkin_sessions`.
- **Ізольовані службові таблиці (НІКОЛИ не потрапляють у бекап):**
  - `vault_keys` — опційно зашифровані API-ключі (`AES-256-GCM`, `PBKDF2-SHA256`, випадкові сіль/IV; без пароля і без відкритого ключа).
  - `app_meta` — версія схеми, стан onboarding (`onboarding_done_v1`), згода AI (`ai_consent_v1`), дата останнього бекапу, налаштування `ai_user_enabled` та `ai_chat_history_enabled`.

### Міграції та стійкість
- `v1 → v2`: безпечний `upgrade` у Dexie оновлює застарілу палітру на `DEFAULT_PALETTE`, додає `tp`, відсутні колонки налаштувань, `auto_plan_pending`, `absence_count`, `attendance_status`.
- `src/db/storageHealth.js`: виявляє `QuotaExceededError` (`StorageQuotaError`, HTTP 507), перевіряє цілісність посилань `checkDatabaseIntegrity()`, викликає `navigator.storage.persist()`, де доступно.

## 4. Web Worker для PDF
`src/workers/pdfExtractWorker.js` запускає `pdfjs-dist` поза головним потоком, щоб не блокувати інтерфейс. Дедуплікація виконується за SHA-256 (`Web Crypto API`), збереження — chunked Base64 (32 КБ), ліміт — 15 МБ/файл.

## 5. Життєвий цикл Service Worker та оновлень
Плагін `emitPrecacheSwPlugin` у `pwa/vite.config.js` під час кожної збірки генерує `dist/sw.js` із точним хешем (`sp-pwa-<hash>`) і списком усіх файлів оболонки та workers.
1. `install`: кешує оболонку, **НЕ** викликає `skipWaiting()` автоматично.
2. `pwaUpdate.js`: при виявленні нової версії показує `#pwa-update-banner`.
3. Клік «Оновити» → очікування завершення поточних записів у IndexedDB → `postMessage({ type: "SKIP_WAITING" })` → `controllerchange` → перезавантаження.
4. `activate`: видаляє лише старі `sp-pwa-*` кеші; `IndexedDB` не зачіпається.
5. `fetch`: крос-доменні запити, зовнішні AI-хости та запити із заголовками авторизації ніколи не кешуються.
