-- CreateTable
CREATE TABLE "stores" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "base_url" TEXT,
    "default_shipping_brl" REAL NOT NULL DEFAULT 0,
    "free_shipping_threshold_brl" REAL,
    "supports_free_pickup" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "price_entries" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "item_id" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "entry_kind" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "observed_at" DATETIME NOT NULL,
    "total_price_brl" REAL NOT NULL,
    "shipping_item_brl" REAL,
    "currency_original" TEXT,
    "price_original" REAL,
    "fx_rate_used" REAL,
    "quantity_per_pack" REAL NOT NULL,
    "pack_count" INTEGER NOT NULL DEFAULT 1,
    "doses_per_unit" REAL NOT NULL DEFAULT 1,
    "price_per_pack_unit" REAL NOT NULL,
    "price_per_dose" REAL NOT NULL,
    "unit_price_normalized" REAL,
    "product_url" TEXT,
    "external_ref" TEXT,
    "is_voided" BOOLEAN NOT NULL DEFAULT false,
    "void_reason" TEXT,
    "notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "price_entries_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "price_entries_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "stores_name_key" ON "stores"("name");

-- CreateIndex
CREATE UNIQUE INDEX "stores_slug_key" ON "stores"("slug");

-- CreateIndex
CREATE INDEX "price_entries_item_id_observed_at_idx" ON "price_entries"("item_id", "observed_at");

-- CreateIndex
CREATE INDEX "price_entries_store_id_observed_at_idx" ON "price_entries"("store_id", "observed_at");

-- CreateIndex
CREATE UNIQUE INDEX "price_entries_store_id_external_ref_key" ON "price_entries"("store_id", "external_ref");
