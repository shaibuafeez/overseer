// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24;

import { Script } from "forge-std/Script.sol";
import { IBaseWorld } from "@latticexyz/world/src/codegen/interfaces/IBaseWorld.sol";
import { StoreSwitch } from "@latticexyz/store/src/StoreSwitch.sol";

import { smartGateSystem } from "@eveworld/world-v2/src/namespaces/evefrontier/codegen/systems/SmartGateSystemLib.sol";

import { OverseerGateSystem } from "../src/systems/OverseerGateSystem.sol";
import { Utils } from "../src/systems/Utils.sol";

contract ConfigureOverseerGate is Script {
  function run(address worldAddress) external {
    vm.startBroadcast(vm.envUint("PRIVATE_KEY"));

    StoreSwitch.setStoreAddress(worldAddress);
    IBaseWorld world = IBaseWorld(worldAddress);

    uint256 sourceGateId = vm.envUint("SOURCE_GATE_ID");
    uint256 destinationGateId = vm.envUint("DESTINATION_GATE_ID");
    uint256 allowedTribeId = vm.envUint("ALLOWED_TRIBE_ID");

    smartGateSystem.configureGate(sourceGateId, Utils.gateSystemId());
    smartGateSystem.configureGate(destinationGateId, Utils.gateSystemId());

    if (allowedTribeId > 0) {
      world.call(
        Utils.gateSystemId(),
        abi.encodeCall(
          OverseerGateSystem.setGateAllowedTribe,
          (sourceGateId, allowedTribeId)
        )
      );
      world.call(
        Utils.gateSystemId(),
        abi.encodeCall(
          OverseerGateSystem.setGateAllowedTribe,
          (destinationGateId, allowedTribeId)
        )
      );
    }

    vm.stopBroadcast();
  }
}
