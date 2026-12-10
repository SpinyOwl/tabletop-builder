import type { FileAccess } from "../index";
import type { DesktopApi, DialogFilter } from "./api";
import { baseName, mimeOf } from "./paths";

/** Dialog filters from an `accept` list: extensions count, MIME types are dropped. */
export function acceptFilters(accept: readonly string[]): DialogFilter[] {
  const extensions = accept.filter((a) => a.startsWith(".")).map((a) => a.slice(1));
  return extensions.length ? [{ name: extensions.join(", "), extensions }] : [];
}

const asList = (picked: string | string[] | null): string[] =>
  picked === null ? [] : Array.isArray(picked) ? picked : [picked];

/** Files through the native open and save dialogs. */
export function createDesktopFiles({ fs, dialog }: DesktopApi): FileAccess {
  return {
    async pick({ accept, multiple = false }) {
      const paths = asList(await dialog.open({ multiple, filters: acceptFilters(accept) }));
      return Promise.all(
        paths.map(async (path) => {
          const name = baseName(path);
          return { name, type: mimeOf(name), data: await fs.readFile(path) };
        }),
      );
    },
    async saveAs(suggestedName, data) {
      const dot = suggestedName.lastIndexOf(".");
      const filters = dot > 0 ? acceptFilters([suggestedName.slice(dot)]) : [];
      const path = await dialog.save({ defaultPath: suggestedName, filters });
      if (path) await fs.writeFile(path, data);
    },
  };
}
