 # OVERSEER — AI-Powered Civilization Autopilot for EVE Frontier

## Full Build Plan for the EVE Frontier × Sui Hackathon 2026 ($80K Prize Pool)

**Hackathon:** EVE Frontier × Sui 2026 — "A Toolkit for Civilization"
**Building phase:** March 11–31, 2026
**Community voting:** April 1–15, 2026
**Winners announced:** April 24, 2026
**Prize pool:** $80,000 USD — 3 Overall Winners + 5 Category Champions

---

## 1. WHAT OVERSEER IS

OVERSEER is an AI-powered command layer that connects to a player's Smart Assemblies (Turrets, Gates, Storage Units) and autonomously manages their civilization in EVE Frontier.

It reads live game state from the World API, makes strategic decisions using an LLM, and executes those decisions by updating Smart Assembly logic onchain — all while the player sleeps, works, or fights elsewhere.

**One-liner:** "Your AI commander for EVE Frontier. Deploy it. Sleep. Wake up richer and alive."

### What OVERSEER does:

1. **Smart Turret AI** — Dynamic threat assessment and targeting priority. Detects fleet compositions, prioritizes high-value targets, switches between defensive and offensive postures based on threat level.

2. **Smart Storage AI** — Autonomous marketplace management. Reads market signals, adjusts pricing based on supply/demand/scarcity, detects undercutting, maximizes profit margins.

3. **Smart Gate AI** — Dynamic access control. Ally approaches? Gate opens. Hostile fleet detected? Gate locks. Unknown player? Gate charges a toll. All based on real-time threat intelligence.

4. **Strategy Dashboard** — Real-time web interface showing AI decisions, threat map, resource flows, trade analytics, and activity log.

5. **Natural Language Commands** — Tell OVERSEER "go defensive" or "maximize fuel cell profits" and it translates to Smart Assembly configuration changes.

6. **Alert System** — Push notifications when threats are detected, prices spike, or strategic decisions are made while you're away.

---

## 2. ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────┐
│                      PLAYER INTERFACE                        │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │  Dashboard    │  │  Chat/NL     │  │  Alerts           │  │
│  │  (React)      │  │  Commands    │  │  (WebSocket)      │  │
│  └──────┬───────┘  └──────┬───────┘  └───────┬───────────┘  │
└─────────┼─────────────────┼──────────────────┼──────────────┘
          │                 │                  │
          ▼                 ▼                  ▼
┌─────────────────────────────────────────────────────────────┐
│                    OVERSEER AI ENGINE                         │
│                    (TypeScript/Node.js)                       │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │  Game State   │  │  Decision    │  │  Action            │  │
│  │  Reader       │  │  Engine      │  │  Executor          │  │
│  │  (World API)  │  │  (LLM +     │  │  (Tx Builder)      │  │
│  │              │  │   Rules)     │  │                    │  │
│  └──────┬───────┘  └──────┬───────┘  └───────┬───────────┘  │
│         │                 │                  │               │
│  ┌──────┴───────┐  ┌──────┴───────┐  ┌───────┴───────────┐  │
│  │  Threat       │  │  Market      │  │  Diplomacy         │  │
│  │  Analyzer     │  │  Analyzer    │  │  Engine            │  │
│  └──────────────┘  └──────────────┘  └───────────────────┘  │
└─────────────────────────────┬───────────────────────────────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐
│  Smart Turret │  │  Smart Gate  │  │  Smart Storage Unit  │
│  Contract     │  │  Contract    │  │  Contract            │
│  (Solidity/   │  │  (Solidity/  │  │  (Solidity/MUD)      │
│   MUD)        │  │   MUD)       │  │                      │
└──────────────┘  └──────────────┘  └──────────────────────┘
       │                   │                   │
       └───────────────────┼───────────────────┘
                           │
                    ┌──────┴──────┐
                    │  EVE Frontier│
                    │  World      │
                    │  (Onchain)  │
                    └─────────────┘
