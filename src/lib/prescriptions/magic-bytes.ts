export const MAX_PRESCRIPTION_BYTES = 15 * 1024 * 1024; // 15 MB

export type AllowedPrescriptionFormat = {
  extension: "pdf" | "jpg" | "png" | "webp";
  mimeType: "application/pdf" | "image/jpeg" | "image/png" | "image/webp";
};

export function detectMagicBytes(bytes: Uint8Array): AllowedPrescriptionFormat | null {
  if (bytes.length < 12) {
    // Allow tiny valid JPEG/PDF only if header fits
    if (
      bytes.length >= 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    ) {
      return { extension: "pdf", mimeType: "application/pdf" };
    }
    if (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    ) {
      return { extension: "jpg", mimeType: "image/jpeg" };
    }
    return null;
  }

  // %PDF-
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return { extension: "pdf", mimeType: "application/pdf" };
  }

  // JPEG (FF D8 FF)
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { extension: "jpg", mimeType: "image/jpeg" };
  }

  // PNG (89 50 4E 47 0D 0A 1A 0A)
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { extension: "png", mimeType: "image/png" };
  }

  // WebP (RIFF....WEBP)
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { extension: "webp", mimeType: "image/webp" };
  }

  return null;
}

const MIME_MAP: Record<string, AllowedPrescriptionFormat["mimeType"]> = {
  "application/pdf": "application/pdf",
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/png": "image/png",
  "image/webp": "image/webp",
};

export function validatePrescriptionUpload(
  bytes: Uint8Array,
  declaredMime?: string | null
):
  | { ok: true; format: AllowedPrescriptionFormat }
  | { ok: false; status: 400 | 413; message: string } {
  if (bytes.length === 0) {
    return { ok: false, status: 400, message: "O arquivo enviado está vazio." };
  }

  if (bytes.length > MAX_PRESCRIPTION_BYTES) {
    return {
      ok: false,
      status: 413,
      message: "O arquivo excede o limite máximo de 15 MB.",
    };
  }

  const detected = detectMagicBytes(bytes);
  if (!detected) {
    return {
      ok: false,
      status: 400,
      message: "Formato não suportado. Envie apenas PDF, JPEG, PNG ou WebP válidos.",
    };
  }

  if (declaredMime && declaredMime.trim() !== "") {
    const normalized = MIME_MAP[declaredMime.trim().toLowerCase()];
    if (normalized && normalized !== detected.mimeType) {
      return {
        ok: false,
        status: 400,
        message: "O conteúdo do arquivo não corresponde ao tipo declarado.",
      };
    }
  }

  return { ok: true, format: detected };
}
