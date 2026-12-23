import { NextRequest, NextResponse } from "next/server";
import { importPricesFromCsv } from "@/lib/prices/csv-import";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CSV_BYTES = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let csvText = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Envie um arquivo CSV no campo 'file'." },
          { status: 400 }
        );
      }
      if (file.size > MAX_CSV_BYTES) {
        return NextResponse.json(
          { error: "O arquivo CSV excede o limite de 5 MB." },
          { status: 413 }
        );
      }
      csvText = await file.text();
    } else {
      const body = await req.json().catch(() => null);
      if (typeof body?.csvText !== "string") {
        return NextResponse.json(
          { error: "Envie o conteúdo CSV em 'csvText' ou via upload." },
          { status: 400 }
        );
      }
      if (Buffer.byteLength(body.csvText, "utf8") > MAX_CSV_BYTES) {
        return NextResponse.json(
          { error: "O conteúdo CSV excede o limite de 5 MB." },
          { status: 413 }
        );
      }
      csvText = body.csvText;
    }

    const res = await importPricesFromCsv(csvText);
    if (!res.ok) {
      return NextResponse.json({ error: res.message }, { status: res.status });
    }
    return NextResponse.json(res.result, { status: 200 });
  } catch (error) {
    logger.error({
      event: "prices_csv_import_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao importar CSV de cotações." },
      { status: 503 }
    );
  }
}
