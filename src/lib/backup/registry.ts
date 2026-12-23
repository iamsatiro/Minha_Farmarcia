import "server-only";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { getAppConfig } from "@/lib/config/app-config";

export interface BackupEntityDescriptor {
  key: string;
  label: string;
  columns: string[];
  fetchAll: () => Promise<Array<Record<string, unknown>>>;
}

export const BACKUP_ENTITIES: BackupEntityDescriptor[] = [
  {
    key: "app_config",
    label: "Configurações Globais",
    columns: [
      "id",
      "defaultCep",
      "expiryAlertCriticalDays",
      "expiryAlertWarningDays",
      "expiryAlertInfoDays",
      "dosageTolerancePct",
      "updatedAt",
    ],
    fetchAll: async () => {
      const cfg = await getAppConfig();
      return [cfg as unknown as Record<string, unknown>];
    },
  },
  {
    key: "profiles",
    label: "Perfis Familiares",
    columns: ["id", "name", "icon", "isPet", "sortOrder", "createdAt"],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.profile.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        icon: r.icon,
        isPet: r.isPet,
        sortOrder: r.sortOrder,
        createdAt: r.createdAt.toISOString(),
      }));
    },
  },
  {
    key: "items",
    label: "Itens e Medicamentos",
    columns: [
      "id",
      "profileId",
      "name",
      "category",
      "drugType",
      "activeIngredient",
      "brand",
      "dosageValue",
      "dosageUnit",
      "presentation",
      "referenceItemId",
      "anvisaLeafletUrl",
      "minStockUnits",
      "dosageTolerancePct",
      "allowHalfPill",
      "notes",
      "isArchived",
      "createdAt",
      "updatedAt",
    ],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.item.findMany({ orderBy: { createdAt: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        profileId: r.profileId,
        name: r.name,
        category: r.category,
        drugType: r.drugType,
        activeIngredient: r.activeIngredient,
        brand: r.brand,
        dosageValue: r.dosageValue,
        dosageUnit: r.dosageUnit,
        presentation: r.presentation,
        referenceItemId: r.referenceItemId,
        anvisaLeafletUrl: r.anvisaLeafletUrl,
        minStockUnits: r.minStockUnits,
        dosageTolerancePct: r.dosageTolerancePct,
        allowHalfPill: r.allowHalfPill,
        notes: r.notes,
        isArchived: r.isArchived,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      }));
    },
  },
  {
    key: "prescriptions",
    label: "Receitas Médicas",
    columns: [
      "id",
      "profileId",
      "title",
      "prescriberName",
      "issuedAt",
      "expiresAt",
      "isControlled",
      "storageKey",
      "originalFilename",
      "mimeType",
      "sizeBytes",
      "createdAt",
    ],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.prescription.findMany({
        orderBy: { createdAt: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        profileId: r.profileId,
        title: r.title,
        prescriberName: r.prescriberName,
        issuedAt: r.issuedAt?.toISOString() ?? null,
        expiresAt: r.expiresAt?.toISOString() ?? null,
        isControlled: r.isControlled,
        storageKey: r.storageKey,
        originalFilename: r.originalFilename,
        mimeType: r.mimeType,
        sizeBytes: r.sizeBytes,
        createdAt: r.createdAt.toISOString(),
      }));
    },
  },
  {
    key: "prescription_items",
    label: "Vínculos Receita-Item",
    columns: ["prescriptionId", "itemId"],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.prescriptionItem.findMany();
      return rows.map((r) => ({
        prescriptionId: r.prescriptionId,
        itemId: r.itemId,
      }));
    },
  },
  {
    key: "stock_lots",
    label: "Lotes de Estoque",
    columns: [
      "id",
      "itemId",
      "lotCode",
      "expiryDate",
      "initialQuantity",
      "remainingQuantity",
      "unitCost",
      "sourcePurchaseId",
      "status",
      "createdAt",
      "updatedAt",
    ],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.stockLot.findMany({
        orderBy: [{ expiryDate: "asc" }, { createdAt: "asc" }],
      });
      return rows.map((r) => ({
        id: r.id,
        itemId: r.itemId,
        lotCode: r.lotCode,
        expiryDate: r.expiryDate.toISOString().slice(0, 10),
        initialQuantity: r.initialQuantity,
        remainingQuantity: r.remainingQuantity,
        unitCost: r.unitCost,
        sourcePurchaseId: r.sourcePurchaseId,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      }));
    },
  },
  {
    key: "dosage_regimens",
    label: "Posologias",
    columns: [
      "id",
      "itemId",
      "mode",
      "dosePerDay",
      "startDate",
      "durationDays",
      "daysOn",
      "daysOff",
      "effectiveDailyRate",
      "lastDeductedDate",
      "isActive",
      "createdAt",
      "updatedAt",
    ],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.dosageRegimen.findMany({
        orderBy: { createdAt: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        itemId: r.itemId,
        mode: r.mode,
        dosePerDay: r.dosePerDay,
        startDate: r.startDate,
        durationDays: r.durationDays,
        daysOn: r.daysOn,
        daysOff: r.daysOff,
        effectiveDailyRate: r.effectiveDailyRate,
        lastDeductedDate: r.lastDeductedDate,
        isActive: r.isActive,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      }));
    },
  },
  {
    key: "stock_movements",
    label: "Movimentações de Estoque",
    columns: [
      "id",
      "itemId",
      "lotId",
      "regimenId",
      "type",
      "quantityDelta",
      "referenceDate",
      "reason",
      "createdAt",
    ],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.stockMovement.findMany({
        orderBy: { createdAt: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        itemId: r.itemId,
        lotId: r.lotId,
        regimenId: r.regimenId,
        type: r.type,
        quantityDelta: r.quantityDelta,
        referenceDate: r.referenceDate,
        reason: r.reason,
        createdAt: r.createdAt.toISOString(),
      }));
    },
  },
  {
    key: "stores",
    label: "Lojas e Farmácias",
    columns: [
      "id",
      "name",
      "slug",
      "baseUrl",
      "defaultShippingBrl",
      "freeShippingThresholdBrl",
      "supportsFreePickup",
      "isActive",
      "createdAt",
      "updatedAt",
    ],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.store.findMany({ orderBy: { name: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        baseUrl: r.baseUrl,
        defaultShippingBrl: r.defaultShippingBrl,
        freeShippingThresholdBrl: r.freeShippingThresholdBrl,
        supportsFreePickup: r.supportsFreePickup,
        isActive: r.isActive,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      }));
    },
  },
  {
    key: "price_entries",
    label: "Histórico de Preços e Cotações",
    columns: [
      "id",
      "itemId",
      "storeId",
      "entryKind",
      "source",
      "observedAt",
      "totalPriceBrl",
      "shippingItemBrl",
      "quantityPerPack",
      "packCount",
      "dosesPerUnit",
      "pricePerPackUnit",
      "pricePerDose",
      "unitPriceNormalized",
      "productUrl",
      "externalRef",
      "isVoided",
      "voidReason",
      "createdAt",
    ],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.priceEntry.findMany({
        orderBy: { observedAt: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        itemId: r.itemId,
        storeId: r.storeId,
        entryKind: r.entryKind,
        source: r.source,
        observedAt: r.observedAt.toISOString(),
        totalPriceBrl: r.totalPriceBrl,
        shippingItemBrl: r.shippingItemBrl,
        quantityPerPack: r.quantityPerPack,
        packCount: r.packCount,
        dosesPerUnit: r.dosesPerUnit,
        pricePerPackUnit: r.pricePerPackUnit,
        pricePerDose: r.pricePerDose,
        unitPriceNormalized: r.unitPriceNormalized,
        productUrl: r.productUrl,
        externalRef: r.externalRef,
        isVoided: r.isVoided,
        voidReason: r.voidReason,
        createdAt: r.createdAt.toISOString(),
      }));
    },
  },
  {
    key: "approved_combinations",
    label: "Combinações Pré-Aprovadas",
    columns: [
      "id",
      "targetItemId",
      "label",
      "totalDosageValue",
      "dosageUnit",
      "deviationPct",
      "approvedByNote",
      "isActive",
      "createdAt",
    ],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.approvedCombination.findMany({
        orderBy: { createdAt: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        targetItemId: r.targetItemId,
        label: r.label,
        totalDosageValue: r.totalDosageValue,
        dosageUnit: r.dosageUnit,
        deviationPct: r.deviationPct,
        approvedByNote: r.approvedByNote,
        isActive: r.isActive,
        createdAt: r.createdAt.toISOString(),
      }));
    },
  },
  {
    key: "approved_combination_parts",
    label: "Partes de Combinações",
    columns: ["id", "combinationId", "componentItemId", "quantityPerDose"],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.approvedCombinationPart.findMany();
      return rows.map((r) => ({
        id: r.id,
        combinationId: r.combinationId,
        componentItemId: r.componentItemId,
        quantityPerDose: r.quantityPerDose,
      }));
    },
  },
  {
    key: "vitamin_nutrients",
    label: "Nutrientes de Vitaminas",
    columns: [
      "id",
      "itemId",
      "nutrientName",
      "displayName",
      "amountPerDose",
      "amountUnit",
      "dailyValuePct",
      "servingSizeLabel",
      "createdAt",
    ],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.vitaminNutrient.findMany({
        orderBy: { createdAt: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        itemId: r.itemId,
        nutrientName: r.nutrientName,
        displayName: r.displayName,
        amountPerDose: r.amountPerDose,
        amountUnit: r.amountUnit,
        dailyValuePct: r.dailyValuePct,
        servingSizeLabel: r.servingSizeLabel,
        createdAt: r.createdAt.toISOString(),
      }));
    },
  },
  {
    key: "purchase_decisions",
    label: "Decisões de Compra",
    columns: [
      "id",
      "decidedAt",
      "cepUsed",
      "horizonDays",
      "recommendedStrategy",
      "recommendedTotalBrl",
      "chosenStrategy",
      "actualTotalBrl",
      "actualShippingBrl",
      "overrideReason",
      "estimatedSavingsBrl",
      "fulfillmentStatus",
      "createdAt",
    ],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.purchaseDecision.findMany({
        orderBy: { decidedAt: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        decidedAt: r.decidedAt.toISOString(),
        cepUsed: r.cepUsed,
        horizonDays: r.horizonDays,
        recommendedStrategy: r.recommendedStrategy,
        recommendedTotalBrl: r.recommendedTotalBrl,
        chosenStrategy: r.chosenStrategy,
        actualTotalBrl: r.actualTotalBrl,
        actualShippingBrl: r.actualShippingBrl,
        overrideReason: r.overrideReason,
        estimatedSavingsBrl: r.estimatedSavingsBrl,
        fulfillmentStatus: r.fulfillmentStatus,
        createdAt: r.createdAt.toISOString(),
      }));
    },
  },
  {
    key: "purchase_decision_items",
    label: "Itens das Decisões de Compra",
    columns: [
      "id",
      "decisionId",
      "itemId",
      "storeId",
      "priceEntryId",
      "quantityPacks",
      "unitsPerPack",
      "unitPriceBrl",
      "subtotalBrl",
      "shippingMode",
      "lotCreatedId",
    ],
    fetchAll: async () => {
      await ensureSqlitePragmas();
      const rows = await prisma.purchaseDecisionItem.findMany();
      return rows.map((r) => ({
        id: r.id,
        decisionId: r.decisionId,
        itemId: r.itemId,
        storeId: r.storeId,
        priceEntryId: r.priceEntryId,
        quantityPacks: r.quantityPacks,
        unitsPerPack: r.unitsPerPack,
        unitPriceBrl: r.unitPriceBrl,
        subtotalBrl: r.subtotalBrl,
        shippingMode: r.shippingMode,
        lotCreatedId: r.lotCreatedId,
      }));
    },
  },
];

export function findBackupEntity(key: string): BackupEntityDescriptor | undefined {
  return BACKUP_ENTITIES.find((entity) => entity.key === key);
}

export function listBackupEntityKeys(): string[] {
  return BACKUP_ENTITIES.map((entity) => entity.key);
}
