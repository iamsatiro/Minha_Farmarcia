export interface SolverStoreRule {
  id: string;
  name: string;
  defaultShippingBrl: number;
  freeShippingThresholdBrl: number | null;
  supportsFreePickup: boolean;
}

export interface SolverStoreOverride {
  pickup?: boolean;
  shippingBrl?: number;
}

export interface SolverQuoteOption {
  storeId: string;
  priceEntryId: string | null;
  unitPriceBrl: number; // price per dose/unit
  unitsPerPack: number;
  packPriceBrl: number;
  productUrl: string | null;
}

export interface SolverItemInput {
  itemId: string;
  itemName: string;
  unitsNeeded: number;
  quotesByStore: Record<string, SolverQuoteOption>;
}

export interface AllocatedItem {
  itemId: string;
  itemName: string;
  storeId: string;
  storeName: string;
  priceEntryId: string | null;
  quantityPacks: number;
  unitsPerPack: number;
  unitPriceBrl: number;
  subtotalBrl: number;
  productUrl: string | null;
}

export interface StoreBasketBreakdown {
  storeId: string;
  storeName: string;
  subtotalBrl: number;
  shippingBrl: number;
  shippingMode: "DELIVERY" | "FREE_PICKUP";
  totalBrl: number;
  items: AllocatedItem[];
}

export interface BasketScenarioResult {
  strategy: "SINGLE_STORE" | "SPLIT_BASKET";
  totalBrl: number;
  subtotalBrl: number;
  totalShippingBrl: number;
  isPartial: boolean;
  coveredCount: number;
  missingItemIds: string[];
  stores: StoreBasketBreakdown[];
}

function roundBrl2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeStoreShipping(
  store: SolverStoreRule,
  subtotalBrl: number,
  override?: SolverStoreOverride
): { shippingBrl: number; shippingMode: "DELIVERY" | "FREE_PICKUP" } {
  if (override?.pickup && store.supportsFreePickup) {
    return { shippingBrl: 0, shippingMode: "FREE_PICKUP" };
  }
  if (
    override?.shippingBrl !== undefined &&
    Number.isFinite(override.shippingBrl) &&
    override.shippingBrl >= 0
  ) {
    return { shippingBrl: roundBrl2(override.shippingBrl), shippingMode: "DELIVERY" };
  }
  if (
    store.freeShippingThresholdBrl !== null &&
    subtotalBrl >= store.freeShippingThresholdBrl
  ) {
    return { shippingBrl: 0, shippingMode: "DELIVERY" };
  }
  return {
    shippingBrl: roundBrl2(Math.max(0, store.defaultShippingBrl)),
    shippingMode: "DELIVERY",
  };
}

function buildItemAllocation(
  item: SolverItemInput,
  store: SolverStoreRule,
  quote: SolverQuoteOption
): AllocatedItem {
  const packs = Math.max(1, Math.ceil(item.unitsNeeded / quote.unitsPerPack));
  const subtotalBrl = roundBrl2(packs * quote.packPriceBrl);
  return {
    itemId: item.itemId,
    itemName: item.itemName,
    storeId: store.id,
    storeName: store.name,
    priceEntryId: quote.priceEntryId,
    quantityPacks: packs,
    unitsPerPack: quote.unitsPerPack,
    unitPriceBrl: quote.unitPriceBrl,
    subtotalBrl,
    productUrl: quote.productUrl,
  };
}

