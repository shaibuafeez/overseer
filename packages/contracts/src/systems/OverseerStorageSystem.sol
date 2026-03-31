// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24;

import { System } from "@latticexyz/world/src/System.sol";

import { OwnershipByObject } from "@eveworld/world-v2/src/namespaces/evefrontier/codegen/tables/OwnershipByObject.sol";
import { EphemeralInteractSystem, ephemeralInteractSystem } from "@eveworld/world-v2/src/namespaces/evefrontier/codegen/systems/EphemeralInteractSystemLib.sol";
import { InventoryItemParams } from "@eveworld/world-v2/src/namespaces/evefrontier/systems/inventory/types.sol";

import { StorageMetrics } from "../codegen/tables/StorageMetrics.sol";
import { StoragePricing } from "../codegen/tables/StoragePricing.sol";

contract OverseerStorageSystem is System {
  event PriceUpdated(
    uint256 indexed smartStorageUnitId,
    uint256 indexed itemIn,
    uint256 itemOut,
    uint64 ratioIn,
    uint64 ratioOut,
    bool enabled
  );
  event PricingStrategyChanged(uint256 indexed smartStorageUnitId, uint8 strategy);
  event TradeExecuted(
    uint256 indexed smartStorageUnitId,
    address indexed player,
    uint256 indexed itemIn,
    uint64 amountIn,
    uint64 amountOut
  );

  function calculateExchange(
    uint256 smartStorageUnitId,
    uint256 itemIn,
    uint64 depositAmount
  ) public view returns (uint64 receiveAmount) {
    require(StoragePricing.getEnabled(smartStorageUnitId, itemIn), "Trading disabled");

    uint64 ratioIn = StoragePricing.getRatioIn(smartStorageUnitId, itemIn);
    uint64 ratioOut = StoragePricing.getRatioOut(smartStorageUnitId, itemIn);
    require(ratioIn > 0 && ratioOut > 0, "Ratio not set");

    (receiveAmount, ) = _calculateOutput(ratioIn, ratioOut, depositAmount);
  }

  function execute(uint256 smartStorageUnitId, uint64 quantity, uint256 itemIn) external {
    require(quantity > 0, "Quantity must be positive");
    require(StoragePricing.getEnabled(smartStorageUnitId, itemIn), "Trading disabled");

    uint64 ratioIn = StoragePricing.getRatioIn(smartStorageUnitId, itemIn);
    uint64 ratioOut = StoragePricing.getRatioOut(smartStorageUnitId, itemIn);
    uint256 itemOut = StoragePricing.getItemOut(smartStorageUnitId, itemIn);
    require(ratioIn > 0 && ratioOut > 0, "Ratio not set");
    require(itemOut != 0, "Output item missing");

    (uint64 quantityOut, uint64 quantityInputLeftOver) = _calculateOutput(ratioIn, ratioOut, quantity);
    uint64 quantityIn = quantity - quantityInputLeftOver;

    require(quantityOut > 0, "Output quantity is zero");
    require(quantityIn > 0, "Input quantity is zero");

    InventoryItemParams[] memory ephToInvItems = new InventoryItemParams[](1);
    ephToInvItems[0] = InventoryItemParams(itemIn, quantityIn);
    ephemeralInteractSystem.transferFromEphemeral(smartStorageUnitId, _msgSender(), ephToInvItems);

    InventoryItemParams[] memory invToEphItems = new InventoryItemParams[](1);
    invToEphItems[0] = InventoryItemParams(itemOut, quantityOut);
    ephemeralInteractSystem.transferToEphemeral(smartStorageUnitId, _msgSender(), invToEphItems);

    _incrementMetrics(smartStorageUnitId, quantityOut);
    emit TradeExecuted(smartStorageUnitId, _msgSender(), itemIn, quantityIn, quantityOut);
  }

  function updatePrice(
    uint256 smartStorageUnitId,
    uint256 itemIn,
    uint256 itemOut,
    uint64 ratioIn,
    uint64 ratioOut
  ) external {
    _requireStorageOwner(smartStorageUnitId);
    require(ratioIn > 0 && ratioOut > 0, "Invalid ratio");
    require(itemOut != 0, "Invalid output item");

    StoragePricing.set(smartStorageUnitId, itemIn, itemOut, ratioIn, ratioOut, true);
    emit PriceUpdated(smartStorageUnitId, itemIn, itemOut, ratioIn, ratioOut, true);
  }

  function batchUpdatePrices(
    uint256 smartStorageUnitId,
    uint256[] calldata itemIns,
    uint256[] calldata itemOuts,
    uint64[] calldata ratioIns,
    uint64[] calldata ratioOuts
  ) external {
    _requireStorageOwner(smartStorageUnitId);
    require(
      itemIns.length == itemOuts.length &&
        itemOuts.length == ratioIns.length &&
        ratioIns.length == ratioOuts.length,
      "Length mismatch"
    );

    for (uint256 i = 0; i < itemIns.length; i++) {
      require(ratioIns[i] > 0 && ratioOuts[i] > 0, "Invalid ratio");
      require(itemOuts[i] != 0, "Invalid output item");

      StoragePricing.set(smartStorageUnitId, itemIns[i], itemOuts[i], ratioIns[i], ratioOuts[i], true);
      emit PriceUpdated(
        smartStorageUnitId,
        itemIns[i],
        itemOuts[i],
        ratioIns[i],
        ratioOuts[i],
        true
      );
    }
  }

  function setTradingEnabled(uint256 smartStorageUnitId, uint256 itemIn, bool enabled) external {
    _requireStorageOwner(smartStorageUnitId);

    uint256 itemOut = StoragePricing.getItemOut(smartStorageUnitId, itemIn);
    uint64 ratioIn = StoragePricing.getRatioIn(smartStorageUnitId, itemIn);
    uint64 ratioOut = StoragePricing.getRatioOut(smartStorageUnitId, itemIn);

    StoragePricing.set(smartStorageUnitId, itemIn, itemOut, ratioIn, ratioOut, enabled);
    emit PriceUpdated(smartStorageUnitId, itemIn, itemOut, ratioIn, ratioOut, enabled);
  }

  function setPricingStrategy(uint256 smartStorageUnitId, uint8 strategy) external {
    _requireStorageOwner(smartStorageUnitId);
    require(strategy <= 2, "Invalid strategy");

    uint256 totalTrades = StorageMetrics.getTotalTrades(smartStorageUnitId);
    uint256 totalItemsSold = StorageMetrics.getTotalItemsSold(smartStorageUnitId);
    StorageMetrics.set(smartStorageUnitId, totalTrades, totalItemsSold, strategy);
    emit PricingStrategyChanged(smartStorageUnitId, strategy);
  }

  function recordTrade(
    uint256 smartStorageUnitId,
    uint64 amountOut
  ) external {
    _requireStorageOwner(smartStorageUnitId);
    _incrementMetrics(smartStorageUnitId, amountOut);
  }

  function _incrementMetrics(uint256 smartStorageUnitId, uint64 amountOut) internal {
    uint256 totalTrades = StorageMetrics.getTotalTrades(smartStorageUnitId) + 1;
    uint256 totalItemsSold = StorageMetrics.getTotalItemsSold(smartStorageUnitId) + amountOut;
    uint8 pricingStrategy = StorageMetrics.getPricingStrategy(smartStorageUnitId);

    StorageMetrics.set(smartStorageUnitId, totalTrades, totalItemsSold, pricingStrategy);
  }

  function _requireStorageOwner(uint256 smartStorageUnitId) internal view {
    require(OwnershipByObject.get(smartStorageUnitId) == _msgSender(), "Not storage owner");
  }

  function _calculateOutput(
    uint64 inputRatio,
    uint64 outputRatio,
    uint64 inputAmount
  ) internal pure returns (uint64 outputAmount, uint64 remainingInput) {
    (uint64 normalizedIn, uint64 normalizedOut) = _simplifyRatio(inputRatio, outputRatio);
    remainingInput = inputAmount % normalizedIn;
    uint64 usedInput = inputAmount - remainingInput;
    outputAmount = (usedInput * normalizedOut) / normalizedIn;
  }

  function _simplifyRatio(
    uint64 numerator,
    uint64 denominator
  ) internal pure returns (uint64 simpleNumerator, uint64 simpleDenominator) {
    uint64 divisor = _gcd(numerator, denominator);
    simpleNumerator = numerator / divisor;
    simpleDenominator = denominator / divisor;
  }

  function _gcd(uint64 a, uint64 b) internal pure returns (uint64) {
    while (b != 0) {
      uint64 temp = b;
      b = a % b;
      a = temp;
    }

    return a;
  }
}