```

---

## 3. TECHNICAL STACK

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Smart Contracts | Solidity 0.8.24+ / MUD Framework | Smart Assembly mods (turret, gate, storage) |
| AI Engine | TypeScript / Node.js | Core decision-making, API polling, tx execution |
| LLM Integration | Claude API (or OpenAI) | Natural language commands, strategic reasoning |
| Frontend | React + Tailwind + Recharts | Strategy dashboard, threat visualization |
| Blockchain | Sui (via EVE Frontier's chain) | Onchain state, smart contract deployment |
| API | EVE Frontier World API (REST + WebSocket) | Real-time game state data |
| Notifications | WebSocket + optional Telegram/Discord bot | Real-time alerts |

---

## 4. SMART ASSEMBLY CONTRACTS

### 4.1 Smart Turret — AI Targeting System

The Smart Turret contract implements dynamic targeting based on threat scores computed by the AI engine. Instead of static "shoot nearest enemy" logic, OVERSEER assigns threat scores based on ship type, fleet composition, proximity, and historical aggression.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24;

import { System } from "@latticexyz/world/src/System.sol";
import { SmartTurretLib } from "@eveworld/world/src/modules/smart-turret/SmartTurretLib.sol";
import { FRONTIER_WORLD_DEPLOYMENT_NAMESPACE } from "@eveworld/common-constants/src/constants.sol";

/**
 * @title OverseerTurretSystem
 * @notice AI-powered turret targeting — threat scores updated by OVERSEER engine offchain,
 *         stored onchain, queried by turret during combat
 */
contract OverseerTurretSystem is System {

    // ============================================================
    //  STORAGE — Threat Intelligence
    // ============================================================

    /// @dev characterId => threat score (0-1000, higher = shoot first)
    mapping(uint256 => uint256) public threatScores;

    /// @dev characterId => last updated timestamp
    mapping(uint256 => uint256) public threatUpdatedAt;

    /// @dev Alliance / friend list — characterId => true if allied
    mapping(uint256 => bool) public allies;

    /// @dev Owner of this turret system (deployer)
    address public owner;

    /// @dev Global defense posture: 0 = passive, 1 = defensive, 2 = aggressive
    uint8 public posture;

    /// @dev Posture-specific base threat threshold
    ///      passive: only shoot if threat > 800
    ///      defensive: shoot if threat > 400
    ///      aggressive: shoot if threat > 100
    uint256[3] public postureThresholds;

    // ============================================================
    //  EVENTS
    // ============================================================

    event ThreatScoreUpdated(uint256 indexed characterId, uint256 score, uint256 timestamp);
    event PostureChanged(uint8 newPosture);
    event AllyStatusChanged(uint256 indexed characterId, bool isAlly);
    event TargetEngaged(uint256 indexed turretId, uint256 indexed targetId, uint256 threatScore);

    // ============================================================
    //  MODIFIERS
    // ============================================================

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    // ============================================================
    //  CONSTRUCTOR
    // ============================================================

    constructor() {
        owner = msg.sender;
        posture = 1; // default: defensive
        postureThresholds[0] = 800; // passive
        postureThresholds[1] = 400; // defensive
        postureThresholds[2] = 100; // aggressive
    }

    // ============================================================
    //  CORE — Called by EVE Frontier turret system
    // ============================================================

    /**
     * @notice Called by the turret when an entity enters proximity.
     *         Returns the priority value — lower number = higher priority.
     *         The turret fires on the lowest-number target first.
     * @param smartTurretId The turret's entity ID
     * @param characterId The approaching character's ID
     * @param hpRatio The character's current HP ratio (for prioritizing wounded targets)
     * @return priority The targeting priority (lower = shoot first).
     *         Return type(uint256).max to skip targeting entirely.
     */
    function inProximity(
        uint256 smartTurretId,
        uint256 characterId,
        uint256 hpRatio // 0-100
    ) public returns (uint256 priority) {

        // 1. Never shoot allies
        if (allies[characterId]) {
            return type(uint256).max; // max = "do not target"
        }

        // 2. Look up AI-computed threat score
        uint256 score = threatScores[characterId];

        // 3. Apply posture threshold — if threat is below threshold, don't engage
        uint256 threshold = postureThresholds[posture];
        if (score < threshold) {
            return type(uint256).max; // below threshold, ignore
        }

        // 4. Compute priority: higher threat score = lower priority number = shoot first
        //    Also factor in HP — wounded targets get a priority boost
        uint256 hpBonus = (100 - hpRatio) * 2; // up to 200 bonus for low HP
        priority = 1000 - score - hpBonus;

        emit TargetEngaged(smartTurretId, characterId, score);

        return priority;
    }

    /**
     * @notice Called when aggression is detected (someone attacks the turret or nearby).
     *         Auto-escalates threat for the aggressor.
     */
    function aggression(
        uint256 smartTurretId,
        uint256 aggressorCharacterId
    ) public returns (uint256 priority) {
        // Instant max threat for anyone attacking us
        threatScores[aggressorCharacterId] = 1000;
        threatUpdatedAt[aggressorCharacterId] = block.timestamp;

        emit ThreatScoreUpdated(aggressorCharacterId, 1000, block.timestamp);

        return 0; // highest priority — shoot immediately
    }

    // ============================================================
    //  AI ENGINE INTERFACE — Called by OVERSEER backend
    // ============================================================

    /**
     * @notice Batch update threat scores — called by OVERSEER AI engine
     * @param characterIds Array of character IDs
     * @param scores Array of threat scores (0-1000)
     */
    function updateThreatScores(
        uint256[] calldata characterIds,
        uint256[] calldata scores
    ) external onlyOwner {
        require(characterIds.length == scores.length, "Length mismatch");
        for (uint256 i = 0; i < characterIds.length; i++) {
            threatScores[characterIds[i]] = scores[i];
            threatUpdatedAt[characterIds[i]] = block.timestamp;
            emit ThreatScoreUpdated(characterIds[i], scores[i], block.timestamp);
        }
    }

    /**
     * @notice Change defense posture
     * @param newPosture 0 = passive, 1 = defensive, 2 = aggressive
     */
    function setPosture(uint8 newPosture) external onlyOwner {
        require(newPosture <= 2, "Invalid posture");
        posture = newPosture;
        emit PostureChanged(newPosture);
    }

    /**
     * @notice Manage ally list
     */
    function setAlly(uint256 characterId, bool isAlly) external onlyOwner {
        allies[characterId] = isAlly;
        emit AllyStatusChanged(characterId, isAlly);
    }

    /**
     * @notice Batch set allies
     */
    function setAllies(uint256[] calldata characterIds, bool isAlly) external onlyOwner {
        for (uint256 i = 0; i < characterIds.length; i++) {
            allies[characterIds[i]] = isAlly;
            emit AllyStatusChanged(characterIds[i], isAlly);
        }
    }

    /**
     * @notice Update posture thresholds
     */
    function setPostureThresholds(
        uint256 passive,
        uint256 defensive,
        uint256 aggressive
    ) external onlyOwner {
        postureThresholds[0] = passive;
        postureThresholds[1] = defensive;
        postureThresholds[2] = aggressive;
    }
}
```

### 4.2 Smart Gate — AI Access Control

```solidity
// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24;

import { System } from "@latticexyz/world/src/System.sol";

/**
 * @title OverseerGateSystem
 * @notice AI-controlled gate access. OVERSEER engine updates access policies
 *         based on real-time threat intelligence and diplomacy state.
 */
contract OverseerGateSystem is System {

    // ============================================================
    //  STORAGE
    // ============================================================

    address public owner;

    /// @dev Gate state: 0 = open (anyone), 1 = allies only, 2 = locked, 3 = toll
    uint8 public gateMode;

    /// @dev characterId => access granted (whitelist)
    mapping(uint256 => bool) public accessList;

    /// @dev characterId => blocked (blacklist, overrides whitelist)
    mapping(uint256 => bool) public blockList;

    /// @dev Toll amount in game items (ratio-based — e.g., deposit 1 fuel to pass)
    uint256 public tollAmount;

    /// @dev Threat level: 0 = green, 1 = yellow, 2 = red
    uint8 public threatLevel;

    // ============================================================
    //  EVENTS
    // ============================================================

    event GateModeChanged(uint8 newMode, uint8 threatLevel);
    event AccessGranted(uint256 indexed characterId);
    event AccessDenied(uint256 indexed characterId, string reason);
    event TollCollected(uint256 indexed characterId, uint256 amount);

    // ============================================================
    //  MODIFIERS
    // ============================================================

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
        gateMode = 0; // default: open
        tollAmount = 1;
    }

    // ============================================================
    //  CORE — Called by EVE Frontier gate system
    // ============================================================

    /**
     * @notice Determines if a character can jump through this gate
     * @param characterId The character requesting jump access
     * @param sourceGateId The gate they're jumping from
     * @param destinationGateId The gate they're jumping to
     * @return allowed Whether the jump is permitted
     */
    function canJump(
        uint256 characterId,
        uint256 sourceGateId,
        uint256 destinationGateId
    ) public returns (bool allowed) {

        // 1. Always block blacklisted characters
        if (blockList[characterId]) {
            emit AccessDenied(characterId, "Blacklisted");
            return false;
        }

        // 2. Check gate mode
        if (gateMode == 0) {
            // Open — anyone can pass
            emit AccessGranted(characterId);
            return true;
        }

        if (gateMode == 1) {
            // Allies only — check whitelist
            if (accessList[characterId]) {
                emit AccessGranted(characterId);
                return true;
            } else {
                emit AccessDenied(characterId, "Not on access list");
                return false;
            }
        }

        if (gateMode == 2) {
            // Locked — nobody passes
            emit AccessDenied(characterId, "Gate locked");
            return false;
        }

        if (gateMode == 3) {
            // Toll mode — character must have deposited toll items
            // (Toll collection handled by SSU attached to gate)
            if (accessList[characterId]) {
                // Toll paid or whitelisted
                emit AccessGranted(characterId);
                emit TollCollected(characterId, tollAmount);
                return true;
            } else {
                emit AccessDenied(characterId, "Toll not paid");
                return false;
            }
        }

        return false;
    }

    // ============================================================
    //  AI ENGINE INTERFACE
    // ============================================================

    /**
     * @notice Set gate mode — called by OVERSEER based on threat assessment
     */
    function setGateMode(uint8 newMode) external onlyOwner {
        require(newMode <= 3, "Invalid mode");
        gateMode = newMode;
        emit GateModeChanged(newMode, threatLevel);
    }

    /**
     * @notice Set threat level and auto-adjust gate mode
     */
    function setThreatLevel(uint8 level) external onlyOwner {
        require(level <= 2, "Invalid level");
        threatLevel = level;

        // Auto-adjust: red = lock, yellow = allies only, green = open
        if (level == 2) {
            gateMode = 2; // locked
        } else if (level == 1) {
            gateMode = 1; // allies only
        } else {
            gateMode = 0; // open
        }

        emit GateModeChanged(gateMode, level);
    }

    /**
     * @notice Batch update access list
     */
    function setAccessList(uint256[] calldata characterIds, bool granted) external onlyOwner {
        for (uint256 i = 0; i < characterIds.length; i++) {
            accessList[characterIds[i]] = granted;
        }
    }

    /**
     * @notice Batch update block list
     */
    function setBlockList(uint256[] calldata characterIds, bool blocked) external onlyOwner {
        for (uint256 i = 0; i < characterIds.length; i++) {
            blockList[characterIds[i]] = blocked;
        }
    }

    function setTollAmount(uint256 amount) external onlyOwner {
        tollAmount = amount;
    }
}
```

