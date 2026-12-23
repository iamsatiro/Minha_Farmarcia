import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { AiExtractionError, extractWithGemini } from "@/lib/ai/gemini";

describe("extractWithGemini", () => {
  const sampleBuf = Buffer.from("fake-image-bytes");

  it("extrai COTACAO_PRINT com sucesso via header x-goog-api-key", async () => {
    const fetchMock = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      expect(headers["x-goog-api-key"]).toBe("secret-test-key");
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      store_name: "AMAZON",
                      product_name: "Ômega 3",
                      price_brl: 89.9,
                      dose_count: 120,
                      confidence: "ALTA",
                      warnings: [],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      );
    });

    const data = await extractWithGemini({
      mode: "COTACAO_PRINT",
      buffer: sampleBuf,
      mimeType: "image/png",
      apiKey: "secret-test-key",
      model: "gemini-2.5-flash",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(data.store_name).toBe("AMAZON");
    expect(data.price_brl).toBe(89.9);
  });

  it("mapeia HTTP 429 para RATE_LIMIT", async () => {
    const fetchMock = vi.fn(async () => new Response("rate limit", { status: 429 }));

    await expect(
      extractWithGemini({
        mode: "ROTULO_VD",
        buffer: sampleBuf,
        mimeType: "image/jpeg",
        apiKey: "k",
        model: "gemini-2.5-flash",
        fetchImpl: fetchMock as unknown as typeof fetch,
      })
    ).rejects.toMatchObject({
      code: "RATE_LIMIT",
      httpStatus: 429,
    });
  });

  it("mapeia JSON malformado para INVALID_OUTPUT (422)", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: "{not-valid-json" }] } }],
        }),
        { status: 200 }
      )
    );

    await expect(
      extractWithGemini({
        mode: "RECEITA",
        buffer: sampleBuf,
        mimeType: "application/pdf",
        apiKey: "k",
        model: "gemini-2.5-flash",
        fetchImpl: fetchMock as unknown as typeof fetch,
      })
    ).rejects.toMatchObject({
      code: "INVALID_OUTPUT",
      httpStatus: 422,
    });
  });

  it("mapeia AbortError para TIMEOUT (504)", async () => {
    const fetchMock = vi.fn(async () => {
      const err = new Error("Aborted");
      err.name = "AbortError";
      throw err;
    });

    await expect(
      extractWithGemini({
        mode: "NOTA_FISCAL",
        buffer: sampleBuf,
        mimeType: "image/webp",
        apiKey: "k",
        model: "gemini-2.5-flash",
        fetchImpl: fetchMock as unknown as typeof fetch,
      })
    ).rejects.toMatchObject({
      code: "TIMEOUT",
      httpStatus: 504,
    });
  });
});
