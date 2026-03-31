import { parseAbi, type Hex } from "viem";

import type { PricingDecision, PricingStrategy } from "../api/types.js";
import { pricingStrategyToCode } from "../config.js";
import { WorldClient } from "../blockchain/worldClient.js";

const storageAbi = parseAbi([
  "function updatePrice(uint256 smartStorageUnitId, uint256 itemIn, uint256 itemOut, uint64 ratioIn, uint64 ratioOut)",
  "function setPricingStrategy(uint256 smartStorageUnitId, uint8 strategy)"
]);

export class StorageCommander {
  constructor(
    private readonly worldClient: WorldClient,
    private readonly systemId?: Hex
  ) {}

  async updatePrices(
    smartStorageUnitId: number,
    decisions: PricingDecision[]
  ): Promise<Array<Hex | null>> {
    return Promise.all(
      decisions.map((decision) =>
        this.worldClient.callSystem(
          this.systemId,
          "storage",
          storageAbi,
          "updatePrice",
          [
            BigInt(smartStorageUnitId),
            BigInt(decision.itemTypeId),
            BigInt(decision.itemOutTypeId),
            decision.ratioIn,
            decision.ratioOut
          ]
        )
      )
    );
  }

  async setPricingStrategy(
    smartStorageUnitId: number,
    strategy: PricingStrategy
  ): Promise<Hex | null> {
    return this.worldClient.callSystem(
      this.systemId,
      "storage",
      storageAbi,
      "setPricingStrategy",
      [BigInt(smartStorageUnitId), pricingStrategyToCode(strategy)]
    );
  }
}
