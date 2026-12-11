import type { ContentLang } from "./presetText";

/** Fields of the character sheet preset ({{Name}}, {{Health}}…) and its stat captions. */
export type SheetField = "Name" | "Class" | "Health" | "Mana" | "Speed" | "Abilities";

/** Every name and sample value of the demo project, "Forest Wardens", in one language. */
export interface DemoText {
  spells: string;
  heroes: string;
  translations: string;
  back: { name: string; title: string };
  legendary: { name: string; column: string; card: string };
  quests: {
    name: string;
    kind: string;
    reward: string;
    columns: { name: string; reward: string; text: string; count: string };
    rows: readonly [name: string, reward: number, text: string, count: number][];
  };
  sheets: {
    name: string;
    template: string;
    xp: string;
    fields: Readonly<Record<SheetField, string>>;
    rows: readonly (readonly [string, string, number, number, number, string])[];
  };
  standees: string;
  standee: string;
  resources: {
    name: string;
    columns: { name: string; count: string };
    rows: readonly [name: string, count: number][];
  };
  tokens: { camp: string; shield: string; warden: string };
  extras: {
    edition: string;
    portrait: string;
    keywords: readonly (readonly [name: string, reminder: string])[];
  };
  boards: { map: string; cells: string; arena: string; track: string };
  terrains: { meadow: string; forest: string; water: string; mountains: string };
  places: { village: string; tower: string; ruins: string; grove: string };
}

export const DEMO_TEXT: Readonly<Record<ContentLang, DemoText>> = {
  en: {
    spells: "Spells",
    heroes: "Heroes",
    translations: "Translations",
    back: { name: "Card back", title: "Forest Wardens" },
    legendary: { name: "Legendary spell", column: "Template", card: "Ice wall" },
    quests: {
      name: "Quests",
      kind: "Quest",
      reward: "Reward",
      columns: { name: "Name", reward: "Reward", text: "Text", count: "Count" },
      rows: [
        [
          "Lost cub",
          2,
          "Follow the :paw: tracks into the :earth: hills and bring the cub home.",
          2,
        ],
        ["Wolf pack", 3, "Drive the wolves away from the village. :sword:", 1],
        ["Old well", 1, "Clear the :water: well; pay the keeper an :acorn:.", 2],
      ],
    },
    sheets: {
      name: "Characters",
      template: "Character sheet",
      xp: "XP",
      fields: {
        Name: "Name",
        Class: "Class",
        Health: "Health",
        Mana: "Mana",
        Speed: "Speed",
        Abilities: "Abilities",
      },
      rows: [
        [
          "Elda",
          "Ranger",
          7,
          3,
          5,
          "{{keyword:Volley}} — hit two foes in a row.\nMoves through forest freely.",
        ],
        [
          "Borin",
          "Druid",
          5,
          6,
          3,
          "{{keyword:Root}} — a foe skips its move.\nHeals 1 :heart: on meadows.",
        ],
      ],
    },
    standees: "Hero standees",
    standee: "Hero standee",
    resources: {
      name: "Resources",
      columns: { name: "Name", count: "Count" },
      rows: [
        ["Gold", 10],
        ["Wood", 8],
        ["Stone", 6],
      ],
    },
    tokens: { camp: "Camp", shield: "Shield", warden: "Warden" },
    extras: {
      edition: "Demo edition",
      portrait: "Portrait",
      keywords: [
        ["Volley", "Attack two foes standing in a row."],
        ["Root", "The foe skips its next move."],
      ],
    },
    boards: { map: "Forest map", cells: "Map cells", arena: "Arena", track: "Score track" },
    terrains: { meadow: "Meadow", forest: "Forest", water: "Water", mountains: "Mountains" },
    places: { village: "Village", tower: "Tower", ruins: "Ruins", grove: "Grove" },
  },
  ru: {
    spells: "Заклинания",
    heroes: "Герои",
    translations: "Переводы",
    back: { name: "Рубашка", title: "Стражи леса" },
    legendary: { name: "Легендарное заклинание", column: "Шаблон", card: "Ледяная стена" },
    quests: {
      name: "Задания",
      kind: "Задание",
      reward: "Награда",
      columns: { name: "Название", reward: "Награда", text: "Текст", count: "Копии" },
      rows: [
        [
          "Потерянный медвежонок",
          2,
          "Идите по :paw: следам в :earth: холмы и верните медвежонка.",
          2,
        ],
        ["Волчья стая", 3, "Прогоните волков от деревни. :sword:", 1],
        ["Старый колодец", 1, "Очистите :water: колодец, отдайте смотрителю :acorn:.", 2],
      ],
    },
    sheets: {
      name: "Персонажи",
      template: "Лист персонажа",
      xp: "Опыт",
      fields: {
        Name: "Имя",
        Class: "Класс",
        Health: "Здоровье",
        Mana: "Мана",
        Speed: "Скорость",
        Abilities: "Способности",
      },
      rows: [
        [
          "Эльда",
          "Следопыт",
          7,
          3,
          5,
          "{{keyword:Залп}} — бьёт двух врагов в ряд.\nСвободно ходит по лесу.",
        ],
        [
          "Борин",
          "Друид",
          5,
          6,
          3,
          "{{keyword:Корни}} — враг пропускает ход.\nНа лугах лечит 1 :heart:.",
        ],
      ],
    },
    standees: "Фигурки героев",
    standee: "Фигурка героя",
    resources: {
      name: "Ресурсы",
      columns: { name: "Название", count: "Копии" },
      rows: [
        ["Золото", 10],
        ["Дерево", 8],
        ["Камень", 6],
      ],
    },
    tokens: { camp: "Лагерь", shield: "Щит", warden: "Страж" },
    extras: {
      edition: "Демо-издание",
      portrait: "Портрет",
      keywords: [
        ["Залп", "Атакуйте двух врагов, стоящих в ряд."],
        ["Корни", "Враг пропускает следующий ход."],
      ],
    },
    boards: { map: "Карта леса", cells: "Клетки карты", arena: "Арена", track: "Дорожка очков" },
    terrains: { meadow: "Луг", forest: "Лес", water: "Вода", mountains: "Горы" },
    places: { village: "Деревня", tower: "Башня", ruins: "Руины", grove: "Роща" },
  },
};
