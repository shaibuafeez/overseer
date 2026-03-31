# OVERSEER

### AI-Powered Civilization Autopilot for EVE Frontier

> You sleep. Your gates filter hostiles. Your turrets prioritize threats. Your storage prices dynamically. You wake up defended and profitable.

OVERSEER is an autonomous command layer for EVE Frontier's Smart Assemblies. It reads live game state, analyzes threats and market conditions in real time, and derives actionable policies for every assembly you own — without you being online.

**Think Clash of Clans defenses, but they think for themselves.**

---

## The Problem

In EVE Frontier, you own structures in space — gates, turrets, storage units. The universe doesn't pause when you log off:

- **Enemies fly through your gate** while you sleep
- **Your turrets shoot the wrong target** because they can't prioritize
- **Market prices shift** and your storage sells at a loss
- **You can't be online 24/7** — but your enemies can attack anytime

Players in EVE-style games hire people across timezones, run manual spreadsheets, and still lose assets to off-hours attacks.

## The Solution

OVERSEER turns your assemblies into an **AI-driven defense network**:

| Assembly | What OVERSEER Does |
|----------|-------------------|
| **Smart Gate** | Allies pass freely. Hostiles blocked. Neutrals pay a toll. Corpse-bounty collection in one transaction. |
| **Smart Turret** | Multi-factor target scoring: aggression, HP state, behavior, ship class. Autocannon/plasma/howitzer specialization. |
| **Smart Storage** | Ratio-based dynamic pricing. Scarcity detection. Premium/discount/hold directives per item type. |

**You set the policy. OVERSEER executes it 24/7.**

"Lock the gate and set turrets to aggressive" — typed in natural language, applied across all assemblies instantly.

---

## Architecture

```mermaid
graph TB
    subgraph Dashboard["Dashboard (React)"]
        TR[Threat Radar]
        GP[Gate Panel]
        TP[Turret Panel]
        SP[Storage Panel]
        CMD[NL Command Bar]
        LOG[Activity Log]
    end

    subgraph Engine["Engine (TypeScript)"]
        TA[ThreatAnalyzer<br/>every 30s]
        MA[MarketAnalyzer<br/>every 5min]
        PP[PolicyPlanner<br/>every 15min]
        WDB[WorldDataBridge]
        STR[Strategist - LLM]
        HUB[StateHub + WebSocket]
    end

    subgraph Blockchain["Sui Blockchain (Move)"]
        GE[Gate Extension<br/>Diplomacy & Tolls]
        TE[Turret Extension<br/>BCS Target Scoring]
        SE[Storage Extension<br/>Dynamic Pricing]
        WC[World Contracts<br/>Character · Gate · Turret · StorageUnit]
    end

    subgraph External["EVE Frontier"]
        API[World API<br/>Ships · Types · Solar Systems]
        GAME[Game Server<br/>Assemblies · Events]
    end

    Dashboard <-->|WebSocket + HTTP| Engine
    CMD -->|Natural Language| STR
    STR --> PP

    API --> WDB
    WDB --> TA
    WDB --> MA
    TA --> PP
    MA --> PP
    PP --> HUB
    HUB --> Dashboard

    Engine -->|authorize_extension<br/>configure_rules| Blockchain
    GE --> WC
    TE --> WC
    SE --> WC
    GAME --> API
```

**Three layers, one brain:**

1. **Contracts** (Sui Move) — On-chain logic using EVE Frontier's typed-witness extension pattern. Gate diplomacy, turret targeting AI, and storage pricing — all verifiable on-chain.

2. **Engine** (TypeScript) — The brain. Pulls live data from the World API (ships, items, solar systems), runs threat analysis and market scoring, synthesizes unified policies. No mock data — real game state.

3. **Dashboard** (React) — Single-viewport command center. Threat radar, assembly panels, activity log, and a natural-language command bar.

---

## Smart Contracts — Deployed to Utopia

Three Sui Move extension packages, live on the EVE Frontier Utopia testnet:

