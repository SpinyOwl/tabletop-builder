import { defineMessages } from "../locale";

export const plyMessages = defineMessages(
  {
    "problems.plyStrayElement": "«{template}»: элемент «{name}» не лежит ни на одном слое",
    "problems.plyWithoutGroup": "«{template}»: у слоя «{name}» потерялась группа элементов",
    "problems.plyEmpty": "«{template}»: слой «{name}» пуст",
    "problems.plyPartAcross":
      "«{template}»: часть «{name}» лежит на разных слоях и не вырезается одной деталью",
    "problems.plyBackOnFilm":
      "«{template}»: рубашка печатается на прозрачной плёнке слоя «{name}» и будет видна с лица",
  },
  {
    "problems.plyStrayElement": "“{template}”: element “{name}” is on no layer",
    "problems.plyWithoutGroup": "“{template}”: layer “{name}” lost its element group",
    "problems.plyEmpty": "“{template}”: layer “{name}” is empty",
    "problems.plyPartAcross":
      "“{template}”: part “{name}” spans several layers and can't be cut as one piece",
    "problems.plyBackOnFilm":
      "“{template}”: the back is printed on the clear film of layer “{name}” and shows through the face",
  },
);
