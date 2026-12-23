-- CreateTable
CREATE TABLE "stock_lots" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "item_id" TEXT NOT NULL,
    "lot_code" TEXT,
    "expiry_date" DATETIME NOT NULL,
    "initial_quantity" REAL NOT NULL,
    "remaining_quantity" REAL NOT NULL,
    "unit_cost" REAL,
    "source_purchase_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ATIVO',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "stock_lots_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "dosage_regimens" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "item_id" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "dose_per_day" REAL NOT NULL,
    "start_date" TEXT NOT NULL,
    "duration_days" INTEGER,
    "days_on" INTEGER,
    "days_off" INTEGER,
    "effective_daily_rate" REAL,
    "last_deducted_date" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "dosage_regimens_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "stock_movements" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "item_id" TEXT NOT NULL,
    "lot_id" TEXT,
    "regimen_id" TEXT,
    "type" TEXT NOT NULL,
    "quantity_delta" REAL NOT NULL,
    "reference_date" TEXT,
    "reason" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "stock_movements_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "stock_movements_lot_id_fkey" FOREIGN KEY ("lot_id") REFERENCES "stock_lots" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "stock_movements_regimen_id_fkey" FOREIGN KEY ("regimen_id") REFERENCES "dosage_regimens" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "stock_lots_item_id_status_expiry_date_idx" ON "stock_lots"("item_id", "status", "expiry_date");

-- CreateIndex
CREATE INDEX "stock_lots_expiry_date_idx" ON "stock_lots"("expiry_date");

-- CreateIndex
CREATE INDEX "dosage_regimens_item_id_is_active_idx" ON "dosage_regimens"("item_id", "is_active");

-- CreateIndex
CREATE INDEX "stock_movements_item_id_created_at_idx" ON "stock_movements"("item_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "stock_movements_regimen_id_reference_date_key" ON "stock_movements"("regimen_id", "reference_date");
