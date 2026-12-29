# Паритет функцій: `reference/` vs `pwa/`

## 1. Перенесені та перевірені функції (100% еквівалентність)
Усі 17 детермінованих модулів Python із `reference/app/*` перенесено в `pwa/src/domain/*` та перевірено порівняльним тест-сьютом `tests/parity/python-vs-js.test.js` (**10/10 passed** проти реального виходу Python 3.13 у `python-reference-fixtures.json`):
- `timeUtils.js` (`Europe/Paris`, будь-який IANA TZ, переходи EU DST березень/жовтень, `week_bounds`, `overlaps`, `is_quiet_time`, `roundHalfToEven`).
- `semesters.js` (CRUD, активація, завершення з оцінкою 0–20, повторне відкриття).
- `commute.js` (рання пара `≤ 08:45`, рівно один `commute_to` + один `commute_home` на очні дні).
- `events.js` (конфлікти, move з ghost-карткою, зміна аудиторії in-place, cancel, delete, багатокроковий Undo).
- `progressParser.js` (`3 из 4`, `3 з 4`, `3/4`, `3 sur 4`, `3 of 4`, `%`).
- `checkin.js` (вечірній чекін, м'який/розширений резерв неділі, `sick_day`, `minimum_day`, ідемпотентність).
- `autoPlan.js` (неподільні блоки `≥ 120 хв` після CM/TD, `extra_focus`, консолідація Pass A & B).
- `vacation.js` (6 год/день, обід 13:00–14:00, Нд відпочинок, ротація за пріоритетом іспитів).
- `examPriority.js` (точна формула пріоритету + колізії `≤ 4 дн.`).
- `grades.js` (зважене, арифметичне та річне `/20` середнє з банківським округленням).
- `sundayProgramming.js` (SystemVerilog/Python, поріг `< 4 год`, без створення боргу).
- `subjectMatcher.js`, `digest.js`, `motivation.js`, `personaVoice.js`, `reminders.js`, `seedDemo.js`.
- Локальний PDF vault (`materialsVault.js` + `pdfExtractWorker.js` + SHA-256).
- BYOK AI (`providers.js`, `keyVault.js`, `budgetGuard.js`, `proposals.js`, `chatEngine.js`).

## 2. Нові можливості, яких не було в `reference/`
- Повна автономна робота без сервера та без Telegram.
- 4-та мова інтерфейсу (`en`) + автовизначення мови пристрою.
- Експорт/імпорт розкладу групи (`JSON`, `ICS`, `CSV`, `PDF`) із diff і вибірковим злиттям.
- Шифровані паролем резервні копії JSON v3 (AES-256-GCM + PBKDF2-SHA256 310k).
- Експорт у системний календар `.ics` із `VALARM` нагадуваннями.
- 7-кроковий onboarding першого запуску.
- Тумблер приховування маскотів (`#toggle-mascots`, вимкнено за замовчуванням).
- Безпечне оновлення Service Worker (`#pwa-update-banner`) без втрати `IndexedDB`.

## 3. Функції, навмисно відсутні у 0 EUR/міс PWA (і альтернативи)
| Функція в Telegram-версії | Причина відсутності в PWA | Безкоштовна альтернатива |
|---|---|---|
| Telegram Bot та push-нагадування при закритому додатку | Немає постійного сервера та Telegram API | Експорт `.ics` з `VALARM` у Apple / Google / Android Calendar + внутрішні нагадування |
| Автоматичний бекап у Telegram-чат / папку ПК | Немає бота та доступу до ФС ПК | Пряме завантаження JSON (звичайний або зашифрований) + періодичне нагадування |
| Серверний проксі для AI (`Fernet` + `CHAT_MASTER_KEY`) | Немає сервера (0 EUR/міс) | Прямий BYOK з браузера (`Session Only` або AES-256-GCM); для CORS-обмежених API — Custom OpenAI-compatible шлюз |
| Хмарна синхронізація між пристроями | Немає централізованої БД | Експорт/імпорт резервної копії JSON |
| Telegram-авторизація / акаунти | Заборонено вимогами приватності | Не потрібна — дані ізольовані на кожному пристрої |