### 4.3 Smart Storage Unit — AI Marketplace

```solidity
// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24;

import { System } from "@latticexyz/world/src/System.sol";

/**
 * @title OverseerStorageSystem
 * @notice AI-managed vending/marketplace. OVERSEER adjusts exchange ratios
 *         based on market analysis, scarcity signals, and profit optimization.
 */
contract OverseerStorageSystem is System {

    // ============================================================
    //  STORAGE
    // ============================================================

    address public owner;

    /// @dev Item type ID => exchange ratio numerator (how many we give)
    mapping(uint256 => uint256) public sellRatioNumerator;

    /// @dev Item type ID => exchange ratio denominator (how many they pay)
    mapping(uint256 => uint256) public sellRatioDenominator;

    /// @dev Item type ID => enabled for trading
    mapping(uint256 => bool) public tradingEnabled;

    /// @dev Total trades executed (metric for dashboard)
    uint256 public totalTrades;

    /// @dev Total items sold
    uint256 public totalItemsSold;

    /// @dev Pricing strategy: 0 = fixed, 1 = dynamic (AI-adjusted), 2 = auction
    uint8 public pricingStrategy;

    // ============================================================
    //  EVENTS
    // ============================================================

    event PriceUpdated(uint256 indexed itemTypeId, uint256 numerator, uint256 denominator);
    event TradeExecuted(uint256 indexed characterId, uint256 indexed itemTypeId, uint256 amountIn, uint256 amountOut);
    event PricingStrategyChanged(uint8 strategy);

    // ============================================================
    //  MODIFIERS
    // ============================================================

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
        pricingStrategy = 1; // default: dynamic (AI-managed)
    }

    // ============================================================
    //  CORE — Vending logic
    // ============================================================

    /**
     * @notice Calculate how many items a player receives for a deposit
     * @param itemTypeId The type of item being traded
     * @param depositAmount How many items the player is depositing
     * @return receiveAmount How many items the player receives
     */
    function calculateExchange(
        uint256 itemTypeId,
        uint256 depositAmount
    ) public view returns (uint256 receiveAmount) {
        require(tradingEnabled[itemTypeId], "Trading disabled for this item");
        require(sellRatioDenominator[itemTypeId] > 0, "Ratio not set");

        receiveAmount = (depositAmount * sellRatioNumerator[itemTypeId]) / sellRatioDenominator[itemTypeId];
        return receiveAmount;
    }

    /**
     * @notice Record a completed trade (called after inventory transfer)
     */
    function recordTrade(
        uint256 characterId,
        uint256 itemTypeId,
        uint256 amountIn,
        uint256 amountOut
    ) external {
        totalTrades++;
        totalItemsSold += amountOut;
        emit TradeExecuted(characterId, itemTypeId, amountIn, amountOut);
    }

    // ============================================================
    //  AI ENGINE INTERFACE
    // ============================================================

    /**
     * @notice Update exchange ratio for an item — called by OVERSEER
     * @param itemTypeId The item type
     * @param numerator How many we give
     * @param denominator How many they pay
     */
    function updatePrice(
        uint256 itemTypeId,
        uint256 numerator,
        uint256 denominator
    ) external onlyOwner {
        require(denominator > 0, "Denominator cannot be 0");
        sellRatioNumerator[itemTypeId] = numerator;
        sellRatioDenominator[itemTypeId] = denominator;
        emit PriceUpdated(itemTypeId, numerator, denominator);
    }

    /**
     * @notice Batch update prices — called by OVERSEER during market analysis cycles
     */
    function batchUpdatePrices(
        uint256[] calldata itemTypeIds,
        uint256[] calldata numerators,
        uint256[] calldata denominators
    ) external onlyOwner {
        require(
            itemTypeIds.length == numerators.length &&
            numerators.length == denominators.length,
            "Length mismatch"
        );
        for (uint256 i = 0; i < itemTypeIds.length; i++) {
            require(denominators[i] > 0, "Denominator cannot be 0");
            sellRatioNumerator[itemTypeIds[i]] = numerators[i];
            sellRatioDenominator[itemTypeIds[i]] = denominators[i];
            tradingEnabled[itemTypeIds[i]] = true;
            emit PriceUpdated(itemTypeIds[i], numerators[i], denominators[i]);
        }
    }

    /**
     * @notice Toggle trading for an item
     */
    function setTradingEnabled(uint256 itemTypeId, bool enabled) external onlyOwner {
        tradingEnabled[itemTypeId] = enabled;
    }

    /**
     * @notice Set pricing strategy
     */
    function setPricingStrategy(uint8 strategy) external onlyOwner {
        require(strategy <= 2, "Invalid strategy");
        pricingStrategy = strategy;
        emit PricingStrategyChanged(strategy);
    }
}
```

---

## 5. AI ENGINE (TypeScript/Node.js Backend)

### 5.1 Project Structure

