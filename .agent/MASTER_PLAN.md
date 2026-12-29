# Архітектурний план міграції Study Planner S4 → Standalone PWA

> Статус документа: затверджено після аудиту `reference/` (2026-12-29).
> Репозиторій: локальна гілка `student`, директорія розробки `pwa/`, еталон `reference/` (тільки для читання). `git remote` відсутній; `push`, `merge` і публікація заборонені без окремого дозволу власника.

## 1. Архітектурні принципи
- **0 EUR / місяць:** повністю статичний сайт під Cloudflare Pages (без VPS, Docker, Python backend, PostgreSQL, Supabase, Firebase, Cloudflare Workers або Telegram API).
- **Максимальне повторне використання UI:** зберігаємо оригінальний HTML/CSS/vanilla JS (`index.html`, `styles.css`, `app.js`, 4 теми, 8 персонажів-маскотів, 15 кросовер-сцен, Drag & Drop, анімації, графіки) без переписування на React/Vue.
- **Чиста заміна меж платформи:** у `reference/webapp/app.js` лише 2 місця виклику `fetch()` та 19 властивостей `Telegram.WebApp` — вони ізолюються через `src/platform/adapter.js` та `src/localApi.js`.
- **Дані та обчислення на пристрої:** IndexedDB (`Dexie.js`) із версіонуванням, міграціями, транзакціями, перевіркою квоти та `navigator.storage.persist()`; локальні PDF через `pdfjs-dist` у Web Worker.
- **Сувора безпека BYOK:** API-ключі ніколи не вшиваються у код, не потрапляють у Git, `localStorage`, логи, URL або бекапи. За замовчуванням — `Session Only` (RAM); опційно — `Encrypted Local Storage` (Web Crypto AES-256-GCM + PBKDF2-SHA256 + випадкова сіль + унікальний IV + автоблокування).

