-- CreateTable
CREATE TABLE "purchase_decisions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "decided_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cep_used" TEXT,
    "horizon_days" INTEGER NOT NULL DEFAULT 30,
    "recommended_strategy" TEXT NOT NULL,
    "recommended_total_brl" REAL NOT NULL,
    "chosen_strategy" TEXT NOT NULL,
    "actual_total_brl" REAL NOT NULL,
    "actual_shipping_brl" REAL NOT NULL DEFAULT 0,
    "override_reason" TEXT,
    "estimated_savings_brl" REAL NOT NULL DEFAULT 0,
    "fulfillment_status" TEXT NOT NULL DEFAULT 'RECEBIDO',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "purchase_decision_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "decision_id" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "price_entry_id" TEXT,
    "quantity_packs" INTEGER NOT NULL DEFAULT 1,
    "units_per_pack" REAL NOT NULL,
    "unit_price_brl" REAL NOT NULL,
    "subtotal_brl" REAL NOT NULL,
    "shipping_mode" TEXT NOT NULL DEFAULT 'DELIVERY',
    "lot_created_id" TEXT,
    CONSTRAINT "purchase_decision_items_decision_id_fkey" FOREIGN KEY ("decision_id") REFERENCES "purchase_decisions" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "purchase_decision_items_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "purchase_decision_items_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "purchase_decisions_fulfillment_status_decided_at_idx" ON "purchase_decisions"("fulfillment_status", "decided_at");

-- CreateIndex
CREATE INDEX "purchase_decision_items_decision_id_idx" ON "purchase_decision_items"("decision_id");
