import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { buildCsvDocument, formatBackupTimestamp } from "@/lib/backup/csv";
import { buildJsonBackup } from "@/lib/backup/json";
import {
  findBackupEntity,
  listBackupEntityKeys,
} from "@/lib/backup/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const format = url.searchParams.get("format");
  const entityKey = url.searchParams.get("entity");
  const timestamp = formatBackupTimestamp();

  if (format === "json") {
    try {
      const payload = await buildJsonBackup();
      logger.info({ event: "backup_export_json", counts: payload.counts });
      return new NextResponse(JSON.stringify(payload, null, 2) + "\n", {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="minha-farmacia-backup-${timestamp}.json"`,
          "Cache-Control": "no-store",
        },
      });
    } catch (error) {
      logger.error({
        event: "backup_export_json_failed",
        message: error instanceof Error ? error.message : String(error),
      });
      return NextResponse.json(
        {
          error: "storage_unavailable",
          message: "Não foi possível exportar o backup JSON.",
        },
        { status: 503 }
      );
    }
  }

  if (format === "csv") {
    if (!entityKey) {
      return NextResponse.json(
        {
          error: "invalid_request",
          message: "Informe o parâmetro entity para exportação CSV.",
          available: listBackupEntityKeys(),
        },
        { status: 400 }
      );
    }

    const descriptor = findBackupEntity(entityKey);
    if (!descriptor) {
      return NextResponse.json(
        {
          error: "unknown_entity",
          available: listBackupEntityKeys(),
        },
        { status: 404 }
      );
    }

    try {
      const rows = await descriptor.fetchAll();
      const csv = buildCsvDocument(descriptor.columns, rows);
      logger.info({
        event: "backup_export_csv",
        entity: descriptor.key,
        rows: rows.length,
      });
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="minha-farmacia-${descriptor.key}-${timestamp}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    } catch (error) {
      logger.error({
        event: "backup_export_csv_failed",
        entity: descriptor.key,
        message: error instanceof Error ? error.message : String(error),
      });
      return NextResponse.json(
        {
          error: "storage_unavailable",
          message: "Não foi possível exportar o backup CSV.",
        },
        { status: 503 }
      );
    }
  }

  return NextResponse.json(
    {
      error: "invalid_request",
      message: "Parâmetro format inválido. Use 'json' ou 'csv'.",
    },
    { status: 400 }
  );
}