```
overseer/
├── packages/
│   ├── contracts/                  # Smart Assembly Solidity contracts
│   │   ├── src/
│   │   │   ├── OverseerTurretSystem.sol
│   │   │   ├── OverseerGateSystem.sol
│   │   │   └── OverseerStorageSystem.sol
│   │   ├── foundry.toml
│   │   └── package.json
│   │
│   ├── engine/                     # AI decision engine
│   │   ├── src/
│   │   │   ├── index.ts            # Main entry, starts all systems
│   │   │   ├── config.ts           # Configuration (API URLs, contract addresses, etc.)
│   │   │   │
│   │   │   ├── api/
│   │   │   │   ├── worldApi.ts     # EVE Frontier World API client
│   │   │   │   └── types.ts        # API response types
│   │   │   │
│   │   │   ├── analyzers/
│   │   │   │   ├── threatAnalyzer.ts    # Compute threat scores from game state
│   │   │   │   ├── marketAnalyzer.ts    # Analyze market conditions, set prices
│   │   │   │   └── diplomacyAnalyzer.ts # Manage ally/enemy lists, gate access
│   │   │   │
│   │   │   ├── commanders/
│   │   │   │   ├── turretCommander.ts   # Push threat scores to turret contract
│   │   │   │   ├── gateCommander.ts     # Push access policies to gate contract
│   │   │   │   └── storageCommander.ts  # Push prices to storage contract
│   │   │   │
│   │   │   ├── llm/
│   │   │   │   ├── strategist.ts        # LLM-powered strategic reasoning
│   │   │   │   └── nlCommander.ts       # Natural language command parser
│   │   │   │
│   │   │   ├── blockchain/
│   │   │   │   ├── wallet.ts            # Sui wallet management
│   │   │   │   └── txBuilder.ts         # Transaction building + submission
│   │   │   │
│   │   │   └── utils/
│   │   │       ├── logger.ts
│   │   │       └── scheduler.ts         # Polling intervals, cron-like tasks
│   │   │
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── dashboard/                  # React frontend
│       ├── src/
│       │   ├── App.tsx
│       │   ├── components/
│       │   │   ├── ThreatMap.tsx         # Visual map of nearby threats
│       │   │   ├── TurretPanel.tsx       # Turret status, posture controls
│       │   │   ├── GatePanel.tsx         # Gate mode, access list
│       │   │   ├── MarketPanel.tsx       # Prices, trade history, profit
│       │   │   ├── CommandInput.tsx      # Natural language command bar
│       │   │   ├── ActivityLog.tsx       # Real-time AI decision log
│       │   │   └── AlertBanner.tsx       # Threat warnings
│       │   ├── hooks/
│       │   │   ├── useGameState.ts       # WebSocket connection to engine
│       │   │   └── useOverseer.ts        # Send commands, read state
│       │   └── utils/
│       │       └── api.ts
│       ├── tailwind.config.js
│       └── package.json
│
├── turbo.json
├── package.json
└── README.md
```

### 5.2 World API Client

```typescript
// packages/engine/src/api/worldApi.ts

import { SmartAssembly, Character, KillMail, SolarSystem } from './types';

/**
 * EVE Frontier World API Client
 * Base URL: https://blockchain-gateway-stillness.live.tech.evefrontier.com
 * Swagger docs: https://docs.evefrontier.com/SwaggerWorldApi
 */
export class WorldApiClient {
    private baseUrl: string;

    constructor(baseUrl: string = 'https://blockchain-gateway-stillness.live.tech.evefrontier.com') {
        this.baseUrl = baseUrl;
    }

    // ── Characters ──────────────────────────────────────

    async getCharacter(characterId: string): Promise<Character> {
        const res = await fetch(`${this.baseUrl}/v2/characters/${characterId}`);
        return res.json();
    }

    async getCharactersBySmartAssembly(assemblyId: string): Promise<Character[]> {
        const res = await fetch(`${this.baseUrl}/v2/smartassemblies/${assemblyId}/characters`);
        return res.json();
    }

    // ── Smart Assemblies ────────────────────────────────

    async getSmartAssembly(assemblyId: string): Promise<SmartAssembly> {
        const res = await fetch(`${this.baseUrl}/v2/smartassemblies/${assemblyId}`);
        return res.json();
    }

    async listSmartAssemblies(): Promise<SmartAssembly[]> {
        const res = await fetch(`${this.baseUrl}/v2/smartassemblies`);
        return res.json();
    }

    async getSmartAssembliesByOwner(ownerId: string): Promise<SmartAssembly[]> {
        const res = await fetch(`${this.baseUrl}/v2/smartassemblies?ownerId=${ownerId}`);
        return res.json();
    }

    // ── Kill Mails ──────────────────────────────────────

    async getKillMails(limit: number = 50): Promise<KillMail[]> {
        const res = await fetch(`${this.baseUrl}/v2/killmails?limit=${limit}`);
        return res.json();
    }

    async getKillMailsByCharacter(characterId: string): Promise<KillMail[]> {
        const res = await fetch(`${this.baseUrl}/v2/killmails?characterId=${characterId}`);
        return res.json();
    }

    // ── Solar Systems / World Data ──────────────────────

    async getSolarSystem(systemId: string): Promise<SolarSystem> {
        const res = await fetch(`${this.baseUrl}/v2/solarsystems/${systemId}`);
        return res.json();
    }

    async getTypes(): Promise<any[]> {
        const res = await fetch(`${this.baseUrl}/v2/types`);
        return res.json();
    }

    // ── Proximity Check (poll-based) ────────────────────

    /**
     * Get all characters in proximity to a smart assembly
     * Used by threat analyzer to detect incoming threats
     */
    async getProximityData(assemblyId: string): Promise<{
        characters: Character[];
        distances: Map<string, number>;
    }> {
        const res = await fetch(`${this.baseUrl}/v2/smartassemblies/${assemblyId}/proximity`);
        return res.json();
    }
}
```

### 5.3 Threat Analyzer

```typescript
// packages/engine/src/analyzers/threatAnalyzer.ts

import { WorldApiClient } from '../api/worldApi';
import { Character, KillMail } from '../api/types';

export interface ThreatAssessment {
    characterId: string;
    score: number;        // 0-1000
    reasons: string[];    // human-readable reasons
    shipType: string;
    distance: number;
    killHistory: number;  // kills in last 24h
    isKnownHostile: boolean;
}

export class ThreatAnalyzer {
    private api: WorldApiClient;
    private knownHostiles: Set<string> = new Set();
    private killHistory: Map<string, number> = new Map();

    constructor(api: WorldApiClient) {
        this.api = api;
    }

    /**
     * Analyze all entities in proximity to our smart assemblies
     * Returns threat assessments sorted by score (highest first)
     */
    async analyzeThreats(assemblyIds: string[]): Promise<ThreatAssessment[]> {
        const assessments: ThreatAssessment[] = [];

        for (const assemblyId of assemblyIds) {
            const proximity = await this.api.getProximityData(assemblyId);

            for (const character of proximity.characters) {
                const assessment = await this.assessCharacter(
                    character,
                    proximity.distances.get(character.id) || Infinity
                );
                assessments.push(assessment);
            }
        }

        // Sort by threat score descending
        return assessments.sort((a, b) => b.score - a.score);
    }

    private async assessCharacter(
        character: Character,
        distance: number
    ): Promise<ThreatAssessment> {
        let score = 0;
        const reasons: string[] = [];

        // Factor 1: Known hostile (previously attacked us)
        if (this.knownHostiles.has(character.id)) {
            score += 400;
            reasons.push('Known hostile');
        }

        // Factor 2: Recent kill history (aggressive player)
        const kills = this.killHistory.get(character.id) || 0;
        if (kills > 10) {
            score += 300;
            reasons.push(`${kills} recent kills — highly aggressive`);
        } else if (kills > 3) {
            score += 150;
            reasons.push(`${kills} recent kills — moderately aggressive`);
        }

        // Factor 3: Proximity (closer = more threatening)
        if (distance < 1000) {
            score += 200;
            reasons.push('Very close proximity');
        } else if (distance < 5000) {
            score += 100;
            reasons.push('Close proximity');
        }

        // Factor 4: Ship type analysis
        // (In a real implementation, we'd look up ship combat stats)
        // For now, any armed vessel gets a base score
        score += 100;
        reasons.push('Armed vessel detected');

        // Cap at 1000
        score = Math.min(score, 1000);

        return {
            characterId: character.id,
            score,
            reasons,
            shipType: character.shipType || 'Unknown',
            distance,
            killHistory: kills,
            isKnownHostile: this.knownHostiles.has(character.id),
        };
    }

    /**
     * Update kill history cache from recent killmails
     */
    async refreshKillData(): Promise<void> {
        const killmails = await this.api.getKillMails(200);
        this.killHistory.clear();

        for (const km of killmails) {
            const current = this.killHistory.get(km.attackerId) || 0;
            this.killHistory.set(km.attackerId, current + 1);
        }
    }

    /**
     * Mark a character as known hostile
     */
    markHostile(characterId: string): void {
        this.knownHostiles.add(characterId);
    }
}
```

