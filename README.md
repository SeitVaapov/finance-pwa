# 💰 Финансы — PWA для учёта доходов и расходов

Мобильное Progressive Web App для учёта личных финансов. Работает офлайн, устанавливается на телефон как приложение.

## Возможности

- **Доходы и расходы** — добавляйте операции по категориям и подкатегориям
- **Статистика** — графики по дням недели, месячный тренд, разбивка по категориям
- **Прогноз** — предсказание следующего месяца на основе взвешенного скользящего среднего
- **Категории** — настраивайте собственные категории и подкатегории
- **Офлайн** — работает без интернета благодаря Service Worker
- **Установка** — добавляйте на главный экран телефона

## Запуск локально

Приложение использует ES6 модули и требует HTTP-сервер (не работает как `file://`).

```bash
# Вариант 1: Node.js
npx serve .

# Вариант 2: Python
python -m http.server 8080

# Вариант 3: VS Code Live Server (расширение)
```

Затем откройте [http://localhost:3000](http://localhost:3000) (или указанный порт).

## Деплой на GitHub Pages

1. Создайте репозиторий на GitHub
2. Запушьте код:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/finance-pwa.git
   git push -u origin main
   ```
3. В настройках репозитория: **Settings → Pages → Source: GitHub Actions**
4. Приложение будет доступно по адресу `https://YOUR_USERNAME.github.io/finance-pwa/`

## Технологии

- Vanilla JavaScript (ES6 modules)
- Plain CSS (mobile-first, CSS custom properties)
- IndexedDB (локальное хранилище)
- Chart.js 4.x (графики)
- Service Worker (офлайн)
- Web App Manifest (PWA)

## Структура

```
finance-pwa/
├── index.html          # App shell
├── manifest.json       # PWA манифест
├── sw.js               # Service worker
├── css/                # Стили
│   ├── variables.css
│   ├── base.css
│   ├── components.css
│   └── pages.css
├── js/
│   ├── db.js           # IndexedDB
│   ├── utils.js        # Утилиты
│   ├── router.js       # Навигация
│   ├── app.js          # Инициализация
│   └── pages/          # Страницы
│       ├── dashboard.js
│       ├── add.js
│       ├── statistics.js
│       ├── forecast.js
│       └── categories.js
└── icons/              # Иконки PWA
```
