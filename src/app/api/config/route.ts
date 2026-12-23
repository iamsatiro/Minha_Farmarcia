import { NextResponse } from "next/server";
import { getAppConfig, updateAppConfig } from "@/lib/config/app-config";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getAppConfig();
    return NextResponse.json(config, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "config_get_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      {
        error: "storage_unavailable",
        message: "Não foi possível acessar as configurações locais.",
      },
      { status: 503 }
    );
  }
}

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "validation_error",
        issues: [{ field: "body", message: "JSON inválido." }],
      },
      { status: 400 }
    );
  }

  try {
    const result = await updateAppConfig(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: "validation_error", issues: result.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(result.config, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "config_patch_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      {
        error: "storage_unavailable",
        message: "Não foi possível salvar as configurações locais.",
      },
      { status: 503 }
    );
  }
}