## 2. Структура `pwa/`
```
pwa/
├── index.html                    # Без telegram-web-app.js, з manifest/icons/splash/offline/update banner
├── package.json                  # vite, dexie, pdfjs-dist, vitest, fake-indexeddb, jsdom (+ @playwright/test на Етапі 6)
├── vite.config.js                # Статична збірка у pwa/dist
├── public/
│   ├── manifest.webmanifest      # Standalone display mode, start_url, іконки + maskable
│   ├── sw.js                     # Service Worker (Етап 6: кешування, офлайн, безпечне оновлення)
│   ├── _headers                  # CSP і security headers для Cloudflare Pages (Етап 7)
│   ├── _redirects                # SPA/статичний роутинг (Етап 7)
│   ├── icons/                    # icon-192, icon-512, icon-maskable-192, icon-maskable-512, apple-touch-icon
│   └── vendor/                   # Скопійовані pet-motion.js, portraits.js, pet-flight.js, pet-stage.js
└── src/
    ├── main.js                   # Точка входу: адаптер → IndexedDB → localApi → UI → SW
    ├── styles/
    │   ├── styles.css            # Оригінальні стилі та 4 теми (dark/light/uge/medieval)
    │   └── pwa.css               # safe-area (Dynamic Island), splash, offline badge, update banner, onboarding
    ├── platform/
    │   └── adapter.js            # Заміна Telegram SDK: safe-area, theme-color, vibrate, dialogs, online/offline, Blob PDF, detectLang
    ├── db/
    │   ├── database.js           # Dexie схема v1 (16 таблиць + vault_keys + app_meta), initDatabase, міграції
    │   └── storageHealth.js      # QuotaExceededError, persist(), діагностика сховища (Етап 3/4)
    ├── domain/                   # Точні 1:1 порти Python-сервісів (Етап 3):
    │   ├── timeUtils.js
    │   ├── semesters.js
    │   ├── commute.js
    │   ├── events.js
    │   ├── progressParser.js
    │   ├── checkin.js
    │   ├── autoPlan.js
    │   ├── vacation.js
    │   ├── examPriority.js
    │   ├── grades.js
    │   ├── sundayProgramming.js
    │   ├── reminders.js
    │   ├── digest.js
    │   ├── motivation.js
    │   ├── personaVoice.js
    │   └── seedDemo.js
    ├── materials/                # Локальне сховище PDF + SHA-256 + pdfjs-dist worker (Етап 4)
    ├── importExport/             # JSON/ICS/CSV/PDF імпорт з diff і дублікатами, бекапи, ICS-експорт (Етапи 4, 6)
    ├── ai/                       # AIProvider, BYOK-сховище (RAM + Web Crypto), consent modal, офлайн-фолбеки (Етап 5)
    ├── onboarding/               # 7-кроковий onboarding для першого запуску (Етап 6)
    ├── localApi.js               # Локальний маршрутизатор замість FastAPI `/api/*`
    └── ui/
        └── app.js                # Портований frontend Study Planner S4 + повна локалізація EN
```

## 3. Схема IndexedDB (`StudyPlannerPWA`)
- **Основні 16 таблиць (1:1 з `reference/app/db.py`):** `semesters`, `settings`, `subjects`, `calendar_events`, `tasks`, `exams`, `grades`, `materials`, `material_files`, `reminders`, `change_history`, `idempotency_keys`, `documents`, `pending_proposals`, `ai_usage_log`, `checkin_sessions`.
- **Допоміжні таблиці PWA (не потрапляють у бекап):**
  - `vault_keys`: зашифровані API-ключі (`salt`, `iv`, `ciphertext`, `meta`, без пароля і без відкритого ключа).
  - `app_meta`: версія схеми, стан onboarding, дата останнього бекапу, прапорець згоди на конфіденційність AI.

## 4. План порівняльних тестів Python vs JS (Етап 3)
- Python 3.13 використовується як еталон (`reference/app/` імпортується тільки для читання).
- Скрипт генерує синтетичні фікстури (`pwa/tests/parity/fixtures.json`) і еталонні виходи Python для:
  - `time_utils` (DST березень/жовтень, зміна TZ, `week_bounds`, `is_quiet_time`).
  - `commute` (рання пара `≤ 08:45`, очні vs `self_study`, 1 пара туди + 1 назад).
  - `exam_priority` (ваги, `weak_topics`, борги, колізії `≤ 4 дн.`).
  - `grades` (нормалізація `/20`, зважене та арифметичне середнє, річне `S3+S4`).
  - `progress_parser` (`"3 из 4"`, `"3 з 4"`, `"3/4"`, `"3 sur 4"`, `"75%"`, ручний залишок).
  - `auto_plan` (неподільні блоки 120 хв після CM/TD, `extra_focus`, консолідація фрагментів).
  - `checkin` (вечірній чекін, м'який/розширений резерв неділі, `sick_day`, `minimum_day`).
  - `vacation` (6 год/день, обід 13:00–14:00, Нд відпочинок).
  - `sunday_programming` (`Python` vs `SystemVerilog`, поріг `< 4 год`).
- Vitest проганяє JS-модулі на тих самих вхідних даних і звіряє еквівалентність результатів.

## 5. Дорожня карта (7 етапів)
1. **Етап 1 (завершено після коміту):** збереження `MASTER_PROMPT.md`, оновлення `AGENTS.md`/`GEMINI.md`, аудит `reference/`, `PARITY.md`, `MASTER_PLAN.md`, встановлення Node.js LTS.
2. **Етап 2:** ініціалізація `pwa/` (Vite + Dexie + Vitest), перенос UI/CSS/маскотів/4 тем/4 мов (`ru`, `uk`, `fr`, `en`), `adapter.js`, `database.js`, `localApi.js` (каркас), іконки + `manifest.webmanifest`, unit-тести та production build.
3. **Етап 3:** повний 1:1 порт усіх доменних сервісів Python у `pwa/src/domain/`, міграції та цілісність IndexedDB, порівняльні тести Python vs JS.
4. **Етап 4:** локальні PDF (`pdfjs-dist` у Web Worker, SHA-256), імпорт/експорт розкладів (JSON/ICS/CSV/PDF, дублікати + diff + вибіркове злиття), резервне копіювання/відновлення (версії, прев'ю, шифрування паролем, без ключів), тести помилок і нестачі місця.
5. **Етап 5:** перевірка актуальних правил/CORS/ToS провайдерів (Gemini, OpenAI, DeepSeek, Custom), `AIProvider`, `Session Only` + `Encrypted Local Storage` (AES-256-GCM / PBKDF2), згода на конфіденційність, валідація/прев'ю/Undo пропозицій AI.
6. **Етап 6:** Service Worker, офлайн-запуск, безпечне оновлення без втрати даних, 7-кроковий onboarding, експорт `.ics` з `VALARM`, таблиця обмежень сповіщень по платформах, Playwright E2E тести (18 сценаріїв).
7. **Етап 7 та фінальний аудит:** фінальна статична збірка, `_headers` (CSP), `_redirects`, комплект із 15 документів українською (+ `USER_GUIDE_FR/UA/RU`), аудит безпеки й відсутності секретів у `dist/`, порівняння `reference/` vs `pwa/`, статус `READY_FOR_OWNER_TESTING`.
