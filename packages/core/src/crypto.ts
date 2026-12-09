/**
 * WebCrypto exists in browsers, Node 20+ and Tauri. Typed locally so the core
 * stays on the ES lib without DOM types.
 */
interface WebCryptoLike {
  getRandomValues<T extends Uint8Array>(array: T): T;
  subtle: { digest(algorithm: "SHA-256", data: Uint8Array): Promise<ArrayBuffer> };
}

export const webCrypto = (globalThis as unknown as { crypto: WebCryptoLike }).crypto;
