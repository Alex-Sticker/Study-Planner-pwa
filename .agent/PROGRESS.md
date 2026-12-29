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
- [ ] **Етап 2: Каркас `pwa/`, UI, 4 теми, 4 мови (`ru`/`uk`/`fr`/`en`), платформений адаптер** *(у роботі)*
- [ ] **Етап 3: Повна база IndexedDB, міграції та 1:1 порт усіх алгоритмів Python + порівняльні тести**
- [ ] **Етап 4: Локальні PDF (Web Worker), імпорт розкладів з дублікатами/diff, бекапи (JSON + опційне шифрування)**
- [ ] **Етап 5: BYOK AI (перевірка CORS/ToS, `AIProvider`, Session Only + AES-256-GCM, згода, Undo)**
- [ ] **Етап 6: PWA (Service Worker, офлайн, оновлення), 7-кроковий onboarding, експорт `.ics`, Playwright E2E**
- [ ] **Етап 7: Cloudflare Pages конфіг, 15 документів, безпека, фінальний аудит (`READY_FOR_OWNER_TESTING`)**
