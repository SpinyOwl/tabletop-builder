import type { Template } from "../model/template";
import type { Node } from "../model/node";
import type { Project } from "../model/project";
import { parseRichText, richTextToMarkup } from "../model/richtext";
import { walk } from "../model/tree";

/** Language presets write their names and sample data in: the UI language when created. */
export type ContentLang = "en" | "ru";

/**
 * Russian names of the layers, parts and resources presets create. Only names
 * people read are translated: nothing looks layers or resources up by name.
 */
const RU_NAMES: Readonly<Record<string, string>> = {
  Face: "Лицо",
  Back: "Рубашка",
  Background: "Фон",
  Frame: "Рамка",
  Border: "Кайма",
  Name: "Название",
  Cost: "Цена",
  Text: "Текст",
  Hint: "Подсказка",
  Art: "Иллюстрация",
  "Cost gem": "Камень цены",
  Panel: "Плашка",
  Banner: "Лента",
  Divider: "Разделитель",
  "Name plate": "Табличка имени",
  "Attack bg": "Фон атаки",
  "Health bg": "Фон здоровья",
  Abilities: "Способности",
  Ring: "Кольцо",
  Token: "Жетон",
  Tokens: "Жетоны",
  Wounded: "Ранен",
  Map: "Карта",
  "Score track": "Дорожка очков",
  Dial: "Диск",
  Disc: "Круг",
  Numbers: "Числа",
  Number: "Число",
  Cover: "Крышка",
  Window: "Окно",
  Backing: "Подложка",
  Base: "Основа",
  Slider: "Ползунок",
  Strip: "Полоса",
  Values: "Значения",
  "Health dial": "Диск здоровья",
  Hero: "Герой",
  Heroes: "Герои",
  Character: "Персонаж",
  Board: "Поле",
  Deck: "Колода",
  Spells: "Заклинания",
  "Spell card": "Карта заклинания",
  HTML: "HTML",
  Rectangle: "Прямоугольник",
  Ellipse: "Эллипс",
  Gear: "Шестерня",
  Grid: "Сетка",
  Track: "Дорожка",
  Pips: "Точки",
  Pip: "Точка",
  Arc: "Дуга",
  "Text on arc": "Текст по дуге",
  Fold: "Сгиб",
  Front: "Перед",
  "Back name": "Имя сзади",
  "Top base": "Верхняя подставка",
  "Bottom base": "Нижняя подставка",
  Logo: "Логотип",
  Edition: "Издание",
  Class: "Класс",
  Health: "Здоровье",
  "Health box": "Поле здоровья",
  "Health value": "Значение здоровья",
  Mana: "Мана",
  "Mana box": "Поле маны",
  "Mana value": "Значение маны",
  Speed: "Скорость",
  "Speed box": "Поле скорости",
  "Speed value": "Значение скорости",
  "Abilities text": "Текст способностей",
  XP: "Опыт",
  Value: "Значение",
  "Shape outline": "Контур формы",
  "Fold line": "Линия сгиба",
  "Cut line": "Линия реза",
  Hole: "Вырез",
};

/** A preset's English name in `lang`; names without a translation stay as they are. */
export function localName(name: string, lang: ContentLang): string {
  return lang === "ru" ? (RU_NAMES[name] ?? name) : name;
}

/** Renames freshly built layers and everything inside them into `lang`. */
export function localizeNodes<T extends Node>(nodes: T[], lang: ContentLang): T[] {
  if (lang === "en") return nodes;
  for (const node of nodes) walk(node, (n) => void (n.name = n.name && localName(n.name, lang)));
  return nodes;
}

/** Renames a freshly built template's layers, parts and itself into `lang`. */
export function localizeTemplate(template: Template, lang: ContentLang): Template {
  if (lang === "en") return template;
  template.name = localName(template.name, lang);
  localizeNodes(template.back ? [template.face, template.back] : [template.face], lang);
  for (const part of template.parts) part.name = localName(part.name, lang);
  for (const ply of template.plies) ply.name = localName(ply.name, lang);
  return template;
}

/** Renames everything a project preset created into `lang`: templates, decks, tables. */
export function localizeProject(project: Project, lang: ContentLang): Project {
  if (lang === "en") return project;
  for (const c of project.templates) localizeTemplate(c, lang);
  for (const d of project.decks) d.name = localName(d.name, lang);
  for (const t of project.tables) t.name = localName(t.name, lang);
  return project;
}

/** Rewrites the markup of every text layer of the template, e.g. to rename the fields it shows. */
export function rewriteTexts(template: Template, rewrite: (markup: string) => string): void {
  const sides = template.back ? [template.face, template.back] : [template.face];
  for (const side of sides)
    walk(side, (n) => {
      if (n.type === "text") n.content = parseRichText(rewrite(richTextToMarkup(n.content)));
    });
}

/** Points {{From}} at {{To}} for each pair; a layer showing just "From" now shows "To". */
export const renameFields = (names: Readonly<Record<string, string>>) => (markup: string) =>
  Object.entries(names).reduce(
    (m, [from, to]) => (m === from ? to : m.replaceAll(`{{${from}}}`, `{{${to}}}`)),
    markup,
  );

/** Sample deck table: column names, three cards and the template's name. */
export interface StarterText {
  columns: { name: string; cost: string; text: string; count: string };
  rows: readonly [name: string, cost: number, text: string, count: number][];
  template(deck: string): string;
}

export const STARTER_TEXT: Readonly<Record<ContentLang, StarterText>> = {
  en: {
    columns: { name: "Name", cost: "Cost", text: "Text", count: "Count" },
    rows: [
      ["Fireball", 3, "Deal 4 damage. :fire:", 2],
      ["Heal", 2, "Restore 3 HP.", 3],
      ["Ice wall", 4, "Block for **1 turn**.", 1],
    ],
    template: (deck) => `${deck} template`,
  },
  ru: {
    columns: { name: "Название", cost: "Цена", text: "Текст", count: "Копии" },
    rows: [
      ["Огненный шар", 3, "Наносит 4 урона. :fire:", 2],
      ["Лечение", 2, "Восстанавливает 3 здоровья.", 3],
      ["Ледяная стена", 4, "Защищает **1 ход**.", 1],
    ],
    template: (deck) => `Шаблон «${deck}»`,
  },
};

/** Sample "hero with a dial": columns, heroes and the hint under the name. */
export interface HeroText {
  columns: { name: string; health: string; count: string };
  heroes: readonly [name: string, health: number][];
  hint: string;
}

export const HERO_TEXT: Readonly<Record<ContentLang, HeroText>> = {
  en: {
    columns: { name: "Name", health: "Health", count: "Count" },
    heroes: [
      ["Knight", 9],
      ["Rogue", 6],
      ["Mage", 4],
    ],
    hint: "Turn the dial to track health.",
  },
  ru: {
    columns: { name: "Имя", health: "Здоровье", count: "Копии" },
    heroes: [
      ["Рыцарь", 9],
      ["Разбойник", 6],
      ["Маг", 4],
    ],
    hint: "Крутите диск, чтобы отмечать здоровье.",
  },
};
