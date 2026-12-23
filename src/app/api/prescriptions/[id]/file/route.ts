import { NextResponse } from "next/server";
import { getPrescriptionFileStream } from "@/lib/prescriptions/prescriptions";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const result = await getPrescriptionFileStream(id);
    if (!result.ok) {
      return NextResponse.json(
        { error: "not_found", message: result.message },
        { status: result.status }
      );
    }

    return new NextResponse(result.stream, {
      status: 200,
      headers: {
        "Content-Type": result.mimeType,
        "Content-Disposition": `inline; filename="${result.originalFilename}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    logger.error({
      event: "prescription_file_failed",
      id,
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao ler arquivo da receita." },
      { status: 503 }
    );
  }
}
