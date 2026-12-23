import { NextResponse } from "next/server";
import { createProfile, listProfiles } from "@/lib/profiles/profiles";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const profiles = await listProfiles();
    return NextResponse.json(profiles, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "profiles_list_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao listar perfis." },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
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
    const result = await createProfile(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, message: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json(result.profile, { status: 201 });
  } catch (error) {
    logger.error({
      event: "profile_create_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao criar perfil." },
      { status: 503 }
    );
  }
}
