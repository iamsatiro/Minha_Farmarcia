import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function methodNotAllowed() {
  return NextResponse.json(
    {
      error: "method_not_allowed",
      message:
        "Registros de preço são imutáveis. Invalide o registro em /api/prices/[id]/void e crie um novo.",
    },
    { status: 405 }
  );
}

export async function PUT() {
  return methodNotAllowed();
}

export async function PATCH() {
  return methodNotAllowed();
}
