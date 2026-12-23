-- CreateTable
CREATE TABLE "profiles" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "icon" TEXT,
    "is_pet" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profile_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "drug_type" TEXT NOT NULL DEFAULT 'NAO_APLICAVEL',
    "active_ingredient" TEXT NOT NULL,
    "brand" TEXT,
    "dosage_value" REAL,
    "dosage_unit" TEXT,
    "presentation" TEXT,
    "reference_item_id" TEXT,
    "anvisa_leaflet_url" TEXT,
    "min_stock_units" REAL NOT NULL DEFAULT 0,
    "dosage_tolerance_pct" REAL,
    "allow_half_pill" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "items_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "items_reference_item_id_fkey" FOREIGN KEY ("reference_item_id") REFERENCES "items" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "prescriptions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profile_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "prescriber_name" TEXT,
    "issued_at" DATETIME,
    "expires_at" DATETIME,
    "is_controlled" BOOLEAN NOT NULL DEFAULT false,
    "storage_key" TEXT NOT NULL,
    "original_filename" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "prescriptions_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "prescription_items" (
    "prescription_id" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,

    PRIMARY KEY ("prescription_id", "item_id"),
    CONSTRAINT "prescription_items_prescription_id_fkey" FOREIGN KEY ("prescription_id") REFERENCES "prescriptions" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "prescription_items_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "profiles_name_key" ON "profiles"("name");

-- CreateIndex
CREATE INDEX "items_profile_id_is_archived_idx" ON "items"("profile_id", "is_archived");

-- CreateIndex
CREATE INDEX "items_reference_item_id_idx" ON "items"("reference_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "prescriptions_storage_key_key" ON "prescriptions"("storage_key");

-- CreateIndex
CREATE INDEX "prescriptions_profile_id_issued_at_idx" ON "prescriptions"("profile_id", "issued_at");

-- CreateIndex
CREATE INDEX "prescriptions_expires_at_idx" ON "prescriptions"("expires_at");
