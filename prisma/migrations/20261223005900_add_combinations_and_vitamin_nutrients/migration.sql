-- CreateTable
CREATE TABLE "approved_combinations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "target_item_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "total_dosage_value" REAL NOT NULL,
    "dosage_unit" TEXT NOT NULL,
    "deviation_pct" REAL NOT NULL,
    "approved_by_note" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "approved_combinations_target_item_id_fkey" FOREIGN KEY ("target_item_id") REFERENCES "items" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "approved_combination_parts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "combination_id" TEXT NOT NULL,
    "component_item_id" TEXT NOT NULL,
    "quantity_per_dose" REAL NOT NULL,
    CONSTRAINT "approved_combination_parts_combination_id_fkey" FOREIGN KEY ("combination_id") REFERENCES "approved_combinations" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "approved_combination_parts_component_item_id_fkey" FOREIGN KEY ("component_item_id") REFERENCES "items" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "vitamin_nutrients" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "item_id" TEXT NOT NULL,
    "nutrient_name" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "amount_per_dose" REAL,
    "amount_unit" TEXT,
    "daily_value_pct" REAL,
    "serving_size_label" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "vitamin_nutrients_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "approved_combinations_target_item_id_is_active_idx" ON "approved_combinations"("target_item_id", "is_active");

-- CreateIndex
CREATE INDEX "vitamin_nutrients_nutrient_name_idx" ON "vitamin_nutrients"("nutrient_name");

-- CreateIndex
CREATE INDEX "vitamin_nutrients_item_id_idx" ON "vitamin_nutrients"("item_id");
