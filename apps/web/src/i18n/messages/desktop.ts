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
    "watch.reloaded": "Обновлено с диска: {files}",
    "watch.conflictTitle": "Файл изменён на диске",
    "watch.conflictText":
      "Эти файлы изменились снаружи (например, git pull), а в редакторе есть правки к ним, которые ещё не записаны:",
    "watch.conflictHint":
      "«Сохранить мои копией» сохранит ваш вариант проекта в файл .ttb и возьмёт версию с диска.",
    "watch.keepMine": "Оставить мои",
    "watch.saveCopy": "Сохранить мои копией",
    "watch.takeDisk": "Взять с диска",
    "update.check": "Проверить обновления…",
    "update.available": "Доступна версия {version}.",
    "update.install": "Обновить и перезапустить",
    "update.installing": "Загрузка версии {version}…",
    "update.latest": "У вас последняя версия ({version}).",
    "update.failed": "Не удалось обновить: {error}",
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
    "watch.reloaded": "Reloaded from disk: {files}",
    "watch.conflictTitle": "File changed on disk",
    "watch.conflictText":
      "These files changed outside the app (a git pull, say) while the editor has edits to them not yet written:",
    "watch.conflictHint":
      '"Save mine as a copy" saves your version of the project to a .ttb file and takes the disk version.',
    "watch.keepMine": "Keep mine",
    "watch.saveCopy": "Save mine as a copy",
    "watch.takeDisk": "Take the disk version",
    "update.check": "Check for updates…",
    "update.available": "Version {version} is available.",
    "update.install": "Update and restart",
    "update.installing": "Downloading version {version}…",
    "update.latest": "You have the latest version ({version}).",
    "update.failed": "Update failed: {error}",
  },
);
