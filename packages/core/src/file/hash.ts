import { webCrypto } from "../crypto";

/** SHA-256 of bytes as lowercase hex. Uses WebCrypto (browser, Node 20+, Tauri). */
export async function sha256Hex(data: Uint8Array): Promise<string> {
  const digest = await webCrypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
