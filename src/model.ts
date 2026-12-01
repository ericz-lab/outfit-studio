/**
 * Calls ai-space's image model service (`POST /api/model/image`, docs/model.md).
 * Never hardcodes a model or API key: the Space resolves the model from space.yaml's `model:`
 * section and the operator's overrides in Settings -> Models.
 */

export type ImageGenerateRequest = {
  prompt: string;
  images: Uint8Array[];
  tag?: string;
  timeoutMs?: number;
};

export type ImageGenerateResult =
  | { ok: true; image: Uint8Array; text: string; model?: string; runtime?: string }
  | {
      ok: false;
      code: "not_connected" | "no_image_model" | "aborted" | "failed";
      error: string;
      model?: string;
      runtime?: string;
    };

export type ImageGenerator = (
  req: ImageGenerateRequest,
  signal?: AbortSignal,
) => Promise<ImageGenerateResult>;

export type SpaceModelConfig = {
  apiUrl?: string;
  appToken?: string;
  fetcher?: typeof fetch;
};

export function createSpaceImageGenerator(cfg: SpaceModelConfig = {}): {
  connected: () => boolean;
  generate: ImageGenerator;
} {
  const apiUrl = () => cfg.apiUrl ?? process.env.SPACE_API_URL ?? "";
  const appToken = () => cfg.appToken ?? process.env.SPACE_APP_TOKEN ?? "";
  const fetcher = cfg.fetcher ?? fetch;

  const connected = () => Boolean(apiUrl() && appToken());

  const generate: ImageGenerator = async (req, signal) => {
    const base = apiUrl();
    const token = appToken();
    if (!base || !token) {
      return {
        ok: false,
        code: "not_connected",
        error: "SPACE_API_URL and SPACE_APP_TOKEN are missing: run inside ai-space",
      };
    }

    let res: Response;
    try {
      res = await fetcher(new URL("/api/model/image", base), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: req.prompt,
          tag: req.tag ?? "tryon",
          timeoutMs: req.timeoutMs ?? 600_000,
          images: req.images.map((bytes) => ({ data: Buffer.from(bytes).toString("base64") })),
        }),
        signal,
        // Image generation can take several minutes; disable Bun's idle timeout.
        timeout: false,
      } as RequestInit);
    } catch (e) {
      if (signal?.aborted) {
        return { ok: false, code: "aborted", error: "canceled" };
      }
      return {
        ok: false,
        code: "failed",
        error: `cannot reach ai-space: ${(e as Error).message}`,
      };
    }

    const body = (await res.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      text?: string;
      images?: { type?: string; data?: string }[];
      call?: { model?: string; runtime?: string };
    } | null;

    const meta = { model: body?.call?.model, runtime: body?.call?.runtime };
    if (!body) {
      return {
        ok: false,
        code: "failed",
        error: `ai-space returned unreadable response (HTTP ${res.status})`,
        ...meta,
      };
    }
    if (!res.ok || !body.ok) {
      const msg = body.error || `HTTP ${res.status}`;
      return {
        ok: false,
        code: res.status === 400 ? "no_image_model" : "failed",
        error: msg,
        ...meta,
      };
    }
    const first = body.images?.find((img) => typeof img.data === "string" && img.data.length > 0);
    if (!first?.data) {
      return {
        ok: false,
        code: "failed",
        error: "the picture model returned no image",
        ...meta,
      };
    }
    return {
      ok: true,
      image: new Uint8Array(Buffer.from(first.data, "base64")),
      text: typeof body.text === "string" ? body.text : "",
      ...meta,
    };
  };

  return { connected, generate };
}
