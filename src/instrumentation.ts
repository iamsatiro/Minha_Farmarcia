export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnv } = await import("./lib/env");
    const { ensureLocalStorage } = await import("./lib/storage");
    const { logger } = await import("./lib/logger");

    validateEnv(process.env);
    try {
      await ensureLocalStorage();
    } catch (error) {
      logger.warn({
        event: "storage_init_warning",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
