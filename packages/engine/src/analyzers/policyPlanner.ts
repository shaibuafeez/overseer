import type {
  ContactDirective,
  GatePolicy,
  MarketItemInput,
  PlannerPolicy,
  PricingDecision,
  ReservePressure,
  SnapshotState,
  StorageDirective,
  StoragePolicy,
  ThreatAssessment,
  TurretFocus,
  TurretPolicy
} from "../api/types.js";

export interface ManualPolicyOverrides {
  allowlistCharacterIds: number[];
  blockedCharacterIds: number[];
  tollAmount?: number;
  tollItemTypeId?: number;
  tollItemLabel?: string;
  turretFocus?: TurretFocus;
  engageThreshold?: number;
}

interface PolicyPlannerInput {
  state: SnapshotState;
  threats: ThreatAssessment[];
  pricing: PricingDecision[];
  marketInputs: MarketItemInput[];
  overrides: ManualPolicyOverrides;
}

export class PolicyPlanner {
  build({
    state,
    threats,
    pricing,
    marketInputs,
    overrides
  }: PolicyPlannerInput): {
    planner: PlannerPolicy;
    gate: GatePolicy;
    turret: TurretPolicy;
    storage: StoragePolicy;
  } {
    const threatById = new Map(threats.map((threat) => [threat.characterId, threat]));
    const tollCandidate = this.selectTollCandidate(pricing, marketInputs, overrides);

    const allowlistIds = new Set<number>([
      ...threats.filter((threat) => threat.isAlly).map((threat) => threat.characterId),
      ...overrides.allowlistCharacterIds
    ]);
    const blocklistIds = new Set<number>([
      ...threats
        .filter((threat) => !threat.isAlly && (threat.isKnownHostile || threat.score >= 750))
        .map((threat) => threat.characterId),
      ...overrides.blockedCharacterIds
    ]);

    for (const blockedId of blocklistIds) {
      allowlistIds.delete(blockedId);
    }

    const allowlist = [...allowlistIds]
      .map((characterId) =>
        this.toDirective(threatById, characterId, "ally", "Trusted to cross the checkpoint.")
      )
      .sort((left, right) => right.score - left.score)
      .slice(0, 5);
    const blocklist = [...blocklistIds]
      .map((characterId) =>
        this.toDirective(threatById, characterId, "deny", "Blocked from gate transit.")
      )
      .sort((left, right) => right.score - left.score)
      .slice(0, 5);

    const watchlist = threats
      .filter(
        (threat) =>
          !allowlistIds.has(threat.characterId) &&
          !blocklistIds.has(threat.characterId) &&
          !threat.isAlly &&
          threat.score >= 220
      )
      .map((threat) => {
        const disposition: ContactDirective["disposition"] =
          state.gateMode === "toll" ? "toll" : "watch";

        return {
          characterId: threat.characterId,
          label: threat.label,
          disposition,
          note:
            state.gateMode === "toll"
              ? "Require toll before granting passage."
              : "Monitor before changing gate access.",
          score: threat.score
        };
      })
      .slice(0, 5);

    const gate: GatePolicy = {
      mode: state.gateMode,
      tollAmount: overrides.tollAmount ?? this.defaultTollAmount(state.threatLevel),
      tollItemTypeId: tollCandidate?.itemTypeId,
      tollItemLabel: overrides.tollItemLabel ?? tollCandidate?.label,
      allowlist,
      blocklist,
      watchlist,
      rationale: this.gateRationale(
        state.gateMode,
        state.threatLevel,
        threats[0],
        watchlist.length,
        overrides.tollAmount ?? this.defaultTollAmount(state.threatLevel),
        overrides.tollItemLabel ?? tollCandidate?.label
      )
    };

    const turret: TurretPolicy = {
      posture: state.turretPosture,
      engageThreshold:
        overrides.engageThreshold ?? this.defaultEngageThreshold(state.turretPosture),
      focus:
        overrides.turretFocus ??
        this.defaultTurretFocus(state.threatLevel, state.gateMode),
      priorityTargets: threats
        .filter((threat) => !threat.isAlly)
        .map((threat) => {
          const threshold = overrides.engageThreshold ?? this.defaultEngageThreshold(state.turretPosture);
          const directive = threat.score >= threshold
            ? ("engage" as const)
            : threat.score >= Math.round(threshold * 0.6)
              ? ("track" as const)
              : ("ignore" as const);

          return {
            characterId: threat.characterId,
            label: threat.label,
            score: threat.score,
            shipName: threat.shipName,
            shipClass: threat.shipClass,
            directive,
            reason: threat.reasons.join(", ") || "Threat posture derived from local contact telemetry."
          };
        })
        .slice(0, 5),
      rationale: this.turretRationale(
        state.turretPosture,
        overrides.turretFocus ?? this.defaultTurretFocus(state.threatLevel, state.gateMode),
        overrides.engageThreshold ?? this.defaultEngageThreshold(state.turretPosture),
        threats[0]
      )
    };

    const reservePressure = this.deriveReservePressure(marketInputs);
    const directives = pricing
      .map((decision) => this.toStorageDirective(decision, marketInputs))
      .sort((left, right) => right.confidence - left.confidence)
      .slice(0, 5);

    const storage: StoragePolicy = {
      strategy: state.pricingStrategy,
      reservePressure,
      tollAmount: gate.tollAmount,
      tollItemTypeId: gate.tollItemTypeId,
      tollItemLabel: gate.tollItemLabel,
      featuredDirective: directives[0],
      directives,
      rationale: this.storageRationale(
        state.pricingStrategy,
        reservePressure,
        directives[0],
        gate.tollItemLabel
      )
    };

    const planner: PlannerPolicy = this.buildPlannerPolicy(
      state,
      threats[0],
      gate,
      turret,
      storage
    );

    return {
      planner,
      gate,
      turret,
      storage
    };
  }

