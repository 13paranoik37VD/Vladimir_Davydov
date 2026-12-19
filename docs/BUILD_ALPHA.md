# D3 Project Builder 1.0.0 Alpha — промежуточная сборка macOS

Текущий проверенный код: `60e607303431f4c72528fc1ce4062fe30212ef8c` в `ui-redesign`. Исходник стабильной 0.9.0: `ee806e9e79d24f5fa025a6da3eec41e7d555a376`.

## Установка и запуск

1. Распакуйте предоставленный архив `D3_Project_Builder_1.0.0_Alpha_macos.zip` двойным кликом в Finder. На Mac, где выполнялась разработка, приложение уже запущено из каталога сборки Codex.
2. При необходимости перенесите `D3 Project Builder 1.0.0 Alpha.app` в «Программы». У приложения собственное имя и bundle ID `local.d3pb.projectbuilder.alpha100`, поэтому `D3 Project Builder 0.9.0.app` может оставаться рядом.
3. Откройте Alpha. Для переноса проекта 0.9.0 используйте «Проекты» → «Открыть .d3pb…» на копии исходного файла. Alpha сохраняет проект в собственной библиотеке. Реализация безопасной миграции всех вариантов старых проектов относится к этапу 11.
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
python3 -B tests/alpha_isolation.py \
  '/Applications/D3 Project Builder 0.9.0.app' \
  '/tmp/D3 Project Builder 1.0.0 Alpha.app'
```

В текущем промежуточном пакете подтверждены изолированный запуск, 18 CJS-наборов, создание объекта с inline-вычислением, управление двумя плавающими инструментами, открытие параметров по двойному клику, контекстное создание и сохранение синтетического проекта Alpha. Полный протокол проверки — [PROGRESS.md](../PROGRESS.md).

В промежуточной сборке отсутствуют завершённые несколько независимых редакторов объектов, внешние окна на мониторах, именованные рабочие пространства, два/четыре независимых вида, новый нижний таймлайн, транзакционный Mapping и финальная организация всех рабочих инструментов, а также реальная приёмка Designer и оборудования. Порядок оставшихся работ — [PLAN.md](../PLAN.md).
