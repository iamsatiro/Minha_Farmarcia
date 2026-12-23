-- CreateTable
CREATE TABLE "ai_extraction_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mode" TEXT NOT NULL,
    "model_used" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "latency_ms" INTEGER NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "ai_extraction_logs_created_at_idx" ON "ai_extraction_logs"("created_at");

-- CreateIndex
CREATE INDEX "ai_extraction_logs_mode_status_idx" ON "ai_extraction_logs"("mode", "status");
