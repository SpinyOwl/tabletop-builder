import { relaunch } from "@tauri-apps/plugin-process";
import { check } from "@tauri-apps/plugin-updater";
import type { AppUpdates } from "../index";

/** Releases from GitHub (`plugins.updater` in tauri.conf.json), checked against the release key. */
export const tauriUpdates: AppUpdates = {
  async check() {
    const update = await check();
    if (!update) return null;
    return {
      version: update.version,
      notes: update.body,
      async install() {
        await update.downloadAndInstall();
        await relaunch();
      },
    };
  },
};