  private buildPlannerPolicy(
    state: SnapshotState,
    topThreat: ThreatAssessment | undefined,
    gate: GatePolicy,
    turret: TurretPolicy,
    storage: StoragePolicy
  ): PlannerPolicy {
    const status = state.threatLevel === "red" || gate.mode === "locked"
      ? "defending"
      : storage.reservePressure === "tight"
        ? "stabilizing"
        : "optimizing";

    const headline = topThreat
      ? `${this.capitalize(status)} ${topThreat.label} at ${Math.round(topThreat.distance)}m`
      : `${this.capitalize(status)} frontier assets`;

    const nextActions = [
      gate.mode === "toll"
        ? `Collect ${gate.tollAmount} ${gate.tollItemLabel ?? "units"} from neutral traffic`
        : gate.mode === "locked"
          ? "Hold gate lockdown until hostile pressure drops"
          : `Maintain ${gate.mode.replace("_", " ")} gate transit`,
      turret.priorityTargets[0]
        ? `${this.capitalize(turret.priorityTargets[0].directive)} ${turret.priorityTargets[0].label}`
        : "Keep turret batteries on watch rotation",
      storage.featuredDirective
        ? `${this.capitalize(storage.featuredDirective.directive)} ${storage.featuredDirective.label}`
        : "Load market feed to derive storage pricing"
    ];

    return {
      status,
      headline,
      reasoning: [
        `Threat posture is ${state.threatLevel}.`,
        gate.rationale,
        storage.rationale
      ].join(" "),
      nextActions
    };
  }

  private gateRationale(
    mode: GatePolicy["mode"],
    threatLevel: SnapshotState["threatLevel"],
    topThreat: ThreatAssessment | undefined,
    watchlistCount: number,
    tollAmount: number,
    tollItemLabel: string | undefined
  ): string {
    if (mode === "locked") {
      return topThreat
        ? `Gate is locked because ${topThreat.label} is the leading hostile contact at score ${topThreat.score}.`
        : "Gate is locked by operator policy.";
    }

    if (mode === "allies_only") {
      return `Gate admits trusted traffic only while ${watchlistCount} contacts remain under review.`;
    }

    if (mode === "toll") {
      return `Gate requires ${tollAmount} ${tollItemLabel ?? "item units"} from non-allied traffic while threat posture stays ${threatLevel}.`;
    }

    return topThreat
      ? `Gate remains open because local threat is manageable despite ${topThreat.label} being tracked.`
      : "Gate remains open because no elevated hostiles are on grid.";
  }

  private turretRationale(
    posture: TurretPolicy["posture"],
    focus: TurretFocus,
    engageThreshold: number,
    topThreat: ThreatAssessment | undefined
  ): string {
    if (!topThreat) {
      return `Turrets hold ${posture} posture and wait for a target above score ${engageThreshold}.`;
    }

    return `Turrets stay ${posture} with ${focus.replaceAll("_", " ")} priority and fire once targets exceed score ${engageThreshold}. Current lead target is ${topThreat.label}.`;
  }

