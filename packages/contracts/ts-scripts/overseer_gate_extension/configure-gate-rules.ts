import { Transaction } from "@mysten/sui/transactions";

import { createContext, loadEnv } from "../utils/context.js";

async function main() {
  const env = loadEnv();
  const { client, keypair } = createContext(env.adminPrivateKey, env.suiRpcUrl);

  const tx = new Transaction();
  tx.moveCall({
    target: `${env.gateExtensionPackageId}::config::set_allied_tribe`,
    arguments: [
      tx.object(env.gateExtensionConfigId),
      tx.object(env.gateExtensionAdminCapId),
      tx.pure.u32(env.alliedTribeId),
      tx.pure.u64(env.permitExpiryMs)
    ]
  });

  if (env.bountyTypeId > 0) {
    tx.moveCall({
      target: `${env.gateExtensionPackageId}::config::set_bounty_rule`,
      arguments: [
        tx.object(env.gateExtensionConfigId),
        tx.object(env.gateExtensionAdminCapId),
        tx.pure.u64(env.bountyTypeId),
        tx.pure.u64(env.bountyExpiryMs)
      ]
    });
  }

  const result = await client.signAndExecuteTransaction({
    transaction: tx,
    signer: keypair,
    options: { showEffects: true, showObjectChanges: true }
  });

  console.log(`Configured OVERSEER gate rules: ${result.digest}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