### Gate Extension — Diplomacy & Access Control
`overseer_gate_extension` · [View on Sui](https://suiscan.xyz/testnet/object/0xf8817f6ad54a0e3a0732ae263990a473dd525f2d56a25c5b4bfdd862699fb2ef)

- **Allied tribe permits** — configurable tribe ID + expiry duration
- **Corpse bounty gate** — collect payment, issue jump permit, track bounties in one PTB
- **Diplomacy gate** — tribe-aware access with on-chain authorization

### Storage Extension — Dynamic Pricing
`overseer_storage_extension` · [View on Sui](https://suiscan.xyz/testnet/object/0x5c1f894759e4e84e88c6fdc9b2bc1c9a59f689a075724710579bde628c88bc75)

- **Shared PricingBook** — ratio-based swap rules (e.g., 10 ore → 5 fuel)
- **Admin-configurable** — rules can be updated without redeployment
- **Scarcity-aware** — engine adjusts ratios based on inventory pressure

### Turret Extension — AI Target Priority
`overseer_turret_extension` · [View on Sui](https://suiscan.xyz/testnet/object/0xc6ac092e162e08af9b99ecb469ad94bdb58fd39d584949eb3dbe1c7b595e755d)

- **BCS-encoded candidate scoring** — parses target list from the game server
- **Multi-factor priority**: behavior change (+10K for attack start), aggression (+5K), low HP (+2K), ship class match (+1.5K)
- **Turret specialization** — autocannon vs corvettes, plasma vs frigates, howitzer vs cruisers
- **Tribe-aware** — never shoots friendlies

### On-Chain IDs

| Extension | Package ID |
|-----------|-----------|
| Gate | `0xf8817f6ad54a0e3a0732ae263990a473dd525f2d56a25c5b4bfdd862699fb2ef` |
| Storage | `0x5c1f894759e4e84e88c6fdc9b2bc1c9a59f689a075724710579bde628c88bc75` |
| Turret | `0xc6ac092e162e08af9b99ecb469ad94bdb58fd39d584949eb3dbe1c7b595e755d` |

---

## Engine — The Brain

The engine doesn't broadcast transactions blindly — it **analyzes and decides**, then scripts or the dApp apply changes on-chain.

**Live World API integration:**
- 11 real ship types (Chumaq, TADES, MAUL, Recurve, Reiver...)
- 20+ real market items (Feral Data, Hull Repairer, Ophidian Sensor Cloak...)
- 24,502 solar systems for spatial context

**Analysis loops:**
| Loop | Interval | What It Does |
|------|----------|-------------|
| Threat | 30s | Score contacts, update threat level, flag hostiles |
| Market | 5min | Evaluate inventory, detect scarcity, adjust pricing directives |
| Strategy | 15min | Synthesize all data into unified gate/turret/storage/planner policies |

**API surface:**
```
GET  /api/snapshot    → Full engine state (policies, threats, market, logs)
POST /api/command     → Natural-language command ("lock gate, aggressive turrets")
POST /api/intel       → Push threat contacts
POST /api/market      → Push market items
WS   /ws              → Live snapshot stream
```

**Optional LLM support:** Connect OpenAI or Anthropic for enhanced natural-language command processing. Falls back to a rule-based parser when no LLM is configured.

---

## Dashboard — Command Center

A single-viewport command center. No scrolling, no bloat.

- **Threat Radar** — SVG visualization of contacts with distance/bearing
- **Gate Panel** — Current mode, access policy, toll status
- **Turret Panel** — Posture, target count, engagement rules
- **Storage Panel** — Pricing strategy, inventory pressure, directives
- **Activity Log** — Timestamped decisions and state changes
- **Command Bar** — Type natural-language orders, get instant feedback

---

## Quick Start

```bash
# Clone
git clone https://github.com/shaibuafeez/overseer.git
cd overseer

# Install
pnpm install

# Start the engine (port 8787) — pulls live World API data
pnpm --filter @overseer/engine dev

# Start the dashboard (port 4173, proxies to engine)
pnpm --filter @overseer/dashboard dev
```

Open `http://localhost:4173` — you'll see the command center with live game data.

### Build Contracts

```bash
# Build all three extensions
pnpm --filter @overseer/contracts build

# Publish to Utopia
cd packages/contracts/move-contracts/overseer_gate_extension && sui client publish -e testnet_utopia
cd packages/contracts/move-contracts/overseer_storage_extension && sui client publish -e testnet_utopia
cd packages/contracts/move-contracts/overseer_turret_extension && sui client publish -e testnet_utopia
```

### Authorize Extensions on Assemblies

After anchoring assemblies in-game, fill `packages/contracts/.env` and run:

```bash
pnpm --filter @overseer/contracts authorise:all
```

This binds OVERSEER's AI to your gate, turret, and storage unit in one command.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contracts | Sui Move 2024, typed-witness extension pattern |
| World Integration | Vendored `world` package (EVE Frontier world-contracts) |
| Engine | TypeScript, Node.js, WebSocket |
| Dashboard | React 19, Vite, Tailwind CSS |
| Wallet | `@evefrontier/dapp-kit` + EVE Vault |
| LLM | OpenAI / Anthropic API (optional) |
| World API | EVE Frontier Stillness + Utopia endpoints |

## Monorepo Structure

```
overseer/
├── packages/
│   ├── contracts/          # Sui Move extensions + TS authorization scripts
│   │   ├── move-contracts/
│   │   │   ├── overseer_gate_extension/
│   │   │   ├── overseer_storage_extension/
│   │   │   └── overseer_turret_extension/
│   │   ├── ts-scripts/     # authorise-all, configure-gate, configure-storage
│   │   └── vendor/world/   # EVE Frontier world-contracts dependency
│   ├── engine/             # TypeScript analysis engine
│   │   └── src/
│   │       ├── analyzers/  # threat, market, policy planner
│   │       ├── commanders/ # gate, turret, storage commanders
│   │       ├── feeds/      # World API data bridge
│   │       └── server/     # HTTP + WebSocket server
│   └── dashboard/          # React command center
│       └── src/
│           ├── components/ # ThreatMap, GatePanel, TurretPanel, etc.
│           └── hooks/      # useOverseer, useGameState
├── package.json
└── README.md
```

---

## Hackathon Categories

OVERSEER targets three tracks in the EVE Frontier x Sui 2026 Hackathon:

**Utility** — Materially changes how players survive and compete. No more 3am gate checks.

**Technical Implementation** — Clean monorepo architecture. Three Move contracts using the typed-witness pattern. Live World API integration. BCS-encoded turret targeting. Natural-language command parsing.

**Live Frontier Integration** — All three extensions deployed and functioning on Utopia, interacting with real game data and ready for assembly binding.

---

## License

MIT
