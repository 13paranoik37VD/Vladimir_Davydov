/* Translate UI captions only. Names, file paths and form values are project data. */
(function (scope) {
  'use strict';
  const key = 'alpha.ui.language';
  const labels = new Map(Object.entries(scope.alphaLabels || {}));
  const pairs = `Project check|Проверка проекта
All changes saved|Нет несохранённых изменений
Unsaved changes|Есть несохранённые изменения
Address not set|Адрес не задан
Address not set · d3: not configured|Адрес не задан · d3: не настроен
Designer · not configured. Open sync|Designer · не настроен. Открыть синхронизацию
Custom workspaces|Пользовательские рабочие пространства
Snap settings · hold Option during drag to disable snapping|Настройки привязки · Option во время перетаскивания отключает магнит
Toggle scene tree|Показать / скрыть дерево сцены
Toggle inspector|Показать / скрыть Inspector
GPU / CPU and preview cache|GPU / CPU и кэш предпросмотра
Projector view|Из проектора
Fit scene to view|Вписать сцену в вид
Maximize or restore view 1|Развернуть или восстановить вид 1
Maximize or restore view 2|Развернуть или восстановить вид 2
Maximize or restore view 3|Развернуть или восстановить вид 3
Maximize or restore view 4|Развернуть или восстановить вид 4
Collapse or restore Timeline|Свернуть или восстановить Timeline
Create a Timeline and add a clip. A clip can target several screens.|Создай Timeline и добавь клип. Один клип может назначаться нескольким экранам.
Could not restore project. Existing copies were preserved. Check Updates → Restore project backup.|Не удалось восстановить проект. Существующие копии не перезаписаны. Проверь Updates → Восстановить копию проекта.
Metres · X width / Y height / Z depth|метры · X ширина / Y высота / Z глубина
Flat screen|Плоский экран
Cube / cuboid|Куб / параллелепипед
Column|Столб
Ring|Кольцо
Horizontal arc|Горизонтальная дуга
Vertical arch|Вертикальная арка
L shape|Г-образный
Wave|Волна
Polyhedron|Многогранник
Custom contour|Произвольный контур
From PNG mask|Из PNG-маски
By type|По типам
By group|По группам
Visibility|Видимость
No content|Нет контента
1:1 · upper left|1:1 · верхний левый
Fit · preserve aspect|Fit · пропорции
Stretch · fill screen|Stretch · весь экран
Pin above other tools|Закрепить поверх других инструментов
+ Surface|+ Поверхность
Group…|Группа…
Ungroup|Разгруппировать
Lock|Блокировать
Unlock|Разблокировать
Transform…|Трансформация…
Duplicate selected object · Cmd/Ctrl+D|Дублировать выбранный объект · Cmd/Ctrl+D
Copy|Копия
Create multiple copies with XYZ offsets|Создать несколько копий с шагом XYZ
Automatic grid on target|Автоматическая сетка по цели
Batch edit|Массовое редактирование
Select all visible projectors|Выделить все видимые проекторы
Normal to target|Перпендикулярно цели
Rotate around optical axis|Вращение вокруг оптической оси
— Select surface —|— Выбери поверхность —
Select 3D target / coverage…|Выбрать цель 3D / покрытие…
Parameters|Параметры
Manual mode / Auto Blend not assigned|Ручной режим / Auto Blend не назначен
Universal calibration|Универсальная калибровка
X (m)|X (м)
Y (m)|Y (м)
Z (m)|Z (м)
Resume content|Вернуть показ контента
Read alignment|Считать совмещение
Show projector crosshair|Показать крестик на проекторе
Hide crosshair|Убрать крестик
Use arrow keys to move the crosshair. Enable output to see it on the projector.|Стрелки двигают крестик на растре. Включи вывод, чтобы видеть движение на физическом проекторе.
Arrow key step|Шаг стрелок
Send QuickCal position|Отправить позицию QuickCal
Lock selected PJ|Заблокировать выбранный PJ
Unlock selected PJ|Разблокировать выбранный PJ
Save C measurement|Сохранить измерение C
Check and apply Dynamic Blend|Проверить и применить Dynamic Blend
Tolerance (mm)|Допуск (мм)
Save tolerance|Сохранить допуск
Maximize or restore Mapping|Развернуть или восстановить Mapping
Split one PNG across multiple screens|Нарезать один PNG и распределить области по разным экранам
Warp selected region 2×2 / 3×3 / 5×5|Коррекция выбранной области 2×2 / 3×3 / 5×5
Create PNG from geometry or projection|Создать PNG по геометрии или проекции
Set the screen or surface resolution and import a file using + Media.|Создай экран или поверхность с разрешением и загрузи файл через + Media.
Feeds archive|Архив Feeds
Output rasters|Растры выходов
Transfer Feeds|Перенести Feeds
Feeds plan|План Feeds
Model / name|Модель / имя
Servers|Серверов
Outputs / server|Выходов / сервер
Raster W · px|Растр W · px
Raster H · px|Растр H · px
Frequency · Hz|Частота · Hz
External splitter / processor for multiple projectors on a single raster|Внешний разделитель / процессор для нескольких проекторов на одном растре
Go to server outputs|Перейти к выходам сервера
Drag fragment to physical output|Тяни фрагмент на физический выход
✂ Vertical split|✂ Вертикальный разрез
✂ Horizontal split|✂ Горизонтальный разрез
Entire canvas|Целое полотно
Clear assignments|Снять все
Blue: assigned · amber: available|Синие: назначены · янтарные: свободны
Reset zoom|Сбросить масштаб
Expand output|Увеличить выход
Swap two outputs|Обменять содержимое двух выходов
Select a rectangle for precise cropping or positioning.|Выбери прямоугольник для точной нарезки или позиционирования.
Rasters are planned manually. EDID, bandwidth, GPU and physical splitter settings are not verified.|Растры планируются вручную. Не проверяются EDID, физическая полоса, GPU и настройки реальных разделителей.
Batch operations|Групповые операции
Scene|Сцена
Inspector|Инспектор
Playback|Воспроизведение
Play|Пуск
Preview · Fast|Предпросмотр · быстрый
Preview · Balanced|Предпросмотр · сбалансированный
Preview · Detail|Предпросмотр · детальный
Engine|Движок
Equipment|Оборудование
Projects / Reports|Проекты и отчёты
Files|Файлы
Camera views…|Виды камеры…
Generate Mask|Создать маску
Manual|Вручную
Target surface|Целевая поверхность
+ local Y|+ локальная Y
− local Y|− локальная Y
Local X (m)|Локальная X (м)
Local Y (m)|Локальная Y (м)
Calibration Lock: OFF|Блокировка калибровки выключена
Calibration Lock: ON|Блокировка калибровки включена
Blend neighbours — review actual overlap, symmetric list, ≤11 neighbours each|Соседи для блендинга — проверьте перекрытие и симметрию, до 11 соседей на проектор
Reference projector manually set to Exclude in Designer|Для опорного проектора вручную выбран Exclude в Designer
Save to scene as Screen2 OBJ|Сохранить в сцене как Screen2 OBJ
Apply all|Применить все
Add fragment|+ Назначить фрагмент
Check measurements|Контрольные измерения
Layer region|Область слоя
Transport name|Имя транспорта
Media Library|Библиотека медиа
Duration · s|Длительность · с
Start · s|Начало · с
In point · s|Точка входа · с
Opacity %|Непрозрачность %
Media|Медиа
Width|Ширина
Height|Высота
Source X|Источник X
Source Y|Источник Y
Target X|Полотно X
Target Y|Полотно Y
Direct media|Прямой контент
Output Transform|Преобразование выхода
Reset to direct media|Вернуть Direct Media
Delete region|Удалить Region
New clip|Новый клип
Select an area.|Выбери область.
Delete Timeline and linked transports?|Удалить Timeline и связанные транспорты?
Replace existing mask?|Заменить существующую маску?
Project changed. Reopen the editor.|Проект изменился. Открой редактор заново.
Project or draft changed. Reopen the editor.|Проект или черновик изменился. Открой редактор заново.
Settings|Настройки
Create workspace…|Создать рабочее пространство…
Rename…|Переименовать…
Delete…|Удалить…
Name|Название
Object|Объект
New point type|Тип новой точки
P · reference|P · опорная
C · check|C · контрольная
Rotation|Поворот
Tilt|Наклон
Port|Порт
Save calibration|Сохранить калибровку
Designer and QuickCal|Designer и QuickCal
Open QuickCal in Designer|Открыть QuickCal в Designer
Check and transfer points|Проверить и перенести точки
Verify all projectors|Сверить все проекторы
Calibration status and protection|Состояние и защита калибровки
Seam checks and Dynamic Blend|Контроль стыков и Dynamic Blend
Select projectors first.|Сначала выбери проекторы.
Click the surface to add a point. XYZ below are in local metres.|Щёлкни по поверхности, чтобы добавить точку. XYZ ниже в локальных метрах объекта.
Open a saved project or create a new scene|Открой сохранённый проект или создай новую сцену
Move|Сдвиг
Frame|Рамка
+ Region|+ Регион
Properties|Свойства
UV test pattern|Тестовая UV-карта
+ Clip|+ Клип
Clip|Клип
+ Transport|+ Транспорт
Timeline settings|Настройки Timeline
Rename transport|Имя транспорта
All|Все
+ Projectors|+ Проекторы
Projector simulation in Stage|Симуляция проекторов в Stage
Blend exponent|Гамма блендинга
Left blend %|Слева %
Right blend %|Справа %
Top blend %|Сверху %
Bottom blend %|Снизу %
Objects|Объекты
Views|Виды
Projection|Проекция
Mapping|Мэппинг
Calibration|Калибровка
Workspaces|Рабочие пространства
Sync|Синхронизация
Save|Сохранить
Projects|Проекты
Stage|Сцена
Object list|Список объектов
Create object|Создать объект
Duplicate|Дублировать
Delete|Удалить
Close all tools|Закрыть все инструменты
Open windows|Открытые окна
One view|Один вид
Two views|Два вида
Four views|Четыре вида
Frame selection · F|Приблизить выделенное · F
Fit scene|Вписать сцену
Check scene|Проверить сцену
Projection design|Проектирование проекции
Auto placement|Авторасстановка
Projector properties|Параметры проектора
Mapping editor|Редактор мэппинга
Layers / composition|Слои / композиция
PNG library|Библиотека PNG
Manual blend|Ручной блендинг
Raster correction|Коррекция растра
Universal / QuickCal|Универсальная / QuickCal
Ice arena|Ледовая площадка
Projectors|Проекторы
Projector|Проектор
Properties|Свойства
Tools|Инструменты
Apply|Применить
Confirm|Подтвердить
Cancel|Отмена
Close|Закрыть
Discard changes|Отменить изменения
New editor|Новый редактор
Draft · modified|Черновик · есть изменения
Draft · unchanged|Черновик · без изменений
Source texture|Исходная текстура
Screen canvas|Полотно экрана
Source file|Исходный файл
Screen / surface|Экран / поверхность
Regions|Регионы
Region Inspector|Свойства региона
Zoom|Масштаб
Labels|Подписи
Snap|Привязка
Grid|Сетка
Export and masks|Экспорт и маски
Export UV PNG|Экспорт UV в PNG
Generate UV Mask|Создать UV-маску
UV Layout|UV-развёртка
3D Preview · drag to orbit|3D-превью · вращение мышью
Assign Face|Назначить грани
Face media|Медиа грани
Apply UV Atlas|Применить UV-атлас
Fit|Вписать
+ Clip|+ Клип
Edit clip|Изменить клип
Delete clip|Удалить clip
Clip Inspector|Свойства клипа
Timeline settings|Настройки Timeline
Timeline commands|Команды Timeline
Change duration|Изменить длительность
Playback / pause|Воспроизведение / пауза
Stop|Остановить
Transport Managers|Транспорты
+ Transport|+ Транспорт
Automatic points|Автоматические точки
Point|Точка
Remove point|Удалить точку
Apply coordinates|Применить координаты
Corner coordinates|Координаты углов
Edges and gamma|Края и гамма
Reset|Сброс
Input raster|Исходный растр
Corrected raster|Скорректированный растр
Correction enabled|Коррекция включена
Offline simulation|Локальная симуляция
Drag 4 corners|Перемещайте углы
Perspective|Перспектива
Top|Сверху
Bottom|Снизу
Front|Спереди
Back|Сзади
Left|Слева
Right|Справа
Close tool|Закрыть инструмент
Detach tool|Вынести инструмент в отдельное окно
Dock tool|Вернуть инструмент в главное окно
Minimize or restore tool|Свернуть или развернуть инструмент
Photometry|Фотометрия
Designer · disconnected|Designer · нет связи
Designer · not configured|Designer · не настроен
Designer · connected|Designer · подключено
Designer · connecting|Designer · подключение
Designer · syncing|Designer · синхронизация
Designer · error|Designer · ошибка`;
  const messages = `Drag an X/Y/Z arrow to move along an axis or drag the object freely. Option + drag orbits, Shift + drag or right drag pans, Esc cancels.|ЛКМ на стрелке X/Y/Z: движение по оси · ЛКМ на объекте: свободно · Option+ЛКМ: орбита · Shift+ЛКМ / ПКМ: панорама · Esc: отмена
Visibility|Видимость
Percent of raster. Edges fade independently without automatic brightness compensation. Geometry and blending simulate the selected plane locally.|Проценты от растра. Затемнение краёв независимое, без автоматической компенсации яркости. Геометрия и blending моделируются на выбранной плоской цели; это не калибровка реальных проекторов.
The Mac raster sets the coordinates. Send the position to see it in QuickCal. For fine alignment, move the marker in Designer and read back its position.|Растр на Mac задаёт координаты. Отправь позицию, чтобы увидеть её в режиме QuickCal. Для точного совмещения можно двигать метку в Designer и считать результат обратно.
D3 folder: Failed to fetch · local library retained if available|Папка D3: Failed to fetch · локальная библиотека сохранена, если доступна
Metric OBJ · ice perimeter points without boards, shared P and independent C · QuickCal · checks · Dynamic Blend. The grid shows predicted optical coverage. Verify coverage on site.|Метрический OBJ · точки на краю льда (без борта), общие P и независимые C · QuickCal · контроль · Dynamic Blend. Сетка отражает расчётную оптику, а не физически измеренное покрытие.
A and B are the midpoints of the rink ends. +Y follows the local Y axis (see World XYZ). Measure with two tapes from A/B or enter coordinates.|A и B — середины торцов льда; +Y — сторона локальной оси Y (см. World XYZ). Две рулетки от A/B, либо введи координаты прямо.
ReferencePoint creation validates existing Screen2 vertices, coordinates and UID. Read calibration detects the API and version. Unknown capabilities are blocked. The HTML controller runs on the local network and sends QuickCal changes only on request.|Создание ReferencePoint проверяет вершины существующего Screen2, координаты и UID. API и версия определяются при Read calibration; неизвестные возможности блокируются. Controller — HTML для локальной сети; изменения QuickCal отправляются только по явной команде.
For each C, measure crosshair offset from the physical mark along both local axes in millimetres for each PJ. This check is independent of QuickCal RMS.|Для каждой C измерь отклонение реального перекрестия от физической точки по двум локальным осям в миллиметрах, отдельно для каждого PJ. Это независимый тест, не RMS QuickCal.
Surface appearance|Вид поверхности
Ice|Лёд
Canvas|Полотно
PNG opacity|Прозрачность PNG
+ PNG on surface|+ PNG на поверхность
Name|Имя
Colour|Цвет
SURFACE · visible|SURFACE · видимый
Position · m|Позиция · м
Rotation · °|Поворот · °
Width · m|Ширина · м
Height · m|Высота · м
Corner radius · m|Радиус углов · м
Canvas W · px|Полотно W · px
Canvas H · px|Полотно H · px
✓ Projection target|✓ Цель проекции
PNG on canvas or separate opacity mask.|PNG на полотне или отдельная маска прозрачности.
Export|Экспорт
Object OBJ|OBJ объекта
Test PNG|Тестовая PNG
Close calibration|Закрыть калибровку
Ice calibration|Калибровка льда
To Designer|В Designer
From Designer|Из Designer
Compare changes|Сравнить изменения
1　Geometry|1　Геометрия
2　Markers|2　Маркеры
3　Field layout|3　Разметка
4　Alignment|4　Сведение
5　Seams|5　Стыки
Seam report|Стыки · отчёт
No saved servers|Нет сохранённых серверов
Bonjour / DNS-SD · successful connections are saved locally. Transfer requires Solo.|Bonjour / DNS-SD · профили успешных подключений сохраняются локально. Перенос только в Solo.
Current Windows project folder|Папка текущего проекта Windows
Entire project|Весь проект
Stage only|Только сцена
Mapping only|Только раскладка
Media only|Только медиа
Timeline, media and mapping|Шкала времени, медиа и раскладка
Outputs only|Только выходы
May write to Designer. Physical outputs excluded.|Возможна запись в Designer. Физические выходы исключены.
Check connection and Stage|Проверить подключение и сцену
Feeds · servers and outputs|Feeds · серверы и выходы
Virtual server names separated by commas or semicolons|Названия виртуальных серверов через , или ;
Feeds mode|Режим Feeds
Virtual plan · preview only|Виртуальный план · без записи
Auto · physical or virtual outputs|Авто · физические или виртуальные выходы
Virtual Feeds in Designer · separate Feed Scenes|Виртуальные Feeds в Designer · отдельные Feed Scene
Physical outputs · Solo / Feeds only|Физические выходы · только Solo / Feeds only
Virtual mode applies only to Feeds. Build All can modify other project data. Head 0 is reserved for the GUI. No new Heads are created. Use a virtual plan if only the control monitor is available or external outputs are unverified.|Виртуальный режим касается только Feeds. Build All может изменить другие разделы проекта. Head 0 зарезервирован для GUI. Новые Heads не создаются. Если есть только экран управления или внешние выходы не проверены, используй виртуальный план.
Calculate locally|Рассчитать локально
Compare virtual outputs|Сверить виртуальные выходы
Roll back last Feeds…|Откатить последние Feeds…
Read Designer outputs|Прочитать выходы Designer
Suggest order|Предложить порядок
Select a Machine for each server. Selecting an occupied Head swaps assignments. Verify physical cabling separately.|Выбери Machine для каждого сервера. При выборе занятого номера Head два назначения меняются местами. Реальную коммутацию проверь отдельно.
Auto checks for physical outputs. If unavailable, Builder offers Virtual Heads or a separate Feed Scene.|«Авто» проверяет физический выход. Если его нет, Builder предлагает Virtual Heads или отдельную Feed Scene.
Manual input and rasters|Ручной ввод и растры
Server.Out → head (zero-based)|Server.Out → head (с нуля)
Out 1 → head 1 by default. Specify both outputs to swap. Assignments apply in Machines mode.|По умолчанию Out 1 → head 1. Для перестановки укажи оба выхода. Привязка действует в режиме Machines.
Save assignment|Сохранить привязку
CSV plan|План CSV
Designer data and changes|Данные Designer и изменения
Solo transfer only. Physical signal settings are excluded.|Перенос только в Solo. Настройки физического сигнала не применяются.
Only matching previously exported OBJ models. Screen UID, position and previous OBJ are retained. Reopen Designer if necessary.|Только совпадающие ранее экспортированные OBJ. UID экрана, положение и старый OBJ сохраняются. При необходимости переоткрой Designer.
Position / aim changes the existing projector position and manual aim. Lens settings and roll are preserved unless full calibration is enabled. Warp, masks and calibration points are retained. Clear Position / aim to preserve Designer aiming.|Position / aim обновляет положение и направление существующего проектора; ручное наведение изменится. Оптика и roll сохраняются, если полная калибровка выключена. Warp, маски и точки калибровки не удаляются. Снимите галочку Position / aim, чтобы сохранить наведение Designer.
Hotfix 057P is disabled by default for HTTP 500 diagnostics. Enable separately on a project copy.|Hotfix 057P: выключено по умолчанию для диагностики HTTP 500. Включай отдельно на копии проекта.
Timing supports simple layers with a report saved before changes. Clip → Layer UID links are stored on this Mac. Manual edits after sync trigger a conflict and prevent overwriting.|Timing: только простые слои, с сохранением отчёта до изменения. Связи Clip → Layer UID сохраняются на этом Mac. При ручных изменениях после синхронизации — конфликт, без перезаписи.
Error log · 0|Журнал ошибок · 0
Select a server under Connection before transfer.|Для передачи выбери сервер в разделе подключения.
Select what to transfer. Verify the project and Stage before writing.|Выбери объём переноса. Перед записью проверь проект и Stage.
1 · Selection|1 · Выбор
2 · Review|2 · Проверка
3 · Result|3 · Результат
Stage, media, mapping and Timeline|Сцена, медиа, раскладка и шкала времени
Virtual plan only|Только виртуальный план
Start sync…|Начать синхронизацию…
Back to selection|К выбору разделов
Refresh editor|Обновить редактор
The project changed. Refresh this editor before continuing.|Проект изменился после открытия калибровки. Обнови редактор перед следующей операцией.
New Timeline|Новый Timeline
Length, seconds|Длительность, сек
Assign to multiple screens|Назначить на несколько экранов
Create a transport for the selected Timeline.|Создай транспорт для выбранного Timeline.
Create a transport for the selected Timeline. Transports use independent clocks.|Создай транспорт для выбранного таймлайна. Транспорты имеют независимые часы.
Clear region|Сбросить область
Calibration|Калибровка
Search|Поиск
Select a PNG…|Выбери PNG…
Move selection|Переместить выделение
Choose a region in Mapping.|Выбери Region в Mapping.
Apply draft changes to the project?|Применить изменения черновика к проекту?
Discard and close|Отменить изменения и закрыть
Confirm and close|Подтвердить и закрыть
Unsaved mapping|Несохранённый Mapping
Mapping applied to the project.|Mapping подтверждён и применён к проекту.
Mapping draft discarded.|Черновик Mapping отменён.
Mapping draft updated.|Черновик Mapping обновлён.
Object locked.|Объект заблокирован.
New PNG files added to the Mapping draft.|PNG добавлены в черновик Mapping.
UV template exported|Шаблон UV экспортирован
Direction|Направление
Camera|Камера
View: D3|Вид: D3
View: Legacy|Вид: Legacy
Snap G E|Привязка G E
Roll +90°|Крен +90°
Fit · preserve aspect|Вписать с сохранением пропорций
Stretch · fill screen|Растянуть на весь экран
Designer · connected|Designer · подключён
Designer · checking…|Designer · подключение…
Designer · syncing…|Designer · синхронизация…
Designer · local calculation…|Designer · локальный расчёт…
Designer · unchecked|Designer · не проверен
Sync direction|Направление синхронизации
No errors in this session.|Ошибок в текущем сеансе нет.
Unlock PJ|Снять блокировку PJ
Choose points to evaluate visibility.|Выбери точки для оценки видимости.
D3 folder|Папка D3
Undo|Отменить
Redo|Повторить`;
  for (const row of (pairs+'\n'+messages).split('\n')) {
    const [en,ru] = row.split('|');
    labels.set(en,ru);
  }
  const reverse = new Map([...labels].map(([en,ru]) => [ru,en]));
  reverse.set('Fit · пропорции','Fit · preserve aspect');
  reverse.set('Stretch · весь экран','Stretch · fill screen');
  reverse.set('Сцена','Stage');
  reverse.set('Имя','Name');
  for (const [en,ru] of messages.split('\n').map(line=>line.split('|'))) reverse.set(ru,en);
  const patterns = [
    ['Error log · ', 'Журнал ошибок · '],
    ['Swap contents of output ', 'Обменять содержимое выхода '],
    ['Servers and raster · ', 'Серверы и растр · '],
    ['Server ', 'Сервер '],
    ['Auto Layout · arrange ', 'Auto Layout · расставить '],
    ['Properties · ','Параметры · '],
    ['Time scale: ','Масштаб времени: '],
    ['Model visibility · ','Видимость по модели · '],
  ];
  let language = localStorage.getItem(key) === 'en' ? 'en' : 'ru';
  function translate(value) {
    const source = value.trim(), suffix = source.endsWith(' ▾') ? ' ▾' : '';
    const text = suffix ? source.slice(0,-2) : source;
    for (const pair of patterns) {
      const index = language === 'en' ? 1 : 0;
      if (text.startsWith(pair[index])) return value.replace(pair[index],pair[1-index]);
    }
    if (text.startsWith('Designer · ') && /(?:\. Открыть синхронизацию|\. Open sync)$/.test(text)) {
      return translate(text.split('. ')[0]) + (language === 'en' ? '. Open sync' : '. Открыть синхронизацию');
    }
    for (const [en,ru] of [['visible objects','видимых объектов'],['non-projector objects','объектов помимо проекторов'],['media assets','материалов'],['timelines','шкал']]) {
      const phrase = language === 'en' ? ru : en;
      if (/^\d+ /.test(text) && text.endsWith(' '+phrase)) return value.replace(phrase,language === 'en' ? en : ru);
    }
    const target = (language === 'en' ? reverse : labels).get(text);
    return target ? value.replace(source, target + suffix) : value;
  }
  const selector = '.hyFlow span,.hyRows b,.hyRows small,#status310,#modalBody p,.alpha-specialist-body b,.alpha-specialist-body small,#message,.alpha-sync-inline-status,#alphaSyncErrors pre,.hySteps span,.hySteps button,.alpha-specialist-body p,.alpha-specialist-body h3,.formgrid span,button,summary,h1,h2,h3,label,.heading span,.maphead b,.alpha-mapping-draft strong,.note,[role=status],.alpha-context-menu *,#moveAxis option,#gizmoMode option,.viewbar option,[id$=calKind090] option,.home300 .muted,.muted,.hint,[role=alert],.alpha-specialist-error,.alpha-specialist-stale,option[value],.alpha-view-controls option';
  function update(element) {
    if (!element.matches) return;
    const userContent = element.closest('[data-clip],.pngDrop080 button,.tree-row,[data-object-id],.homeProject300,code,pre,textarea');
    if (element.tagName === 'OPTION' && !element.hasAttribute('value')) {
      if (!element.closest('#mode057,#feedMode058,.viewbar')) return;
      element.value = element.value;
    }
    if (element.tagName === 'OPTION' && (element.value.length > 20 || project.objects.some(o=>o.id===element.value))) return;
    if ((!userContent || element.matches('#alphaSyncErrors pre')) && element.matches(selector)) for (const child of element.childNodes) {
      if (child.nodeType !== 3) continue;
      const next = translate(child.data);
      if (next !== child.data) child.data = next;
    }
    for (const name of ['title','aria-label','placeholder']) {
      const current = element.getAttribute(name);
      if (current && translate(current) !== current) element.setAttribute(name,translate(current));
    }
  }
  function scan(root) {
    update(root);
    root.querySelectorAll?.(selector + ',[title],[aria-label],[placeholder]').forEach(update);
  }
  const documents = new WeakSet();
  function attach(doc) {
    if (documents.has(doc)) return;
    documents.add(doc);
    doc.documentElement.lang = language;
    scan(doc.body);
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData') { if (record.target.parentElement) update(record.target.parentElement); }
        else if (record.type === 'attributes') update(record.target);
        else for (const node of record.addedNodes) {
          if (node.nodeType === 1) scan(node);
          else if (node.parentElement) update(node.parentElement);
        }
      }
    }).observe(doc.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder']});
  }
  const settings = document.querySelector('.global-tools .compactMore050 > summary, .toolbar .compactMore050 > summary');
  const label = document.createElement('label'), picker = document.createElement('select');
  picker.add(new Option('Русский','ru')); picker.add(new Option('English','en'));
  picker.value = language;
  const caption = document.createElement('span');
  caption.textContent = language === 'en' ? 'Language ' : 'Язык ';
  label.append(caption,picker);
  (settings?.nextElementSibling || document.querySelector('#hyTop')).append(label);
  picker.onchange = () => {
    language = picker.value;
    localStorage.setItem(key,language);
    caption.textContent = language === 'en' ? 'Language ' : 'Язык ';
    for (const doc of new Set([document,...[...scope.alphaStageTools.tools.tools.values()].map(tool=>tool.element.ownerDocument)])) {
      doc.documentElement.lang = language;
      scan(doc.body);
    }
    scope.alphaRefreshMenus?.();
  };
  for (const name of ['alert','confirm','prompt']) {
    const original = scope[name].bind(scope);
    scope[name] = (message,...args) => original(translate(String(message)),...args);
  }
  scope.alphaLocale = {attach,translate};
  attach(document);
  scope.alphaRefreshMenus?.();
})(window);
