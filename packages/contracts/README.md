# OVERSEER Move Extensions

This package is the active Sui/Move contracts workspace for OVERSEER.

## Layout

- `move-contracts/overseer_gate_extension`: allied-tribe permits and corpse-bounty gate flow
- `move-contracts/overseer_storage_extension`: configurable storage-unit swap rules
- `move-contracts/overseer_turret_extension`: autonomous turret threat prioritization
- `ts-scripts/`: helper scripts for authorising extensions and updating config objects
- `vendor/world`: vendored `world` Move package from the official `evefrontier/world-contracts` repository

The old Solidity/MUD sources are still present in this repo for reference, but they are no longer the active build target for the hackathon path.
