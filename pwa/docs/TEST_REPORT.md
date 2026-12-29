# Звіт про тестування Study Planner S4 Standalone PWA

> Дата звіту: 2026-12-29 · Середовище: Windows 11, Node.js `v26.15.1`, Python `3.13.0`, Chromium 161 (Playwright).
> Усі тести виконано на **синтетичних даних**, без реальних платних AI-запитів і без секретів.

## 1. Автоматичні unit-, інтеграційні та порівняльні тести (`Vitest`)
Команда: `npm.cmd test` → **6 / 6 файлів, 38 / 38 тестів passed**:
- `tests/unit/stage2-ui-parity.test.js` (5 тестів): запуск без Telegram SDK, IndexedDB bootstrap, локалізація `ru`/`uk`/`fr`/`en`, теми.
- `tests/unit/stage3-db-migrations-dst.test.js` (7 тестів): міграція Dexie v1 → v2, `storageHealth`, `QuotaExceededError`, DST-переходи, Pass B консолідація, виключення `vault_keys` із бекапу.
- `tests/unit/stage4-pdf-import-backup.test.js` (5 тестів): PDF-вилучення, SHA-256 дедуплікація, ліміт 15 МБ, обмін розкладом (`JSON`/`ICS`/`CSV`/`PDF`, дублікати, diff, збереження нотаток, Undo), шифровані бекапи AES-256-GCM.
- `tests/unit/stage5-byok-ai-security.test.js` (7 тестів): `Session Only` RAM, `Encrypted Local Storage` (сіль/IV/пароль/автоблокування/скидання), `redactSecrets`, відсутність ключа в URL, заголовок Anthropic BYOK, CORS-помилка DeepSeek, SSRF-захист, блокування до згоди, валідація/конфлікти/Undo пропозицій AI, офлайн-фолбек, 4-мовний паритет.
- `tests/unit/stage6-ics-sw-onboarding.test.js` (4 тести): RFC 5545 `.ics` із `VALARM`, DST UTC-мітка, екранування й перенос рядків ≤ 75 октетів, чесна матриця сповіщень, збереження onboarding.
- `tests/parity/python-vs-js.test.js` (10 тестів): точне порівняння JS-реалізації проти еталона `reference/app/*` (Python 3.13): `time_utils`, `commute`, `exam_priority`, `grades`, `progress_parser`, `auto_plan`, `checkin`, `vacation`, `sunday_programming`, `events`/Undo, `digest`, `motivation`, `seed_demo`.

## 2. Playwright E2E — 18 обов'язкових сценаріїв (`npm.cmd run test:e2e`)
Перевірено на **Desktop Chromium (1280×800)** та **Mobile Emulation (390×844, touch)** — **4 / 4 passed**:
1. Перший запуск (7-кроковий onboarding, 0 полів email/телефону/Telegram ID).
2. Створення події розкладу.
3. Закриття сторінки застосунку.
4. Повторне відкриття повністю **офлайн** (`context.setOffline(true)`) через Service Worker.
5. Збереження даних після офлайн-перезапуску.
6. Додавання задачі.
7. Додавання/зміна оцінки через UI.
8. Імпорт нового розкладу JSON із детекцією дублікатів і diff.
9. Експорт резервної копії JSON (перевірено завантаження та відсутність `vault_keys`).
10. Відновлення даних із бекапу після очищення.
11. Контракт оновлення Service Worker (`dist/sw.js` виключає AI-хости та чекає `SKIP_WAITING`).
12. Вимкнений AI не блокує роботу планувальника.
13. Невірний API-ключ (мок HTTP 401 — дружнє повідомлення без витоку ключа).
14. Втрата інтернет-з'єднання (видимий `Offline`-індикатор, локальні функції працюють).
15. Недостатнє місце (`QuotaExceededError` → HTTP 507 `STORAGE_QUOTA_EXCEEDED`).
16. Зміна часового поясу (`Europe/Paris` ↔ `America/New_York`).
17. Переходи на літній і зимовий час EU DST (`2027-03-28 +02:00`, `2027-10-31 +01:00`).
18. Зміна 4 мов, 4 тем, тумблер маскотів (**OFF за замовчуванням** → ON → OFF), відсутність горизонтального переповнення.
- Додатково перевірено експорт `.ics` із `VALARM` і відображення таблиці сповіщень.

## 3. Що НЕ замінюють автотести (потрібно перевірити власнику на реальних пристроях)
- **Емуляція в Playwright (`390×844`) НЕ є тестуванням на фізичному iPhone!**
- Рекомендується ручна перевірка власником після розміщення на HTTPS (`pages.dev`):
  1. Фізичний **iPhone (Safari + встановлена PWA з Dynamic Island)**: `safe-area`, свайпи, збереження даних після вивантаження застосунку, завантаження JSON/`.ics`.
  2. Фізичний **Android (Chrome + встановлена PWA)**: банер встановлення, офлайн-запуск у режимі літака, оновлення версії.
  3. **Desktop Firefox / Safari**: відображення, імпорт/експорт PDF, поведінка `IndexedDB` у приватному режимі.
  4. Реальний (необов'язковий) тест BYOK AI із власним обмеженим ключем Google Gemini / Anthropic / OpenRouter.
