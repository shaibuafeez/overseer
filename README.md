# OVERSEER

**AI-Powered Civilization Autopilot for EVE Frontier**

OVERSEER is an autonomous command layer that manages Smart Turrets, Gates, and Storage Units in EVE Frontier. It reads live game state from the World API, analyzes threats and market conditions, and derives actionable policies for every assembly type. Natural-language commands let operators change posture, toll rules, and pricing strategy in real time.

Deploy it. Sleep. Wake up defended and profitable.

## Architecture

```
  Dashboard (React)          Engine (TypeScript)          Contracts (Sui Move)
 ┌───────────────┐         ┌───────────────────┐        ┌──────────────────────┐
 │ Threat Map    │◄──ws───►│ ThreatAnalyzer    │        │ overseer_gate_ext    │
 │ Gate Panel    │         │ MarketAnalyzer    │        │ overseer_storage_ext │
 │ Turret Panel  │  http   │ PolicyPlanner     │        │ overseer_turret_ext  │
 │ Storage Panel │◄───────►│ Strategist (LLM)  │        │                      │
 │ NL Commands   │         │ WebSocket server  │        │ Typed-witness pattern│
 │ Planner View  │         │ World API client  │        │ BCS target scoring   │
 └───────────────┘         └───────────────────┘        └──────────────────────┘
    @evefrontier/dapp-kit      Polls threats 30s            world::gate
    @mysten/dapp-kit-react     Polls market 5min            world::turret
    EVE Vault wallet           Strategy loop 15min          world::storage_unit
```

## What It Does

**Smart Turret AI** - Multi-factor target priority scoring. Evaluates behavior (attack, enter, stop), aggression history, HP state, and turret specialization (autocannon/plasma/howitzer) via BCS-encoded candidate lists.

**Smart Gate AI** - Dynamic access control. Allies pass freely, hostiles are blocked, neutrals pay a toll. Corpse-bounty gate mode collects payment and issues jump permits in one transaction.

**Smart Storage AI** - Autonomous vending. Ratio-based pricing book with scarcity-driven premium/discount/hold directives. Reserve pressure tracking across inventory.

**Policy Planner** - Synthesizes threat intel, market feeds, and operator overrides into unified gate/turret/storage/planner policies with human-readable rationale.

**Natural Language Commands** - "Lock the gate and set turrets to aggressive" or "charge 3 fuel blocks from neutral traffic" parsed into actionable policy changes.

**Strategy Dashboard** - Real-time web interface with threat radar, assembly panels, activity log, wallet connection (EVE Vault), and assembly context from the Sui GraphQL Indexer.

## Monorepo

| Package | Description |
|---------|-------------|
| `packages/contracts` | Sui Move extension packages + TypeScript authorisation/config scripts |
| `packages/engine` | TypeScript analysis engine: threat, market, diplomacy, toll, command policy |
| `packages/dashboard` | React dashboard with `EveFrontierProvider` for wallet and assembly context |
| `references` | Official `builder-scaffold`, `world-contracts`, and legacy `builder-examples` |

## Quick Start

```bash
# 1. Install
pnpm install

# 2. Copy env templates
cp packages/engine/.env.example packages/engine/.env

# 3. Build contracts
pnpm --dir packages/contracts build

# 4. Start the engine (port 8787)
pnpm --dir packages/engine dev

# 5. Start the dashboard (port 4173, proxies to engine)
pnpm --dir packages/dashboard dev
```

Open `http://localhost:4173` to see the dashboard.

## Contracts

Three Sui Move extension packages using the typed-witness pattern against EVE Frontier's world API:

| Package | World Module | What It Does |
|---------|-------------|--------------|
| `overseer_gate_extension` | `world::gate` | Allied-tribe permits, corpse-bounty toll gate |
| `overseer_storage_extension` | `world::storage_unit` | Shared pricing book, ratio-based vending swaps |
| `overseer_turret_extension` | `world::turret` | BCS target priority scoring with behavior/aggression/HP/specialization factors |

### Deployed to Utopia (Sui Testnet)

| Extension | Package ID |
|-----------|-----------|
| Gate | `0xf8817f6ad54a0e3a0732ae263990a473dd525f2d56a25c5b4bfdd862699fb2ef` |
| Storage | `0x5c1f894759e4e84e88c6fdc9b2bc1c9a59f689a075724710579bde628c88bc75` |
| Turret | `0xc6ac092e162e08af9b99ecb469ad94bdb58fd39d584949eb3dbe1c7b595e755d` |

### Publish to Testnet

```bash
pnpm --dir packages/contracts publish:gate
pnpm --dir packages/contracts publish:storage
pnpm --dir packages/contracts publish:turret
```

### Authorise and Configure

After publishing, fill in `packages/contracts/.env` with the published package ID and object IDs, then:

```bash
# Authorise all extensions on your assemblies in one command
pnpm --dir packages/contracts authorise:all

# Or individually
pnpm --dir packages/contracts authorise:gate
pnpm --dir packages/contracts configure:gate
pnpm --dir packages/contracts authorise:storage
pnpm --dir packages/contracts configure:storage
pnpm --dir packages/contracts authorise:turret
```

## Engine

The engine is the brain. It does not broadcast transactions — it analyzes and decides, then the dApp and helper scripts apply changes onchain.

**Loops:** threat (30s), market (5min), strategy (15min)

**Snapshot surface:** `planner`, `gate`, `turret`, `storage`, `threats`, `market`, `logs`, `alerts`

**API:**
- `GET /api/snapshot` - full engine state
- `POST /api/command` - natural-language command
- `POST /api/intel` - push threat contacts
- `POST /api/market` - push market items
- `WebSocket /ws` - live snapshot stream

**Feed files** (loaded automatically if present):
- `overseer.intel.json` - threat contacts
- `overseer.market.json` - market items

**LLM support:** Set `LLM_PROVIDER=openai` or `LLM_PROVIDER=anthropic` with API key for enhanced NL command processing. Falls back to rule-based parsing when no LLM is configured.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contracts | Sui Move 2024 edition, typed-witness extension pattern |
| World Dependency | Vendored `world` package (EVE Frontier world-contracts) |
| Engine | TypeScript, Node.js, WebSocket (ws) |
| Dashboard | React 19, Vite, Tailwind CSS, Recharts, Lucide icons |
| Wallet | `@evefrontier/dapp-kit` + `@mysten/dapp-kit-react` + EVE Vault |
| LLM | OpenAI or Anthropic API (optional) |
| World API | `https://world-api-stillness.live.tech.evefrontier.com` |

## License

MIT
