/**
 * OVERSEER – Authorize all extensions on assemblies in a single run.
 *
 * Requires CHARACTER_OBJECT_ID, GATE_OBJECT_IDS/GATE_OWNER_CAP_IDS,
 * STORAGE_OBJECT_ID/STORAGE_OWNER_CAP_ID, TURRET_OBJECT_ID/TURRET_OWNER_CAP_ID
 * to be set in .env (filled in after anchoring assemblies in-game).
 */
import type { SuiJsonRpcClient } from "@mysten/sui/jsonRpc";
import type { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { Transaction } from "@mysten/sui/transactions";

import { createContext, loadEnv, requireEqualLength, WORLD_MODULES, type ContractsEnv } from "./utils/context.js";

async function authoriseGates(env: ContractsEnv, client: SuiJsonRpcClient, keypair: Ed25519Keypair) {
  requireEqualLength("GATE_OBJECT_IDS", env.gateObjectIds, "GATE_OWNER_CAP_IDS", env.gateOwnerCapIds);
  const authType = `${env.gateExtensionPackageId}::config::GateAuth`;

  for (let i = 0; i < env.gateObjectIds.length; i++) {
    const tx = new Transaction();
    const r = tx.moveCall({
      target: `${env.worldPackageId}::${WORLD_MODULES.character}::borrow_owner_cap`,
      typeArguments: [`${env.worldPackageId}::${WORLD_MODULES.gate}::Gate`],
      arguments: [tx.object(env.characterObjectId), tx.object(env.gateOwnerCapIds[i]!)]
    });
    const ownerCap = r[0]!;
    const receipt = r[1]!;

    tx.moveCall({
      target: `${env.worldPackageId}::${WORLD_MODULES.gate}::authorize_extension`,
      typeArguments: [authType],
      arguments: [tx.object(env.gateObjectIds[i]!), ownerCap]
    });

    tx.moveCall({
      target: `${env.worldPackageId}::${WORLD_MODULES.character}::return_owner_cap`,
      typeArguments: [`${env.worldPackageId}::${WORLD_MODULES.gate}::Gate`],
      arguments: [tx.object(env.characterObjectId), ownerCap, receipt]
    });

    const result = await client.signAndExecuteTransaction({
      transaction: tx, signer: keypair,
      options: { showEffects: true, showObjectChanges: true }
    });
    console.log(`  Gate ${env.gateObjectIds[i]!}: ${result.digest}`);
  }
}

async function authoriseStorage(env: ContractsEnv, client: SuiJsonRpcClient, keypair: Ed25519Keypair) {
  const authType = `${env.storageExtensionPackageId}::pricing_book::StorageAuth`;
  const tx = new Transaction();

  const r = tx.moveCall({
    target: `${env.worldPackageId}::${WORLD_MODULES.character}::borrow_owner_cap`,
    typeArguments: [`${env.worldPackageId}::${WORLD_MODULES.storageUnit}::StorageUnit`],
    arguments: [tx.object(env.characterObjectId), tx.object(env.storageOwnerCapId)]
  });
  const ownerCap = r[0]!;
  const receipt = r[1]!;

  tx.moveCall({
    target: `${env.worldPackageId}::${WORLD_MODULES.storageUnit}::authorize_extension`,
    typeArguments: [authType],
    arguments: [tx.object(env.storageObjectId), ownerCap]
  });

  tx.moveCall({
    target: `${env.worldPackageId}::${WORLD_MODULES.character}::return_owner_cap`,
    typeArguments: [`${env.worldPackageId}::${WORLD_MODULES.storageUnit}::StorageUnit`],
    arguments: [tx.object(env.characterObjectId), ownerCap, receipt]
  });

  const result = await client.signAndExecuteTransaction({
    transaction: tx, signer: keypair,
    options: { showEffects: true, showObjectChanges: true }
  });
  console.log(`  Storage ${env.storageObjectId}: ${result.digest}`);
}

async function authoriseTurret(env: ContractsEnv, client: SuiJsonRpcClient, keypair: Ed25519Keypair) {
  const authType = `${env.turretExtensionPackageId}::threat_response::TurretAuth`;
  const tx = new Transaction();

  const r = tx.moveCall({
    target: `${env.worldPackageId}::${WORLD_MODULES.character}::borrow_owner_cap`,
    typeArguments: [`${env.worldPackageId}::${WORLD_MODULES.turret}::Turret`],
    arguments: [tx.object(env.characterObjectId), tx.object(env.turretOwnerCapId)]
  });
  const ownerCap = r[0]!;
  const receipt = r[1]!;

  tx.moveCall({
    target: `${env.worldPackageId}::${WORLD_MODULES.turret}::authorize_extension`,
    typeArguments: [authType],
    arguments: [tx.object(env.turretObjectId), ownerCap]
  });

  tx.moveCall({
    target: `${env.worldPackageId}::${WORLD_MODULES.character}::return_owner_cap`,
    typeArguments: [`${env.worldPackageId}::${WORLD_MODULES.turret}::Turret`],
    arguments: [tx.object(env.characterObjectId), ownerCap, receipt]
  });

  const result = await client.signAndExecuteTransaction({
    transaction: tx, signer: keypair,
    options: { showEffects: true, showObjectChanges: true }
  });
  console.log(`  Turret ${env.turretObjectId}: ${result.digest}`);
}

async function main() {
  console.log("╔══════════════════════════════════════════╗");
  console.log("║   OVERSEER — Authorize All Extensions    ║");
  console.log("╚══════════════════════════════════════════╝\n");

  const env = loadEnv();
  const { client, keypair } = createContext(env.playerPrivateKey, env.suiRpcUrl);

  console.log("[1/3] Authorizing gate extension(s)...");
  await authoriseGates(env, client, keypair);

  console.log("[2/3] Authorizing storage extension...");
  await authoriseStorage(env, client, keypair);

  console.log("[3/3] Authorizing turret extension...");
  await authoriseTurret(env, client, keypair);

  console.log("\nAll OVERSEER extensions authorized.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
