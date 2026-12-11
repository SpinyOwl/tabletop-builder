import type { Monaco } from "./monaco";

const STRING = /"(?:[^"\\]|\\.)*"/;

/**
 * JSON colouring for source tabs. A Monarch grammar instead of Monaco's JSON
 * feature: the tabs are read-only, so its 130 KB validation worker buys nothing.
 */
export function registerJson(monaco: Monaco): void {
  monaco.languages.register({ id: "json", extensions: [".json"] });
  monaco.languages.setMonarchTokensProvider("json", {
    tokenizer: {
      root: [
        [new RegExp(`${STRING.source}(?=\\s*:)`), "string.key.json"],
        [STRING, "string.value.json"],
        [/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/, "number"],
        [/\b(?:true|false|null)\b/, "keyword.json"],
        [/[{}[\]]/, "@brackets"],
        [/[,:]/, "delimiter"],
      ],
    },
  });
  monaco.languages.setLanguageConfiguration("json", {
    brackets: [
      ["{", "}"],
      ["[", "]"],
    ],
  });
}
