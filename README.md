# ПЕПЕЛ / ASH — Roblox UI prototype 0.8L

Интерактивный концепт лобби и интерфейса магической игры от первого лица. Браузерный прототип, не готовый Roblox-плейс. Все покупки, награды, группы и цены демонстрационные; никаких настоящих транзакций.

**Живое демо:** https://ash-lobby-demo.robedbluebird65.chatgpt.site

## Быстрый старт

Для переноса дизайна скачайте [полный архив Ash-UI-0.8L-source.zip](./Ash-UI-0.8L-source.zip), включающий готовые PNG и редактируемые SVG (71 файл). Исходники также можно скачать через Code → Download ZIP. Распаковать и открыть `index.html` в браузере (либо запустить `python -m http.server 8000` и перейти на `http://localhost:8000`). Нет сборщика, серверной части, внешних API и зависимостей.

## Что внутри

- `index.html` — вся структура лобби, интерфейса игры, книги и окон.
- `style.css` — цвета, размеры, текстуры, эффекты, адаптивность.
- `app.js` — интерактивность прототипа (условные данные).
- `assets/art/` — оригинальные векторные фоны, текстуры, кисти и формы панелей в SVG; готовые PNG находятся в полном архиве.
- `assets/icons/` — отдельные редактируемые иконки SVG ; готовые прозрачные PNG находятся в полном архиве.

В Roblox Studio использовать GUI, ImageLabel/ImageButton и UIStroke/UILayout; SVG для загрузки в Roblox предварительно экспортировать в PNG. CSS и JS не являются Luau; взаимодействия и страницы книги нужно реализовать как Roblox GUI/3D UI. Вся разметка и исходные SVG здесь для переноса дизайна.

The repository is a visual and interaction reference, not a playable Roblox experience. Open the HTML directly or use a local static server. All figures, transactions and party members are fictional.
