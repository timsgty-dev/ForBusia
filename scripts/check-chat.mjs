// Собирает и запускает check-chat.ts: esbuild уже стоит вместе с vite.
import { build } from "esbuild";

const out = "node_modules/.tmp/check-chat.mjs";
await build({
  entryPoints: ["scripts/check-chat.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: out,
  logLevel: "error",
  define: { "import.meta.env.DEV": "true", "import.meta.env.PROD": "false" },
  loader: { ".mp3": "text", ".aac": "text", ".jpg": "text", ".png": "text", ".css": "empty" },
});
await import(`../${out}`);
