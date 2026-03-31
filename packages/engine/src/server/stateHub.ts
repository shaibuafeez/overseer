import type {
  ActivityEntry,
  AlertEntry,
  AssemblySummary,
  GateMode,
  GatePolicy,
  OverseerSnapshot,
  PlannerPolicy,
  Posture,
  PricingDecision,
  PricingStrategy,
  SourceStatus,
  StoragePolicy,
  ThreatAssessment,
  ThreatLevel,
  TurretPolicy
} from "../api/types.js";

type Listener = (snapshot: OverseerSnapshot) => void;

export class StateHub {
  private readonly listeners = new Set<Listener>();
  private snapshot: OverseerSnapshot;

  constructor(assemblies: AssemblySummary[]) {
    this.snapshot = {
      state: {
        cycleCount: 0,
        engineStatus: "starting",
        threatLevel: "green",
        turretPosture: "defensive",
        gateMode: "open",
        pricingStrategy: "dynamic",
        totalTrades: 0,
        totalItemsSold: 0,
        lastUpdated: new Date().toISOString(),
        assemblies,
        sources: {
          worldApi: "offline",
          chain: "offline",
          intel: "empty"
        }
      },
      planner: {
        status: "stabilizing",
        headline: "OVERSEER boot sequence",
        reasoning: "Waiting for threat intel, market feed, and assembly context.",
        nextActions: [
          "Load threat intel into the engine",
          "Load market feed for storage policy",
          "Bind a live assembly in the dashboard"
        ]
      },
      gate: {
        mode: "open",
        tollAmount: 1,
        allowlist: [],
        blocklist: [],
        watchlist: [],
        rationale: "Gate policy has not been derived yet."
      },
      turret: {
        posture: "defensive",
        engageThreshold: 420,
        focus: "hostiles_only",
        priorityTargets: [],
        rationale: "Turret doctrine has not been derived yet."
      },
      storage: {
        strategy: "dynamic",
        reservePressure: "balanced",
        tollAmount: 1,
        directives: [],
        rationale: "Storage policy has not been derived yet."
      },
      threats: [],
      market: [],
      logs: [],
      alerts: []
    };
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  getSnapshot(): OverseerSnapshot {
    return structuredClone(this.snapshot);
  }

  setEngineStatus(status: "starting" | "online" | "degraded"): void {
    this.snapshot.state.engineStatus = status;
    this.touch();
  }

  setSources(sources: Partial<SourceStatus>): void {
    this.snapshot.state.sources = { ...this.snapshot.state.sources, ...sources };
    this.touch();
  }

  updateThreats(threats: ThreatAssessment[], threatLevel: ThreatLevel): void {
    this.snapshot.threats = threats;
    this.snapshot.state.threatLevel = threatLevel;
    this.snapshot.state.cycleCount += 1;
    this.touch();
  }

  updateMarket(market: PricingDecision[]): void {
    this.snapshot.market = market;
    this.touch();
  }

  setPosture(posture: Posture): void {
    this.snapshot.state.turretPosture = posture;
    this.touch();
  }

  setGateMode(gateMode: GateMode): void {
    this.snapshot.state.gateMode = gateMode;
    this.touch();
  }

  setPricingStrategy(strategy: PricingStrategy): void {
    this.snapshot.state.pricingStrategy = strategy;
    this.touch();
  }

  setPlanner(policy: PlannerPolicy): void {
    this.snapshot.planner = policy;
    this.touch();
  }

  setGatePolicy(policy: GatePolicy): void {
    this.snapshot.gate = policy;
    this.snapshot.state.gateMode = policy.mode;
    this.touch();
  }

  setTurretPolicy(policy: TurretPolicy): void {
    this.snapshot.turret = policy;
    this.snapshot.state.turretPosture = policy.posture;
    this.touch();
  }

  setStoragePolicy(policy: StoragePolicy): void {
    this.snapshot.storage = policy;
    this.snapshot.state.pricingStrategy = policy.strategy;
    this.touch();
  }

  setPolicies(policies: {
    planner: PlannerPolicy;
    gate: GatePolicy;
    turret: TurretPolicy;
    storage: StoragePolicy;
  }): void {
    this.snapshot.planner = policies.planner;
    this.snapshot.gate = policies.gate;
    this.snapshot.turret = policies.turret;
    this.snapshot.storage = policies.storage;
    this.snapshot.state.gateMode = policies.gate.mode;
    this.snapshot.state.turretPosture = policies.turret.posture;
    this.snapshot.state.pricingStrategy = policies.storage.strategy;
    this.touch();
  }

  incrementTradeMetrics(trades: number, itemsSold: number): void {
    this.snapshot.state.totalTrades += trades;
    this.snapshot.state.totalItemsSold += itemsSold;
    this.touch();
  }

  log(level: ActivityEntry["level"], message: string): void {
    this.snapshot.logs.unshift({
      id: crypto.randomUUID(),
      level,
      message,
      timestamp: new Date().toISOString()
    });
    this.snapshot.logs = this.snapshot.logs.slice(0, 80);
    this.touch();
  }

  alert(severity: AlertEntry["severity"], message: string): void {
    this.snapshot.alerts.unshift({
      id: crypto.randomUUID(),
      severity,
      message,
      timestamp: new Date().toISOString()
    });
    this.snapshot.alerts = this.snapshot.alerts.slice(0, 24);
    this.touch();
  }

  private touch(): void {
    this.snapshot.state.lastUpdated = new Date().toISOString();
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}
