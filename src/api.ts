import type { ImageGenerator } from "./model.ts";
import { buildTryOnPrompt } from "./prompt.ts";
import { MIME_BY_EXT, isValidFileName, type LookStore } from "./store.ts";
import {
  GARMENT_AREAS,
  MAX_PROMPT_CHARS,
  toLookView,
  type GarmentArea,
} from "./types.ts";

export type OutfitServiceDeps = {
  store: LookStore;
  connected: () => boolean;
  generate: ImageGenerator;
};

type RouteHandler = (
  req: Request & { params?: Record<string, string> },
) => Response | Promise<Response>;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const fail = (status: number, code: string, error: string) =>
  json({ ok: false, code, error }, status);

export class OutfitService {
  private readonly controllers = new Map<string, AbortController>();

  constructor(private readonly deps: OutfitServiceDeps) {}

  activeCount(): number {
    return this.controllers.size;
  }

  abortAll(): void {
    for (const c of this.controllers.values()) c.abort();
    this.controllers.clear();
  }

  cancel(id: string): boolean {
    const controller = this.controllers.get(id);
    if (!controller) return false;
    controller.abort();
    return true;
  }

  async startLook(input: {
    personBytes?: Uint8Array;
    personFile?: string;
    garmentBytes?: Uint8Array;
    garmentFile?: string;
    prompt: string;
    area: GarmentArea;
    keepBackground: boolean;
  }): Promise<ReturnType<typeof toLookView>> {
    const { store } = this.deps;

    let personFile: string;
    let personBytes: Uint8Array;
    if (input.personBytes) {
      const saved = await store.saveImage(input.personBytes);
      personFile = saved.fileName;
      personBytes = input.personBytes;
    } else if (input.personFile && isValidFileName(input.personFile)) {
      const existing = await store.readFileBytes(input.personFile);
      if (!existing) throw new Error("person_not_found");
      personFile = input.personFile;
      personBytes = existing;
    } else {
      throw new Error("person_required");
    }

    let garmentFile: string | null = null;
    let garmentBytes: Uint8Array | null = null;
    if (input.garmentBytes) {
      const saved = await store.saveImage(input.garmentBytes);
      garmentFile = saved.fileName;
      garmentBytes = input.garmentBytes;
    } else if (input.garmentFile && isValidFileName(input.garmentFile)) {
      const existing = await store.readFileBytes(input.garmentFile);
      if (!existing) throw new Error("garment_not_found");
      garmentFile = input.garmentFile;
      garmentBytes = existing;
    }

    const promptText = input.prompt.trim();
    if (!garmentFile && !promptText) {
      throw new Error("garment_or_prompt_required");
    }
    if (promptText.length > MAX_PROMPT_CHARS) {
      throw new Error("prompt_too_long");
    }

    const look = store.createLook({
      area: input.area,
      keepBackground: input.keepBackground,
      prompt: promptText,
      personFile,
      garmentFile,
    });

    const controller = new AbortController();
    this.controllers.set(look.id, controller);
    const started = Date.now();

    const fullPrompt = buildTryOnPrompt({
      hasGarmentRef: Boolean(garmentBytes),
      prompt: promptText,
      area: input.area,
      keepBackground: input.keepBackground,
    });
    const images = garmentBytes ? [personBytes, garmentBytes] : [personBytes];

    void (async () => {
      try {
        const answer = await this.deps.generate(
          { prompt: fullPrompt, images, tag: "tryon", timeoutMs: 600_000 },
          controller.signal,
        );
        const durationMs = Date.now() - started;
        if (!answer.ok) {
          const isCanceled = answer.code === "aborted" || controller.signal.aborted;
          store.failLook(look.id, {
            status: isCanceled ? "canceled" : "error",
            error: isCanceled
              ? "canceled"
              : answer.code === "no_image_model"
                ? `no_image_model: ${answer.error}`
                : answer.error,
            model: answer.model,
            runtime: answer.runtime,
            durationMs,
          });
          return;
        }
        // Generated images may exceed the 5 MB input cap (up to 20 MB output).
        const saved = await store.saveImage(answer.image, 20 * 1024 * 1024);
        store.completeLook(look.id, {
          resultFile: saved.fileName,
          model: answer.model,
          runtime: answer.runtime,
          note: answer.text || null,
          durationMs,
        });
      } catch (e) {
        const durationMs = Date.now() - started;
        store.failLook(look.id, {
          status: controller.signal.aborted ? "canceled" : "error",
          error: controller.signal.aborted ? "canceled" : (e as Error).message || "generation failed",
          durationMs,
        });
      } finally {
        this.controllers.delete(look.id);
      }
    })();

    return toLookView(look);
  }

