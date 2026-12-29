# Study Planner S4 — Автономна PWA

Повністю автономна Progressive Web App версія **Study Planner S4**, створена для поширення серед студентів університету (від 20 до 7 000+ користувачів) із цільовою вартістю інфраструктури **0 EUR / місяць**.

## Ключові властивості
- **Без сервера і БД власника:** усі дані зберігаються локально на пристрої користувача у `IndexedDB` (`Dexie.js`).
- **Без реєстрації та Telegram:** жодних email, телефонів, акаунтів або Telegram ID.
- **Повна офлайн-робота:** після першого відкриття Service Worker (`sw.js`) кешує оболонку, іконки, стилі та Web Worker для PDF.
- **Точний паритет алгоритмів:** усі 17 детермінованих модулів логіки з `reference/app/*` перенесено 1:1 у JavaScript і перевірено порівняльними тестами Python vs JS.
- **4 теми та 4 мови:** `Empire` (темна), `Alliance` (світла), `University` (UGE), `Dark Medieval`; мови `ru`, `uk`, `fr`, `en` (з автовизначенням за пристроєм).
- **Анімовані маскоти (опційно):** **вимкнені за замовчуванням** для стриманого академічного інтерфейсу; вмикаються тумблером у «Налаштуваннях» (`#toggle-mascots`).
- **Локальні PDF та обмін розкладом:** вилучення тексту PDF у Web Worker (`pdfjs-dist`), SHA-256 дедуплікація, експорт/імпорт розкладу групи (`JSON` / `ICS` / `CSV` / `PDF`) із пошуком дублікатів, diff-переглядом та Undo.
- **Надійні резервні копії:** версіонований JSON v3 із прев'ю, нагадуванням, виключенням API-ключів та опційним шифруванням паролем (AES-256-GCM + PBKDF2-SHA256 310k).
- **Опційний BYOK AI:** підключення власного API-ключа (Google Gemini, Anthropic Claude, OpenAI, DeepSeek з чесним попередженням про CORS, або Custom OpenAI-compatible). За замовчуванням ключ зберігається лише в RAM (`Session Only`), опційно — шифрується паролем у `vault_keys`.
- **Експорт `.ics` з `VALARM`:** односторонній експорт пар, іспитів, навчальних блоків і дедлайнів у Android / Apple / Google Calendar.

## Команди локального запуску та тестування
Передумови: Node.js LTS (перевірено на `v26.15.1`). На Windows у PowerShell використовуйте `npm.cmd` / `npx.cmd`.

```powershell
cd pwa
npm.cmd install
npm.cmd run dev          # Локальна розробка з HMR
npm.cmd run build        # Production-збірка у pwa/dist/ (+ версіонований sw.js)
npm.cmd run preview      # Локальний передпросмотр збірки (http://127.0.0.1:4173)
npm.cmd test             # Unit- і порівняльні тести Vitest (Python vs JS)
npm.cmd run test:e2e     # E2E-тести Playwright (18 сценаріїв: Desktop + Mobile emulation)
```

## Повна документація (15 документів)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — архітектура, схема IndexedDB, Service Worker і Web Worker
- [docs/MIGRATION_PLAN.md](docs/MIGRATION_PLAN.md) — план міграції та 8-колонкова таблиця функцій
- [docs/FEATURE_PARITY.md](docs/FEATURE_PARITY.md) — паритет функцій із `reference/` та результати порівняльних тестів
- [docs/SECURITY.md](docs/SECURITY.md) — модель загроз, BYOK-ключі, AES-256-GCM, CSP та обмеження браузера
- [docs/PRIVACY.md](docs/PRIVACY.md) — конфіденційність, мінімальний контекст AI, явна згода
- [docs/BACKUP_RESTORE.md](docs/BACKUP_RESTORE.md) — експорт, відновлення, шифровані бекапи та перенесення між пристроями
- [docs/AI_CONFIGURATION.md](docs/AI_CONFIGURATION.md) — підключення BYOK-провайдерів, CORS, ліміти та офлайн-режим
- [docs/DEPLOYMENT_CLOUDFLARE.md](docs/DEPLOYMENT_CLOUDFLARE.md) — безкоштовне розміщення на Cloudflare Pages (`pages.dev`)
- [docs/UPDATE_GUIDE.md](docs/UPDATE_GUIDE.md) — безпечне оновлення версій без втрати даних
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md) — звіт тестування (автотести, емуляція vs фізичний iPhone)
- [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) — технічні обмеження та таблиця сповіщень по платформах
- [docs/USER_GUIDE_UA.md](docs/USER_GUIDE_UA.md) — інструкція студента (українська)
- [docs/USER_GUIDE_FR.md](docs/USER_GUIDE_FR.md) — guide étudiant (français)
- [docs/USER_GUIDE_RU.md](docs/USER_GUIDE_RU.md) — руководство студента (русский)

> Оригінальна Telegram-версія в `reference/` залишається недоторканою (тільки для читання). Публікація без дозволу власника не виконується.
