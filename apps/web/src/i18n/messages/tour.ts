import { defineMessages } from "../locale";

export const tourMessages = defineMessages(
  {
    "tour.next": "Далее",
    "tour.done": "Готово",
    "tour.skipStep": "Пропустить шаг",
    "tour.close": "Прервать тур",
    "tour.count": "Шаг {n} из {total}",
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
      "Здесь всё, из чего состоит игра: колоды, компоненты, таблицы, доски и профили печати. «+» добавляет новое, правый клик открывает действия.",
    "tour.canvas.title": "Редактор компонента",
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
    "tour.export.text":
      "PDF для печати или PNG по одному компоненту — кнопка «Экспорт» или {export}.",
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
      "Everything your game is made of: decks, components, tables, boards and print profiles. “+” adds something new, right click opens actions.",
    "tour.canvas.title": "Component editor",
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
    "tour.export.text": "PDF for print or PNG per component — the Export button or {export}.",
    "tour.search.title": "Search and commands",
    "tour.search.text":
      "{palette} finds any resource or command. Take the tour again from ☰ → Help → “Guided tour”.",
  },
);
