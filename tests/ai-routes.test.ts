import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { resetEnvCacheForTests } from "@/lib/env";
import { GET as statusGET } from "@/app/api/ai/status/route";
import { POST as extractPOST } from "@/app/api/ai/extract/route";

describe("Rotas /api/ai/* (sessão, degradação e validação)", () => {
  beforeEach(() => {
    resetEnvCacheForTests();
    delete process.env.GEMINI_API_KEY;
    process.env.SESSION_SECRET = "dev-only-session-secret-change-me";
    process.env.INGEST_API_TOKEN = "ingest-secret-token";
  });

  it("rejeita requisição com apenas INGEST_API_TOKEN (HTTP 401)", async () => {
    const req = new NextRequest("http://localhost/api/ai/status", {
      headers: { Authorization: "Bearer ingest-secret-token" },
    });
    const res = await statusGET(req);
    expect(res.status).toBe(401);

    const form = new FormData();
    form.set("mode", "COTACAO_PRINT");
    form.set("file", new File(["abc"], "print.png", { type: "image/png" }));
    const reqExtract = new NextRequest("http://localhost/api/ai/extract", {
      method: "POST",
      headers: { Authorization: "Bearer ingest-secret-token" },
      body: form,
    });
    const resExtract = await extractPOST(reqExtract);
    expect(resExtract.status).toBe(401);
  });

  it("retorna HTTP 503 em POST /api/ai/extract quando GEMINI_API_KEY está ausente", async () => {
    const { token } = await createSessionToken(
      "dev-only-session-secret-change-me",
      7
    );
    const form = new FormData();
    form.set("mode", "COTACAO_PRINT");
    form.set("file", new File(["abc"], "print.png", { type: "image/png" }));

    const req = new NextRequest("http://localhost/api/ai/extract", {
      method: "POST",
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` },
      body: form,
    });

    const res = await extractPOST(req);
    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.code).toBe("NOT_CONFIGURED");
  });

  it("retorna enabled=false em GET /api/ai/status quando GEMINI_API_KEY está ausente", async () => {
    const { token } = await createSessionToken(
      "dev-only-session-secret-change-me",
      7
    );
    const req = new NextRequest("http://localhost/api/ai/status", {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` },
    });

    const res = await statusGET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.enabled).toBe(false);
    expect(json.model).toBe("gemini-2.5-flash");
  });
});
