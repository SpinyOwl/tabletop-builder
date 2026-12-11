import { defineMessages } from "../locale";

export const tourMessages = defineMessages(
  {
    "tour.next": "Далее",
    "tour.done": "Готово",
    "tour.skipStep": "Пропустить шаг",
    "tour.close": "Прервать тур",
    "tour.count": "Шаг {n} из {total}",
    "tour.screen": "Обзор этого экрана",
    "tour.editor.tools.title": "Инструменты",
    "tour.editor.tools.text":
      "Выделение {select}, рука {hand} для прокрутки, фигуры, текст и картинки. «+» добавляет готовые элементы.",
    "tour.editor.canvas.title": "Холст",
    "tour.editor.canvas.text":
      "Колесо прокручивает, Ctrl + колесо масштабирует, {fit} вписывает карту. Метки по углам — линии реза, штриховка — вылет.",
    "tour.editor.outline.title": "Слои",
    "tour.editor.outline.text":
      "Стрелки ↑ ↓ меняют порядок наложения, глаз скрывает слой. «Части» — движущиеся детали для Play.",
    "tour.editor.properties.title": "Свойства и данные",
    "tour.editor.properties.text":
      "Размер, цвет и шрифт выделенного слоя. В разделе «Данные» слой привязывается к колонке таблицы или условию.",
    "tour.deck.tools.title": "Панель колоды",
    "tour.deck.tools.text":
      "Поиск по картам, меню «Вид» с группами, порядком, копиями и размером, язык текстов, лицо или рубашка, раздача руки и ссылка на таблицу.",
    "tour.deck.cards.title": "Карты",
    "tour.deck.cards.text":
      "Клик выделяет карту, Enter открывает её крупно ({flip} переворачивает), {more} добавляет копию, {edit} правит шаблон. Правый клик — все действия.",
    "tour.deck.properties.title": "Настройки колоды",
    "tour.deck.properties.text":
      "Шаблон, таблица, колонка копий и рубашка. «Какие строки в колоде» отбирает строки по условию.",
    "tour.table.tools.title": "Панель таблицы",
    "tour.table.tools.text":
      "Поиск по строкам, строки и колонки, язык текстов, меню «Данные» с CSV и переводами, корзина и колоды, которые используют таблицу.",
    "tour.table.grid.title": "Ячейки",
    "tour.table.grid.text":
      "Работает как в электронной таблице: стрелки, {edit} правит ячейку, {fill} заполняет вниз, вставка из Excel.",
    "tour.print.tools.title": "Что печатать",
    "tour.print.tools.text":
      "Слева выберите колоду, шаблон или весь проект; здесь — язык и формат: PDF для печати, PNG карт, листы для Tabletop Simulator.",
    "tour.print.pages.title": "Листы",
    "tour.print.pages.text":
      "Предпросмотр точно как в PDF. Клик открывает лист крупно с масштабом.",
    "tour.print.properties.title": "Профиль печати",
    "tour.print.properties.text":
      "Бумага, поля, зазор, вылет, метки реза и двусторонняя печать с калибровкой.",
    "tour.play.view.title": "Режим Play",
    "tour.play.view.text":
      "Крутите диски и двигайте ползунки мышью или стрелками. Проект при этом не меняется, «Сбросить» вернёт всё назад.",
    "tour.start": "Обучающий тур",
    "tour.resume": "Продолжить тур (шаг {n})",
    "tour.welcome.title": "Добро пожаловать в Tabletop Builder",
    "tour.welcome.text":
      "Короткий тур (≈2 минуты) откроет демо-проект и покажет главное: дерево проекта, редактор, таблицы, колоды, Play и печать. Пройти его снова можно в любой момент: ☰ → Справка.",
    "tour.welcome.start": "Начать тур",
    "tour.welcome.skip": "Пропустить",
    "tour.finished.title": "Тур пройден",
    "tour.finished.text":
      "Оставить демо-проект в библиотеке, чтобы поэкспериментировать, или удалить его?",
    "tour.finished.keep": "Оставить демо",
    "tour.finished.delete": "Удалить демо",
    "tour.intro.title": "Это демо-проект",
    "tour.intro.text":
      "В нём есть всё, что умеет приложение: колоды, жетоны, доски, движущиеся части. Пройдёмся по главному — это пара минут.",
    "tour.tree.title": "Дерево проекта",
    "tour.tree.text":
      "Здесь всё, из чего состоит игра, в четырёх разделах: шаблоны (карты, жетоны, доски), данные (таблицы, картинки), сборка (колоды) и печать. «+» у раздела добавляет новое, правый клик открывает действия.",
    "tour.canvas.title": "Редактор шаблона",
    "tour.canvas.text":
      "Это шаблон карты на коврике с миллиметровой сеткой. Край карты — линия реза, штриховка за ним — вылет под обрез.",
    "tour.tools.title": "Инструменты",
    "tour.tools.text":
      "Выделение {select}, прямоугольник {rect}, текст {text} и другие. Клавиши можно поменять в «Горячих клавишах».",
    "tour.tabs.title": "Вкладки",
    "tour.tabs.text":
      "Каждый открытый ресурс — вкладка. Одиночный клик открывает предпросмотр, двойной закрепляет вкладку.",
    "tour.outline.title": "Слои",
    "tour.outline.text":
      "Структура карты: фигуры, текст, группы. Порядок здесь — порядок наложения на карте.",
    "tour.inspector.title": "Свойства",
    "tour.inspector.text":
      "Размеры, цвета и шрифт выделенного. Текст вида {{Название}} берёт значение из колонки таблицы.",
    "tour.table.title": "Таблица",
    "tour.table.text":
      "Каждая строка — карта колоды. Колонки подставляются в шаблон, «Копии» задаёт число копий.",
    "tour.deck.title": "Колода",
    "tour.deck.text":
      "Шаблон плюс таблица дают готовые карты. Можно смотреть лицо, рубашку или обе стороны и открыть карту крупно.",
    "tour.play.title": "Попробуйте Play",
    "tour.play.text":
      "У героя есть диск здоровья. Нажмите «Играть» или {play}, чтобы покрутить его как в настоящей игре.",
    "tour.playing.title": "Режим Play",
    "tour.playing.text":
      "Здесь движущиеся части работают: крутите диск, двигайте ползунки. Проект при этом не меняется.",
    "tour.print.title": "Печать",
    "tour.print.text":
      "Профиль печати раскладывает карты на листы: бумага, поля, метки реза, двусторонняя печать.",
    "tour.export.title": "Экспорт",
    "tour.export.text": "PDF для печати или PNG по одному шаблону — кнопка «Экспорт» или {export}.",
    "tour.search.title": "Поиск и команды",
    "tour.search.text":
      "{palette} находит любой ресурс или команду. Тур можно пройти снова: ☰ → Справка → «Обучающий тур».",
  },
  {
    "tour.next": "Next",
    "tour.done": "Done",
    "tour.skipStep": "Skip step",
    "tour.close": "Stop the tour",
    "tour.count": "Step {n} of {total}",
    "tour.screen": "Tour of this screen",
    "tour.editor.tools.title": "Tools",
    "tour.editor.tools.text":
      "Select {select}, hand {hand} to pan, shapes, text and images. “+” adds ready-made elements.",
    "tour.editor.canvas.title": "Canvas",
    "tour.editor.canvas.text":
      "The wheel scrolls, Ctrl + wheel zooms, {fit} fits the card. Corner marks are cut lines, the hatching is the bleed.",
    "tour.editor.outline.title": "Layers",
    "tour.editor.outline.text":
      "The ↑ ↓ arrows change the stacking order, the eye hides a layer. “Parts” are the moving pieces for Play.",
    "tour.editor.properties.title": "Properties and data",
    "tour.editor.properties.text":
      "Size, colour and font of the selected layer. The “Data” section binds a layer to a table column or a condition.",
    "tour.deck.tools.title": "Deck tool bar",
    "tour.deck.tools.text":
      "Search the cards, the View menu with groups, order, copies and size, text language, face or back, deal a hand and a link to the table.",
    "tour.deck.cards.title": "Cards",
    "tour.deck.cards.text":
      "A click selects a card, Enter opens it large ({flip} turns it over), {more} adds a copy, {edit} edits the template. Right click for every action.",
    "tour.deck.properties.title": "Deck settings",
    "tour.deck.properties.text":
      "Template, table, copies column and back. “Which rows are in the deck” picks rows by a condition.",
    "tour.table.tools.title": "Table tool bar",
    "tour.table.tools.text":
      "Search the rows, rows and columns, text language, the Data menu with CSV and translations, the trash and the decks that use the table.",
    "tour.table.grid.title": "Cells",
    "tour.table.grid.text":
      "Works like a spreadsheet: arrows, {edit} edits a cell, {fill} fills down, paste from Excel.",
    "tour.print.tools.title": "What to print",
    "tour.print.tools.text":
      "Pick a deck, a template or the whole project on the left; here, the language and the format: PDF for print, card PNGs, Tabletop Simulator sheets.",
    "tour.print.pages.title": "Sheets",
    "tour.print.pages.text":
      "The preview matches the PDF exactly. A click opens a sheet large with zoom.",
    "tour.print.properties.title": "Print profile",
    "tour.print.properties.text":
      "Paper, margins, gap, bleed, cut marks and double-sided printing with calibration.",
    "tour.play.view.title": "Play mode",
    "tour.play.view.text":
      "Turn dials and move sliders with the mouse or arrows. The project doesn't change; “Reset” puts everything back.",
    "tour.start": "Guided tour",
    "tour.resume": "Resume tour (step {n})",
    "tour.welcome.title": "Welcome to Tabletop Builder",
    "tour.welcome.text":
      "A short tour (≈2 minutes) opens a demo project and shows the essentials: the project tree, editor, tables, decks, Play and print. Take it again any time from ☰ → Help.",
    "tour.welcome.start": "Start tour",
    "tour.welcome.skip": "Skip",
    "tour.finished.title": "Tour complete",
    "tour.finished.text": "Keep the demo project in the library to experiment with, or delete it?",
    "tour.finished.keep": "Keep demo",
    "tour.finished.delete": "Delete demo",
    "tour.intro.title": "This is a demo project",
    "tour.intro.text":
      "It has everything the app can do: decks, tokens, boards, moving parts. Let's walk through the essentials — it takes a couple of minutes.",
    "tour.tree.title": "Project tree",
    "tour.tree.text":
      "Everything your game is made of, in four sections: templates (cards, tokens, boards), data (tables, images), build (decks) and print. A section’s “+” adds something new, right click opens actions.",
    "tour.canvas.title": "Template editor",
    "tour.canvas.text":
      "A card template on a cutting mat with a millimetre grid. The card edge is the cut line, the hatching beyond it is the bleed.",
    "tour.tools.title": "Tools",
    "tour.tools.text":
      "Select {select}, rectangle {rect}, text {text} and more. Keys can be changed in Hotkeys.",
    "tour.tabs.title": "Tabs",
    "tour.tabs.text":
      "Every open resource is a tab. A single click opens a preview, a double click keeps the tab.",
    "tour.outline.title": "Layers",
    "tour.outline.text":
      "The card's structure: shapes, text, groups. The order here is the stacking order on the card.",
    "tour.inspector.title": "Properties",
    "tour.inspector.text":
      "Size, colours and font of the selection. Text like {{Name}} takes its value from a table column.",
    "tour.table.title": "Table",
    "tour.table.text":
      "Each row is a card of the deck. Columns fill the template, “Copies” sets how many copies to make.",
    "tour.deck.title": "Deck",
    "tour.deck.text":
      "A template plus a table make finished cards. Show faces, backs or both, and open a card large.",
    "tour.play.title": "Try Play",
    "tour.play.text":
      "The hero has a health dial. Press Play or {play} to turn it like in a real game.",
    "tour.playing.title": "Play mode",
    "tour.playing.text":
      "Moving parts work here: turn dials, move sliders. The project itself doesn't change.",
    "tour.print.title": "Print",
    "tour.print.text":
      "A print profile lays cards out on sheets: paper, margins, cut marks, double-sided printing.",
    "tour.export.title": "Export",
    "tour.export.text": "PDF for print or PNG per template — the Export button or {export}.",
    "tour.search.title": "Search and commands",
    "tour.search.text":
      "{palette} finds any resource or command. Take the tour again from ☰ → Help → “Guided tour”.",
  },
);
