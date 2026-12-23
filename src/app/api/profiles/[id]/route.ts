import { NextResponse } from "next/server";
import { deleteProfile, updateProfile } from "@/lib/profiles/profiles";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "validation_error", message: "JSON inválido." },
      { status: 400 }
    );
  }

  try {
    const result = await updateProfile(id, body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, message: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json(result.profile, { status: 200 });
  } catch (error) {
    logger.error({
      event: "profile_update_failed",
      id,
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao atualizar perfil." },
      { status: 503 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const result = await deleteProfile(id);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, message: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    logger.error({
      event: "profile_delete_failed",
      id,
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao excluir perfil." },
      { status: 503 }
    );
  }
}