export function solvePurchaseBasket(params: {
  items: SolverItemInput[];
  stores: SolverStoreRule[];
  storeOverrides?: Record<string, SolverStoreOverride>;
}) {
  const quotedItems = params.items.filter(
    (it) => Object.keys(it.quotesByStore).length > 0
  );
  const unquotedItems = params.items
    .filter((it) => Object.keys(it.quotesByStore).length === 0)
    .map((it) => ({ itemId: it.itemId, itemName: it.itemName }));

  if (quotedItems.length === 0 || params.stores.length === 0) {
    return {
      singleStore: null as BasketScenarioResult | null,
      splitBasket: null as BasketScenarioResult | null,
      recommendedStrategy: "SINGLE_STORE" as const,
      savingsBrl: 0,
      unquotedItems,
    };
  }

  const storeMap = new Map(params.stores.map((s) => [s.id, s]));
  const overrides = params.storeOverrides ?? {};

  // 1. Evaluate Single Store
  let bestFullSingle: BasketScenarioResult | null = null;
  let bestPartialSingle: BasketScenarioResult | null = null;

  for (const store of params.stores) {
    const allocated: AllocatedItem[] = [];
    const missingItemIds: string[] = [];

    for (const item of quotedItems) {
      const q = item.quotesByStore[store.id];
      if (q) {
        allocated.push(buildItemAllocation(item, store, q));
      } else {
        missingItemIds.push(item.itemId);
      }
    }

    if (allocated.length === 0) continue;

    const subtotalBrl = roundBrl2(
      allocated.reduce((acc, a) => acc + a.subtotalBrl, 0)
    );
    const { shippingBrl, shippingMode } = computeStoreShipping(
      store,
      subtotalBrl,
      overrides[store.id]
    );
    const totalBrl = roundBrl2(subtotalBrl + shippingBrl);

    const candidate: BasketScenarioResult = {
      strategy: "SINGLE_STORE",
      totalBrl,
      subtotalBrl,
      totalShippingBrl: shippingBrl,
      isPartial: missingItemIds.length > 0,
      coveredCount: allocated.length,
      missingItemIds,
      stores: [
        {
          storeId: store.id,
          storeName: store.name,
          subtotalBrl,
          shippingBrl,
          shippingMode,
          totalBrl,
          items: allocated,
        },
      ],
    };

    if (!candidate.isPartial) {
      if (
        !bestFullSingle ||
        candidate.totalBrl < bestFullSingle.totalBrl ||
        (candidate.totalBrl === bestFullSingle.totalBrl &&
          store.id < bestFullSingle.stores[0].storeId)
      ) {
        bestFullSingle = candidate;
      }
    } else {
      if (
        !bestPartialSingle ||
        candidate.coveredCount > bestPartialSingle.coveredCount ||
        (candidate.coveredCount === bestPartialSingle.coveredCount &&
          candidate.totalBrl < bestPartialSingle.totalBrl)
      ) {
        bestPartialSingle = candidate;
      }
    }
  }

  const singleStore = bestFullSingle ?? bestPartialSingle;

  // 2. Evaluate Split Basket (exact subset solver over candidate stores, max 10 stores)
  const candidateStoreIds = Array.from(
    new Set(quotedItems.flatMap((it) => Object.keys(it.quotesByStore)))
  )
    .filter((id) => storeMap.has(id))
    .slice(0, 10);

  let bestSplit: BasketScenarioResult | null = null;
  const totalMasks = 1 << candidateStoreIds.length;

  for (let mask = 1; mask < totalMasks; mask++) {
    const activeIds: string[] = [];
    for (let bit = 0; bit < candidateStoreIds.length; bit++) {
      if (mask & (1 << bit)) activeIds.push(candidateStoreIds[bit]);
    }
    if (activeIds.length < 2) continue;

    const byStore = new Map<string, AllocatedItem[]>();
    let coversAll = true;

    for (const item of quotedItems) {
      let bestAlloc: AllocatedItem | null = null;
      for (const sid of activeIds) {
        const q = item.quotesByStore[sid];
        if (!q) continue;
        const alloc = buildItemAllocation(item, storeMap.get(sid)!, q);
        if (
          !bestAlloc ||
          alloc.subtotalBrl < bestAlloc.subtotalBrl ||
          (alloc.subtotalBrl === bestAlloc.subtotalBrl &&
            sid < bestAlloc.storeId)
        ) {
          bestAlloc = alloc;
        }
      }
      if (!bestAlloc) {
        coversAll = false;
        break;
      }
      const list = byStore.get(bestAlloc.storeId) ?? [];
      list.push(bestAlloc);
      byStore.set(bestAlloc.storeId, list);
    }

    if (!coversAll) continue;

    const breakdowns: StoreBasketBreakdown[] = [];
    let subtotalSum = 0;
    let shippingSum = 0;

    for (const [sid, list] of byStore.entries()) {
      const store = storeMap.get(sid)!;
      const sub = roundBrl2(list.reduce((acc, a) => acc + a.subtotalBrl, 0));
      const { shippingBrl, shippingMode } = computeStoreShipping(
        store,
        sub,
        overrides[sid]
      );
      const tot = roundBrl2(sub + shippingBrl);
      subtotalSum = roundBrl2(subtotalSum + sub);
      shippingSum = roundBrl2(shippingSum + shippingBrl);
      breakdowns.push({
        storeId: sid,
        storeName: store.name,
        subtotalBrl: sub,
        shippingBrl,
        shippingMode,
        totalBrl: tot,
        items: list,
      });
    }

    breakdowns.sort((a, b) => a.storeName.localeCompare(b.storeName));
    const totalBrl = roundBrl2(subtotalSum + shippingSum);

    const candidate: BasketScenarioResult = {
      strategy: "SPLIT_BASKET",
      totalBrl,
      subtotalBrl: subtotalSum,
      totalShippingBrl: shippingSum,
      isPartial: false,
      coveredCount: quotedItems.length,
      missingItemIds: [],
      stores: breakdowns,
    };

    if (
      !bestSplit ||
      candidate.totalBrl < bestSplit.totalBrl ||
      (candidate.totalBrl === bestSplit.totalBrl &&
        candidate.stores.length < bestSplit.stores.length)
    ) {
      bestSplit = candidate;
    }
  }

  // Tie-break rule (RN-02): exact tie or partial singleStore -> decide cleanly
  let recommendedStrategy: "SINGLE_STORE" | "SPLIT_BASKET" = "SINGLE_STORE";
  let savingsBrl = 0;

  if (singleStore && !singleStore.isPartial && bestSplit) {
    if (bestSplit.totalBrl < singleStore.totalBrl) {
      recommendedStrategy = "SPLIT_BASKET";
      savingsBrl = roundBrl2(singleStore.totalBrl - bestSplit.totalBrl);
    } else {
      recommendedStrategy = "SINGLE_STORE";
      savingsBrl = roundBrl2(bestSplit.totalBrl - singleStore.totalBrl);
    }
  } else if ((!singleStore || singleStore.isPartial) && bestSplit) {
    recommendedStrategy = "SPLIT_BASKET";
  }

  return {
    singleStore,
    splitBasket: bestSplit,
    recommendedStrategy,
    savingsBrl,
    unquotedItems,
  };
}
