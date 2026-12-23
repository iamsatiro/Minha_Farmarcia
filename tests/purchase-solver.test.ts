import { describe, expect, it } from "vitest";
import {
  computeStoreShipping,
  solvePurchaseBasket,
} from "../src/lib/purchase/solver";

describe("Purchase basket solver (Single Store vs Split Basket)", () => {
  const stores = [
    {
      id: "store-a",
      name: "Drogasil",
      defaultShippingBrl: 15,
      freeShippingThresholdBrl: 100,
      supportsFreePickup: true,
    },
    {
      id: "store-b",
      name: "Pague Menos",
      defaultShippingBrl: 12,
      freeShippingThresholdBrl: 120,
      supportsFreePickup: true,
    },
    {
      id: "store-c",
      name: "Amazon",
      defaultShippingBrl: 12,
      freeShippingThresholdBrl: 150,
      supportsFreePickup: false,
    },
  ];

  it("recommends Single Store when free shipping beats split basket shipping", () => {
    const res = solvePurchaseBasket({
      stores,
      items: [
        {
          itemId: "i1",
          itemName: "Item 1",
          unitsNeeded: 30,
          quotesByStore: {
            "store-a": {
              storeId: "store-a",
              priceEntryId: "p1",
              unitPriceBrl: 1.6667,
              unitsPerPack: 30,
              packPriceBrl: 50,
              productUrl: null,
            },
            "store-b": {
              storeId: "store-b",
              priceEntryId: "p2",
              unitPriceBrl: 1.5,
              unitsPerPack: 30,
              packPriceBrl: 45,
              productUrl: null,
            },
          },
        },
        {
          itemId: "i2",
          itemName: "Item 2",
          unitsNeeded: 30,
          quotesByStore: {
            "store-a": {
              storeId: "store-a",
              priceEntryId: "p3",
              unitPriceBrl: 1.6667,
              unitsPerPack: 30,
              packPriceBrl: 50,
              productUrl: null,
            },
            "store-c": {
              storeId: "store-c",
              priceEntryId: "p4",
              unitPriceBrl: 1.6,
              unitsPerPack: 30,
              packPriceBrl: 48,
              productUrl: null,
            },
          },
        },
      ],
    });

    expect(res.recommendedStrategy).toBe("SINGLE_STORE");
    expect(res.singleStore?.totalBrl).toBe(100);
    expect(res.splitBasket?.totalBrl).toBe(117);
    expect(res.savingsBrl).toBe(17);
  });

  it("applies free pickup override and threshold shipping rules accurately", () => {
    expect(computeStoreShipping(stores[0], 80).shippingBrl).toBe(15);
    expect(computeStoreShipping(stores[0], 100).shippingBrl).toBe(0);
    expect(
      computeStoreShipping(stores[0], 20, { pickup: true }).shippingMode
    ).toBe("FREE_PICKUP");
  });
});
