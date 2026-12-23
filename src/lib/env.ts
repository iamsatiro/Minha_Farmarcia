import "server-only";

export interface ServerEnv {
  appPassword: string;
  sessionSecret: string;
  cookieSecure: boolean;
  sessionMaxAgeDays: number;
  trustProxy: boolean;
  databaseUrl: string;
  uploadsDir: string;
  ingestApiToken: string | null;
  geminiApiKey: string | null;
  geminiModel: string;
  isProduction: boolean;
}

export function validateEnv(raw: NodeJS.ProcessEnv = process.env): ServerEnv {
  const isProduction = raw.NODE_ENV === "production";
  const missing: string[] = [];

  const appPassword = raw.APP_PASSWORD?.trim() ?? "";
  const sessionSecret = raw.SESSION_SECRET?.trim() ?? "";

  if (isProduction) {
    if (!appPassword) missing.push("APP_PASSWORD");
    if (!sessionSecret) missing.push("SESSION_SECRET");
    if (missing.length > 0) {
      throw new Error(
        `Variáveis de ambiente obrigatórias ausentes em produção: ${missing.join(", ")}`
      );
    }
  }

  const parsedDays = Number.parseInt(raw.SESSION_MAX_AGE_DAYS ?? "30", 10);
  const sessionMaxAgeDays =
    Number.isFinite(parsedDays) && parsedDays > 0 ? parsedDays : 30;

  const ingestRaw = raw.INGEST_API_TOKEN?.trim() ?? "";
  const geminiKeyRaw = raw.GEMINI_API_KEY?.trim() ?? "";
  const geminiModelRaw = raw.GEMINI_MODEL?.trim() ?? "";

  return {
    appPassword: appPassword || "dev-only-change-me",
    sessionSecret: sessionSecret || "dev-only-session-secret-change-me",
    cookieSecure: raw.COOKIE_SECURE === "true",
    sessionMaxAgeDays,
    trustProxy: raw.TRUST_PROXY === "true",
    databaseUrl: raw.DATABASE_URL?.trim() || "file:../data/minha-farmacia.db",
    uploadsDir: raw.UPLOADS_DIR?.trim() || "./uploads",
    ingestApiToken: ingestRaw.length > 0 ? ingestRaw : null,
    geminiApiKey: geminiKeyRaw.length > 0 ? geminiKeyRaw : null,
    geminiModel: geminiModelRaw.length > 0 ? geminiModelRaw : "gemini-2.5-flash",
    isProduction,
  };
}

let cachedEnv: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (!cachedEnv) {
    cachedEnv = validateEnv(process.env);
  }
  return cachedEnv;
}

export function resetEnvCacheForTests(): void {
  cachedEnv = null;
}