### 5.4 Market Analyzer

```typescript
// packages/engine/src/analyzers/marketAnalyzer.ts

import { WorldApiClient } from '../api/worldApi';

export interface PricingDecision {
    itemTypeId: string;
    numerator: number;     // how many we give
    denominator: number;   // how many they pay
    reason: string;
    confidence: number;    // 0-1
}

export class MarketAnalyzer {
    private api: WorldApiClient;
    private priceHistory: Map<string, number[]> = new Map();

    constructor(api: WorldApiClient) {
        this.api = api;
    }

    /**
     * Analyze market conditions and generate optimal pricing for our SSU
     */
    async analyzePricing(
        ourStorageId: string,
        itemTypeIds: string[]
    ): Promise<PricingDecision[]> {
        const decisions: PricingDecision[] = [];

        // Get all smart storage units to see competitor pricing
        const allAssemblies = await this.api.listSmartAssemblies();
        const storageUnits = allAssemblies.filter(a => a.type === 'SmartStorageUnit');

        for (const itemId of itemTypeIds) {
            const decision = this.computeOptimalPrice(itemId, storageUnits);
            decisions.push(decision);
        }

        return decisions;
    }

    private computeOptimalPrice(
        itemTypeId: string,
        competitors: any[]
    ): PricingDecision {
        // Gather competitor ratios for this item
        const competitorRatios: number[] = [];
        for (const comp of competitors) {
            if (comp.inventory?.[itemTypeId]) {
                const ratio = comp.inventory[itemTypeId].sellRatio;
                if (ratio) competitorRatios.push(ratio);
            }
        }

        // If no competitors, set a default profitable ratio
        if (competitorRatios.length === 0) {
            return {
                itemTypeId,
                numerator: 1,
                denominator: 2,
                reason: 'No competitors — setting premium price (2:1)',
                confidence: 0.7,
            };
        }

        // Undercut the cheapest competitor slightly
        const cheapest = Math.min(...competitorRatios);
        const ourRatio = cheapest * 1.05; // 5% better deal than cheapest

        return {
            itemTypeId,
            numerator: Math.round(ourRatio * 100),
            denominator: 100,
            reason: `Undercutting ${competitorRatios.length} competitors by 5%`,
            confidence: 0.85,
        };
    }
}
```

### 5.5 LLM Strategist (Natural Language Commands)

```typescript
// packages/engine/src/llm/strategist.ts

import Anthropic from '@anthropic-ai/sdk';

interface OverseerState {
    turretPosture: string;
    gateMode: string;
    threatLevel: string;
    nearbyThreats: number;
    activeAllies: number;
    tradingItems: number;
    recentEvents: string[];
}

interface StrategicDecision {
    turretPosture?: 'passive' | 'defensive' | 'aggressive';
    gateMode?: 'open' | 'allies_only' | 'locked' | 'toll';
    priceAdjustments?: { itemId: string; direction: 'up' | 'down'; percent: number }[];
    allyChanges?: { characterId: string; action: 'add' | 'remove' }[];
    reasoning: string;
}

export class Strategist {
    private client: Anthropic;

    constructor(apiKey: string) {
        this.client = new Anthropic({ apiKey });
    }

    /**
     * Process a natural language command from the player
     * Returns structured decisions for the commanders to execute
     */
    async processCommand(
        command: string,
        currentState: OverseerState
    ): Promise<StrategicDecision> {
        const response = await this.client.messages.create({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1024,
            system: `You are OVERSEER, an AI commander managing a player's civilization in EVE Frontier.
You control Smart Turrets (defense), Smart Gates (access), and Smart Storage Units (trade).

Current state:
- Turret posture: ${currentState.turretPosture}
- Gate mode: ${currentState.gateMode}
- Threat level: ${currentState.threatLevel}
- Nearby threats: ${currentState.nearbyThreats}
- Active allies: ${currentState.activeAllies}
- Items being traded: ${currentState.tradingItems}
- Recent events: ${currentState.recentEvents.join(', ')}

Respond with a JSON object containing your decisions. Only include fields you want to change.
Valid turretPosture: passive, defensive, aggressive
Valid gateMode: open, allies_only, locked, toll
Always include a "reasoning" field explaining your decision.`,
            messages: [
                {
                    role: 'user',
                    content: command,
                },
            ],
        });

        const text = response.content[0].type === 'text' ? response.content[0].text : '';

        // Parse JSON from response
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            return { reasoning: text };
        }

        return JSON.parse(jsonMatch[0]) as StrategicDecision;
    }

    /**
     * Autonomous strategic assessment — called on each analysis cycle
     * The AI reviews current state and recommends adjustments without player input
     */
    async autonomousAssessment(
        currentState: OverseerState,
        threats: any[],
        marketConditions: any[]
    ): Promise<StrategicDecision> {
        const response = await this.client.messages.create({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1024,
            system: `You are OVERSEER, an autonomous AI commander for EVE Frontier.
Analyze the current situation and recommend strategic adjustments.
Be decisive. Protect the civilization. Maximize profit. Minimize risk.
Respond ONLY with a JSON object.`,
            messages: [
                {
                    role: 'user',
                    content: JSON.stringify({
                        currentState,
                        threats: threats.slice(0, 10),
                        marketConditions: marketConditions.slice(0, 10),
                        instruction: 'Assess the situation and recommend changes. If everything is optimal, return empty changes with reasoning explaining why.',
                    }),
                },
            ],
        });

        const text = response.content[0].type === 'text' ? response.content[0].text : '';
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            return { reasoning: 'No changes recommended.' };
        }

        return JSON.parse(jsonMatch[0]) as StrategicDecision;
    }
}
```

### 5.6 Main Engine Loop

