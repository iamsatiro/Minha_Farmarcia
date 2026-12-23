import { NextResponse } from "next/server";
import {
  createPrescriptionFromUpload,
  listPrescriptions,
} from "@/lib/prescriptions/prescriptions";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const profileId = url.searchParams.get("profileId");
    const itemId = url.searchParams.get("itemId");
    const onlyActive = url.searchParams.get("onlyActive") === "true";

    const list = await listPrescriptions({ profileId, itemId, onlyActive });
    return NextResponse.json(list, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "prescriptions_list_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao listar receitas." },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "validation_error", message: "Formulário multipart inválido." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "invalid_file", message: "Selecione um arquivo de receita." },
      { status: 400 }
    );
  }

  let itemIds: string[] = [];
  const rawItemIds = formData.getAll("itemIds");
  for (const entry of rawItemIds) {
    if (typeof entry === "string" && entry.trim()) {
      if (entry.trim().startsWith("[")) {
        try {
          const parsed = JSON.parse(entry);
          if (Array.isArray(parsed)) {
            itemIds.push(...parsed.filter((x): x is string => typeof x === "string"));
          }
        } catch {}
      } else {
        itemIds.push(entry.trim());
      }
    }
  }

  const metaRaw = {
    profileId: String(formData.get("profileId") ?? ""),
    title: String(formData.get("title") ?? ""),
    prescriberName: formData.get("prescriberName")
      ? String(formData.get("prescriberName"))
      : null,
    issuedAt: formData.get("issuedAt") ? String(formData.get("issuedAt")) : null,
    expiresAt: formData.get("expiresAt") ? String(formData.get("expiresAt")) : null,
    isControlled: formData.get("isControlled") === "true",
    itemIds,
  };

  try {
    const buffer = new Uint8Array(await file.arrayBuffer());
    const result = await createPrescriptionFromUpload({
      fileBytes: buffer,
      originalFilename: file.name,
      declaredMime: file.type,
      metaRaw,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, message: result.message },
        { status: result.status }
      );
    }

    logger.info({
      event: "prescription_uploaded",
      id: result.prescriptionId,
      sizeBytes: buffer.byteLength,
    });

    return NextResponse.json({ id: result.prescriptionId }, { status: 201 });
  } catch (error) {
    logger.error({
      event: "prescription_upload_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao salvar receita." },
      { status: 503 }
    );
  }
}
