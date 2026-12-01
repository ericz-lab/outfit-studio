export type GarmentArea = "full" | "top" | "bottom" | "outerwear";
export type LookStatus = "running" | "done" | "error" | "canceled";

export const GARMENT_AREAS: readonly GarmentArea[] = ["full", "top", "bottom", "outerwear"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PROMPT_CHARS = 2000;

export type LookRecord = {
  id: string;
  status: LookStatus;
  area: GarmentArea;
  keepBackground: boolean;
  prompt: string;
  personFile: string;
  garmentFile: string | null;
  resultFile: string | null;
  model: string | null;
  runtime: string | null;
  note: string | null;
  error: string | null;
  durationMs: number | null;
  createdAt: string;
  finishedAt: string | null;
};

export type LookView = LookRecord & {
  personUrl: string;
  garmentUrl: string | null;
  resultUrl: string | null;
};

export function toLookView(r: LookRecord): LookView {
  return {
    ...r,
    personUrl: `api/files/${encodeURIComponent(r.personFile)}`,
    garmentUrl: r.garmentFile ? `api/files/${encodeURIComponent(r.garmentFile)}` : null,
    resultUrl: r.resultFile ? `api/files/${encodeURIComponent(r.resultFile)}` : null,
  };
}
