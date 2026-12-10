import { defineMessages } from "../locale";

/** Strings only the desktop app shows. */
export const desktopMessages = defineMessages(
  {
    "unpack.title": "Открыть «{name}»",
    "unpack.intro":
      "В приложении проект живёт папкой, поэтому файл .ttb распаковывается в папку — сам файл не меняется.",
    "unpack.folder": "Распаковать в папку",
    "unpack.choose": "Выбрать…",
    "unpack.checked": "Проверено: проект «{name}», {count} файлов, хэши картинок совпадают.",
    "unpack.checkedMissing":
      "Проверено: проект «{name}», {count} файлов; {missing} картинок нет или они повреждены — проект откроется без них.",
    "unpack.checking": "Проверяю файл…",
    "unpack.failed": "Не удалось прочитать «{name}»: {error}",
    "unpack.notEmpty": "В этой папке уже есть файлы. Выбери пустую или новую папку.",
    "unpack.submit": "Распаковать и открыть",
  },
  {
    "unpack.title": 'Open "{name}"',
    "unpack.intro":
      "In the app a project lives as a folder, so the .ttb file is unpacked into a folder; the file itself is not changed.",
    "unpack.folder": "Unpack into folder",
    "unpack.choose": "Choose…",
    "unpack.checked": 'Checked: project "{name}", {count} files, image hashes match.',
    "unpack.checkedMissing":
      'Checked: project "{name}", {count} files; {missing} images are absent or damaged, the project opens without them.',
    "unpack.checking": "Checking the file…",
    "unpack.failed": 'Could not read "{name}": {error}',
    "unpack.notEmpty": "This folder already holds files. Choose an empty or a new folder.",
    "unpack.submit": "Unpack and open",
  },
);
