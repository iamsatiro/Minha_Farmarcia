-- CreateTable
CREATE TABLE "app_config" (
    "id" INTEGER NOT NULL PRIMARY KEY DEFAULT 1,
    "default_cep" TEXT,
    "expiry_alert_critical_days" INTEGER NOT NULL DEFAULT 30,
    "expiry_alert_warning_days" INTEGER NOT NULL DEFAULT 60,
    "expiry_alert_info_days" INTEGER NOT NULL DEFAULT 90,
    "dosage_tolerance_pct" REAL NOT NULL DEFAULT 5.0,
    "updated_at" DATETIME NOT NULL
);
