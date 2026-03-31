// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24;

import { System } from "@latticexyz/world/src/System.sol";

import {
  AggressionParams,
  SmartTurretTarget,
  TargetPriority,
  Turret
} from "@eveworld/world-v2/src/namespaces/evefrontier/systems/smart-turret/types.sol";
import { accessSystem } from "@eveworld/world-v2/src/namespaces/evefrontier/codegen/systems/AccessSystemLib.sol";
import { Characters } from "@eveworld/world-v2/src/namespaces/evefrontier/codegen/tables/Characters.sol";

import { TurretProfile } from "../codegen/tables/TurretProfile.sol";
import { TurretFriendlyTribe } from "../codegen/tables/TurretFriendlyTribe.sol";
import { TurretThreat } from "../codegen/tables/TurretThreat.sol";

contract OverseerTurretSystem is System {
  event ThreatScoreUpdated(
    uint256 indexed smartTurretId,
    uint256 indexed characterId,
    uint256 score,
    uint256 timestamp
  );
  event AllyStatusChanged(uint256 indexed smartTurretId, uint256 indexed characterId, bool isAlly);
  event PostureChanged(uint256 indexed smartTurretId, uint8 posture);
  event AllowedTribeChanged(uint256 indexed smartTurretId, uint256 tribeId);
  event ThresholdsChanged(
    uint256 indexed smartTurretId,
    uint256 passiveThreshold,
    uint256 defensiveThreshold,
    uint256 aggressiveThreshold
  );

  function inProximity(
    uint256 smartTurretId,
    uint256,
    TargetPriority[] memory priorityQueue,
    Turret memory,
    SmartTurretTarget memory turretTarget
  ) public view returns (TargetPriority[] memory updatedPriorityQueue) {
    (uint8 posture, uint256 passiveThreshold, uint256 defensiveThreshold, uint256 aggressiveThreshold) =
      _resolveProfile(smartTurretId);

    uint256 targetTribeId = Characters.getTribeId(turretTarget.characterId);
    bool isAlly = TurretThreat.getIsAlly(smartTurretId, turretTarget.characterId) ||
      (TurretFriendlyTribe.getTribeId(smartTurretId) != 0 &&
        TurretFriendlyTribe.getTribeId(smartTurretId) == targetTribeId);
    bool inQueue = _isTargetInQueue(priorityQueue, turretTarget.characterId);

    if (isAlly) {
      return inQueue ? _removeTarget(priorityQueue, turretTarget.characterId) : priorityQueue;
    }

    uint256 threshold = _thresholdForPosture(
      posture,
      passiveThreshold,
      defensiveThreshold,
      aggressiveThreshold
    );
    uint256 score = TurretThreat.getScore(smartTurretId, turretTarget.characterId);

    if (score < threshold) {
      return inQueue ? _removeTarget(priorityQueue, turretTarget.characterId) : priorityQueue;
    }

    uint256 hpPenalty = turretTarget.hpRatio + turretTarget.armorRatio + turretTarget.shieldRatio;
    uint256 weight = score + (300 - hpPenalty);

    return _upsertTarget(priorityQueue, turretTarget, weight);
  }

  function aggression(
    AggressionParams memory aggressionParams
  ) public pure returns (TargetPriority[] memory updatedPriorityQueue) {
    return aggressionParams.priorityQueue;
  }

  function updateThreatScores(
    uint256 smartTurretId,
    uint256[] calldata characterIds,
    uint256[] calldata scores
  ) external {
    require(accessSystem.isOwner(smartTurretId, _msgSender()), "Not turret owner");
    require(characterIds.length == scores.length, "Length mismatch");

    for (uint256 i = 0; i < characterIds.length; i++) {
      bool isAlly = TurretThreat.getIsAlly(smartTurretId, characterIds[i]);
      TurretThreat.set(smartTurretId, characterIds[i], scores[i], block.timestamp, isAlly);
      emit ThreatScoreUpdated(smartTurretId, characterIds[i], scores[i], block.timestamp);
    }
  }

  function batchSetThreatIntel(
    uint256 smartTurretId,
    uint256[] calldata characterIds,
    uint256[] calldata scores,
    bool[] calldata allyStatuses
  ) external {
    require(accessSystem.isOwner(smartTurretId, _msgSender()), "Not turret owner");
    require(
      characterIds.length == scores.length && scores.length == allyStatuses.length,
      "Length mismatch"
    );

    for (uint256 i = 0; i < characterIds.length; i++) {
      TurretThreat.set(
        smartTurretId,
        characterIds[i],
        scores[i],
        block.timestamp,
        allyStatuses[i]
      );
      emit ThreatScoreUpdated(smartTurretId, characterIds[i], scores[i], block.timestamp);
      emit AllyStatusChanged(smartTurretId, characterIds[i], allyStatuses[i]);
    }
  }

  function setPosture(uint256 smartTurretId, uint8 posture) external {
    require(accessSystem.isOwner(smartTurretId, _msgSender()), "Not turret owner");
    require(posture <= 2, "Invalid posture");

    (
      ,
      uint256 passiveThreshold,
      uint256 defensiveThreshold,
      uint256 aggressiveThreshold
    ) = _resolveProfile(smartTurretId);

    TurretProfile.set(
      smartTurretId,
      posture,
      passiveThreshold,
      defensiveThreshold,
      aggressiveThreshold
    );

    emit PostureChanged(smartTurretId, posture);
  }

  function setPostureThresholds(
    uint256 smartTurretId,
    uint256 passiveThreshold,
    uint256 defensiveThreshold,
    uint256 aggressiveThreshold
  ) external {
    require(accessSystem.isOwner(smartTurretId, _msgSender()), "Not turret owner");
    (uint8 posture, , , ) = _resolveProfile(smartTurretId);

    TurretProfile.set(
      smartTurretId,
      posture,
      passiveThreshold,
      defensiveThreshold,
      aggressiveThreshold
    );

    emit ThresholdsChanged(
      smartTurretId,
      passiveThreshold,
      defensiveThreshold,
      aggressiveThreshold
    );
  }

  function setAlly(uint256 smartTurretId, uint256 characterId, bool isAlly) external {
    require(accessSystem.isOwner(smartTurretId, _msgSender()), "Not turret owner");

    uint256 score = TurretThreat.getScore(smartTurretId, characterId);
    uint256 updatedAt = TurretThreat.getUpdatedAt(smartTurretId, characterId);
    TurretThreat.set(smartTurretId, characterId, score, updatedAt, isAlly);
    emit AllyStatusChanged(smartTurretId, characterId, isAlly);
  }

  function setAllies(
    uint256 smartTurretId,
    uint256[] calldata characterIds,
    bool isAlly
  ) external {
    require(accessSystem.isOwner(smartTurretId, _msgSender()), "Not turret owner");

    for (uint256 i = 0; i < characterIds.length; i++) {
      uint256 score = TurretThreat.getScore(smartTurretId, characterIds[i]);
      uint256 updatedAt = TurretThreat.getUpdatedAt(smartTurretId, characterIds[i]);
      TurretThreat.set(smartTurretId, characterIds[i], score, updatedAt, isAlly);
      emit AllyStatusChanged(smartTurretId, characterIds[i], isAlly);
    }
  }

  function setTurretAllowedTribe(uint256 smartTurretId, uint256 tribeId) external {
    require(accessSystem.isOwner(smartTurretId, _msgSender()), "Not turret owner");
    TurretFriendlyTribe.set(smartTurretId, tribeId);
    emit AllowedTribeChanged(smartTurretId, tribeId);
  }

  function _resolveProfile(
    uint256 smartTurretId
  )
    internal
    view
    returns (
      uint8 posture,
      uint256 passiveThreshold,
      uint256 defensiveThreshold,
      uint256 aggressiveThreshold
    )
  {
    posture = TurretProfile.getPosture(smartTurretId);
    passiveThreshold = TurretProfile.getPassiveThreshold(smartTurretId);
    defensiveThreshold = TurretProfile.getDefensiveThreshold(smartTurretId);
    aggressiveThreshold = TurretProfile.getAggressiveThreshold(smartTurretId);

    bool uninitialized = passiveThreshold == 0 && defensiveThreshold == 0 && aggressiveThreshold == 0;

    if (uninitialized) {
      posture = 1;
      passiveThreshold = 800;
      defensiveThreshold = 400;
      aggressiveThreshold = 100;
    }
  }

  function _thresholdForPosture(
    uint8 posture,
    uint256 passiveThreshold,
    uint256 defensiveThreshold,
    uint256 aggressiveThreshold
  ) internal pure returns (uint256 threshold) {
    if (posture == 0) {
      return passiveThreshold;
    }
    if (posture == 2) {
      return aggressiveThreshold;
    }
    return defensiveThreshold;
  }

  function _isTargetInQueue(
    TargetPriority[] memory priorityQueue,
    uint256 characterId
  ) internal pure returns (bool) {
    for (uint256 i = 0; i < priorityQueue.length; i++) {
      if (priorityQueue[i].target.characterId == characterId) {
        return true;
      }
    }

    return false;
  }

  function _removeTarget(
    TargetPriority[] memory priorityQueue,
    uint256 characterId
  ) internal pure returns (TargetPriority[] memory updatedPriorityQueue) {
    if (priorityQueue.length == 0) {
      return priorityQueue;
    }

    uint256 nextLength = 0;
    for (uint256 i = 0; i < priorityQueue.length; i++) {
      if (priorityQueue[i].target.characterId != characterId) {
        nextLength++;
      }
    }

    updatedPriorityQueue = new TargetPriority[](nextLength);
    uint256 nextIndex = 0;

    for (uint256 i = 0; i < priorityQueue.length; i++) {
      if (priorityQueue[i].target.characterId != characterId) {
        updatedPriorityQueue[nextIndex] = priorityQueue[i];
        nextIndex++;
      }
    }

    return _sort(updatedPriorityQueue);
  }

  function _upsertTarget(
    TargetPriority[] memory priorityQueue,
    SmartTurretTarget memory target,
    uint256 weight
  ) internal pure returns (TargetPriority[] memory updatedPriorityQueue) {
    bool found = false;
    updatedPriorityQueue = new TargetPriority[](priorityQueue.length);

    for (uint256 i = 0; i < priorityQueue.length; i++) {
      updatedPriorityQueue[i] = priorityQueue[i];
      if (priorityQueue[i].target.characterId == target.characterId) {
        updatedPriorityQueue[i] = TargetPriority({ target: target, weight: weight });
        found = true;
      }
    }

    if (found) {
      return _sort(updatedPriorityQueue);
    }

    updatedPriorityQueue = new TargetPriority[](priorityQueue.length + 1);
    for (uint256 i = 0; i < priorityQueue.length; i++) {
      updatedPriorityQueue[i] = priorityQueue[i];
    }

    updatedPriorityQueue[priorityQueue.length] = TargetPriority({ target: target, weight: weight });
    return _sort(updatedPriorityQueue);
  }

  function _sort(
    TargetPriority[] memory priorityQueue
  ) internal pure returns (TargetPriority[] memory sortedPriorityQueue) {
    uint256 length = priorityQueue.length;
    if (length < 2) {
      return priorityQueue;
    }

    bool swapped;
    do {
      swapped = false;
      for (uint256 i = 0; i < length - 1; i++) {
        if (priorityQueue[i].weight > priorityQueue[i + 1].weight) {
          (priorityQueue[i], priorityQueue[i + 1]) = (priorityQueue[i + 1], priorityQueue[i]);
          swapped = true;
        }
      }
    } while (swapped);

    return priorityQueue;
  }
}
