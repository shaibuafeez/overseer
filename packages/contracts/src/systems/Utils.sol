// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24;

import { ResourceId } from "@latticexyz/store/src/ResourceId.sol";
import { WorldResourceIdLib } from "@latticexyz/world/src/WorldResourceId.sol";
import { RESOURCE_SYSTEM } from "@latticexyz/world/src/worldResourceTypes.sol";

import {
  DEPLOYMENT_NAMESPACE,
  GATE_SYSTEM_NAME,
  STORAGE_SYSTEM_NAME,
  TURRET_SYSTEM_NAME
} from "./constants.sol";

library Utils {
  function turretSystemId() internal pure returns (ResourceId) {
    return
      WorldResourceIdLib.encode({
        typeId: RESOURCE_SYSTEM,
        namespace: DEPLOYMENT_NAMESPACE,
        name: TURRET_SYSTEM_NAME
      });
  }

  function gateSystemId() internal pure returns (ResourceId) {
    return
      WorldResourceIdLib.encode({
        typeId: RESOURCE_SYSTEM,
        namespace: DEPLOYMENT_NAMESPACE,
        name: GATE_SYSTEM_NAME
      });
  }

  function storageSystemId() internal pure returns (ResourceId) {
    return
      WorldResourceIdLib.encode({
        typeId: RESOURCE_SYSTEM,
        namespace: DEPLOYMENT_NAMESPACE,
        name: STORAGE_SYSTEM_NAME
      });
  }
}
