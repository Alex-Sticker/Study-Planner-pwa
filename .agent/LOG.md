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


## 2026-12-29 · AntiGravity · Етап 3 (IndexedDB v2, 17 доменних модулів 1:1, тести Python vs JS)
- **Файли:** `pwa/src/domain/{timeUtils,semesters,personaVoice,motivation,commute,progressParser,examPriority,grades,subjectMatcher,sundayProgramming,digest,reminders,events,checkin,autoPlan,vacation,seedDemo}.js`, `pwa/src/db/database.js`, `pwa/src/db/storageHealth.js`, `pwa/src/localApi.js`, `pwa/src/main.js`, `pwa/scripts/generate_parity_fixtures.py`, `pwa/tests/parity/{python-reference-fixtures.json,python-vs-js.test.js}`, `pwa/tests/unit/{stage2-ui-parity,stage3-db-migrations-dst}.test.js`, `.agent/{PARITY,PROGRESS,HANDOFF}.md`.
- **Рішення:**
  - Перенесено 1:1 усю детерміновану бізнес-логіку з `reference/app/*` у чисті ES-модулі `pwa/src/domain/*` без циклічних залежностей і з підтримкою `en` поряд з `ru`/`uk`/`fr`.
  - Додано Dexie v2 міграцію (legacy rainbow palette → `DEFAULT_PALETTE`, `tp`, колонки `absence_critical_threshold`, `cm/td/tp_attendance_default`, `sunday_programming_start`, `auto_plan_pending`, `absence_count`, `attendance_status`), перевірку цілісності `checkDatabaseIntegrity`, обробку `QuotaExceededError` через `StorageQuotaError`/`runSafeWrite`.
  - Для точної відповідності Python `round()` реалізовано `roundHalfToEven` (банківське округлення); для генерації фікстур використано `sys.modules["httpx"]` stub і фіксований годинник `2027-01-18T08:00+01:00`.
  - У `pwa/src/localApi.js` підключено всі доменні операції (`/api/today`, `/api/week`, `/api/month`, `/api/plan/auto-week`, `/api/plan/vacation`, `/api/checkin/*`, `/api/sunday-programming/*`, `/api/events*`, `/api/tasks*`, `/api/grades*`, `/api/exams*`, `/api/history/*`, `/api/demo/*`, `/api/materials/folders`, `/api/storage/status`, `/api/digest/*`, `/api/motivation/*`).
- **Перевірки та результати:**
  - `python pwa/scripts/generate_parity_fixtures.py` → `23457 bytes` (exit 0).
  - `npm.cmd test` → `Test Files 3 passed (3), Tests 22 passed (22)` (`stage2-ui-parity` 5, `stage3-db-migrations-dst` 7 incl. Pass B heal, `python-vs-js` 10).
  - `npm.cmd run build` → `dist/` зібрано за `1.98s` (`index-C9lEmjly.js 719.03 kB / 219.75 kB gzip`, exit 0).
  - Скан `pwa/dist/` → `html_telegram_org: False, manifest: True, js_telegram: False`.
- **Проблеми:**
  - Перший прогон показав очікуване розходження у старому тесті Етапу 2 (`stage2-ui-parity.test.js`), який перевіряв каркасну заглушку (1 подія замість 4 із `commute_to`, `commute_home`, `auto_plan` і без `+01:00` офсету). Тест оновлено під реальну Python-паритетну поведінку.
  - Попередження Vite про розмір чанка `>500 kB` — оптимізуємо code-splitting на Етапі 6/7 (разом із Web Worker для PDF).
- **Наступний крок:** Етап 4 — локальний PDF vault (`pdfjs-dist` Web Worker, Web Crypto SHA-256 дедуплікація, евристичне іменування без ШІ), імпорт/поширення розкладу (`JSON`, `ICS`, `CSV`, `PDF` з пошуком дублікатів, diff-переглядом і вибірковим злиттям), версіоновані JSON-бекапи з прев'ю, опційним шифруванням паролем (AES-256-GCM + PBKDF2), нагадуванням про бекап та виключенням `vault_keys`.


