import { Database } from "bun:sqlite";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import { MAX_IMAGE_BYTES, type GarmentArea, type LookRecord, type LookStatus } from "./types.ts";

const FILE_NAME_RE = /^[a-f0-9]{16,64}\.(png|jpg|webp)$/;

export const EXT_BY_MIME: Record<string, "png" | "jpg" | "webp"> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};

/** Sniff PNG, JPEG, or WebP from magic bytes. Never trust client-supplied MIME or extension. */
export function sniffImageMime(bytes: Uint8Array): string | null {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length > 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export function isValidFileName(name: string): boolean {
  return FILE_NAME_RE.test(name);
}

type DbRow = {
  id: string;
  status: LookStatus;
  area: GarmentArea;
  keep_background: number;
  prompt: string;
  person_file: string;
  garment_file: string | null;
  result_file: string | null;
  model: string | null;
  runtime: string | null;
  note: string | null;
  error: string | null;
  duration_ms: number | null;
  created_at: string;
  finished_at: string | null;
};

function rowToRecord(row: DbRow): LookRecord {
  return {
    id: row.id,
    status: row.status,
    area: row.area,
    keepBackground: row.keep_background !== 0,
    prompt: row.prompt,
    personFile: row.person_file,
    garmentFile: row.garment_file,
    resultFile: row.result_file,
    model: row.model,
    runtime: row.runtime,
    note: row.note,
    error: row.error,
    durationMs: row.duration_ms,
    createdAt: row.created_at,
    finishedAt: row.finished_at,
  };
}

export class LookStore {
  readonly db: Database;
  readonly filesDir: string;

  constructor(readonly dataDir: string) {
    this.filesDir = join(dataDir, "files");
    this.db = new Database(join(dataDir, "outfit-studio.db"), { create: true });
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS looks (
        id TEXT PRIMARY KEY,
        status TEXT NOT NULL,
        area TEXT NOT NULL,
        keep_background INTEGER NOT NULL DEFAULT 1,
        prompt TEXT NOT NULL DEFAULT '',
        person_file TEXT NOT NULL,
        garment_file TEXT,
        result_file TEXT,
        model TEXT,
        runtime TEXT,
        note TEXT,
        error TEXT,
        duration_ms INTEGER,
        created_at TEXT NOT NULL,
        finished_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_looks_created ON looks(created_at DESC);
    `);
  }

  async init(): Promise<void> {
    await mkdir(this.filesDir, { recursive: true });
  }

  close(): void {
    this.db.close();
  }

  /** On boot, any job left running from a previous process was interrupted. */
  markInterrupted(): number {
    const now = new Date().toISOString();
    const res = this.db
      .query(
        "UPDATE looks SET status = 'error', error = 'interrupted', finished_at = ? WHERE status = 'running'",
      )
      .run(now);
    return res.changes;
  }

  async saveImage(bytes: Uint8Array, maxBytes = MAX_IMAGE_BYTES): Promise<{ fileName: string; mime: string }> {
    if (bytes.byteLength === 0) throw new Error("image_empty");
    if (bytes.byteLength > maxBytes) throw new Error("image_too_large");
    const mime = sniffImageMime(bytes);
    if (!mime) throw new Error("image_unsupported");
    const ext = EXT_BY_MIME[mime]!;
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 32);
    const fileName = `${hash}.${ext}`;
    const fullPath = join(this.filesDir, fileName);
    if (!(await Bun.file(fullPath).exists())) {
      await Bun.write(fullPath, bytes);
    }
    return { fileName, mime };
  }

  filePath(fileName: string): string | null {
    if (!isValidFileName(fileName)) return null;
    return join(this.filesDir, fileName);
  }

  async hasFile(fileName: string): Promise<boolean> {
    const p = this.filePath(fileName);
    if (!p) return false;
    return Bun.file(p).exists();
  }

  async readFileBytes(fileName: string): Promise<Uint8Array | null> {
    const p = this.filePath(fileName);
    if (!p) return null;
    const f = Bun.file(p);
    if (!(await f.exists())) return null;
    return new Uint8Array(await f.arrayBuffer());
  }

  createLook(input: {
    area: GarmentArea;
    keepBackground: boolean;
    prompt: string;
    personFile: string;
    garmentFile: string | null;
  }): LookRecord {
    const id = randomBytes(8).toString("hex");
    const createdAt = new Date().toISOString();
    this.db
      .query(
        `INSERT INTO looks (id, status, area, keep_background, prompt, person_file, garment_file, created_at)
         VALUES (?, 'running', ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        input.area,
        input.keepBackground ? 1 : 0,
        input.prompt,
        input.personFile,
        input.garmentFile,
        createdAt,
      );
    return this.getLook(id)!;
  }

  getLook(id: string): LookRecord | null {
    const row = this.db.query<DbRow, [string]>("SELECT * FROM looks WHERE id = ?").get(id);
    return row ? rowToRecord(row) : null;
  }

  listLooks(limit = 60): LookRecord[] {
    const rows = this.db
      .query<DbRow, [number]>("SELECT * FROM looks ORDER BY created_at DESC LIMIT ?")
      .all(Math.max(1, Math.min(limit, 200)));
    return rows.map(rowToRecord);
  }

  completeLook(
    id: string,
    update: {
      resultFile: string;
      model?: string | null;
      runtime?: string | null;
      note?: string | null;
      durationMs: number;
    },
  ): LookRecord | null {
    const finishedAt = new Date().toISOString();
    this.db
      .query(
        `UPDATE looks
         SET status = 'done', result_file = ?, model = ?, runtime = ?, note = ?, error = NULL, duration_ms = ?, finished_at = ?
         WHERE id = ? AND status = 'running'`,
      )
      .run(
        update.resultFile,
        update.model ?? null,
        update.runtime ?? null,
        update.note ?? null,
        update.durationMs,
        finishedAt,
        id,
      );
    return this.getLook(id);
  }

  failLook(
    id: string,
    update: {
      status?: "error" | "canceled";
      error: string;
      model?: string | null;
      runtime?: string | null;
      durationMs: number;
    },
  ): LookRecord | null {
    const finishedAt = new Date().toISOString();
    this.db
      .query(
        `UPDATE looks
         SET status = ?, error = ?, model = COALESCE(?, model), runtime = COALESCE(?, runtime), duration_ms = ?, finished_at = ?
         WHERE id = ? AND status = 'running'`,
      )
      .run(
        update.status ?? "error",
        update.error,
        update.model ?? null,
        update.runtime ?? null,
        update.durationMs,
        finishedAt,
        id,
      );
    return this.getLook(id);
  }

  async deleteLook(id: string): Promise<boolean> {
    const existing = this.getLook(id);
    if (!existing) return false;
    this.db.query("DELETE FROM looks WHERE id = ?").run(id);
    const candidates = [existing.personFile, existing.garmentFile, existing.resultFile].filter(
      (x): x is string => Boolean(x),
    );
    for (const fileName of new Set(candidates)) {
      const ref = this.db
        .query<{ c: number }, [string, string, string]>(
          "SELECT COUNT(*) AS c FROM looks WHERE person_file = ? OR garment_file = ? OR result_file = ?",
        )
        .get(fileName, fileName, fileName);
      if (!ref || ref.c === 0) {
        const p = this.filePath(fileName);
        if (p) await unlink(p).catch(() => {});
      }
    }
    return true;
  }

  stats(): { total: number; done: number; running: number; latestModel: string | null } {
    const row = this.db
      .query<{ total: number; done: number; running: number }, []>(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done,
           SUM(CASE WHEN status = 'running' THEN 1 ELSE 0 END) AS running
         FROM looks`,
      )
      .get();
    const latest = this.db
      .query<{ model: string | null }, []>(
        "SELECT model FROM looks WHERE model IS NOT NULL AND model != '' ORDER BY created_at DESC LIMIT 1",
      )
      .get();
    return {
      total: row?.total ?? 0,
      done: row?.done ?? 0,
      running: row?.running ?? 0,
      latestModel: latest?.model ?? null,
    };
  }
}
