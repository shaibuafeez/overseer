import { defineWorld } from "@latticexyz/world";

export default defineWorld({
  namespace: "overseer",
  tables: {
    TurretProfile: {
      schema: {
        smartTurretId: "uint256",
        posture: "uint8",
        passiveThreshold: "uint256",
        defensiveThreshold: "uint256",
        aggressiveThreshold: "uint256"
      },
      key: ["smartTurretId"]
    },
    TurretThreat: {
      schema: {
        smartTurretId: "uint256",
        characterId: "uint256",
        score: "uint256",
        updatedAt: "uint256",
        isAlly: "bool"
      },
      key: ["smartTurretId", "characterId"]
    },
    TurretFriendlyTribe: {
      schema: {
        smartTurretId: "uint256",
        tribeId: "uint256"
      },
      key: ["smartTurretId"]
    },
    GatePolicy: {
      schema: {
        smartGateId: "uint256",
        mode: "uint8",
        threatLevel: "uint8",
        tollAmount: "uint256"
      },
      key: ["smartGateId"]
    },
    GateFriendlyTribe: {
      schema: {
        smartGateId: "uint256",
        tribeId: "uint256"
      },
      key: ["smartGateId"]
    },
    GateAccess: {
      schema: {
        smartGateId: "uint256",
        characterId: "uint256",
        granted: "bool"
      },
      key: ["smartGateId", "characterId"]
    },
    GateBlock: {
      schema: {
        smartGateId: "uint256",
        characterId: "uint256",
        blocked: "bool"
      },
      key: ["smartGateId", "characterId"]
    },
    StoragePricing: {
      schema: {
        smartStorageUnitId: "uint256",
        itemIn: "uint256",
        itemOut: "uint256",
        ratioIn: "uint64",
        ratioOut: "uint64",
        enabled: "bool"
      },
      key: ["smartStorageUnitId", "itemIn"]
    },
    StorageMetrics: {
      schema: {
        smartStorageUnitId: "uint256",
        totalTrades: "uint256",
        totalItemsSold: "uint256",
        pricingStrategy: "uint8"
      },
      key: ["smartStorageUnitId"]
    }
  }
});