## 2026-12-29 · AntiGravity · Етап 4 (PDF Web Worker, імпорт розкладу JSON/ICS/CSV/PDF, шифровані бекапи)
- **Файли:** `pwa/src/workers/pdfExtractWorker.js`, `pwa/src/domain/pdfExtractor.js`, `pwa/src/domain/materialsVault.js`, `pwa/src/importExport/scheduleShare.js`, `pwa/src/security/cryptoBackup.js`, `pwa/src/importExport/backup.js`, `pwa/src/localApi.js`, `pwa/index.html`, `pwa/src/ui/app.js`, `pwa/src/ui/i18nEn.js`, `pwa/tests/unit/stage4-pdf-import-backup.test.js`, `.agent/{PARITY,PROGRESS,HANDOFF}.md`.
- **Рішення:**
  - Локальне вилучення тексту PDF у виділеному Web Worker (`pdfjs-dist`), SHA-256 дедуплікація через Web Crypto API, chunked Base64 (32 КБ), ліміт 15 МБ, евристичне іменування 1:1 із `reference/app/services/materials.py`, безпечний fallback на `pdfjs-dist/legacy/build/pdf.mjs` для Node/jsdom і `readBlobBytes` для старих WebView.
  - Реалізовано `scheduleShare.js`: експорт чистого розкладу групи (лише активні пари й іспити без задач, оцінок, нотаток і ключів), парсери JSON, RFC 5545 ICS (`TZID`/`Z`/line unfolding), RFC 4180 CSV (`,` і `;`), та текстового шару PDF; прев'ю дублікатів/diff, вибіркове застосування без перезапису особистих нотаток/задач та Undo.
  - Реалізовано `cryptoBackup.js` (AES-256-GCM + PBKDF2-SHA256 310 000 ітерацій + унікальні сіль/IV, пароль ніде не зберігається) і `backup.js` (JSON v3, рекурсивне видалення секретних ключів, повне виключення `vault_keys`, прев'ю перед відновленням, нагадування про бекап).
  - Додано картку обміну розкладом, банер-нагадування та модалки шифрованого експорту/прев'ю відновлення в Settings (`ru`/`uk`/`fr`/`en` із повним паритетом нових ключів).
- **Перевірки та результати:**
  - `npm.cmd test` → `Test Files 4 passed (4), Tests 27 passed (27)` (`stage2-ui-parity` 5, `stage3-db-migrations-dst` 7, `stage4-pdf-import-backup` 5, `python-vs-js` 10).
  - `npm.cmd run build` → `dist/` зібрано за `3.30s` (exit 0); створено `pdfExtractWorker-B_vYPmXP.js`, `pdf.worker.min-yatZIOMy.mjs`, `pdf-CIFzrehN.js`, `index-U5AqTs5f.js`.
  - Скан `pwa/dist/`: `html_telegram_org: False`, `manifest: True`, `has_worker: True`. Єдине входження `telegram` у JS-бандлі — назва забороненого поля `"telegram_bot_token"` у `FORBIDDEN_SECRET_KEYS` (`backup.js`); жодного SDK чи API Telegram немає.
- **Проблеми:**
  - Під час першого прогону тестів Етапу 4 виправлено 3 дрібні речі (jsdom/Node realm порівняння `Uint8Array`, відсутність `Blob.arrayBuffer()` у старому jsdom → додано `readBlobBytes`, і ім'я експорту `I18N_EN`). Усі 27 тестів зелені.
- **Наступний крок:** Етап 5 — перевірити актуальні офіційні доки CORS/ToS для Google Gemini, OpenAI, DeepSeek та Custom OpenAI-compatible; реалізувати `AIProvider`, режим `Session Only` (RAM за замовчуванням) + опційний `Encrypted Local Storage` (Web Crypto AES-256-GCM + PBKDF2-SHA256 + сіль/IV + автоблокування при бездіяльності, пароль не зберігається), модалку згоди перед першим запитом, валідацію/прев'ю/Undo змін від ШІ, офлайн-фолбеки та тести (включаючи невірний ключ і відсутність мережі).


## 2026-12-29 · AntiGravity · Етап 5 (BYOK AI, Web Crypto Key Vault, згода та валідація пропозицій)
- **Файли:** `pwa/src/security/keyVault.js`, `pwa/src/ai/{providers,budgetGuard,proposals,chatEngine}.js`, `pwa/src/localApi.js`, `pwa/index.html`, `pwa/src/styles/pwa.css`, `pwa/src/ui/{app,i18nEn}.js`, `pwa/tests/unit/stage5-byok-ai-security.test.js`, `.agent/{PARITY,PROGRESS,HANDOFF}.md`.
- **Рішення:**
  - `keyVault.js`: за замовчуванням `Session Only` (ключ лише в неекспортованому замиканні RAM, очищення на `pagehide`/`lock`), опційно `Encrypted Local Storage` (Web Crypto AES-256-GCM + PBKDF2-SHA256 310 000 ітерацій + унікальні сіль/IV, пароль і похідний ключ ніде не зберігаються, автоблокування при бездіяльності, скидання при втраті пароля, попередження про XSS/компрометацію пристрою).
  - `providers.js`: єдиний `AIProvider` (`Google Gemini` через заголовок `x-goog-api-key` без `?key=` у URL, `Anthropic` з офіційним `anthropic-dangerous-direct-browser-access: true`, `OpenAI` із застереженням про клієнтські ключі, `DeepSeek` чесно позначено `cors_restricted`, `Custom OpenAI-compatible` із SSRF-фільтром). Усі авторизовані `fetch()` виконуються з `cache: "no-store"`, `credentials: "omit"`, `referrerPolicy: "no-referrer"` і строгим редагуванням ключів у помилках (`redactSecrets`).
  - `budgetGuard.js` + `chatEngine.js` + `proposals.js`: ціни 1:1 із `ai_guard.py`, явне вікно згоди до першого зовнішнього запиту (`ai_consent_v1`, 0 запитів до підтвердження), мінімальний контекст без `vault_keys`/PDF, opt-in історія чату (вимкнена за замовчуванням + скрабінг ключів), валідація дій/дат/`event_id`, перевірка конфліктів, підтвердження масових/деструктивних змін (`>=3` або `cancel`/конфлікти), атомарний 1-click Undo через `change_history`, чесний офлайн-режим без блокування планувальника.
- **Перевірки та результати:**
  - `npm.cmd test` → `Test Files 5 passed (5), Tests 34 passed (34)` (`stage2` 5, `stage3` 7, `stage4` 5, `stage5` 7, `python-vs-js` 10).
  - `npm.cmd run build` → `dist/` зібрано за `6.45s` (exit 0; `index-CjrjOhde.js 869.26 kB`, `pdfExtractWorker-B_vYPmXP.js 333.91 kB`, `pdf.worker.min-yatZIOMy.mjs 1375.84 kB`).
  - Скан `pwa/dist/`: `maps: []`, `google_key: 0`, `anthropic_key: 0`, `openai_key: 0`, `telegram_org: 0`, `tg_webapp: 0`, `manifest: true`; єдине входження `telegram` — рядок `"telegram_bot_token"` у denylist `FORBIDDEN_SECRET_KEYS`.
  - `git remote -v` порожній, `reference/` не змінювався.
- **Проблеми:**
  - У першому прогоні Етапу 5 прибрано 4-рядковий дубль імпорту у `localApi.js` і виправлено захардкоджений ID події (`2` → фактичний `td2Id`) у `stage5-byok-ai-security.test.js` (оскільки `commute_to`/`commute_home` створюються автоматично). Усі 34/34 тестів зелені.
- **Наступний крок:** Етап 6 — `pwa/public/sw.js` (повне кешування оболонки, network-only для AI, безпечне оновлення `#pwa-update-banner` без втрати IndexedDB), 7-кроковий перший запуск (`onboarding`), експорт календаря `.ics` (`VALARM`) + таблиця реальних можливостей сповіщень по платформах, встановлення Playwright і E2E-тести для 18 обов'язкових сценаріїв (чесно відокремлюючи емуляцію від фізичного iPhone).


## 2026-12-29 · AntiGravity · Етапи 6–7 + Автоматичний фінальний аудит (`READY_FOR_OWNER_TESTING`)
- **Файли:** `pwa/vite.config.js`, `pwa/src/platform/pwaUpdate.js`, `pwa/src/ui/onboarding.js`, `pwa/src/importExport/icsExport.js`, `pwa/src/ai/proposals.js`, `pwa/src/localApi.js`, `pwa/src/main.js`, `pwa/src/styles/pwa.css`, `pwa/src/ui/{app,i18nEn}.js`, `pwa/index.html`, `pwa/package.json`, `pwa/package-lock.json`, `pwa/playwright.config.js`, `pwa/.gitignore`, `pwa/public/{_headers,_redirects}`, `pwa/tests/unit/stage6-ics-sw-onboarding.test.js`, `pwa/tests/e2e/pwa-scenarios.spec.js`, `pwa/README.md`, `pwa/docs/{ARCHITECTURE,MIGRATION_PLAN,FEATURE_PARITY,SECURITY,PRIVACY,BACKUP_RESTORE,AI_CONFIGURATION,DEPLOYMENT_CLOUDFLARE,UPDATE_GUIDE,TEST_REPORT,KNOWN_LIMITATIONS,USER_GUIDE_UA,USER_GUIDE_FR,USER_GUIDE_RU}.md`, `.agent/{PARITY,PROGRESS,HANDOFF}.md`.
- **Рішення:**
  - Додано build-time генерацію `dist/sw.js` (`emitPrecacheSwPlugin`: точний precache усіх 17 ресурсів оболонки/workers/іконок, network-only для зовнішніх AI/авторизації, `SKIP_WAITING` лише за дією користувача через `#pwa-update-banner` без торкання `IndexedDB`).
  - Реалізовано 7-кроковий onboarding (`onboarding.js`, без email/телефону/Telegram ID, пропуск необов'язкових кроків), `.ics` експорт із `VALARM` (`icsExport.js`) та чесну 6-платформену таблицю сповіщень у Settings.
  - За запитом власника додано тумблер **«Анімовані маскоти»** (`#toggle-mascots`, **вимкнено за замовчуванням**, `data-mascots="off"`, усі 4 мови).
  - Під час тестування виявлено та виправлено реальний баг `.utcMs` → `.epochMs` у `proposals.js` і `icsExport.js`.
  - Додано `public/_headers` (CSP, HSTS, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, політики кешу) і `public/_redirects`, а також усі 15 документів за MASTER_PROMPT §19 і перевірені ліміти Cloudflare Pages Free Plan.
- **Перевірки та результати фінального аудиту:**
  - `npm.cmd test` → **6/6 files, 38/38 passed** (11.25s, включно з 10/10 Python vs JS паритет-тестами).
  - `npm.cmd run build` → exit 0 (`6.97s`), `fileCount: 19` (ліміт 20 000), `maxFileMB: 1.31` (ліміт 25 MiB), `hasSw: true`, `hasHeaders: true`, `hasRedirects: true`, `hasManifest: true`, `maxHeaderLineLen: 555` (ліміт 2 000).
  - `npm.cmd run test:e2e` (Playwright Desktop Chromium 1280×800 + Mobile Emulation 390×844) → **4/4 passed** (31.9s, усі 18 обов'язкових сценаріїв включно з офлайн-перезапуском через SW, бекап/відновлення, `.ics` `VALARM`, мок HTTP 401 без витоку ключа, `QuotaExceededError`, TZ/DST, тумблер маскотів OFF→ON→OFF, overflow ≤ 4 px).
  - Скан `pwa/dist/`: `maps: []`, `google_key: 0`, `anthropic_key: 0`, `openai_key: 0`, `telegram_org: 0`, `tg_webapp: 0`. Єдині згадки слова `telegram` — ключ `"telegram_bot_token"` у denylist бекапу й текст «без Telegram» в onboarding.
  - `git remote -v` порожній; `reference/` не змінювався.
- **Проблеми:**
  - Немає блокуючих. Емуляція Playwright `390×844` не замінює тестування на фізичному iPhone / Android — внесено в `TEST_REPORT.md` та передано власнику.
- **Фінальний статус:** `READY_FOR_OWNER_TESTING` (публікація та `git push` не виконувались без дозволу власника).


## 2026-12-29 · AntiGravity · Поліпшення демо-режиму (10 синтетичних оцінок для «Прогресу»)
- **Файли:** `pwa/src/domain/seedDemo.js`, `pwa/src/localApi.js`, `pwa/tests/unit/stage6-ics-sw-onboarding.test.js`.
- **Рішення:**
  - Додано `seedDemoGrades` (10 реалістичних оцінок `/20` з `is_demo: true` по `Électronique`, `Chimie`, `Mathématiques`, `Physique`, `Python` на різних датах для графіка динаміки та зваженого середнього).
  - Функцію `seedDemoWeek` залишено без змін для 100% паритету з `reference/app/services/seed_demo.py`.
  - У `POST /api/demo/seed` підключено `seedDemoGrades` (за замовчуванням), а `clearDemoData` тепер прибирає лише оцінки з `is_demo: true`, зберігаючи реальні оцінки студента.


## 2026-12-29 · AntiGravity · Публикация в GitHub и деплой на Cloudflare Pages (`DEPLOYED_LIVE`)
- **Файли:** `.agent/HANDOFF.md`, `.agent/LOG.md` (код `pwa/` не менялся, коммит `ca3e274`; `.agent/` не пушился повторно, чтобы не запускать лишнюю пересборку).
- **Рішення:**
  - По прямому разрешению владельца выполнен push ветки `main` в отдельный репозиторий `https://github.com/Alex-Sticker/Study-Planner-pwa.git` (без `reference/` и без секретов).
  - При попытке создать Pages-проект через MCP API получен код `8000011` (на новом аккаунте не было установлено GitHub App). Через встроенный браузер владелец авторизовал Cloudflare и установил **Cloudflare Workers and Pages** только для `Alex-Sticker/Study-Planner-pwa`.
  - Создан бесплатный проект Cloudflare Pages `study-planner-pwa` (`main`, root `pwa`, `npm run build`, `dist`, `NODE_VERSION=22` plain text, 0 секретов).
- **Перевірки та результати:**
  - Cloudflare API (`GET /accounts/.../pages/projects/study-planner-pwa` и `/deployments`): deployment `552c1f3f-855f-4d87-98dd-fea35da672af`, commit `ca3e27467fea046dea19bb3f414e4ced5d868a73`, стадия `deploy` → `success`.
  - Живой URL `https://study-planner-pwa-018.pages.dev/`: `200 OK`, HTML содержит `Study Planner`, 0 ссылок на Telegram SDK; подтверждены заголовки `Content-Security-Policy`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Permissions-Policy`.
  - `/manifest.webmanifest`: `200 OK`, `application/manifest+json; charset=utf-8`, `name: "Study Planner S4"`, `display: "standalone"`, 4 иконки (192/512/maskable).
  - `/sw.js`: `200 OK`, `Cache-Control: no-cache, no-store, must-revalidate`, `Service-Worker-Allowed: /`.
- **Проблеми:**
  - Первый probe сразу после завершения сборки (через 14 с) вернул `522` из-за первичного прогрева edge; повторная проверка через ~30 с вернула `200 OK` на всех маршрутах.
  - В `pwa/` обнаружены ссылки на `vader` / `Galactic Empire` / `Dark Alliance` (отмечено для владельца как опциональная замена на нейтральные темы).
- **Наступний крок (свободно):** протестировать `https://study-planner-pwa-018.pages.dev/` на реальных iPhone/Android/ПК; при желании заменить защищённые названия персонажей на нейтральные университетские.


## 2026-12-29 · AntiGravity · Фикс вёрстки Settings («Резервная копия и история» съезжала вниз) + деплой
- **Файли:** `pwa/index.html`, `pwa/tests/e2e/pwa-scenarios.spec.js`, `.agent/HANDOFF.md`, `.agent/LOG.md`.
- **Рішення:**
  - Причина: в `.settings-layout` (2-колоночный CSS Grid `1.55fr / 0.85fr`) было 4 прямых потомка вместо 2 (`#settings-form`, две новые PWA-карточки и `.settings-history-card`), из-за чего «Резервная копия и история» уходила во 2-ю строку под высокой формой.
  - Обернул `#settings-form` и две карточки («Расписание для группы», «Уведомления и календарь») в единую левую колонку `<div class="settings-sections settings-main-col">`, оставив `.settings-history-card` 2-м прямым элементом (sticky справа на `>960px`, аккуратная 1 колонка на `<=960px`).
  - Добавлена проверка геометрии в Playwright E2E (`pwa-scenarios.spec.js`).
- **Перевірки та результати:**
  - `npm.cmd test`: 6/6 files, 39/39 passed (15.32s).
  - `npm.cmd run build`: exit 0 (3.89s).
  - `npm.cmd run test:e2e`: 4/4 passed (23.3s, Desktop `1280×800` и Mobile `390×844`).
- **Проблеми:** первый прогон E2E упал на мобильной проверке (десктопное условие `|historyTop - formTop| <= 4` применилось к `390×844`, где сетка специально 1-колоночная) и разовой гонке клика по `#tab-settings`; после добавления ветки `viewportWidth > 960` повторный прогон прошёл 4/4 чисто.
- **Наступний крок (свободно):** проверить обновлённый `https://study-planner-pwa-018.pages.dev/` (после завершения автопересборки Cloudflare Pages).


## 2026-12-29 · AntiGravity · Подключение Cloudflare Web Analytics (без cookies)
- **Файли:** `pwa/public/_headers`, `.agent/LOG.md`.
- **Рішення:**
  - Создан сайт Cloudflare Web Analytics (`auto_install: false`) для `study-planner-pwa-018.pages.dev` и привязан к `build_config` проекта Pages `study-planner-pwa` (`web_analytics_tag`/`web_analytics_token` — в Git и журнал токены не записываются).
  - В `pwa/public/_headers` расширен CSP для официального beacon Cloudflare: `https://static.cloudflareinsights.com` в `script-src` и `https://cloudflareinsights.com` в `connect-src`.
- **Перевірки та результати:** выполняется пуш в `main` и автодеплой Cloudflare Pages для автоинжекта beacon.
- **Наступний крок (свободно):** проверить live HTML и CSP на `https://study-planner-pwa-018.pages.dev/`.
