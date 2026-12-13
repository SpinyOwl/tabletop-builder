import { defineMessages } from "../locale";

export const plyMessages = defineMessages(
  {
    "plies.title": "Слои",
    "plies.add": "Добавить слой над активным",
    "plies.up": "Поднять слой",
    "plies.down": "Опустить слой",
    "plies.solo": "Показывать только активный слой",
    "plies.remove": "Удалить слой (его элементы перейдут на соседний)",
    "plies.newName": "Слой",
    "plies.base": "Основа",
    "plies.implicitHint":
      "Карта из одного слоя. «＋» добавит второй, всё нынешнее станет слоем «Основа».",
    "plies.back": "рубашка",
    "plies.mm": "{n} мм",
    "plies.material.paper": "бумага",
    "plies.material.board": "картон",
    "plies.material.foam": "пенокартон",
    "plies.material.film": "плёнка",
    "problems.plyStrayElement": "«{template}»: элемент «{name}» не лежит ни на одном слое",
    "problems.plyWithoutGroup": "«{template}»: у слоя «{name}» потерялась группа элементов",
    "problems.plyEmpty": "«{template}»: слой «{name}» пуст",
    "problems.plyPartAcross":
      "«{template}»: часть «{name}» лежит на разных слоях и не вырезается одной деталью",
    "problems.plyBackOnFilm":
      "«{template}»: рубашка печатается на прозрачной плёнке слоя «{name}» и будет видна с лица",
  },
  {
    "plies.title": "Layers",
    "plies.add": "Add a layer above the active one",
    "plies.up": "Move layer up",
    "plies.down": "Move layer down",
    "plies.solo": "Show the active layer only",
    "plies.remove": "Delete layer (its elements move to a neighbour)",
    "plies.newName": "Layer",
    "plies.base": "Base",
    "plies.implicitHint":
      "A one-layer card. “＋” adds a second one; everything now becomes layer “Base”.",
    "plies.back": "back",
    "plies.mm": "{n} mm",
    "plies.material.paper": "paper",
    "plies.material.board": "board",
    "plies.material.foam": "foam board",
    "plies.material.film": "film",
    "problems.plyStrayElement": "“{template}”: element “{name}” is on no layer",
    "problems.plyWithoutGroup": "“{template}”: layer “{name}” lost its element group",
    "problems.plyEmpty": "“{template}”: layer “{name}” is empty",
    "problems.plyPartAcross":
      "“{template}”: part “{name}” spans several layers and can't be cut as one piece",
    "problems.plyBackOnFilm":
      "“{template}”: the back is printed on the clear film of layer “{name}” and shows through the face",
  },
);
