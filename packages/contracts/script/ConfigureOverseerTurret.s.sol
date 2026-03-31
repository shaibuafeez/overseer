// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24;

import { Script } from "forge-std/Script.sol";
import { IBaseWorld } from "@latticexyz/world/src/codegen/interfaces/IBaseWorld.sol";
import { StoreSwitch } from "@latticexyz/store/src/StoreSwitch.sol";

import { smartTurretSystem } from "@eveworld/world-v2/src/namespaces/evefrontier/systems/smart-turret/SmartTurretSystem.sol";

import { OverseerTurretSystem } from "../src/systems/OverseerTurretSystem.sol";
import { Utils } from "../src/systems/Utils.sol";

contract ConfigureOverseerTurret is Script {
  function run(address worldAddress) external {
    vm.startBroadcast(vm.envUint("PRIVATE_KEY"));

    StoreSwitch.setStoreAddress(worldAddress);
    IBaseWorld world = IBaseWorld(worldAddress);

    uint256 smartTurretId = vm.envUint("SMART_TURRET_ID");
    uint256 allowedTribeId = vm.envUint("ALLOWED_TRIBE_ID");

    smartTurretSystem.configureTurret(smartTurretId, Utils.turretSystemId());
    world.call(
      Utils.turretSystemId(),
      abi.encodeCall(OverseerTurretSystem.setPostureThresholds, (smartTurretId, 800, 400, 100))
    );

    if (allowedTribeId > 0) {
      world.call(
        Utils.turretSystemId(),
        abi.encodeCall(
          OverseerTurretSystem.setTurretAllowedTribe,
          (smartTurretId, allowedTribeId)
        )
      );
    }

    vm.stopBroadcast();
  }
}
