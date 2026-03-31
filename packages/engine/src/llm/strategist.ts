import type {
  GateMode,
  OverseerSnapshot,
  Posture,
  PricingDecision,
  PricingStrategy,
  StrategicDecision,
  ThreatAssessment,
  TurretFocus
} from "../api/types.js";

interface LlmConfig {
  provider: "none" | "openai" | "anthropic";
  baseUrl?: string;
  model?: string;
  apiKey?: string;
}

export class Strategist {
  constructor(private readonly llm: LlmConfig) {}

  async processCommand(
    command: string,
    snapshot: OverseerSnapshot
  ): Promise<StrategicDecision> {
    const local = this.ruleBasedCommand(command, snapshot);
    if (this.llm.provider === "none" || !this.llm.apiKey || !this.llm.model) {
      return local;
    }

    try {
      const remote = await this.callLlm(command, snapshot);
      return remote ?? local;
    } catch {
      return local;
    }
  }

  async autonomousAssessment(
    snapshot: OverseerSnapshot,
    threats: ThreatAssessment[],
    pricing: PricingDecision[]
  ): Promise<StrategicDecision> {
    const highestThreat = threats[0]?.score ?? 0;

    if (highestThreat >= 750) {
      return {
        turretPosture: "aggressive",
        gateMode: "locked",
        turretFocus: "aggressors_first",
        pricingStrategy: "dynamic",
        tollAmount: 3,
        reasoning: "Threat score is red-line high. Lock gates, raise the toll reserve, and switch turrets to aggressors first."
      };
    }

    if (highestThreat >= 450) {
      const decision: StrategicDecision = {
        turretPosture: "defensive",
        gateMode: "allies_only",
        turretFocus: "breachers_first",
        tollAmount: 2,
        reasoning: "Threat pressure is elevated. Restrict gates, raise the neutral toll, and hold a defensive posture."
      };

      if (pricing.length > 0) {
        decision.pricingStrategy = snapshot.state.pricingStrategy;
      }

      return decision;
    }

    return {
      turretPosture: "defensive",
      gateMode: "open",
      turretFocus: "hostiles_only",
      pricingStrategy: "dynamic",
      tollAmount: 1,
      reasoning: "No major threat pressure detected. Keep transit open, watch hostiles, and optimize trade."
    };
  }

  private ruleBasedCommand(command: string, snapshot: OverseerSnapshot): StrategicDecision {
    const normalized = command.toLowerCase();

    const turretPosture = this.extractPosture(normalized);
    const gateMode = this.extractGateMode(normalized);
    const pricingStrategy = this.extractPricingStrategy(normalized);
    const turretFocus = this.extractTurretFocus(normalized);
    const tollAmount = this.extractTollAmount(normalized);
    const tollItemLabel = this.extractTollItemLabel(normalized);
    const markAlliedCharacterIds = this.extractRosterIds(normalized, /(ally|allow|trust)\s+(\d+)/g);
    const clearAlliedCharacterIds = this.extractRosterIds(normalized, /(clear ally|remove ally|untrust)\s+(\d+)/g);
    const markBlockedCharacterIds = this.extractRosterIds(normalized, /(block|hostile|deny)\s+(\d+)/g);
    const clearBlockedCharacterIds = this.extractRosterIds(normalized, /(unblock|forgive|clear block)\s+(\d+)/g);

    const priceAdjustments =
      normalized.includes("profit") || normalized.includes("price")
        ? snapshot.market.map((item) => ({
            itemTypeId: item.itemTypeId,
            direction:
              normalized.includes("down") || normalized.includes("discount")
                ? ("down" as const)
                : ("up" as const),
            percent: normalized.includes("aggressive") ? 15 : 10
          }))
        : undefined;

    const decision: StrategicDecision = {
      reasoning: `Parsed command: ${command}`
    };

    if (turretPosture) {
      decision.turretPosture = turretPosture;
    }
    if (gateMode) {
      decision.gateMode = gateMode;
    }
    if (pricingStrategy) {
      decision.pricingStrategy = pricingStrategy;
    }
    if (turretFocus) {
      decision.turretFocus = turretFocus;
    }
    if (tollAmount !== undefined) {
      decision.tollAmount = tollAmount;
    }
    if (tollItemLabel) {
      decision.tollItemLabel = tollItemLabel;
      decision.gateMode = decision.gateMode ?? "toll";
    }
    if (markAlliedCharacterIds.length > 0) {
      decision.markAlliedCharacterIds = markAlliedCharacterIds;
    }
    if (clearAlliedCharacterIds.length > 0) {
      decision.clearAlliedCharacterIds = clearAlliedCharacterIds;
    }
    if (markBlockedCharacterIds.length > 0) {
      decision.markBlockedCharacterIds = markBlockedCharacterIds;
    }
    if (clearBlockedCharacterIds.length > 0) {
      decision.clearBlockedCharacterIds = clearBlockedCharacterIds;
    }
    if (priceAdjustments && priceAdjustments.length > 0) {
      decision.priceAdjustments = priceAdjustments;
    }

    return decision;
  }

