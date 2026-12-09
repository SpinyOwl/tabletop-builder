export type Locale = "ru" | "en";

export const LOCALES: readonly Locale[] = ["ru", "en"];

const ru = {
  "app.title": "Tabletop Builder",
  "app.tagline": "Редактор ассетов для настольных игр: колоды, карты персонажей, поля и жетоны.",
  "theme.auto": "Авто",
  "theme.light": "Светлая",
  "theme.dark": "Тёмная",
  "theme.label": "Тема",
  "lang.label": "Язык",
  "library.title": "Проекты",
  "library.empty": "Проектов пока нет. Библиотека проектов появится на следующем этапе.",
  "library.presets": "Стандартные размеры карт",
  "footer.version": "Версия",
} as const;

export type MessageKey = keyof typeof ru;

const en: Record<MessageKey, string> = {
  "app.title": "Tabletop Builder",
  "app.tagline": "An asset editor for tabletop games: decks, character cards, boards and tokens.",
  "theme.auto": "Auto",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "theme.label": "Theme",
  "lang.label": "Language",
  "library.title": "Projects",
  "library.empty": "No projects yet. The project library arrives in the next stage.",
  "library.presets": "Standard card sizes",
  "footer.version": "Version",
};

export const MESSAGES: Record<Locale, Record<MessageKey, string>> = { ru, en };