```typescript
// packages/engine/src/index.ts

import { WorldApiClient } from './api/worldApi';
import { ThreatAnalyzer } from './analyzers/threatAnalyzer';
import { MarketAnalyzer } from './analyzers/marketAnalyzer';
import { Strategist } from './llm/strategist';
import { TurretCommander } from './commanders/turretCommander';
import { GateCommander } from './commanders/gateCommander';
import { StorageCommander } from './commanders/storageCommander';
import { config } from './config';

class OverseerEngine {
    private api: WorldApiClient;
    private threatAnalyzer: ThreatAnalyzer;
    private marketAnalyzer: MarketAnalyzer;
    private strategist: Strategist;
    private turretCmd: TurretCommander;
    private gateCmd: GateCommander;
    private storageCmd: StorageCommander;

    private isRunning = false;
    private cycleCount = 0;

    constructor() {
        this.api = new WorldApiClient(config.worldApiUrl);
        this.threatAnalyzer = new ThreatAnalyzer(this.api);
        this.marketAnalyzer = new MarketAnalyzer(this.api);
        this.strategist = new Strategist(config.anthropicApiKey);

        // Commanders handle pushing decisions to smart contracts
        this.turretCmd = new TurretCommander(config.turretContractAddress, config.wallet);
        this.gateCmd = new GateCommander(config.gateContractAddress, config.wallet);
        this.storageCmd = new StorageCommander(config.storageContractAddress, config.wallet);
    }

    /**
     * Start the OVERSEER main loop
     * Runs on configurable intervals:
     *   - Threat analysis: every 30 seconds
     *   - Market analysis: every 5 minutes
     *   - Strategic assessment: every 15 minutes
     */
    async start(): Promise<void> {
        console.log('🛡️ OVERSEER ENGINE STARTING...');
        this.isRunning = true;

        // Initial data load
        await this.threatAnalyzer.refreshKillData();

        // Start analysis loops
        this.threatLoop();
        this.marketLoop();
        this.strategyLoop();

        console.log('🟢 OVERSEER IS ONLINE — All systems active');
    }

    private async threatLoop(): Promise<void> {
        while (this.isRunning) {
            try {
                // 1. Analyze threats around all our assemblies
                const threats = await this.threatAnalyzer.analyzeThreats(config.assemblyIds);

                // 2. Push threat scores to turret contract
                await this.turretCmd.updateThreatScores(threats);

                // 3. Update gate threat level based on aggregate threat
                const maxThreat = threats.length > 0 ? threats[0].score : 0;
                let threatLevel: 0 | 1 | 2 = 0;
                if (maxThreat > 700) threatLevel = 2;       // red
                else if (maxThreat > 400) threatLevel = 1;   // yellow

                await this.gateCmd.setThreatLevel(threatLevel);

                // 4. Broadcast to dashboard via WebSocket
                this.broadcastState({
                    type: 'threat_update',
                    threats: threats.slice(0, 20),
                    threatLevel,
                    timestamp: Date.now(),
                });

                this.cycleCount++;
            } catch (err) {
                console.error('Threat loop error:', err);
            }

            await this.sleep(30_000); // 30 second intervals
        }
    }

    private async marketLoop(): Promise<void> {
        while (this.isRunning) {
            try {
                const pricing = await this.marketAnalyzer.analyzePricing(
                    config.storageAssemblyId,
                    config.tradedItemTypes
                );

                await this.storageCmd.updatePrices(pricing);

                this.broadcastState({
                    type: 'market_update',
                    pricing,
                    timestamp: Date.now(),
                });
            } catch (err) {
                console.error('Market loop error:', err);
            }

            await this.sleep(300_000); // 5 minute intervals
        }
    }

    private async strategyLoop(): Promise<void> {
        while (this.isRunning) {
            try {
                const threats = await this.threatAnalyzer.analyzeThreats(config.assemblyIds);
                const marketConditions = await this.marketAnalyzer.analyzePricing(
                    config.storageAssemblyId,
                    config.tradedItemTypes
                );

                const currentState = await this.getCurrentState();
                const decision = await this.strategist.autonomousAssessment(
                    currentState,
                    threats,
                    marketConditions
                );

                // Execute any strategic changes
                if (decision.turretPosture) {
                    await this.turretCmd.setPosture(decision.turretPosture);
                }
                if (decision.gateMode) {
                    await this.gateCmd.setGateMode(decision.gateMode);
                }

                this.broadcastState({
                    type: 'strategy_update',
                    decision,
                    timestamp: Date.now(),
                });

                console.log(`🧠 Strategic assessment: ${decision.reasoning}`);
            } catch (err) {
                console.error('Strategy loop error:', err);
            }

            await this.sleep(900_000); // 15 minute intervals
        }
    }

    /**
     * Process a natural language command from the player
     */
    async processCommand(command: string): Promise<string> {
        const state = await this.getCurrentState();
        const decision = await this.strategist.processCommand(command, state);

        // Execute decisions
        if (decision.turretPosture) {
            await this.turretCmd.setPosture(decision.turretPosture);
        }
        if (decision.gateMode) {
            await this.gateCmd.setGateMode(decision.gateMode);
        }
        if (decision.priceAdjustments) {
            // Handle price adjustments...
        }

        return decision.reasoning;
    }

    private async getCurrentState(): Promise<any> {
        return {
            turretPosture: await this.turretCmd.getPosture(),
            gateMode: await this.gateCmd.getGateMode(),
            threatLevel: await this.gateCmd.getThreatLevel(),
            nearbyThreats: 0, // populated from last threat scan
            activeAllies: 0,  // populated from ally list
            tradingItems: config.tradedItemTypes.length,
            recentEvents: [], // populated from event log
        };
    }

    private broadcastState(data: any): void {
        // WebSocket broadcast to connected dashboard clients
        // Implementation depends on WS server setup
    }

    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async stop(): Promise<void> {
        console.log('🔴 OVERSEER ENGINE SHUTTING DOWN...');
        this.isRunning = false;
    }
}

// ── Bootstrap ──────────────────────────────────────────────
const engine = new OverseerEngine();
engine.start().catch(console.error);

// Handle graceful shutdown
process.on('SIGINT', () => engine.stop());
process.on('SIGTERM', () => engine.stop());
```

---

## 6. DASHBOARD (React Frontend)

### 6.1 Main App Layout

```tsx
// packages/dashboard/src/App.tsx

import React, { useState } from 'react';
import { ThreatMap } from './components/ThreatMap';
import { TurretPanel } from './components/TurretPanel';
import { GatePanel } from './components/GatePanel';
import { MarketPanel } from './components/MarketPanel';
import { CommandInput } from './components/CommandInput';
import { ActivityLog } from './components/ActivityLog';
import { AlertBanner } from './components/AlertBanner';
import { useOverseer } from './hooks/useOverseer';

export default function App() {
    const { state, threats, marketData, logs, alerts, sendCommand } = useOverseer();

    return (
        <div className="min-h-screen bg-gray-950 text-white">
            {/* Alert Banner — shows when threat level is elevated */}
            <AlertBanner alerts={alerts} />

            {/* Header */}
            <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
                    <h1 className="text-xl font-bold tracking-wide">OVERSEER</h1>
                    <span className="text-gray-500 text-sm">AI Civilization Autopilot</span>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-400">
                    <span>Cycle #{state.cycleCount}</span>
                    <span>Threat Level: <span className={
                        state.threatLevel === 'red' ? 'text-red-500 font-bold' :
                        state.threatLevel === 'yellow' ? 'text-yellow-500 font-bold' :
                        'text-green-500'
                    }>{state.threatLevel.toUpperCase()}</span></span>
                </div>
            </header>

            {/* Command Input — natural language */}
            <div className="px-6 py-3 border-b border-gray-800">
                <CommandInput onSubmit={sendCommand} />
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-12 gap-4 p-6 h-[calc(100vh-140px)]">

                {/* Left Column — Threat Map */}
                <div className="col-span-5 bg-gray-900 rounded-lg p-4 overflow-hidden">
                    <ThreatMap threats={threats} assemblies={state.assemblies} />
                </div>

                {/* Center Column — Assembly Controls */}
                <div className="col-span-4 space-y-4 overflow-y-auto">
                    <TurretPanel
                        posture={state.turretPosture}
                        threats={threats}
                        onPostureChange={(p) => sendCommand(`set turret posture to ${p}`)}
                    />
                    <GatePanel
                        mode={state.gateMode}
                        accessList={state.accessList}
                        onModeChange={(m) => sendCommand(`set gate mode to ${m}`)}
                    />
                    <MarketPanel
                        prices={marketData}
                        totalTrades={state.totalTrades}
                    />
                </div>

                {/* Right Column — Activity Log */}
                <div className="col-span-3 bg-gray-900 rounded-lg p-4 overflow-y-auto">
                    <ActivityLog entries={logs} />
                </div>

            </div>
        </div>
    );
}
```

