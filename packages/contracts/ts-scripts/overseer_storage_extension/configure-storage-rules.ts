import { Transaction } from "@mysten/sui/transactions";

import { createContext, loadEnv } from "../utils/context.js";

async function main() {
  const env = loadEnv();
  const { client, keypair } = createContext(env.adminPrivateKey, env.suiRpcUrl);

  const tx = new Transaction();
  tx.moveCall({
    target: `${env.storageExtensionPackageId}::pricing_book::set_price_rule`,
    arguments: [
      tx.object(env.storagePricingBookId),
      tx.object(env.storageExtensionAdminCapId),
      tx.pure.u64(env.priceRuleInTypeId),
      tx.pure.u64(env.priceRuleOutTypeId),
      tx.pure.u32(env.priceRuleRatioIn),
      tx.pure.u32(env.priceRuleRatioOut),
      tx.pure.bool(true)
    ]
  });

  const result = await client.signAndExecuteTransaction({
    transaction: tx,
    signer: keypair,
    options: { showEffects: true, showObjectChanges: true }
  });

  console.log(`Configured OVERSEER storage price rule: ${result.digest}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
