import "dotenv/config";

import { decodeSuiPrivateKey } from "@mysten/sui/cryptography";
import { SuiJsonRpcClient } from "@mysten/sui/jsonRpc";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";

export interface ContractsEnv {
  suiRpcUrl: string;
  worldPackageId: string;
  playerPrivateKey: string;
  adminPrivateKey: string;
  characterObjectId: string;
  gateObjectIds: string[];
  gateOwnerCapIds: string[];
  gateExtensionPackageId: string;
  gateExtensionConfigId: string;
  gateExtensionAdminCapId: string;
  alliedTribeId: number;
  permitExpiryMs: number;
  bountyTypeId: number;
  bountyExpiryMs: number;
  storageObjectId: string;
  storageOwnerCapId: string;
  storageExtensionPackageId: string;
  storagePricingBookId: string;
  storageExtensionAdminCapId: string;
  priceRuleInTypeId: number;
  priceRuleOutTypeId: number;
  priceRuleRatioIn: number;
  priceRuleRatioOut: number;
  turretObjectId: string;
  turretOwnerCapId: string;
  turretExtensionPackageId: string;
}

export const WORLD_MODULES = {
  character: "character",
  gate: "gate",
  storageUnit: "storage_unit",
  turret: "turret"
} as const;

export function loadEnv(): ContractsEnv {
  return {
    suiRpcUrl: env("SUI_RPC_URL", "https://fullnode.testnet.sui.io:443"),
    worldPackageId: env("WORLD_PACKAGE_ID"),
    playerPrivateKey: env("PLAYER_PRIVATE_KEY"),
    adminPrivateKey: env("ADMIN_PRIVATE_KEY", env("PLAYER_PRIVATE_KEY")),
    characterObjectId: env("CHARACTER_OBJECT_ID"),
    gateObjectIds: listEnv("GATE_OBJECT_IDS"),
    gateOwnerCapIds: listEnv("GATE_OWNER_CAP_IDS"),
    gateExtensionPackageId: env("GATE_EXTENSION_PACKAGE_ID"),
    gateExtensionConfigId: env("GATE_EXTENSION_CONFIG_ID"),
    gateExtensionAdminCapId: env("GATE_EXTENSION_ADMIN_CAP_ID"),
    alliedTribeId: numberEnv("ALLIED_TRIBE_ID", 100),
    permitExpiryMs: numberEnv("PERMIT_EXPIRY_MS", 3_600_000),
    bountyTypeId: numberEnv("BOUNTY_TYPE_ID", 0),
    bountyExpiryMs: numberEnv("BOUNTY_EXPIRY_MS", 3_600_000),
    storageObjectId: env("STORAGE_OBJECT_ID"),
    storageOwnerCapId: env("STORAGE_OWNER_CAP_ID"),
    storageExtensionPackageId: env("STORAGE_EXTENSION_PACKAGE_ID"),
    storagePricingBookId: env("STORAGE_PRICING_BOOK_ID"),
    storageExtensionAdminCapId: env("STORAGE_EXTENSION_ADMIN_CAP_ID"),
    priceRuleInTypeId: numberEnv("PRICE_RULE_IN_TYPE_ID", 0),
    priceRuleOutTypeId: numberEnv("PRICE_RULE_OUT_TYPE_ID", 0),
    priceRuleRatioIn: numberEnv("PRICE_RULE_RATIO_IN", 1),
    priceRuleRatioOut: numberEnv("PRICE_RULE_RATIO_OUT", 1),
    turretObjectId: env("TURRET_OBJECT_ID"),
    turretOwnerCapId: env("TURRET_OWNER_CAP_ID"),
    turretExtensionPackageId: env("TURRET_EXTENSION_PACKAGE_ID")
  };
}

export function createContext(privateKey: string, rpcUrl: string) {
  const { scheme, secretKey } = decodeSuiPrivateKey(privateKey);
  if (scheme !== "ED25519") {
    throw new Error("Only ED25519 private keys are supported");
  }

  const keypair = Ed25519Keypair.fromSecretKey(secretKey);
  const client = new SuiJsonRpcClient({ url: rpcUrl, network: "testnet" });

  return {
    client,
    keypair,
    address: keypair.getPublicKey().toSuiAddress()
  };
}

export function requireEqualLength(labelA: string, a: string[], labelB: string, b: string[]): void {
  if (a.length !== b.length) {
    throw new Error(`${labelA} count must match ${labelB} count`);
  }
}

function env(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

function numberEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }

  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw new Error(`${name} must be numeric`);
  }

  return parsed;
}

function listEnv(name: string): string[] {
  return env(name)
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}
