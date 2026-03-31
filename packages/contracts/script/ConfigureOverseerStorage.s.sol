// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24;

import { Script } from "forge-std/Script.sol";
import { IBaseWorld } from "@latticexyz/world/src/codegen/interfaces/IBaseWorld.sol";
import { Systems } from "@latticexyz/world/src/codegen/tables/Systems.sol";
import { ResourceId } from "@latticexyz/world/src/WorldResourceId.sol";
import { StoreSwitch } from "@latticexyz/store/src/StoreSwitch.sol";

import { ephemeralInteractSystem } from "@eveworld/world-v2/src/namespaces/evefrontier/codegen/systems/EphemeralInteractSystemLib.sol";

import { OverseerStorageSystem } from "../src/systems/OverseerStorageSystem.sol";
import { Utils } from "../src/systems/Utils.sol";

contract ConfigureOverseerStorage is Script {
  function run(address worldAddress) external {
    vm.startBroadcast(vm.envUint("PRIVATE_KEY"));

    StoreSwitch.setStoreAddress(worldAddress);
    IBaseWorld world = IBaseWorld(worldAddress);

    uint256 smartStorageUnitId = vm.envUint("SSU_ID");
    uint256 itemIn = vm.envUint("ITEM_IN_TYPE_ID");
    uint256 itemOut = vm.envUint("ITEM_OUT_TYPE_ID");
    uint64 ratioIn = uint64(vm.envUint("IN_RATIO"));
    uint64 ratioOut = uint64(vm.envUint("OUT_RATIO"));

    ResourceId systemId = Utils.storageSystemId();
    (address systemAddress, ) = Systems.get(systemId);

    ephemeralInteractSystem.setTransferFromEphemeralAccess(
      smartStorageUnitId,
      systemAddress,
      true
    );
    ephemeralInteractSystem.setTransferToEphemeralAccess(
      smartStorageUnitId,
      systemAddress,
      true
    );

    world.call(
      systemId,
      abi.encodeCall(
        OverseerStorageSystem.updatePrice,
        (smartStorageUnitId, itemIn, itemOut, ratioIn, ratioOut)
      )
    );

    vm.stopBroadcast();
  }
}
