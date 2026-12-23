import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildCsvDocument,
  escapeCsvCell,
  formatBackupTimestamp,
} from "@/lib/backup/csv";
import { buildJsonBackup } from "@/lib/backup/json";
import {
  collectSafeUploadFiles,
  createUploadsZipStream,
} from "@/lib/backup/uploads-zip";

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "mf-backup-test-"));
  tempDirs.push(dir);
  return dir;
}

async function readAllBytes(stream: ReadableStream<Uint8Array>): Promise<Buffer> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  return Buffer.concat(chunks);
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) await rm(dir, { recursive: true, force: true });
  }
});

describe("backup exporters (CSV, JSON, ZIP)", () => {
  it("formats CSV with semicolon delimiter, RFC-4180 quoting and formula neutralization", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell("+5511999")).toBe("'+5511999");
    expect(escapeCsvCell("Item; \"A\"")).toBe('"Item; ""A"""');
    expect(escapeCsvCell(null)).toBe("");

    const csv = buildCsvDocument(
      ["id", "nome", "nota"],
      [{ id: 1, nome: "Dipirona; 500mg", nota: "=CMD()" }]
    );
    expect(csv).toBe('id;nome;nota\n1;"Dipirona; 500mg";\'=CMD()\n');
    expect(formatBackupTimestamp(new Date("2026-12-22T09:05:03Z"))).toBe(
      "20261222-090503"
    );
  });

  it("builds JSON backup payload with counts and schemaVersion", async () => {
    const payload = await buildJsonBackup(
      [
        {
          key: "app_config",
          label: "Config",
          columns: ["id"],
          fetchAll: async () => [{ id: 1, defaultCep: "01001000" }],
        },
      ],
      new Date("2026-12-22T10:00:00.000Z")
    );

    expect(payload.schemaVersion).toBe(1);
    expect(payload.exportedAt).toBe("2026-12-22T10:00:00.000Z");
    expect(payload.counts).toEqual({ app_config: 1 });
    expect(payload.entities.app_config).toHaveLength(1);
  });

  it("streams valid empty ZIP when uploads directory has no files", async () => {
    const dir = await makeTempDir();
    const { stream, filesCount } = await createUploadsZipStream(dir);
    const bytes = await readAllBytes(stream);

    expect(filesCount).toBe(0);
    // End of central directory signature for empty ZIP (PK\x05\x06)
    expect(bytes.subarray(0, 4).toString("binary")).toBe("PK\x05\x06");
  });

  it("streams populated ZIP and blocks symlinks escaping uploads directory", async () => {
    const uploads = await makeTempDir();
    const outside = await makeTempDir();
    const secretFile = path.join(outside, "secret.txt");
    await writeFile(secretFile, "outside-secret", "utf8");

    const rxDir = path.join(uploads, "prescriptions");
    await mkdir(rxDir, { recursive: true });
    await writeFile(path.join(rxDir, "receita-1.pdf"), "%PDF-1.4 fake", "utf8");
    await symlink(secretFile, path.join(uploads, "escape.txt"));

    const safeFiles = await collectSafeUploadFiles(uploads);
    expect(safeFiles.map((f) => f.relPath)).toEqual(["prescriptions/receita-1.pdf"]);

    const { stream, filesCount } = await createUploadsZipStream(uploads);
    const bytes = await readAllBytes(stream);

    expect(filesCount).toBe(1);
    // Local file header signature (PK\x03\x04)
    expect(bytes.subarray(0, 4).toString("binary")).toBe("PK\x03\x04");
    expect(bytes.includes(Buffer.from("prescriptions/receita-1.pdf"))).toBe(true);
    expect(bytes.includes(Buffer.from("escape.txt"))).toBe(false);
  });

  it("registers Feature 001, 002, 003, and 004 entities in BACKUP_ENTITIES", async () => {
    const { listBackupEntityKeys } = await import("@/lib/backup/registry");
    expect(listBackupEntityKeys()).toEqual([
      "app_config",
      "profiles",
      "items",
      "prescriptions",
      "prescription_items",
      "stock_lots",
      "dosage_regimens",
      "stock_movements",
      "stores",
      "price_entries",
      "approved_combinations",
      "approved_combination_parts",
      "vitamin_nutrients",
      "purchase_decisions",
      "purchase_decision_items",
    ]);
  });
});
