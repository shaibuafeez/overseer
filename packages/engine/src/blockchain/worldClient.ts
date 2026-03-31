import {
  createWalletClient,
  encodeFunctionData,
  http,
  parseAbi,
  type Abi,
  type Hex,
  type WalletClient
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

import type { EngineConfig } from "../config.js";
import type { Logger } from "../utils/logger.js";

const worldAbi = parseAbi([
  "function call(bytes32 systemId, bytes callData) external payable returns (bytes)"
]);

export class WorldClient {
  private readonly walletClient: WalletClient | null;
  private readonly worldAddress?: Hex;
  private readonly dryRun: boolean;

  constructor(
    private readonly config: EngineConfig,
    private readonly logger: Logger
  ) {
    this.dryRun = config.allowDryRun;
    this.worldAddress = config.worldAddress;

    if (!config.privateKey || !config.rpcUrl) {
      this.walletClient = null;
      return;
    }

    this.walletClient = createWalletClient({
      account: privateKeyToAccount(config.privateKey),
      transport: http(config.rpcUrl)
    });
  }

  chainStatus(): "ready" | "dry-run" | "offline" {
    if (this.walletClient && this.worldAddress) {
      return "ready";
    }

    return this.dryRun ? "dry-run" : "offline";
  }

  async callSystem(
    systemId: Hex | undefined,
    systemLabel: string,
    abi: Abi,
    functionName: string,
    args: readonly unknown[]
  ): Promise<Hex | null> {
    if (!systemId) {
      if (this.dryRun) {
        this.logger.warn(`Skipping ${systemLabel}.${functionName}: missing system id`);
        return null;
      }

      throw new Error(`Missing ${systemLabel} system id`);
    }

    if (!this.walletClient || !this.worldAddress) {
      if (this.dryRun) {
        this.logger.info(
          `Dry-run ${systemLabel}.${functionName}(${JSON.stringify(args, (_, value) =>
            typeof value === "bigint" ? value.toString() : value
          )})`
        );
        return null;
      }

      throw new Error("World client is not configured");
    }

    const callData = encodeFunctionData({ abi, functionName, args });
    return this.walletClient.writeContract({
      account: this.walletClient.account ?? null,
      address: this.worldAddress,
      abi: worldAbi,
      chain: undefined,
      functionName: "call",
      args: [systemId, callData]
    });
  }
}