### 6.2 Threat Map Component

```tsx
// packages/dashboard/src/components/ThreatMap.tsx

import React from 'react';

interface ThreatMapProps {
    threats: Array<{
        characterId: string;
        score: number;
        distance: number;
        shipType: string;
        x: number;
        y: number;
    }>;
    assemblies: Array<{
        id: string;
        type: string;
        x: number;
        y: number;
    }>;
}

export function ThreatMap({ threats, assemblies }: ThreatMapProps) {
    return (
        <div className="h-full flex flex-col">
            <h2 className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wider">
                Threat Map
            </h2>

            {/* SVG-based radar/map visualization */}
            <div className="flex-1 relative bg-gray-950 rounded-lg overflow-hidden">
                <svg viewBox="0 0 500 500" className="w-full h-full">
                    {/* Grid lines */}
                    <circle cx="250" cy="250" r="50" fill="none" stroke="#1f2937" strokeWidth="0.5" />
                    <circle cx="250" cy="250" r="100" fill="none" stroke="#1f2937" strokeWidth="0.5" />
                    <circle cx="250" cy="250" r="150" fill="none" stroke="#1f2937" strokeWidth="0.5" />
                    <circle cx="250" cy="250" r="200" fill="none" stroke="#1f2937" strokeWidth="0.5" />

                    {/* Our assemblies (center) */}
                    {assemblies.map((a, i) => (
                        <g key={a.id}>
                            <circle
                                cx={250 + (i - 1) * 30}
                                cy={250}
                                r={8}
                                fill={a.type === 'turret' ? '#3b82f6' : a.type === 'gate' ? '#8b5cf6' : '#10b981'}
                            />
                            <text
                                x={250 + (i - 1) * 30}
                                y={270}
                                textAnchor="middle"
                                className="fill-gray-500"
                                fontSize="8"
                            >
                                {a.type}
                            </text>
                        </g>
                    ))}

                    {/* Threats — positioned by distance, colored by threat score */}
                    {threats.map((t) => {
                        const angle = Math.random() * Math.PI * 2; // randomize angle
                        const dist = Math.min(t.distance / 50, 200);
                        const x = 250 + Math.cos(angle) * dist;
                        const y = 250 + Math.sin(angle) * dist;
                        const color = t.score > 700 ? '#ef4444' : t.score > 400 ? '#f59e0b' : '#6b7280';
                        const size = Math.max(4, t.score / 200);

                        return (
                            <g key={t.characterId}>
                                <circle cx={x} cy={y} r={size} fill={color} opacity={0.8} />
                                <text x={x} y={y - size - 4} textAnchor="middle" fontSize="7" className="fill-gray-400">
                                    {t.score}
                                </text>
                            </g>
                        );
                    })}
                </svg>
            </div>

            {/* Legend */}
            <div className="flex gap-4 mt-2 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-red-500" /> High Threat
                </span>
                <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-yellow-500" /> Medium
                </span>
                <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-gray-500" /> Low
                </span>
            </div>
        </div>
    );
}
```

### 6.3 Command Input Component

```tsx
// packages/dashboard/src/components/CommandInput.tsx

import React, { useState, useRef } from 'react';

interface CommandInputProps {
    onSubmit: (command: string) => Promise<string>;
}

export function CommandInput({ onSubmit }: CommandInputProps) {
    const [input, setInput] = useState('');
    const [response, setResponse] = useState('');
    const [loading, setLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || loading) return;

        setLoading(true);
        try {
            const result = await onSubmit(input);
            setResponse(result);
            setInput('');
        } catch (err) {
            setResponse('Error processing command.');
        }
        setLoading(false);
    };

    return (
        <div>
            <form onSubmit={handleSubmit} className="flex gap-3">
                <div className="flex-1 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                        OVERSEER &gt;
                    </span>
                    <input
                        ref={inputRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder='Try "go aggressive" or "lock down all gates"'
                        className="w-full bg-gray-800 border border-gray-700 rounded px-4 py-2 pl-24 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                        disabled={loading}
                    />
                </div>
                <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm font-medium disabled:opacity-50"
                >
                    {loading ? 'Thinking...' : 'Execute'}
                </button>
            </form>
            {response && (
                <div className="mt-2 text-sm text-gray-400 bg-gray-800/50 rounded px-3 py-2">
                    🧠 {response}
                </div>
            )}
        </div>
    );
}
```

---

## 7. DEPLOYMENT & SUBMISSION

### 7.1 Smart Contract Deployment

```bash
# From packages/contracts/

# 1. Install dependencies
pnpm install

# 2. Compile contracts
forge build

# 3. Deploy to EVE Frontier's chain (Pyrope/Stillness)
# Using the deployment scripts from builder-examples
pnpm deploy:turret
pnpm deploy:gate
pnpm deploy:storage

# 4. Note down the contract addresses for the engine config
```

### 7.2 Engine Deployment

```bash
# From packages/engine/

# 1. Install dependencies
pnpm install

# 2. Copy env template
cp .env.example .env

# 3. Fill in:
#    WORLD_API_URL=https://blockchain-gateway-stillness.live.tech.evefrontier.com
#    ANTHROPIC_API_KEY=sk-ant-...
#    TURRET_CONTRACT_ADDRESS=0x...
#    GATE_CONTRACT_ADDRESS=0x...
#    STORAGE_CONTRACT_ADDRESS=0x...
#    ASSEMBLY_IDS=id1,id2,id3
#    WALLET_PRIVATE_KEY=...

# 4. Start
pnpm start
```

### 7.3 Dashboard Deployment

```bash
# From packages/dashboard/

# 1. Install
pnpm install

# 2. Build
pnpm build

# 3. Deploy to Vercel/Netlify
vercel deploy --prod
```

---

## 8. DEMO VIDEO SCRIPT (60 seconds)

```
[0-5s] Title card: "OVERSEER — AI Civilization Autopilot for EVE Frontier"

[5-15s] Show the dashboard. "This is OVERSEER. It's an AI that manages your
entire EVE Frontier civilization — turrets, gates, storage — while you sleep."

[15-25s] Zoom into Threat Map. "It reads live game state. These red dots are
threats approaching our base. OVERSEER has already assessed their threat level
and updated our turret targeting priority."

[25-35s] Show turret panel changing posture. "When threat spikes, OVERSEER
automatically goes aggressive. Turrets prioritize the biggest threats. Gates
lock down. All without you touching anything."

[35-45s] Show command input. Type "maximize profits on fuel cells". Show AI
response. "Or give it natural language commands. Tell it what you want and it
translates to onchain actions."

[45-55s] Show market panel with price adjustments. "It also runs your marketplace
— analyzing competitor pricing, adjusting in real-time, undercutting automatically."

[55-60s] End card: "OVERSEER. Your AI commander. Deploy it. Sleep. Wake up
richer and alive." + GitHub link
```

