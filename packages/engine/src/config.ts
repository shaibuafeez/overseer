import { resolve } from "node:path";
import { config as loadDotEnv } from "dotenv";
import type { GateMode, Posture, PricingStrategy, ThreatLevel } from "./api/types.js";

loadDotEnv();

function readNumberList(value: string | undefined): number[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item));
}

function readHex(value: string | undefined): `0x${string}` | undefined {
  if (!value) {
    return undefined;
  }

  return value as `0x${string}`;
}

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const turretIds = readNumberList(process.env.TURRET_IDS);
const gateIds = readNumberList(process.env.GATE_IDS);
const storageIds = readNumberList(process.env.STORAGE_IDS);

export interface EngineConfig {
  allowDryRun: boolean;
  enginePort: number;
  worldApiBaseUrl: string;
  worldApiBearerToken?: string;
  worldGraphqlUrl?: string;
  suiRpcUrl?: string;
  tenantId?: string;
  assemblyItemId?: string;
  worldAddress?: `0x${string}`;
  rpcUrl?: string;
  chainId?: number;
  privateKey?: `0x${string}`;
  turretSystemId?: `0x${string}`;
  gateSystemId?: `0x${string}`;
  storageSystemId?: `0x${string}`;
  turretIds: number[];
  gateIds: number[];
  storageIds: number[];
  intelFilePath: string;
  marketFilePath: string;
  threatIntervalMs: number;
  marketIntervalMs: number;
  strategyIntervalMs: number;
  llm: {
    provider: "none" | "openai" | "anthropic";
    baseUrl?: string;
    model?: string;
    apiKey?: string;
  };
}

export const config: EngineConfig = {
  allowDryRun: process.env.ALLOW_DRY_RUN !== "false",
  enginePort: readNumber(process.env.ENGINE_PORT, 8787),
  worldApiBaseUrl:
    process.env.WORLD_API_BASE_URL ?? "https://world-api-stillness.live.tech.evefrontier.com",
  worldApiBearerToken: process.env.WORLD_API_BEARER_TOKEN,
  worldGraphqlUrl: process.env.WORLD_GRAPHQL_URL,
  suiRpcUrl: process.env.SUI_RPC_URL,
  tenantId: process.env.TENANT_ID,
  assemblyItemId: process.env.ASSEMBLY_ITEM_ID,
  worldAddress: readHex(process.env.WORLD_ADDRESS),
  rpcUrl: process.env.RPC_URL,
  chainId: process.env.CHAIN_ID ? Number(process.env.CHAIN_ID) : undefined,
  privateKey: readHex(process.env.PRIVATE_KEY),
  turretSystemId: readHex(process.env.TURRET_SYSTEM_ID),
  gateSystemId: readHex(process.env.GATE_SYSTEM_ID),
  storageSystemId: readHex(process.env.STORAGE_SYSTEM_ID),
  turretIds,
  gateIds,
  storageIds,
  intelFilePath: resolve(process.cwd(), process.env.INTEL_FILE_PATH ?? "./overseer.intel.json"),
  marketFilePath: resolve(process.cwd(), process.env.MARKET_FILE_PATH ?? "./overseer.market.json"),
  threatIntervalMs: readNumber(process.env.POLL_THREAT_MS, 30_000),
  marketIntervalMs: readNumber(process.env.POLL_MARKET_MS, 300_000),
  strategyIntervalMs: readNumber(process.env.POLL_STRATEGY_MS, 900_000),
  llm: {
    provider:
      process.env.LLM_PROVIDER === "openai" || process.env.LLM_PROVIDER === "anthropic"
        ? process.env.LLM_PROVIDER
        : "none",
    baseUrl: process.env.LLM_BASE_URL,
    model: process.env.LLM_MODEL,
    apiKey: process.env.LLM_API_KEY
  }
};

export function postureToCode(posture: Posture): number {
  if (posture === "passive") {
    return 0;
  }

  if (posture === "aggressive") {
    return 2;
  }

  return 1;
}

export function gateModeToCode(mode: GateMode): number {
  if (mode === "allies_only") {
    return 1;
  }

  if (mode === "locked") {
    return 2;
  }

  if (mode === "toll") {
    return 3;
  }

  return 0;
}

export function pricingStrategyToCode(strategy: PricingStrategy): number {
  if (strategy === "dynamic") {
    return 1;
  }

  if (strategy === "auction") {
    return 2;
  }

  return 0;
}

export function threatLevelToCode(threatLevel: ThreatLevel): number {
  if (threatLevel === "yellow") {
    return 1;
  }

  if (threatLevel === "red") {
    return 2;
  }

  return 0;
}
