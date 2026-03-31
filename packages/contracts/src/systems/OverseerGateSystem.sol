// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24;

import { System } from "@latticexyz/world/src/System.sol";

import { Characters } from "@eveworld/world-v2/src/namespaces/evefrontier/codegen/tables/Characters.sol";
import { OwnershipByObject } from "@eveworld/world-v2/src/namespaces/evefrontier/codegen/tables/OwnershipByObject.sol";

import { GateAccess } from "../codegen/tables/GateAccess.sol";
import { GateBlock } from "../codegen/tables/GateBlock.sol";
import { GateFriendlyTribe } from "../codegen/tables/GateFriendlyTribe.sol";
import { GatePolicy } from "../codegen/tables/GatePolicy.sol";

contract OverseerGateSystem is System {
  event GateModeChanged(uint256 indexed smartGateId, uint8 mode, uint8 threatLevel);
  event AccessListUpdated(uint256 indexed smartGateId, uint256 indexed characterId, bool granted);
  event BlockListUpdated(uint256 indexed smartGateId, uint256 indexed characterId, bool blocked);
  event AllowedTribeChanged(uint256 indexed smartGateId, uint256 tribeId);
  event TollAmountChanged(uint256 indexed smartGateId, uint256 tollAmount);

  function canJump(uint256 characterId, uint256 sourceGateId, uint256) public view returns (bool) {
    if (GateBlock.getBlocked(sourceGateId, characterId)) {
      return false;
    }

    (uint8 mode, , ) = _resolvePolicy(sourceGateId);
    uint256 friendlyTribeId = GateFriendlyTribe.getTribeId(sourceGateId);
    if (friendlyTribeId != 0 && Characters.getTribeId(characterId) == friendlyTribeId) {
      return true;
    }

    if (mode == 0) {
      return true;
    }

    if (mode == 1) {
      return GateAccess.getGranted(sourceGateId, characterId);
    }

    if (mode == 2) {
      return false;
    }

    return GateAccess.getGranted(sourceGateId, characterId);
  }

  function setGateMode(uint256 smartGateId, uint8 mode) external {
    require(mode <= 3, "Invalid mode");
    _requireGateOwner(smartGateId);

    (, uint8 threatLevel, uint256 tollAmount) = _resolvePolicy(smartGateId);
    GatePolicy.set(smartGateId, mode, threatLevel, tollAmount);
    emit GateModeChanged(smartGateId, mode, threatLevel);
  }

  function setThreatLevel(uint256 smartGateId, uint8 threatLevel) external {
    require(threatLevel <= 2, "Invalid threat");
    _requireGateOwner(smartGateId);

    (, , uint256 tollAmount) = _resolvePolicy(smartGateId);

    uint8 mode = 0;
    if (threatLevel == 1) {
      mode = 1;
    } else if (threatLevel == 2) {
      mode = 2;
    }

    GatePolicy.set(smartGateId, mode, threatLevel, tollAmount);
    emit GateModeChanged(smartGateId, mode, threatLevel);
  }

  function setAccessList(
    uint256 smartGateId,
    uint256[] calldata characterIds,
    bool granted
  ) external {
    _requireGateOwner(smartGateId);

    for (uint256 i = 0; i < characterIds.length; i++) {
      GateAccess.set(smartGateId, characterIds[i], granted);
      emit AccessListUpdated(smartGateId, characterIds[i], granted);
    }
  }

  function setBlockList(
    uint256 smartGateId,
    uint256[] calldata characterIds,
    bool blocked
  ) external {
    _requireGateOwner(smartGateId);

    for (uint256 i = 0; i < characterIds.length; i++) {
      GateBlock.set(smartGateId, characterIds[i], blocked);
      emit BlockListUpdated(smartGateId, characterIds[i], blocked);
    }
  }

  function setTollAmount(uint256 smartGateId, uint256 tollAmount) external {
    _requireGateOwner(smartGateId);

    (uint8 mode, uint8 threatLevel, ) = _resolvePolicy(smartGateId);
    GatePolicy.set(smartGateId, mode, threatLevel, tollAmount);
    emit TollAmountChanged(smartGateId, tollAmount);
  }

  function setGateAllowedTribe(uint256 smartGateId, uint256 tribeId) external {
    _requireGateOwner(smartGateId);
    GateFriendlyTribe.set(smartGateId, tribeId);
    emit AllowedTribeChanged(smartGateId, tribeId);
  }

  function _resolvePolicy(
    uint256 smartGateId
  ) internal view returns (uint8 mode, uint8 threatLevel, uint256 tollAmount) {
    mode = GatePolicy.getMode(smartGateId);
    threatLevel = GatePolicy.getThreatLevel(smartGateId);
    tollAmount = GatePolicy.getTollAmount(smartGateId);

    if (tollAmount == 0) {
      tollAmount = 1;
    }
  }

  function _requireGateOwner(uint256 smartGateId) internal view {
    require(OwnershipByObject.get(smartGateId) == _msgSender(), "Not gate owner");
  }
}
