import type {
  MarketItemInput,
  PricingDecision,
  PricingStrategy,
  TypeResponse
} from "../api/types.js";

export class MarketAnalyzer {
  analyzePricing(
    items: MarketItemInput[],
    typeLookup: ReadonlyMap<number, TypeResponse>,
    strategy: PricingStrategy
  ): PricingDecision[] {
    return items.map((item) => this.computeDecision(item, typeLookup, strategy));
  }

  private computeDecision(
    item: MarketItemInput,
    typeLookup: ReadonlyMap<number, TypeResponse>,
    strategy: PricingStrategy
  ): PricingDecision {
    const label = item.label ?? typeLookup.get(item.itemTypeId)?.name ?? `Type ${item.itemTypeId}`;
    const itemOutTypeId = item.itemOutTypeId ?? item.itemTypeId;

    const scarcity = item.scarcity ?? this.inventoryScarcity(item.inventory, item.targetInventory);
    const competitorPrice = item.competitorPrice ?? item.basePrice;

    let unitPrice = item.basePrice;
    const reasons: string[] = [];

    if (strategy === "fixed") {
      reasons.push("Fixed pricing strategy");
    } else {
      const scarcityMultiplier = 1 + scarcity * 0.25;
      unitPrice *= scarcityMultiplier;
      reasons.push(`Scarcity multiplier ${scarcityMultiplier.toFixed(2)}x`);

      if (strategy === "dynamic" && competitorPrice > 0) {
        unitPrice = Math.max(unitPrice, competitorPrice * 0.98);
        reasons.push("Holding within 2% of competitor");
      }

      if (strategy === "auction") {
        unitPrice *= 1.08;
        reasons.push("Auction premium applied");
      }
    }

    const ratioOut = 100;
    const ratioIn = Math.max(1, Math.round(unitPrice * ratioOut));
    const confidence = Math.min(0.96, 0.55 + Math.abs(scarcity) * 0.25 + (item.competitorPrice ? 0.1 : 0));

    return {
      itemTypeId: item.itemTypeId,
      itemOutTypeId,
      label,
      ratioIn,
      ratioOut,
      unitPrice,
      confidence,
      reason: reasons.join("; ")
    };
  }

  private inventoryScarcity(inventory?: number, targetInventory?: number): number {
    if (inventory === undefined || targetInventory === undefined || targetInventory <= 0) {
      return 0;
    }

    return Math.max(-1, Math.min(1, (targetInventory - inventory) / targetInventory));
  }
}