  routes(): Record<string, RouteHandler | Partial<Record<"GET" | "POST" | "DELETE", RouteHandler>>> {
    const { store } = this.deps;

    return {
      "/api/status": {
        GET: () => {
          const stats = store.stats();
          return json({
            ok: true,
            connected: this.deps.connected(),
            ...stats,
            active: this.activeCount(),
          });
        },
      },

      "/api/looks": {
        GET: () => {
          const looks = store.listLooks(60).map(toLookView);
          return json({ ok: true, looks });
        },
        POST: async (req) => {
          const ct = req.headers.get("content-type") ?? "";
          if (!ct.toLowerCase().includes("multipart/form-data")) {
            return fail(400, "invalid_request", "multipart/form-data required");
          }
          let form: FormData;
          try {
            form = await req.formData();
          } catch {
            return fail(400, "invalid_request", "could not parse form data");
          }

          const readUpload = async (field: string): Promise<Uint8Array | undefined> => {
            const entry = form.get(field);
            if (!entry || typeof entry === "string") return undefined;
            if (entry.size === 0) return undefined;
            return new Uint8Array(await entry.arrayBuffer());
          };

          const str = (field: string): string => {
            const v = form.get(field);
            return typeof v === "string" ? v.trim() : "";
          };

          const rawArea = str("area") || "full";
          if (!GARMENT_AREAS.includes(rawArea as GarmentArea)) {
            return fail(400, "invalid_area", `area must be one of ${GARMENT_AREAS.join(", ")}`);
          }

          const keepBgRaw = str("keepBackground");
          const keepBackground = keepBgRaw !== "false" && keepBgRaw !== "0";

          try {
            const look = await this.startLook({
              personBytes: await readUpload("person"),
              personFile: str("personFile") || undefined,
              garmentBytes: await readUpload("garment"),
              garmentFile: str("garmentFile") || undefined,
              prompt: str("prompt"),
              area: rawArea as GarmentArea,
              keepBackground,
            });
            return json({ ok: true, look }, 202);
          } catch (e) {
            const code = (e as Error).message;
            const known: Record<string, string> = {
              person_required: "Please upload a person photo.",
              person_not_found: "Referenced person photo was not found.",
              garment_not_found: "Referenced garment photo was not found.",
              garment_or_prompt_required: "Upload a garment reference or describe the outfit change.",
              prompt_too_long: `Outfit description exceeds ${MAX_PROMPT_CHARS} characters.`,
              image_empty: "Uploaded image is empty.",
              image_too_large: "Image exceeds the 5 MB transfer limit after optimization.",
              image_unsupported: "Only PNG, JPEG, and WebP images are supported.",
            };
            if (code in known) return fail(400, code, known[code]!);
            return fail(500, "internal_error", code || "failed to start generation");
          }
        },
      },

      "/api/looks/:id": {
        GET: (req) => {
          const id = req.params?.id ?? "";
          const look = store.getLook(id);
          if (!look) return fail(404, "not_found", "look not found");
          return json({ ok: true, look: toLookView(look) });
        },
        DELETE: async (req) => {
          const id = req.params?.id ?? "";
          this.cancel(id);
          const deleted = await store.deleteLook(id);
          if (!deleted) return fail(404, "not_found", "look not found");
          return json({ ok: true });
        },
      },

      "/api/looks/:id/cancel": {
        POST: (req) => {
          const id = req.params?.id ?? "";
          const look = store.getLook(id);
          if (!look) return fail(404, "not_found", "look not found");
          const canceled = this.cancel(id);
          if (!canceled && look.status === "running") {
            store.failLook(id, { status: "canceled", error: "canceled", durationMs: 0 });
          }
          const updated = store.getLook(id);
          return json({ ok: true, look: updated ? toLookView(updated) : toLookView(look) });
        },
      },

      "/api/files/:name": {
        GET: async (req) => {
          const name = req.params?.name ?? "";
          const fullPath = store.filePath(name);
          if (!fullPath) return fail(400, "invalid_file", "invalid file name");
          const file = Bun.file(fullPath);
          if (!(await file.exists())) return fail(404, "not_found", "file not found");
          const ext = name.split(".").pop() ?? "png";
          return new Response(file, {
            headers: {
              "content-type": MIME_BY_EXT[ext] ?? "application/octet-stream",
              "cache-control": "public, max-age=31536000, immutable",
            },
          });
        },
      },

      "/api/widget": {
        GET: () => {
          const stats = store.stats();
          const recent = store.listLooks(5).filter((l) => l.status === "done");
          const items = recent.length
            ? recent.map((l) => ({
                text: l.prompt ? l.prompt.slice(0, 60) : l.garmentFile ? "Garment reference try-on" : "Outfit try-on",
                url: `/#look=${l.id}`,
                time: l.finishedAt ?? l.createdAt,
              }))
            : [{ text: "No outfit looks yet — upload a photo to start" }];
          return json({
            ok: true,
            asOf: new Date().toISOString(),
            items,
            blocks: [
              {
                type: "metric",
                label: { en: "Saved Looks", zh: "已保存穿搭" },
                value: stats.done,
                caption: {
                  en: stats.running > 0 ? `${stats.running} generating now` : "Ready to try on",
                  zh: stats.running > 0 ? `正在生成 ${stats.running} 套` : "随时上传试衣",
                },
                url: "/",
              },
              ...(recent.slice(0, 3).map((l) => ({
                type: "status" as const,
                label: l.prompt
                  ? l.prompt.slice(0, 36)
                  : { en: "Reference outfit", zh: "参考图换装" },
                value: l.model ?? "try-on",
                time: l.finishedAt ?? l.createdAt,
                tone: "positive" as const,
                url: `/#look=${l.id}`,
              }))),
            ],
          });
        },
      },
    };
  }
}
