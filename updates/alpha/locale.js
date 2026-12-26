/* Translate UI captions only. Names, file paths and form values are project data. */
(function (scope) {
  'use strict';
  const key = 'alpha.ui.language';
  const labels = new Map(Object.entries(scope.alphaLabels || {}));
  const pairs = `Settings|Настройки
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
  for (const row of pairs.split('\n')) {
    const [en,ru] = row.split('|');
    labels.set(en,ru);
  }
  const reverse = new Map([...labels].map(([en,ru]) => [ru,en]));
  let language = localStorage.getItem(key) === 'en' ? 'en' : 'ru';
  function translate(value) {
    const source = value.trim(), suffix = source.endsWith(' ▾') ? ' ▾' : '';
    const text = suffix ? source.slice(0,-2) : source;
    const prefixes = [['Properties · ','Параметры · '],['Time scale: ','Масштаб времени: '],['Model visibility · ','Видимость по модели · ']];
    for (const pair of prefixes) {
      const index = language === 'en' ? 1 : 0;
      if (text.startsWith(pair[index])) return value.replace(pair[index],pair[1-index]);
    }
    const target = (language === 'en' ? reverse : labels).get(text);
    return target ? value.replace(source, target + suffix) : value;
  }
  const selector = 'button,summary,h1,h2,h3,label,.heading span,.maphead b,.alpha-mapping-draft strong,.note,[role=status],.alpha-context-menu *,#moveAxis option,#gizmoMode option,.viewbar option,[id$=calKind090] option,.home300 .muted';
  function update(element) {
    if (!element.matches || element.closest('[data-clip],.pngDrop080 button,.tree-row,[data-object-id],.homeProject300,code,pre,textarea')) return;
    if (element.matches(selector)) for (const child of element.childNodes) {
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
  label.append('Язык / Language ',picker);
  (settings?.nextElementSibling || document.querySelector('#hyTop')).append(label);
  picker.onchange = () => {
    language = picker.value;
    localStorage.setItem(key,language);
    for (const doc of new Set([document,...[...scope.alphaStageTools.tools.tools.values()].map(tool=>tool.element.ownerDocument)])) {
      doc.documentElement.lang = language;
      scan(doc.body);
    }
    scope.alphaRefreshMenus?.();
  };
  scope.alphaLocale = {attach,translate};
  attach(document);
  scope.alphaRefreshMenus?.();
})(window);
