import type {
  IntelFeedFile,
  MarketFeedFile,
  MarketItemInput,
  PricingDecision,
  StrategicDecision,
  TypeResponse
} from "./api/types.js";
import type { ThreatAssessment } from "./api/types.js";
import { WorldApiClient } from "./api/worldApi.js";
import { MarketAnalyzer } from "./analyzers/marketAnalyzer.js";
import { PolicyPlanner } from "./analyzers/policyPlanner.js";
import { ThreatAnalyzer } from "./analyzers/threatAnalyzer.js";
import { config } from "./config.js";
import { WorldDataBridge } from "./feeds/worldDataBridge.js";
import { Strategist } from "./llm/strategist.js";
import { HttpServer } from "./server/httpServer.js";
import { StateHub } from "./server/stateHub.js";
import { JsonFeedStore } from "./utils/jsonFeedStore.js";
import { createLogger } from "./utils/logger.js";
import { sleep } from "./utils/scheduler.js";

class OverseerEngine {
  private readonly stateHub = new StateHub([
    ...config.turretIds.map((id) => ({ id, kind: "turret" as const, label: `Turret ${id}` })),
    ...config.gateIds.map((id) => ({ id, kind: "gate" as const, label: `Gate ${id}` })),
    ...config.storageIds.map((id) => ({ id, kind: "storage" as const, label: `Storage ${id}` }))
  ]);
  private readonly logger = createLogger(this.stateHub);
  private readonly worldApi = new WorldApiClient(
    config.worldApiBaseUrl,
    config.worldApiBearerToken
  );
  private readonly threatAnalyzer = new ThreatAnalyzer();
  private readonly marketAnalyzer = new MarketAnalyzer();
  private readonly policyPlanner = new PolicyPlanner();
  private readonly strategist = new Strategist(config.llm);
  private readonly intelStore = new JsonFeedStore<IntelFeedFile>(config.intelFilePath);
  private readonly marketStore = new JsonFeedStore<MarketFeedFile>(config.marketFilePath);
  private readonly dataBridge = new WorldDataBridge(this.worldApi);
  private readonly server = new HttpServer({
    port: config.enginePort,
    stateHub: this.stateHub,
    logger: this.logger,
    onCommand: (command) => this.processCommand(command),
    onIntelPost: (contacts) => {
      this.intelStore.setPostedValue({ contacts });
      this.stateHub.setSources({ intel: "posted" });
      this.logger.info(`Accepted ${contacts.length} posted contacts`);
    },
    onMarketPost: (items) => {
      this.marketStore.setPostedValue({ items });
      this.logger.info(`Accepted ${items.length} posted market items`);
    }
  });

  private isRunning = false;
  private typeLookup = new Map<number, TypeResponse>();
  private currentThreats: ThreatAssessment[] = [];
  private currentPricing: PricingDecision[] = [];
  private currentMarketInputs: MarketItemInput[] = [];
  private readonly manualAllowlist = new Set<number>();
  private readonly manualBlocklist = new Set<number>();
  private tollAmountOverride: number | undefined;
  private tollItemTypeIdOverride: number | undefined;
  private tollItemLabelOverride: string | undefined;
  private turretFocusOverride: "hostiles_only" | "breachers_first" | "aggressors_first" | undefined;
  private engageThresholdOverride: number | undefined;

  async start(): Promise<void> {
    this.isRunning = true;
    this.stateHub.setSources({ chain: "planner" });

    await this.server.start();
    await this.refreshCatalog();
    this.refreshPolicies();

    this.stateHub.setEngineStatus("online");
    this.logger.info("OVERSEER engine online");
    this.logger.info("Sui onchain application is delegated to the dApp and ts-scripts layer");

    void this.threatLoop();
    void this.marketLoop();
    void this.strategyLoop();
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    await this.server.stop();
    this.logger.info("OVERSEER engine stopped");
  }

  private async refreshCatalog(): Promise<void> {
    try {
      const types = await this.worldApi.listAllTypes();
      this.typeLookup = new Map(types.map((type) => [type.id, type]));
      this.stateHub.setSources({ worldApi: "online" });
      this.logger.info(`Loaded ${types.length} types from World API`);

      this.dataBridge.setCatalog(types);
      const seed = await this.dataBridge.initialize();

      this.intelStore.setPostedValue({ contacts: seed.contacts });
      this.stateHub.setSources({ intel: seed.contacts.length > 0 ? "posted" : "empty" });
      this.logger.info(`World API bridge: ${seed.contacts.length} contacts, ${seed.items.length} market items from live data`);

      if (seed.items.length > 0) {
        this.marketStore.setPostedValue({ items: seed.items });
      }
    } catch (error) {
      this.stateHub.setSources({ worldApi: "degraded" });
      this.stateHub.setEngineStatus("degraded");
      this.logger.warn(`Catalog refresh failed: ${String(error)}`);
    }
  }

  private async threatLoop(): Promise<void> {
    while (this.isRunning) {
      try {
        const refreshed = this.dataBridge.refreshContacts();
        if (refreshed.length > 0) {
          this.intelStore.setPostedValue({ contacts: refreshed });
        }

        const intel = await this.intelStore.readOr({ contacts: [] });
        this.stateHub.setSources({ intel: intel.contacts.length > 0 ? "posted" : "empty" });

        this.currentThreats = this.threatAnalyzer.analyzeThreats(intel.contacts, this.typeLookup);
        const threatLevel = this.threatAnalyzer.aggregateThreatLevel(this.currentThreats);
        this.stateHub.updateThreats(this.currentThreats, threatLevel);
        this.refreshPolicies();

        if (threatLevel === "yellow") {
          this.stateHub.alert("warning", "Threat pressure is elevated.");
        } else if (threatLevel === "red") {
          this.stateHub.alert("critical", "Threat pressure is critical.");
        }
      } catch (error) {
        this.stateHub.setEngineStatus("degraded");
        this.logger.error(`Threat loop failed: ${String(error)}`);
      }

      await sleep(config.threatIntervalMs);
    }
  }

