# Фактичний прогрес — Study Planner S4 Standalone PWA

> Гілка: `student` (локальна) · Еталон: `reference/` (тільки читання) · Розробка: `pwa/`
> Останнє оновлення: 2026-12-29 (AntiGravity)

- [x] **Етап 1: Аудит, правила та середовище**
  - [x] Прочитано реальний код `reference/app/`, `reference/app/services/`, `reference/webapp/`, `reference/tests/`
  - [x] Збережено `.agent/MASTER_PROMPT.md`
  - [x] Додано посилання на мастер-промпт у `AGENTS.md` та `GEMINI.md`
  - [x] Складено 8-колонкову таблицю міграції у `.agent/PARITY.md`
  - [x] Підготовлено архітектурний план у `.agent/MASTER_PLAN.md`
  - [x] Завершити встановлення Node.js LTS (`winget`) і перевірити версії (`v26.15.1`, через `npm.cmd`)
  - [x] Локальний Git-коміт Етапу 1
- [x] **Етап 2: Каркас `pwa/`, UI, 4 теми, 4 мови (`ru`/`uk`/`fr`/`en`), платформений адаптер**
  - [x] Ініціалізовано `pwa/` (Vite 6.4.6 + Dexie 4 + Vitest 2 + pdfjs-dist + fake-indexeddb + jsdom)
  - [x] Скопійовано 4 маскот-скрипти у `pwa/public/vendor/` без змін у `reference/`
  - [x] Згенеровано PNG-іконки (`192`, `512`, `maskable-192`, `maskable-512`, `apple-touch-icon`) + `manifest.webmanifest`
  - [x] Реалізовано `src/platform/adapter.js` (safe-area, theme-color, vibrate, offline pill, `detectInitialLang`, Blob download)
  - [x] Реалізовано базовий `src/db/database.js` (16 таблиць + `vault_keys` + `app_meta`) і `src/localApi.js`
  - [x] Портовано `index.html`, `styles.css`, `pwa.css`, `src/ui/app.js` (0 Telegram-посилань, 0 raw `fetch()`)
  - [x] Додано повний словник `src/ui/i18nEn.js` (413/413 ключів збігаються з `ru`/`uk`/`fr`) + англійські фрази маскотів
  - [x] Пройдено `npm.cmd test` (5/5) та `npm.cmd run build` (чиста збірка `pwa/dist`)