---

## 9. README.md

```markdown
# 🛡️ OVERSEER

**AI-Powered Civilization Autopilot for EVE Frontier**

OVERSEER is an AI command layer that connects to your Smart Assemblies and
autonomously manages your civilization in EVE Frontier.

Deploy it. Sleep. Wake up richer and alive.

## What It Does

- **🎯 Smart Turret AI** — Dynamic threat assessment. Prioritizes targets by
  kill history, proximity, fleet composition, and aggression level.
- **🚪 Smart Gate AI** — Dynamic access control. Auto-locks on threat detection,
  opens for allies, charges tolls to strangers.
- **📦 Smart Storage AI** — Autonomous marketplace. Analyzes competitor pricing,
  adjusts ratios for maximum profit, detects scarcity.
- **🧠 Natural Language Commands** — Tell OVERSEER "go defensive" or "maximize
  fuel profits" and it translates to onchain actions.
- **📊 Strategy Dashboard** — Real-time threat map, AI decision log, and
  assembly controls.

## Quick Start

\`\`\`bash
# Clone
git clone https://github.com/[you]/overseer.git
cd overseer

# Install
pnpm install

# Deploy contracts
cd packages/contracts && pnpm deploy

# Configure
cp packages/engine/.env.example packages/engine/.env
# Fill in your contract addresses, API keys, and wallet

# Start OVERSEER
cd packages/engine && pnpm start

# Launch dashboard
cd packages/dashboard && pnpm dev
\`\`\`

## Architecture

OVERSEER runs three analysis loops:
- **Threat Loop** (30s) — Scans proximity, computes threat scores, updates turrets
- **Market Loop** (5min) — Analyzes prices, adjusts storage ratios
- **Strategy Loop** (15min) — LLM-powered assessment, adjusts posture and gate policy

## Built With

- Solidity + MUD Framework (Smart Assembly contracts)
- TypeScript + Node.js (AI Engine)
- Claude API (Strategic reasoning + NL commands)
- React + Tailwind (Dashboard)
- EVE Frontier World API (Game state)

## Hackathon

Built for EVE Frontier × Sui Hackathon 2026 — "A Toolkit for Civilization"

---

*Your empire doesn't sleep. Neither should your defense.*
```

---

## 10. CLAUDE CODE AGENT PROMPT

Use this exact prompt to give Claude Code to build OVERSEER:

---

You are building OVERSEER — an AI-Powered Civilization Autopilot for the EVE Frontier blockchain game. This is a hackathon entry for the EVE Frontier × Sui 2026 Hackathon ($80K prize pool, "A Toolkit for Civilization" theme). Deadline: March 31, 2026.

## What OVERSEER Does

OVERSEER connects to a player's Smart Assemblies (Turrets, Gates, Storage Units) in EVE Frontier and manages them autonomously using AI. It reads game state from the World API, makes decisions, and pushes configuration to onchain smart contracts.

## Project Structure

This is a monorepo with three packages:

1. `packages/contracts/` — Solidity smart contracts for Smart Assemblies (MUD framework)
   - OverseerTurretSystem.sol — AI-driven turret targeting with threat scores, posture system, ally lists
   - OverseerGateSystem.sol — Dynamic gate access with modes (open, allies, locked, toll) and threat-reactive lockdown
   - OverseerStorageSystem.sol — AI marketplace with dynamic pricing ratios and batch price updates
   - Use pragma >=0.8.24, MUD System base class, owner-restricted AI interface functions

2. `packages/engine/` — TypeScript/Node.js AI decision engine
   - World API client (REST, base: https://blockchain-gateway-stillness.live.tech.evefrontier.com)
   - ThreatAnalyzer — computes threat scores from proximity, kill history, aggression, distance
   - MarketAnalyzer — computes optimal pricing from competitor analysis
   - Strategist — Claude API integration for NL commands and autonomous strategic assessments
   - Commanders — push decisions to smart contracts as transactions
   - Three loops: threat (30s), market (5min), strategy (15min)
   - WebSocket server for dashboard connection

3. `packages/dashboard/` — React + Tailwind frontend
   - Threat Map (SVG radar visualization)
   - Turret/Gate/Market control panels
   - Natural language command input
   - Activity log (real-time AI decision stream)
   - Dark theme, minimal, functional

## Key Technical Details

- Smart Assemblies use Solidity on MUD framework (Entity-Component-System pattern)
- Smart Turret hook: `inProximity(smartTurretId, characterId, hpRatio)` returns priority (lower = shoot first, type(uint256).max = skip)
- Smart Turret hook: `aggression(smartTurretId, aggressorCharacterId)` returns priority
- Smart Gate hook: `canJump(characterId, sourceGateId, destinationGateId)` returns bool
- Smart Storage: vending ratio system (numerator/denominator for item exchange)
- EVE Frontier builder examples repo: github.com/projectawakening/builder-examples
- MUD docs: mud.dev
- Foundry for Solidity compilation and deployment

## Build Order

1. Smart contracts first — get them compiling and deployable
2. World API client — fetch game state
3. Analyzers — threat scoring and market analysis
4. Commanders — push decisions onchain
5. Main engine loop — wire everything together
6. Dashboard — React frontend last
7. Demo video script is in the plan

## Quality Standards

- Full TypeScript strict mode
- Comprehensive error handling in all loops (never crash)
- Clean README with quickstart
- Environment variable configuration (.env)
- Graceful shutdown handling
- Console logging for all AI decisions

Build this project completely. Start with contracts, then engine, then dashboard. Make it production-quality.

---

## 11. SUBMISSION CHECKLIST

- [ ] GitHub repo public with clean README
- [ ] Smart contracts deployed to EVE Frontier chain
- [ ] Engine running and connected to live universe
- [ ] Dashboard deployed and accessible via URL
- [ ] Demo video recorded (60 seconds)
- [ ] Submitted via deepsurge.xyz/evefrontier2026
- [ ] Shared on Twitter tagging @EVE_Frontier, @SuiNetwork, @CCPGames
- [ ] Posted in EVE Frontier Discord #builders channel

---

## 12. WHY OVERSEER WINS

1. **Every player wants it.** It solves the #1 pain point — managing your base when you're offline.
2. **"Holy shit" factor.** An AI playing EVE Frontier autonomously. Community voting loves spectacle.
3. **Perfect theme alignment.** "Toolkit for Civilization" — OVERSEER IS the toolkit. Defense, economy, access control, all in one.
4. **Technically unique.** Nobody else in this hackathon builds AI agent SDKs for a living. The intersection of AI + blockchain + gaming is your territory.
5. **Deployable in live universe.** Players can actually use it during the voting period April 1-15. Real usage = real votes.
6. **Story machine.** "My AI wiped out a raiding party while I slept." That's the Reddit post that wins community voting.