  private async marketLoop(): Promise<void> {
    while (this.isRunning) {
      try {
        const market = await this.marketStore.readOr({ items: [] });
        this.currentMarketInputs = market.items;
        this.currentPricing = this.marketAnalyzer.analyzePricing(
          market.items,
          this.typeLookup,
          this.stateHub.getSnapshot().state.pricingStrategy
        );

        this.stateHub.updateMarket(this.currentPricing);
        this.refreshPolicies();
      } catch (error) {
        this.stateHub.setEngineStatus("degraded");
        this.logger.error(`Market loop failed: ${String(error)}`);
      }

      await sleep(config.marketIntervalMs);
    }
  }

  private async strategyLoop(): Promise<void> {
    while (this.isRunning) {
      try {
        const decision = await this.strategist.autonomousAssessment(
          this.stateHub.getSnapshot(),
          this.currentThreats,
          this.currentPricing
        );

        await this.executeDecision(decision);
        this.logger.info(`Strategy: ${decision.reasoning}`);
      } catch (error) {
        this.stateHub.setEngineStatus("degraded");
        this.logger.error(`Strategy loop failed: ${String(error)}`);
      }

      await sleep(config.strategyIntervalMs);
    }
  }

  private async processCommand(command: string): Promise<StrategicDecision> {
    const decision = await this.strategist.processCommand(command, this.stateHub.getSnapshot());
    await this.executeDecision(decision);
    this.logger.info(`Command processed: ${command}`);
    return decision;
  }

  private async executeDecision(decision: StrategicDecision): Promise<void> {
    if (decision.turretPosture) {
      this.stateHub.setPosture(decision.turretPosture);
    }

    if (decision.gateMode) {
      this.stateHub.setGateMode(decision.gateMode);
    }

    if (decision.pricingStrategy) {
      this.stateHub.setPricingStrategy(decision.pricingStrategy);
    }

    if (decision.turretFocus) {
      this.turretFocusOverride = decision.turretFocus;
    }

    if (decision.engageThreshold !== undefined) {
      this.engageThresholdOverride = Math.max(1, decision.engageThreshold);
    }

    if (decision.tollAmount !== undefined) {
      this.tollAmountOverride = Math.max(1, decision.tollAmount);
    }

    if (decision.tollItemLabel) {
      const matchedItem = this.findMarketItem(decision.tollItemLabel);
      this.tollItemLabelOverride = matchedItem?.label ?? decision.tollItemLabel;
      this.tollItemTypeIdOverride = matchedItem?.itemTypeId;
    }

    for (const characterId of decision.markAlliedCharacterIds ?? []) {
      this.manualAllowlist.add(characterId);
      this.manualBlocklist.delete(characterId);
    }

    for (const characterId of decision.clearAlliedCharacterIds ?? []) {
      this.manualAllowlist.delete(characterId);
    }

    for (const characterId of decision.markBlockedCharacterIds ?? []) {
      this.manualBlocklist.add(characterId);
      this.manualAllowlist.delete(characterId);
      this.threatAnalyzer.markHostile(characterId);
    }

    for (const characterId of decision.clearBlockedCharacterIds ?? []) {
      this.manualBlocklist.delete(characterId);
    }

    if (decision.priceAdjustments && decision.priceAdjustments.length > 0 && config.storageIds.length > 0) {
      const adjusted = this.currentPricing.map((item) => {
        const adjustment = decision.priceAdjustments?.find(
          (candidate) => candidate.itemTypeId === item.itemTypeId
        );
        if (!adjustment) {
          return item;
        }

        const multiplier = adjustment.direction === "up"
          ? 1 + adjustment.percent / 100
          : 1 - adjustment.percent / 100;

        return {
          ...item,
          ratioIn: Math.max(1, Math.round(item.ratioIn * multiplier)),
          unitPrice: item.unitPrice * multiplier,
          reason: `${item.reason}; command adjustment ${adjustment.direction} ${adjustment.percent}%`
        };
      });

      this.currentPricing = adjusted;
      this.stateHub.updateMarket(adjusted);
    }

    this.refreshPolicies();
  }

  private refreshPolicies(): void {
    const snapshot = this.stateHub.getSnapshot();
    const policies = this.policyPlanner.build({
      state: snapshot.state,
      threats: this.currentThreats,
      pricing: this.currentPricing,
      marketInputs: this.currentMarketInputs,
      overrides: {
        allowlistCharacterIds: [...this.manualAllowlist],
        blockedCharacterIds: [...this.manualBlocklist],
        tollAmount: this.tollAmountOverride,
        tollItemTypeId: this.tollItemTypeIdOverride,
        tollItemLabel: this.tollItemLabelOverride,
        turretFocus: this.turretFocusOverride,
        engageThreshold: this.engageThresholdOverride
      }
    });

    this.stateHub.setPolicies(policies);
  }

  private findMarketItem(label: string): PricingDecision | undefined {
    const normalized = label.toLowerCase();
    return this.currentPricing.find((item) => item.label.toLowerCase().includes(normalized));
  }
}

const engine = new OverseerEngine();

engine.start().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void engine.stop();
  });
}
