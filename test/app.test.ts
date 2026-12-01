import { afterEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { OutfitService } from "../src/api.ts";
import { buildTryOnPrompt } from "../src/prompt.ts";
import { LookStore, sniffImageMime } from "../src/store.ts";

// Minimal valid 1x1 PNG (67 bytes)
const PNG_1X1 = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

// Different minimal PNG (with trailing harmless tEXt bytes so sha256 differs)
const PNG_RESULT = new Uint8Array([...PNG_1X1, 0x00]);

const dirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "outfit-studio-test-"));
  dirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (dirs.length) {
    const dir = dirs.pop()!;
    await rm(dir, { recursive: true, force: true });
  }
});

describe("prompt builder", () => {
  test("references img1 and img2 when garment reference is provided", () => {
    const prompt = buildTryOnPrompt({
      hasGarmentRef: true,
      prompt: "Make the sleeves slightly looser",
      area: "full",
      keepBackground: true,
    });
    expect(prompt).toContain("img1");
    expect(prompt).toContain("img2");
    expect(prompt).toContain("Make the sleeves slightly looser");
    expect(prompt).toContain("ENTIRE original background");
  });

  test("omits img2 when prompt-only try-on is requested", () => {
    const prompt = buildTryOnPrompt({
      hasGarmentRef: false,
      prompt: "换成法式碎花连衣裙",
      area: "top",
      keepBackground: false,
    });
    expect(prompt).toContain("img1");
    expect(prompt).not.toContain("img2");
    expect(prompt).toContain("换成法式碎花连衣裙");
    expect(prompt).toContain("ONLY the upper-body garment");
  });
});

describe("store and API flow", () => {
  test("sniffs valid PNG and rejects non-image bytes", () => {
    expect(sniffImageMime(PNG_1X1)).toBe("image/png");
    expect(sniffImageMime(new TextEncoder().encode("not an image"))).toBeNull();
  });

  test("runs end-to-end try-on, serves files, exposes widget, and cleans up on delete", async () => {
    const dir = await makeTempDir();
    const store = new LookStore(dir);
    await store.init();

    let seenImages = 0;
    const service = new OutfitService({
      store,
      connected: () => true,
      generate: async (req) => {
        seenImages = req.images.length;
        return {
          ok: true,
          image: PNG_RESULT,
          text: "Generated floral dress look",
          model: "codex/intermediate",
          runtime: "codex",
        };
      },
    });

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      routes: {
        "/healthz": new Response("ok"),
        ...service.routes(),
      },
    });

    try {
      const base = `http://127.0.0.1:${server.port}`;

      // Missing inputs rejected with 400
      const emptyForm = new FormData();
      const badRes = await fetch(`${base}/api/looks`, { method: "POST", body: emptyForm });
      expect(badRes.status).toBe(400);

      // Submit valid person + prompt
      const form = new FormData();
      form.append("person", new File([PNG_1X1], "person.png", { type: "image/png" }));
      form.append("prompt", "Sage floral dress");
      form.append("area", "full");
      form.append("keepBackground", "true");

      const postRes = await fetch(`${base}/api/looks`, { method: "POST", body: form });
      expect(postRes.status).toBe(202);
      const posted = (await postRes.json()) as { ok: boolean; look: { id: string; personFile: string } };
      expect(posted.ok).toBe(true);

      // Poll until done
      let finalLook: Record<string, unknown> | null = null;
      for (let i = 0; i < 30; i++) {
        const res = await fetch(`${base}/api/looks/${posted.look.id}`);
        const data = (await res.json()) as { ok: boolean; look: Record<string, unknown> };
        if (data.look.status === "done") {
          finalLook = data.look;
          break;
        }
        await Bun.sleep(20);
      }
      expect(finalLook).not.toBeNull();
      expect(seenImages).toBe(1);
      expect(finalLook?.model).toBe("codex/intermediate");
      expect(typeof finalLook?.resultFile).toBe("string");

      // File route serves the stored PNG and rejects traversal
      const imgRes = await fetch(`${base}/${finalLook?.resultUrl}`);
      expect(imgRes.status).toBe(200);
      expect(imgRes.headers.get("content-type")).toBe("image/png");

      const badFileRes = await fetch(`${base}/api/files/..%2Fsecret.png`);
      expect(badFileRes.status).toBe(400);

      // Widget route reports 1 saved look
      const widgetRes = await fetch(`${base}/api/widget`);
      const widget = (await widgetRes.json()) as { ok: boolean; items: unknown[]; blocks: { value: number }[] };
      expect(widget.ok).toBe(true);
      expect(widget.blocks[0]?.value).toBe(1);

      // Delete removes row and cleans up files
      const delRes = await fetch(`${base}/api/looks/${posted.look.id}`, { method: "DELETE" });
      expect(delRes.status).toBe(200);
      expect(store.getLook(posted.look.id)).toBeNull();
      expect(await store.hasFile(String(finalLook?.resultFile))).toBe(false);
    } finally {
      server.stop(true);
      store.close();
    }
  });

  test("marks running jobs interrupted on restart", async () => {
    const dir = await makeTempDir();
    const store = new LookStore(dir);
    await store.init();
    const saved = await store.saveImage(PNG_1X1);
    const look = store.createLook({
      area: "full",
      keepBackground: true,
      prompt: "Suit",
      personFile: saved.fileName,
      garmentFile: null,
    });
    expect(store.markInterrupted()).toBe(1);
    expect(store.getLook(look.id)?.status).toBe("error");
    expect(store.getLook(look.id)?.error).toBe("interrupted");
    store.close();
  });
});
