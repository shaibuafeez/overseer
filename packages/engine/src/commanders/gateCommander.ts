import { parseAbi, type Hex } from "viem";

import { gateModeToCode, threatLevelToCode } from "../config.js";
import type { GateMode, ThreatLevel } from "../api/types.js";
import { WorldClient } from "../blockchain/worldClient.js";

const gateAbi = parseAbi([
  "function setGateMode(uint256 smartGateId, uint8 mode)",
  "function setThreatLevel(uint256 smartGateId, uint8 threatLevel)",
  "function setAllowedTribe(uint256 smartGateId, uint256 tribeId)",
  "function setAccessList(uint256 smartGateId, uint256[] characterIds, bool granted)",
  "function setBlockList(uint256 smartGateId, uint256[] characterIds, bool blocked)",
  "function setTollAmount(uint256 smartGateId, uint256 tollAmount)"
]);

export class GateCommander {
  constructor(
    private readonly worldClient: WorldClient,
    private readonly systemId?: Hex
  ) {}

  async setThreatLevel(smartGateId: number, threatLevel: ThreatLevel): Promise<Hex | null> {
    return this.worldClient.callSystem(
      this.systemId,
      "gate",
      gateAbi,
      "setThreatLevel",
      [BigInt(smartGateId), threatLevelToCode(threatLevel)]
    );
  }

  async setGateMode(smartGateId: number, gateMode: GateMode): Promise<Hex | null> {
    return this.worldClient.callSystem(
      this.systemId,
      "gate",
      gateAbi,
      "setGateMode",
      [BigInt(smartGateId), gateModeToCode(gateMode)]
    );
  }
}
