> Архив плана до выпуска 0.8.0. Актуальные результаты см. в PROJECT_STATUS.md.

# D3 Project Builder — кандидат 0.8.0

Рабочий релиз 0.6.1 оставлен в main. Кандидат — ветка feature/062-feeds-source-classification, draft PR #10. Не устанавливать поверх рабочего приложения, не обновлять manifest до согласованного релиза. Начинать с HEAD ветки и не повторять сохранённые изменения. Проверить git status и сохранить локальные изменения владельца; не выполнять destructive reset.

## Что уже сохранено

- Общий классификатор Feeds, исключение projection Surface/OBJ/mask без явной роли LED; миграция и архив feedReview062; разделение PJ и LED в гибридном UI.
- Индивидуальные растры Server.Out и локальная проверка размещения, нативные выходы PJ, LED-нарезка, ручная раскладка, Ice Allocate PJ, оба UI и финальный план. Исходник updates/feed_raster_080.js должен точно соответствовать маркированному блоку в show0310.js.
- Базовые calculator, Timeline zoom, строка состояния, локальный Production Check, preliminary Smart Sync diff и локальный отчёт швов.
- Подробный read-only технический JSON-снимок Designer и новый локальный .d3pb с восстановлением проверенных мировых вершин/UV/граней, PJ, точных 1:1 FeedRect при явно подтверждённых единицах; исходные Mapping, Machine, неизвестные формы и routing сохранены отдельно. Импортированный проект защищён от записи.
- Workspace controls: калькулятор поля, Mapping pan/zoom, drag PNG на Timeline, статус последнего чтения, исправление splitter.
- Dynamic Blend с проверками P/C, проверяемым preview digest, readback и rollback старого Blend; Production Check read-only и Smart Sync с явными связями UID/path, guard в Build / Sync.
- Полностью редактируемый native Mapping/warp, сложные FeedRect, полноценный multi-category exact Smart Sync и реальная API-совместимость требуют отдельной проверки/доработки по результатам приёмки.

## Первые проверки Codex

1. Прочитать AGENTS.md, PROJECT_STATUS.md, ROADMAP.md, проверить статус ветки и PR. Сохранить рабочую 0.6.1 и использовать копию приложения/проекта с отдельным HOME.
2. Синтаксис и автономные тесты:

```sh
node --check updates/show0310.js
node --check updates/feed_raster_080.js
node --check updates/engineering_070.js
python3 -B -m py_compile updates/show0310.py
for t in tests/*.cjs; do node "$t" || exit 1; done
python3 -B tests/technical_read_080.py
python3 -B tests/dynamic_blend_080.py
```

3. Воспроизвести реальный UI на тестовой копии: роль OBJ/PNG LED, архив, 14 PJ на 16 выходах, разные растры, ручная нарезка и перемещение, сохранение/повторное открытие, оба UI, CSV, Allocate PJ. Сверить высоту/ширину SVG, магнитные направляющие, ошибки, Undo и отсутствие Surface в источниках. Автоматический pack эвристический.
4. Проверить связь read-only с отдельным Designer Solo; затем допустимая read-only Session. Запустить технический снимок и сравнить Stage UID, локальные transforms, вершины/UV, Mapping, Machine, rect/screenRect/outputRect и raster с реальным Designer. Не вызывать writer операции. Подтвердить Python 2.7 совместимость и реальное поведение resourceManager.allResources(Projection). Если поля недоступны, записать ошибку, не имитировать успешный импорт.
5. Проверить старые тесты калибровки, Timeline PNG-only, Mapping, GUI protection и подпись/rollback updater на копии. Физические выходы — только отдельный стенд и отдельное явное разрешение владельца; Head 0 защищён.

## Оставшаяся приёмка и ограничения (не закрывать тестами-заглушками)

- Проверить reverse import на реальном Designer: topology/UV/иерархия, повторное открытие, точность FeedRect; неподдерживаемые native Mapping/warp/маски и формы остаются raw/PARTIAL. Не подменять geometry или auto-pack вместо восстановления.
- Сквозной UI-тест Mapping/Timeline drag, pan/zoom, калькулятора, hotkeys, splitter/status, сохранения и Undo на macOS.
- Проверить Dynamic Blend на копии Solo, stale digest, rollback, режимы, P/C, физические стыки, Smart Sync после сохранения и повторного чтения; не запускать автоматическую запись по имени. Проверить Production Check в Solo/Session, отсутствующие поля и физические UNKNOWN. Полный diff Mapping/Timeline/Feeds требует последующей приёмки; не выдавать структурный инвентарь за точное сравнение.
- После каждого завершённого этапа отдельный коммит, результаты проверок в PROJECT_STATUS.md. Перед релизом согласовать изменения версии и manifest, хэши, подпись, резервную копию и приёмку. До этого 0.6.1 остаётся опубликованной версией.

## Блокеры тестов в среде разработки

15 CJS-наборов и два новых mock Python пройдены. Старый feeds_remote_0534.py требует runtime-модуль d3pb_show037, которого нет в чистом checkout. Chromium binary отсутствует, UI-тесты подготовлены, но не были исполнены. Подписанный macOS пакет, Designer и оборудование не запускались. Для Codex: восстановить штатную тестовую среду без изменения main; использовать копию проекта и отдельный HOME; фиксировать реальные ошибки, не ослаблять защиту для прохождения тестов.
