import { Transaction } from "@mysten/sui/transactions";

import { createContext, loadEnv, requireEqualLength, WORLD_MODULES } from "../utils/context.js";

async function main() {
  const env = loadEnv();
  requireEqualLength("GATE_OBJECT_IDS", env.gateObjectIds, "GATE_OWNER_CAP_IDS", env.gateOwnerCapIds);

  const { client, keypair } = createContext(env.playerPrivateKey, env.suiRpcUrl);
  const authType = `${env.gateExtensionPackageId}::config::GateAuth`;

  for (let index = 0; index < env.gateObjectIds.length; index += 1) {
    const tx = new Transaction();
    const result0 = tx.moveCall({
      target: `${env.worldPackageId}::${WORLD_MODULES.character}::borrow_owner_cap`,
      typeArguments: [`${env.worldPackageId}::${WORLD_MODULES.gate}::Gate`],
      arguments: [
        tx.object(env.characterObjectId),
        tx.object(env.gateOwnerCapIds[index]!)
      ]
    });
    const ownerCap = result0[0]!;
    const returnReceipt = result0[1]!;

    tx.moveCall({
      target: `${env.worldPackageId}::${WORLD_MODULES.gate}::authorize_extension`,
      typeArguments: [authType],
      arguments: [tx.object(env.gateObjectIds[index]!), ownerCap]
    });

    tx.moveCall({
      target: `${env.worldPackageId}::${WORLD_MODULES.character}::return_owner_cap`,
      typeArguments: [`${env.worldPackageId}::${WORLD_MODULES.gate}::Gate`],
      arguments: [tx.object(env.characterObjectId), ownerCap, returnReceipt]
    });

    const result = await client.signAndExecuteTransaction({
      transaction: tx,
      signer: keypair,
      options: { showEffects: true, showObjectChanges: true }
    });

    console.log(`Authorized OVERSEER gate extension on ${env.gateObjectIds[index]}: ${result.digest}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
