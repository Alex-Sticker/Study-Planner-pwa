# План міграції Study Planner S4 → Standalone PWA

> Еталон: `reference/` (тільки читання, без змін). Розробка: `pwa/` на локальній гілці `student`.

## Таблиця міграції (8 колонок)

| 1. Функція | 2. Реалізація в `reference/` | 3. Залежності | 4. Автономна робота | 5. Реалізація в `pwa/` | 6. Складність | 7. Обмеження | 8. Статус |
|---|---|---|---|---|---|---|---|
| Каркас UI (8 вкладок) | `webapp/index.html`, `styles.css`, `app.js` | `telegram-web-app.js`, 2 `fetch()` | Так (100%) | Vanilla HTML/CSS/JS + `adapter.js` + `localApi.js` | Середня | Немає | Готово |
| 4 теми оформлення | `styles.css`, `THEME_PACKS` | `tg.setHeaderColor` | Так (100%) | `meta[name="theme-color"]` + `prefers-color-scheme` | Низька | Немає | Готово |
| 8 маскотів і 15 сцен | `pet-*.js`, `portraits.js` | DOM/SVG/CSS | Так (100%) | `public/vendor/*.js` + тумблер **вимкнено за замовчуванням** (`#toggle-mascots`) | Низька | Немає | Готово |
| Локалізація `ru`/`uk`/`fr` + `en` | `I18N` у `app.js` + Python тексти | `localStorage` | Так (100%) | Повні 4 словники (`i18nEn.js`) + автовизначення мови | Середня | Telegram-повідомлення замінені на UI | Готово |
| База даних | `app/db.py` (SQLite/PG, 16 таблиць) | `sqlite3`/`psycopg` | Так (100%) | Dexie v2 + `storageHealth.js` + `vault_keys` + `app_meta` | Висока | Квота браузера / eviction | Готово |
| Часові пояси та DST | `app/time_utils.py` | `zoneinfo` | Так (100%) | `src/domain/timeUtils.js` (`Intl.DateTimeFormat`, `epochMs`, `roundHalfToEven`) | Середня | Немає | Готово |
| Семестри | `services/semesters.py` | DB | Так (100%) | `src/domain/semesters.js` | Низька | Немає | Готово |
| Дорога і режим дня | `services/commute.py` | DB, `time_utils` | Так (100%) | `src/domain/commute.js` | Низька | Немає | Готово |
| Події, конфлікти, Undo | `services/events.py` | DB, `commute`, `reminders` | Так (100%) | `src/domain/events.js` | Висока | Немає | Готово |
| Задачі, чекін, `sick_day`, `minimum_day` | `services/checkin.py`, `progress_parser.py` | DB, `idempotency_keys` | Так (100%) | `src/domain/checkin.js` + `progressParser.js` | Висока | Без бота чекін у додатку | Готово |
| Автопланувальник тижня | `services/auto_plan.py` | DB, `checkin` | Так (100%) | `src/domain/autoPlan.js` (Pass A & B heal) | Висока | Немає | Готово |
| Канікули | `services/vacation.py` | `exam_priority`, `checkin` | Так (100%) | `src/domain/vacation.js` | Середня | Немає | Готово |
| Пріоритети іспитів | `services/exam_priority.py` | DB | Так (100%) | `src/domain/examPriority.js` | Низька | Немає | Готово |
| Оцінки та середнє `/20` | `services/grades.py` | DB | Так (100%) | `src/domain/grades.js` | Середня | Немає | Готово |
| Недільне програмування | `services/sunday_programming.py` | DB | Так (100%) | `src/domain/sundayProgramming.js` | Середня | Немає | Готово |
| Локальні PDF | `services/materials.py`, `document_ingest.py` | `pypdf`, `hmac` | Так (100%) | `materialsVault.js` + `pdfExtractWorker.js` (`pdfjs-dist`) + SHA-256 | Висока | Ліміт 15 МБ; скани потребують OCR/AI | Готово |
| Обмін розкладом групи | Відсутній в `reference/` | — | Так (100%) | `scheduleShare.js` (JSON/ICS/CSV/PDF, diff, вибіркове злиття, Undo) | Висока | Ручне поширення файлом | Готово |
| Бекап і шифрування | `services/backup.py` | `sqlite3` | Так (100%) | `backup.js` (JSON v3) + `cryptoBackup.js` (AES-256-GCM / PBKDF2 310k) | Середня | Без хмарної автосинхронізації | Готово |
| Нагадування + `.ics` | `services/reminders.py`, `digest.py`, `motivation.py` | `aiogram` (push) | Частково | Доменна логіка + `icsExport.js` (`VALARM`) + таблиця платформ | Середня | Без сервера немає push у фоні | Готово |
| BYOK AI-асистент | `llm_providers.py`, `ai_guard.py`, `ai_chat.py`, `gemini_client.py` | `httpx`, `Fernet` | Частково | `providers.js`, `keyVault.js` (RAM / AES-GCM), `budgetGuard.js`, `proposals.js`, `chatEngine.js` | Висока | Залежить від інтернету та CORS (DeepSeek) | Готово |
| PWA (SW, офлайн, оновлення, onboarding) | Відсутнє | — | Так (100%) | `vite.config.js` SW-плагін, `pwaUpdate.js`, `onboarding.js` (7 кроків) | Середня | Залежить від кешу браузера | Готово |
| Telegram-бот, FastAPI, PostgreSQL | `bot.py`, `auth.py`, `main.py`, `cloud.py` | Telegram API, сервер | Ні | Виключено (0 EUR/міс) | — | Немає централізованої авторизації | Виключено |

## Етапи виконання
1. **Етап 1** — аудит `reference/`, правила, `PARITY.md`, Node.js LTS (`06e118e`).
2. **Етап 2** — каркас `pwa/`, порт UI, теми, мови, адаптер (`1cbc2c2`).
3. **Етап 3** — IndexedDB v2, 17 доменних модулів 1:1, тести Python vs JS (`bb9a2a3`).
4. **Етап 4** — PDF Web Worker, обмін розкладом, шифровані бекапи (`d970cc9`).
5. **Етап 5** — BYOK AI, `keyVault.js`, згода, валідація/Undo пропозицій (`8cda328`).
6. **Етап 6** — `sw.js`, `#pwa-update-banner`, 7-кроковий onboarding, `.ics` з `VALARM`, тумблер маскотів (OFF за замовчуванням), Playwright E2E (18 сценаріїв).
7. **Етап 7** — `_headers`/`_redirects`, 15 документів, фінальний аудит і статус `READY_FOR_OWNER_TESTING`.
