import { webcrypto } from "node:crypto";

// The vmThreads pool gives each test file jsdom's crypto, which lacks
// SubtleCrypto. Use Node's WebCrypto, as browsers and Tauri provide it.
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
}
