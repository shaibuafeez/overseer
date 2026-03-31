export interface PaginatedMetadata {
  limit: number;
  offset: number;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  metadata: PaginatedMetadata;
}

export interface ChainConfigResponse {
  podPublicSigningKey?: string;
}

export interface TypeResponse {
  id: number;
  name: string;
  description: string;
  mass: number;
  radius: number;
  volume: number;
  portionSize: number;
  groupName: string;
  groupId: number;
  categoryName: string;
  categoryId: number;
  iconUrl: string;
}

export interface ShipResponse {
  classId: number;
  className: string;
  description: string;
  id: number;
  name: string;
}

export interface TribeResponse {
  description: string;
  id: number;
  name: string;
  nameShort: string;
  taxRate: number;
  tribeUrl: string;
}

export interface GameLocationResponse {
  x: number;
  y: number;
  z: number;
}

export interface SolarSystemResponse {
  constellationId: number;
  id: number;
  location: GameLocationResponse;
  name: string;
  regionId: number;
}

export interface JumpResponse {
  characterId: number;
  destinationGateId: number;
  destinationSystemId: number;
  id: string;
  sourceGateId: number;
  sourceSystemId: number;
  timestamp: string;
}

export interface IntelContact {
  characterId: number;
  label?: string;
  shipTypeId?: number;
  shipName?: string;
  shipClass?: string;
  distance: number;
  recentKills?: number;
  aggression?: number;
  isKnownHostile?: boolean;
  isAlly?: boolean;
  x?: number;
  y?: number;
}

export interface ThreatAssessment {
  characterId: number;
  label: string;
  score: number;
  reasons: string[];
  shipName: string;
  shipClass: string;
  distance: number;
  recentKills: number;
  aggression: number;
  isKnownHostile: boolean;
  isAlly: boolean;
  x: number;
  y: number;
}

export interface MarketItemInput {
  itemTypeId: number;
  itemOutTypeId?: number;
  label?: string;
  basePrice: number;
  competitorPrice?: number;
  inventory?: number;
  targetInventory?: number;
  scarcity?: number;
}

export interface PricingDecision {
  itemTypeId: number;
  itemOutTypeId: number;
  label: string;
  ratioIn: number;
  ratioOut: number;
  unitPrice: number;
  confidence: number;
  reason: string;
}

export type Posture = "passive" | "defensive" | "aggressive";
export type GateMode = "open" | "allies_only" | "locked" | "toll";
export type ThreatLevel = "green" | "yellow" | "red";
export type PricingStrategy = "fixed" | "dynamic" | "auction";
export type TurretFocus = "hostiles_only" | "breachers_first" | "aggressors_first";
export type ReservePressure = "surplus" | "balanced" | "tight";
export type AutopilotStatus = "stabilizing" | "optimizing" | "defending";

export interface ContactDirective {
  characterId: number;
  label: string;
  disposition: "ally" | "watch" | "toll" | "deny" | "engage";
  note: string;
  score: number;
}

export interface TargetDirective {
  characterId: number;
  label: string;
  score: number;
  shipName: string;
  shipClass: string;
  directive: "ignore" | "track" | "engage";
  reason: string;
}

export interface StorageDirective {
  itemTypeId: number;
  label: string;
  ratio: string;
  unitPrice: number;
  confidence: number;
  directive: "discount" | "hold" | "premium";
  reason: string;
}

export interface GatePolicy {
  mode: GateMode;
  tollAmount: number;
  tollItemTypeId?: number;
  tollItemLabel?: string;
  allowlist: ContactDirective[];
  blocklist: ContactDirective[];
  watchlist: ContactDirective[];
  rationale: string;
}

export interface TurretPolicy {
  posture: Posture;
  engageThreshold: number;
  focus: TurretFocus;
  priorityTargets: TargetDirective[];
  rationale: string;
}

export interface StoragePolicy {
  strategy: PricingStrategy;
  reservePressure: ReservePressure;
  tollAmount: number;
  tollItemTypeId?: number;
  tollItemLabel?: string;
  featuredDirective?: StorageDirective;
  directives: StorageDirective[];
  rationale: string;
}

export interface PlannerPolicy {
  status: AutopilotStatus;
  headline: string;
  reasoning: string;
  nextActions: string[];
}

export interface StrategicDecision {
  turretPosture?: Posture;
  gateMode?: GateMode;
  pricingStrategy?: PricingStrategy;
  turretFocus?: TurretFocus;
  engageThreshold?: number;
  tollAmount?: number;
  tollItemLabel?: string;
  markAlliedCharacterIds?: number[];
  clearAlliedCharacterIds?: number[];
  markBlockedCharacterIds?: number[];
  clearBlockedCharacterIds?: number[];
  priceAdjustments?: Array<{
    itemTypeId: number;
    direction: "up" | "down";
    percent: number;
  }>;
  reasoning: string;
}

export interface AssemblySummary {
  id: number;
  kind: "turret" | "gate" | "storage";
  label: string;
}

export interface ActivityEntry {
  id: string;
  level: "info" | "warn" | "error";
  message: string;
  timestamp: string;
}

export interface AlertEntry {
  id: string;
  severity: "info" | "warning" | "critical";
  message: string;
  timestamp: string;
}

export interface SourceStatus {
  worldApi: "online" | "degraded" | "offline";
  chain: "planner" | "offline";
  intel: "file" | "posted" | "empty";
}

export interface SnapshotState {
  cycleCount: number;
  engineStatus: "starting" | "online" | "degraded";
  threatLevel: ThreatLevel;
  turretPosture: Posture;
  gateMode: GateMode;
  pricingStrategy: PricingStrategy;
  totalTrades: number;
  totalItemsSold: number;
  lastUpdated: string;
  assemblies: AssemblySummary[];
  sources: SourceStatus;
}

export interface OverseerSnapshot {
  state: SnapshotState;
  planner: PlannerPolicy;
  gate: GatePolicy;
  turret: TurretPolicy;
  storage: StoragePolicy;
  threats: ThreatAssessment[];
  market: PricingDecision[];
  logs: ActivityEntry[];
  alerts: AlertEntry[];
}

export interface IntelFeedFile {
  contacts: IntelContact[];
}

export interface MarketFeedFile {
  items: MarketItemInput[];
}
