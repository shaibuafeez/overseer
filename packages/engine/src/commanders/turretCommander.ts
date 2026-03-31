import { parseAbi, type Hex } from "viem";

import { postureToCode } from "../config.js";
import type { Posture, ThreatAssessment } from "../api/types.js";
import { WorldClient } from "../blockchain/worldClient.js";

const turretAbi = parseAbi([
  "function updateThreatScores(uint256 smartTurretId, uint256[] characterIds, uint256[] scores)",
  "function setPosture(uint256 smartTurretId, uint8 posture)",
  "function setAllowedTribe(uint256 smartTurretId, uint256 tribeId)",
  "function setAllies(uint256 smartTurretId, uint256[] characterIds, bool isAlly)",
  "function setPostureThresholds(uint256 smartTurretId, uint256 passiveThreshold, uint256 defensiveThreshold, uint256 aggressiveThreshold)"
]);

export class TurretCommander {
  constructor(
    private readonly worldClient: WorldClient,
    private readonly systemId?: Hex
  ) {}

  async updateThreatScores(smartTurretId: number, threats: ThreatAssessment[]): Promise<Hex | null> {
    const characterIds = threats.map((threat) => BigInt(threat.characterId));
    const scores = threats.map((threat) => BigInt(threat.score));

    return this.worldClient.callSystem(
      this.systemId,
      "turret",
      turretAbi,
      "updateThreatScores",
      [BigInt(smartTurretId), characterIds, scores]
    );
  }

  async setPosture(smartTurretId: number, posture: Posture): Promise<Hex | null> {
    return this.worldClient.callSystem(
      this.systemId,
      "turret",
      turretAbi,
      "setPosture",
      [BigInt(smartTurretId), postureToCode(posture)]
    );
  }
}