  private extractPosture(command: string): Posture | undefined {
    if (command.includes("aggressive")) {
      return "aggressive";
    }

    if (command.includes("defensive")) {
      return "defensive";
    }

    if (command.includes("passive")) {
      return "passive";
    }

    return undefined;
  }

  private extractGateMode(command: string): GateMode | undefined {
    if (command.includes("lock")) {
      return "locked";
    }

    if (command.includes("allies only")) {
      return "allies_only";
    }

    if (command.includes("toll")) {
      return "toll";
    }

    if (command.includes("open")) {
      return "open";
    }

    return undefined;
  }

  private extractPricingStrategy(command: string): PricingStrategy | undefined {
    if (command.includes("auction")) {
      return "auction";
    }

    if (command.includes("fixed")) {
      return "fixed";
    }

    if (command.includes("profit") || command.includes("dynamic")) {
      return "dynamic";
    }

    return undefined;
  }

  private extractTurretFocus(command: string): TurretFocus | undefined {
    if (command.includes("aggressors first")) {
      return "aggressors_first";
    }

    if (command.includes("breachers first")) {
      return "breachers_first";
    }

    if (command.includes("hostiles only") || command.includes("watch hostiles")) {
      return "hostiles_only";
    }

    return undefined;
  }

  private extractTollAmount(command: string): number | undefined {
    const match = command.match(/(?:toll|charge)\s+(?:to\s+)?(\d+)/);
    if (!match) {
      return undefined;
    }

    const amount = Number(match[1]);
    return Number.isFinite(amount) && amount > 0 ? amount : undefined;
  }

  private extractTollItemLabel(command: string): string | undefined {
    const match = command.match(/(?:toll|charge)(?:\s+\d+)?\s+([a-z][a-z0-9\s-]{2,})/);
    if (!match) {
      return undefined;
    }

    const label = (match[1] ?? "")
      .replace(/\b(for|from|at|on|neutral|neutrals|pilots|traffic)\b/g, "")
      .replace(/\s+/g, " ")
      .trim();

    return label.length >= 3 ? label : undefined;
  }

  private extractRosterIds(command: string, pattern: RegExp): number[] {
    const ids = new Set<number>();
    for (const match of command.matchAll(pattern)) {
      const parsed = Number(match[2]);
      if (Number.isFinite(parsed)) {
        ids.add(parsed);
      }
    }
    return [...ids];
  }

  private async callLlm(
    command: string,
    snapshot: OverseerSnapshot
  ): Promise<StrategicDecision | null> {
    if (this.llm.provider === "openai") {
      const response = await fetch(new URL("chat/completions", this.withTrailingSlash(this.llm.baseUrl)), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${this.llm.apiKey}`
        },
        body: JSON.stringify({
          model: this.llm.model,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You are OVERSEER. Return compact JSON only with keys turretPosture, gateMode, pricingStrategy, priceAdjustments, reasoning."
            },
            {
              role: "user",
              content: JSON.stringify({ command, snapshot })
            }
          ]
        })
      });

      if (!response.ok) {
        return null;
      }

      const json = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = json.choices?.[0]?.message?.content;
      return content ? this.parseDecision(content) : null;
    }

    if (this.llm.provider === "anthropic") {
      const response = await fetch(
        new URL("messages", this.withTrailingSlash(this.llm.baseUrl ?? "https://api.anthropic.com/v1")),
        {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": this.llm.apiKey ?? "",
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: this.llm.model,
          max_tokens: 400,
          system:
            "You are OVERSEER. Return compact JSON only with keys turretPosture, gateMode, pricingStrategy, priceAdjustments, reasoning.",
          messages: [{ role: "user", content: JSON.stringify({ command, snapshot }) }]
        })
        }
      );

      if (!response.ok) {
        return null;
      }

      const json = (await response.json()) as {
        content?: Array<{ type: string; text?: string }>;
      };
      const content = json.content?.find((part) => part.type === "text")?.text;
      return content ? this.parseDecision(content) : null;
    }

    return null;
  }

  private parseDecision(content: string): StrategicDecision | null {
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) {
      return null;
    }

    return JSON.parse(match[0]) as StrategicDecision;
  }

  private withTrailingSlash(url: string | undefined): string {
    return url?.endsWith("/") ? url : `${url ?? ""}/`;
  }
}
