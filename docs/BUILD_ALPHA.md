# D3 Project Builder 1.0.0 Alpha — промежуточная сборка macOS

Текущий проверенный код в `ui-redesign` — подэтап 5.2, коммит `Add mixed Stage selection and project object groups`. Исходник стабильной 0.9.0: `ee806e9e79d24f5fa025a6da3eec41e7d555a376`.

## Установка и запуск

1. Распакуйте предоставленный архив `D3_Project_Builder_1.0.0_Alpha_macos.zip` двойным кликом в Finder. На Mac, где выполнялась разработка, приложение уже запущено из каталога сборки Codex.
2. При необходимости перенесите `D3 Project Builder 1.0.0 Alpha.app` в «Программы». У приложения собственное имя и bundle ID `local.d3pb.projectbuilder.alpha100`, поэтому `D3 Project Builder 0.9.0.app` может оставаться рядом.
3. Откройте Alpha. Для переноса проекта 0.9.0 используйте «Проекты» → «Открыть .d3pb…» на копии исходного файла. Alpha сохраняет проект в собственной библиотеке. Импорт создаёт новый ID проекта и отдельный файл в библиотеке Alpha. Проверен синтетический проект с меткой версии 0.9.0 и 15 объектами; полная матрица старых вариантов остаётся открытой.
4. Пользовательские проекты Alpha: `Документы/D3 Project Builder 1.0.0 Alpha/Projects`. Служебные файлы и автосохранения Bridge: `~/Library/Application Support/D3 Project Builder 1.0.0 Alpha`. Порт Alpha — 8768, стабильной 0.9.0 — 8767. В Alpha отключено обновление через стабильный канал.

## Воспроизведение сборки

Требуется macOS, подписанное установленное приложение 0.9.0 с bundle ID `local.d3pb.projectbuilder.preview090`, Python 3 и Xcode Command Line Tools. Репозиторий не содержит полного seed-комплекта исторического Bridge. Сборка использует проверенную копию установленного приложения и заменяет интеграцию и оболочку. Назначение должно быть новым путём с именем `D3 Project Builder 1.0.0 Alpha.app`.

```sh
git clone https://github.com/13paranoik37VD/Vladimir_Davydov.git
cd Vladimir_Davydov
git switch ui-redesign
python3 -B native/macos/build_alpha.py \
  '/Applications/D3 Project Builder 0.9.0.app' \
  '/tmp/D3 Project Builder 1.0.0 Alpha.app'
codesign --verify --deep --strict '/tmp/D3 Project Builder 1.0.0 Alpha.app'
```

Сборка подписана локальной ad hoc подписью. Не обходить Gatekeeper или проверки подписи, если другой Mac сообщает об ограничении запуска. Windows-пакет исходным проектом не обеспечен и в текущей Alpha не подготовлен.

## Проверки

```sh
for suite in tests/*.cjs; do node "$suite" || exit 1; done
node --check updates/show0310.js
node --check updates/alpha/numeric.js
node --check updates/alpha/floating.js
node --check updates/alpha/stage_tools.js
node --check updates/alpha/object_editors.js
node --check updates/alpha/views.js
node --check updates/alpha/timeline.js
node --check updates/alpha/mapping_draft.js
node --check updates/alpha/projection_tools.js
node --check updates/alpha/feeds_outputs.js
node --check updates/alpha/designer_sync.js
node --check updates/alpha/workspaces.js
node --check updates/alpha/detached_tools.js
node --check updates/alpha/object_selection.js
python3 -B tests/alpha_isolation.py \
  '/Applications/D3 Project Builder 0.9.0.app' \
  '/tmp/D3 Project Builder 1.0.0 Alpha.app'
```

В текущем промежуточном пакете подтверждены изолированный запуск, 26 CJS-наборов, inline-арифметика, плавающие параметры двух проекторов, конфигурации одного/двух/четырёх 3D-видов, управление нижним Timeline и транзакция Mapping (маска и регион). Дисковый проект сохранялся неизменным до подтверждения; глобальная отмена восстановила исходные данные. Два самостоятельных окна проекции и коррекции растра восстановлены после перезапуска; штатный Auto Fill, Auto Blend, QuickCal и ледовая калибровка доступны. Mapping открывается отдельным плавающим инструментом рядом со Stage и сохраняет черновик до подтверждения. Feeds & Outputs включает серверы, свободную площадь, штатную раскладку, обмен, перетаскивание и точные координаты. Обновлённое окно синхронизации включает направления, сравнение и журнал ошибок; локальная проверка и виртуальный план подтверждены. Именованные рабочие пространства сохраняют окна, камеры, Timeline и активную вкладку; восстановление после запуска проверено. При первом изменении сохранённого Alpha-проекта и далее при изменениях с интервалом от пяти минут создаются независимые резервные копии в Backups. При переходе к проектам или выходе незавершённый Mapping запрашивает подтверждение или отмену; выход после подтверждения проверяет запись и recovery. Полный протокол проверки — [PROGRESS.md](../PROGRESS.md).

Кнопкой ⇱ можно вынести список объектов, параметры объекта, проекцию, калибровку или Mapping в отдельное окно macOS; кнопка ↙ возвращает инструмент внутрь Stage. Проверены два внешних окна одновременно, калькулятор и Undo в вынесенном инспекторе, восстановление окон после запуска.

Список объектов поддерживает Shift/Cmd/Ctrl-клик (в списке), Shift-клик по сцене, выбор группировки по типам или пользовательским группам, создание, переименование и разгруппировку с общей историей. Проверены смешанное выделение LED/проектора, поиск, одинаковое групповое смещение и Undo.

Открыты массовые команды и блокировка объектов, групповое вращение и масштабирование, несколько независимых экземпляров Mapping, проверка физического переноса на второй монитор и отключения дисплея, плавающие физические редакторы QuickCal и проверка Feeds & Outputs в Designer, финальная организация всех рабочих инструментов, полная матрица миграции и проверка реального оборудования. Ручная приёмка всех старых специализированных сценариев и интеграции Designer ещё не выполнена. Порядок оставшихся работ — [PLAN.md](../PLAN.md).
