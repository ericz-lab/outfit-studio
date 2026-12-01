// Outfit Studio server: serves the bundled try-on page and its local API on loopback.
// Bun built-ins only, no dependencies to install: `space app build` packs these files as they are.
import { join } from "node:path";
import page from "./public/index.html";
import { OutfitService } from "./src/api.ts";
import { createSpaceImageGenerator } from "./src/model.ts";
import { LookStore } from "./src/store.ts";

const port = Number(process.env.PORT) || 8710;
const dataDir = process.env.SPACE_APP_DATA_DIR || join(import.meta.dir, "data");

const store = new LookStore(dataDir);
await store.init();
const interrupted = store.markInterrupted();

const generator = createSpaceImageGenerator();
const service = new OutfitService({
  store,
  connected: generator.connected,
  generate: generator.generate,
});

const server = Bun.serve({
  hostname: "127.0.0.1",
  port,
  // Image calls and polling can sit idle longer than Bun's 10s default.
  idleTimeout: 255,
  // Disable Bun's dev hot-reload socket so the Space does not hold an artificial lease.
  development: false,
  // Accept up to 16 MB multipart requests (two optimized images + fields).
  maxRequestBodySize: 16 * 1024 * 1024,
  routes: {
    "/": page,
    "/healthz": new Response("ok"),
    ...service.routes(),
  },
});

console.log(
  `outfit-studio listening on http://127.0.0.1:${port}${generator.connected() ? "" : " (not connected to Space API)"}${interrupted ? ` (marked ${interrupted} interrupted run(s))` : ""}`,
);

const shutdown = () => {
  service.abortAll();
  server.stop(true);
  store.close();
  process.exit(0);
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
