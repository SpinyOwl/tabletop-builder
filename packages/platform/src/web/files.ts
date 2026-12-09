import type { FileAccess, PickedFile } from "../index";

async function toPicked(file: File): Promise<PickedFile> {
  return { name: file.name, type: file.type, data: new Uint8Array(await file.arrayBuffer()) };
}

/** File input fallback: works in every browser. */
function pickWithInput(accept: string[], multiple: boolean): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept.join(",");
    input.multiple = multiple;
    input.addEventListener("change", () => resolve([...(input.files ?? [])]));
    input.addEventListener("cancel", () => resolve([]));
    input.click();
  });
}

export const webFiles: FileAccess = {
  async pick({ accept, multiple = false }) {
    const files = await pickWithInput(accept, multiple);
    return Promise.all(files.map(toPicked));
  },

  async saveAs(suggestedName, data, mime) {
    const blob = new Blob([data as Uint8Array<ArrayBuffer>], { type: mime });
    const picker = (
      globalThis as {
        showSaveFilePicker?: (o: { suggestedName: string }) => Promise<{
          createWritable(): Promise<{ write(b: Blob): Promise<void>; close(): Promise<void> }>;
        }>;
      }
    ).showSaveFilePicker;
    if (picker) {
      try {
        const handle = await picker({ suggestedName });
        const w = await handle.createWritable();
        await w.write(blob);
        await w.close();
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        // Fall through to a download when the picker is blocked.
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = suggestedName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },
};
