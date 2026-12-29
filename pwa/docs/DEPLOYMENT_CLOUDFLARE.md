# Безкоштовне розміщення на Cloudflare Pages (0 EUR / міс)

Застосунок підготовлено як **100% статичний сайт** — без Cloudflare Workers, Pages Functions, VPS чи платних сервісів.

## 1. Перевірені ліміти безкоштовного тарифу Cloudflare Pages Free Plan
За офіційною документацією `developers.cloudflare.com`:
- **Статичні запити та трафік (bandwidth):** **необмежено (Unlimited)** і безкоштовно.
- **Збірки (builds):** до **500 збірок на місяць** на акаунт, **1 паралельна збірка**, таймаут **20 хв**.
- **Файлів на сайт:** до **20 000** (наша збірка містить ~18 файлів).
- **Максимальний розмір одного файлу:** **25 MiB** (наш найбільший файл — `pdf.worker.min-*.mjs` ≈ 1.38 MB).
- **Конфіг `_headers`:** до **100 правил**, до **2 000 символів** на рядок (наш `_headers` містить 6 блоків і значно менші рядки).
- **Конфіг `_redirects`:** до **2 000 статичних** і **100 динамічних** правил (у нас 1 правило `/* /index.html 200`).
- **Pages Functions:** не використовуються (тому ліміт 100 000 req/day не витрачається).

## 2. Налаштування безпеки та кешування (`pwa/public/_headers`)
- `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Strict-Transport-Security`.
- `/sw.js`: `no-cache, no-store, must-revalidate` (щоб оновлення виявлялися одразу).
- `/index.html`, `/`: `no-cache, must-revalidate`.
- `/assets/*`: `public, max-age=31536000, immutable`.
- `/_redirects`: `/* /index.html 200`.

## 3. Покрокова інструкція публікації (виконує власник вручну)
> **Важливо:** агент не виконує `git push` і не публікує сайт автоматично.

1. Створіть **новий** (окремий від Telegram-версії) репозиторій на GitHub або окрему гілку та завантажте вміст `pwa/` за вашим окремим рішенням.
2. У панелі Cloudflare відкрийте **Workers & Pages → Create → Pages → Connect to Git**.
3. Оберіть репозиторій і гілку.
4. Задайте налаштування збірки:
   - **Framework preset:** `Vite` (або `None`)
   - **Root directory:** `pwa` (якщо репозиторій містить кореневу структуру) або `/` (якщо залито лише вміст `pwa/`)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variables:** жодних API-ключів або секретів НЕ додавайте!
5. Натисніть **Save and Deploy** — за ~30–60 секунд сайт отримає безкоштовний HTTPS-адрес `https://<project>.pages.dev`.
6. Відкрийте посилання на Android Chrome та iPhone Safari, перевірте встановлення PWA та офлайн-запуск.
