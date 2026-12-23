import { describe, expect, it } from "vitest";
import {
  detectMagicBytes,
  MAX_PRESCRIPTION_BYTES,
  validatePrescriptionUpload,
} from "@/lib/prescriptions/magic-bytes";

describe("prescriptions/magic-bytes", () => {
  it("detects valid PDF, JPEG, PNG, and WebP signatures", () => {
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0, 0, 0, 0]);
    expect(detectMagicBytes(pdf)).toEqual({
      extension: "pdf",
      mimeType: "application/pdf",
    });

    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(detectMagicBytes(jpg)).toEqual({
      extension: "jpg",
      mimeType: "image/jpeg",
    });

    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(detectMagicBytes(png)).toEqual({
      extension: "png",
      mimeType: "image/png",
    });

    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(detectMagicBytes(webp)).toEqual({
      extension: "webp",
      mimeType: "image/webp",
    });
  });

  it("rejects masked executables, mismatched MIME, empty files, and > 15 MB", () => {
    const exeMaskedAsPdf = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0, 0, 0, 0, 0, 0, 0]);
    const maskedRes = validatePrescriptionUpload(exeMaskedAsPdf, "application/pdf");
    expect(maskedRes.ok).toBe(false);
    if (!maskedRes.ok) expect(maskedRes.status).toBe(400);

    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const mismatchRes = validatePrescriptionUpload(pngBytes, "application/pdf");
    expect(mismatchRes.ok).toBe(false);
    if (!mismatchRes.ok) expect(mismatchRes.status).toBe(400);

    const emptyRes = validatePrescriptionUpload(new Uint8Array(0), "application/pdf");
    expect(emptyRes.ok).toBe(false);

    const oversized = new Uint8Array(MAX_PRESCRIPTION_BYTES + 1);
    oversized.set([0x25, 0x50, 0x44, 0x46, 0x2d], 0);
    const sizeRes = validatePrescriptionUpload(oversized, "application/pdf");
    expect(sizeRes.ok).toBe(false);
    if (!sizeRes.ok) expect(sizeRes.status).toBe(413);
  });
});
