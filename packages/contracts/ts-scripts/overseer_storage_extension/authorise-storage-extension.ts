import { Transaction } from "@mysten/sui/transactions";

import { createContext, loadEnv, WORLD_MODULES } from "../utils/context.js";

async function main() {
  const env = loadEnv();
  const { client, keypair } = createContext(env.playerPrivateKey, env.suiRpcUrl);
  const authType = `${env.storageExtensionPackageId}::pricing_book::StorageAuth`;

  const tx = new Transaction();
  const result0 = tx.moveCall({
    target: `${env.worldPackageId}::${WORLD_MODULES.character}::borrow_owner_cap`,
    typeArguments: [`${env.worldPackageId}::${WORLD_MODULES.storageUnit}::StorageUnit`],
    arguments: [
      tx.object(env.characterObjectId),
      tx.object(env.storageOwnerCapId)
    ]
  });
  const ownerCap = result0[0]!;
  const returnReceipt = result0[1]!;

  tx.moveCall({
    target: `${env.worldPackageId}::${WORLD_MODULES.storageUnit}::authorize_extension`,
    typeArguments: [authType],
    arguments: [tx.object(env.storageObjectId), ownerCap]
  });

  tx.moveCall({
    target: `${env.worldPackageId}::${WORLD_MODULES.character}::return_owner_cap`,
    typeArguments: [`${env.worldPackageId}::${WORLD_MODULES.storageUnit}::StorageUnit`],
    arguments: [tx.object(env.characterObjectId), ownerCap, returnReceipt]
  });

  const result = await client.signAndExecuteTransaction({
    transaction: tx,
    signer: keypair,
    options: { showEffects: true, showObjectChanges: true }
  });

  console.log(`Authorized OVERSEER storage extension on ${env.storageObjectId}: ${result.digest}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