- [x] **Етап 3: Повна база IndexedDB, міграції та 1:1 порт усіх алгоритмів Python + порівняльні тести**
  - [x] Реалізовано `src/domain/timeUtils.js` (`Europe/Paris` + будь-який IANA TZ, EU DST, `roundHalfToEven`, ін'єкція годинника)
  - [x] Додано Dexie v2 міграцію в `src/db/database.js` (rainbow palette → `DEFAULT_PALETTE`, `tp`, відсутні колонки, валідація `updateSettings`, `idempotency_keys`) і `src/db/storageHealth.js` (`StorageQuotaError`, `runSafeWrite`, `checkDatabaseIntegrity`)
  - [x] Перенесено 1:1 усі 16 детермінованих модулів у `src/domain/`: `semesters`, `personaVoice`, `motivation`, `commute`, `progressParser`, `examPriority`, `grades`, `subjectMatcher`, `sundayProgramming`, `digest`, `reminders`, `events`, `checkin`, `autoPlan`, `vacation`, `seedDemo`
  - [x] Перепідключено `src/localApi.js` до `src/domain/*`, у `src/main.js` додано `checkDatabaseIntegrity` та `consolidateFragmentedAutoPlanBlocks` при запуску
  - [x] Згенеровано еталонні фікстури `pwa/tests/parity/python-reference-fixtures.json` через `pwa/scripts/generate_parity_fixtures.py` (з `reference/app/*` тільки читання + `httpx` stub)
  - [x] Пройдено `npm.cmd test`: 22/22 passed (`stage2-ui-parity` 5, `stage3-db-migrations-dst` 7, `python-vs-js` 10), `npm.cmd run build` (exit 0, 0 витоків `telegram`)
- [x] **Етап 4: Локальні PDF (Web Worker), імпорт розкладів з дублікатами/diff, бекапи (JSON + опційне шифрування)**
  - [x] Реалізовано `src/workers/pdfExtractWorker.js` (`pdfjs-dist`), `src/domain/pdfExtractor.js` (Web Crypto SHA-256, chunked Base64, `readBlobBytes`, fallback на `pdfjs-dist/legacy/build/pdf.mjs` та мінімальний PDF-парсер), `src/domain/materialsVault.js` (евристичне іменування, дедуплікація SHA-256, ліміт 15 МБ, `Blob` перегляд, `ingestPdfDocument`)
  - [x] Реалізовано `src/importExport/scheduleShare.js` (чистий експорт групи без особистих даних, імпорт JSON/ICS/CSV/PDF, пошук дублікатів, diff-перегляд, вибіркове злиття зі збереженням нотаток/задач та Undo)
  - [x] Реалізовано `src/security/cryptoBackup.js` (AES-256-GCM + PBKDF2-SHA256 310k + випадкові сіль/IV) та `src/importExport/backup.js` (JSON v3, очищення секретних ключів, виключення `vault_keys`, прев'ю, нагадування про бекап)
  - [x] Підключено endpoints у `src/localApi.js` і додано UI в Settings (`index.html`, `src/ui/app.js`, `src/ui/i18nEn.js` із точним паритетом ключів `ru`/`uk`/`fr`/`en`)
  - [x] Пройдено `npm.cmd test`: 27/27 passed (`stage4-pdf-import-backup` 5/5) та `npm.cmd run build` (exit 0, worker-бандл згенеровано)
- [x] **Етап 5: BYOK AI (перевірка CORS/ToS, `AIProvider`, Session Only + AES-256-GCM, згода, Undo)**
  - [x] Реалізовано `src/security/keyVault.js` (режим `session` у RAM за замовчуванням + опційний `encrypted` AES-256-GCM / PBKDF2-SHA256 310k + випадкові сіль/IV + автоблокування при бездіяльності + скидання + `redactSecrets`)
  - [x] Реалізовано `src/ai/providers.js` (єдиний `AIProvider`: Google Gemini лише через `x-goog-api-key` без URL-ключа, Anthropic з `anthropic-dangerous-direct-browser-access`, OpenAI із застереженням, DeepSeek чесно позначено `cors_restricted`, Custom OpenAI-compatible з SSRF-перевіркою, `cache: "no-store"`)
  - [x] Реалізовано `src/ai/budgetGuard.js` (ціни 1:1 із `ai_guard.py`, ліміти USD/запити, офлайн-статус, згода `ai_consent_v1`)
  - [x] Реалізовано `src/ai/proposals.js` (розгортання ISO-тижнів, офлайн-парсер, валідація дій і дат, `findConflicts`, прапори масових/деструктивних змін, атомарний 1-click Undo)
  - [x] Реалізовано `src/ai/chatEngine.js` (мінімальний контекст без `vault_keys`/PDF, opt-in вибір матеріалів, 8 персон, `settings_patch` whitelist, `parseScheduleInput`, `transcribeAudioInput`)
  - [x] Підключено endpoints у `src/localApi.js` і розширено UI (`#ai-dialog`, Settings, модалка згоди, Undo, конфлікти, opt-in історія чату, паритет `ru`/`uk`/`fr`/`en`)
  - [x] Пройдено `npm.cmd test`: **34/34 passed** (`5 passed (5)`), `npm.cmd run build` (exit 0, `6.45s`), скан `pwa/dist/` (0 секретів, 0 `.map`, 0 Telegram SDK)
- [ ] **Етап 6: PWA (Service Worker, офлайн, оновлення), 7-кроковий onboarding, експорт `.ics`, Playwright E2E** *(наступний крок)*
- [ ] **Етап 7: Cloudflare Pages конфіг, 15 документів, безпека, фінальний аудит (`READY_FOR_OWNER_TESTING`)**