  private storageRationale(
    strategy: StoragePolicy["strategy"],
    reservePressure: ReservePressure,
    featuredDirective: StorageDirective | undefined,
    tollItemLabel: string | undefined
  ): string {
    if (!featuredDirective) {
      return "Storage policy is waiting on market items before pricing can be derived.";
    }

    return `Storage runs ${strategy} pricing with ${reservePressure} reserves. ${this.capitalize(featuredDirective.directive)} ${featuredDirective.label}${tollItemLabel ? ` while keeping ${tollItemLabel} available for gate tolls.` : "."}`;
  }

  private toStorageDirective(
    decision: PricingDecision,
    marketInputs: MarketItemInput[]
  ): StorageDirective {
    const input = marketInputs.find((item) => item.itemTypeId === decision.itemTypeId);
    const scarcity = input?.scarcity ?? this.inventoryScarcity(input?.inventory, input?.targetInventory);
    const directive = scarcity > 0.2 ? "premium" : scarcity < -0.2 ? "discount" : "hold";

    return {
      itemTypeId: decision.itemTypeId,
      label: decision.label,
      ratio: `${decision.ratioIn}:${decision.ratioOut}`,
      unitPrice: decision.unitPrice,
      confidence: decision.confidence,
      directive,
      reason: decision.reason
    };
  }

  private deriveReservePressure(items: MarketItemInput[]): ReservePressure {
    if (items.length === 0) {
      return "balanced";
    }

    const totalScarcity = items.reduce(
      (sum, item) => sum + (item.scarcity ?? this.inventoryScarcity(item.inventory, item.targetInventory)),
      0
    );
    const averageScarcity = totalScarcity / items.length;

    if (averageScarcity >= 0.2) {
      return "tight";
    }

    if (averageScarcity <= -0.2) {
      return "surplus";
    }

    return "balanced";
  }

  private selectTollCandidate(
    pricing: PricingDecision[],
    marketInputs: MarketItemInput[],
    overrides: ManualPolicyOverrides
  ): PricingDecision | undefined {
    if (overrides.tollItemTypeId) {
      const explicit = pricing.find((item) => item.itemTypeId === overrides.tollItemTypeId);
      if (explicit) {
        return explicit;
      }
    }

    if (overrides.tollItemLabel) {
      const normalized = overrides.tollItemLabel.toLowerCase();
      const explicit = pricing.find((item) => item.label.toLowerCase().includes(normalized));
      if (explicit) {
        return explicit;
      }
    }

    const surplusCandidate = [...marketInputs]
      .map((item) => ({
        item,
        scarcity: item.scarcity ?? this.inventoryScarcity(item.inventory, item.targetInventory)
      }))
      .sort((left, right) => left.scarcity - right.scarcity)[0]?.item;

    if (surplusCandidate) {
      const matched = pricing.find((item) => item.itemTypeId === surplusCandidate.itemTypeId);
      if (matched) {
        return matched;
      }
    }

    return pricing[0];
  }

  private toDirective(
    threatById: ReadonlyMap<number, ThreatAssessment>,
    characterId: number,
    disposition: ContactDirective["disposition"],
    fallbackNote: string
  ): ContactDirective {
    const threat = threatById.get(characterId);

    return {
      characterId,
      label: threat?.label ?? `Contact ${characterId}`,
      disposition,
      note: threat?.reasons.join(", ") || fallbackNote,
      score: threat?.score ?? 0
    };
  }

  private defaultTollAmount(threatLevel: SnapshotState["threatLevel"]): number {
    if (threatLevel === "red") {
      return 3;
    }

    if (threatLevel === "yellow") {
      return 2;
    }

    return 1;
  }

  private defaultEngageThreshold(posture: TurretPolicy["posture"]): number {
    if (posture === "passive") {
      return 700;
    }

    if (posture === "aggressive") {
      return 180;
    }

    return 420;
  }

  private defaultTurretFocus(
    threatLevel: SnapshotState["threatLevel"],
    gateMode: SnapshotState["gateMode"]
  ): TurretFocus {
    if (threatLevel === "red" || gateMode === "locked") {
      return "aggressors_first";
    }

    if (threatLevel === "yellow" || gateMode === "allies_only") {
      return "breachers_first";
    }

    return "hostiles_only";
  }

  private inventoryScarcity(inventory?: number, targetInventory?: number): number {
    if (inventory === undefined || targetInventory === undefined || targetInventory <= 0) {
      return 0;
    }

    return Math.max(-1, Math.min(1, (targetInventory - inventory) / targetInventory));
  }

  private capitalize(value: string): string {
    return `${value[0]?.toUpperCase() ?? ""}${value.slice(1)}`;
  }
}
