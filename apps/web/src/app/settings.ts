const PREFIX = "ttb:";

/** UI preferences only; project data never goes to localStorage. */
export function readSetting(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function writeSetting(key: string, value: string): void {
  try {
    localStorage.setItem(PREFIX + key, value);
  } catch {
    // Storage can be unavailable (private mode); preferences are optional.
  }
}
