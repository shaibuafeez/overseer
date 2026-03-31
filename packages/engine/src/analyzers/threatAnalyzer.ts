import type {
  IntelContact,
  ThreatAssessment,
  ThreatLevel,
  TypeResponse
} from "../api/types.js";

export class ThreatAnalyzer {
  private readonly knownHostiles = new Set<number>();

  analyzeThreats(
    contacts: IntelContact[],
    typeLookup: ReadonlyMap<number, TypeResponse>
  ): ThreatAssessment[] {
    return contacts
      .map((contact) => this.assessContact(contact, typeLookup))
      .sort((left, right) => right.score - left.score);
  }

  markHostile(characterId: number): void {
    this.knownHostiles.add(characterId);
  }

  aggregateThreatLevel(threats: ThreatAssessment[]): ThreatLevel {
    const highest = threats[0]?.score ?? 0;

    if (highest >= 750) {
      return "red";
    }

    if (highest >= 450) {
      return "yellow";
    }

    return "green";
  }

  private assessContact(
    contact: IntelContact,
    typeLookup: ReadonlyMap<number, TypeResponse>
  ): ThreatAssessment {
    if (contact.isKnownHostile) {
      this.knownHostiles.add(contact.characterId);
    }

    const reasons: string[] = [];
    const recentKills = contact.recentKills ?? 0;
    const aggression = contact.aggression ?? 0;
    const isKnownHostile = contact.isKnownHostile ?? this.knownHostiles.has(contact.characterId);
    const isAlly = contact.isAlly ?? false;

    const type = contact.shipTypeId ? typeLookup.get(contact.shipTypeId) : undefined;
    const shipName = contact.shipName ?? type?.name ?? "Unknown hull";
    const shipClass = contact.shipClass ?? type?.groupName ?? type?.categoryName ?? "Unknown class";

    let score = 0;

    if (isAlly) {
      reasons.push("Marked allied");
    } else {
      if (isKnownHostile) {
        score += 320;
        reasons.push("Known hostile");
      }

      if (recentKills > 0) {
        const killScore = Math.min(260, recentKills * 18);
        score += killScore;
        reasons.push(`${recentKills} recent kills`);
      }

      if (aggression > 0) {
        const aggressionScore = Math.round(Math.min(1, aggression) * 220);
        score += aggressionScore;
        reasons.push(`Aggression ${Math.round(aggression * 100)}%`);
      }

      if (contact.distance < 1_000) {
        score += 250;
        reasons.push("Within breach range");
      } else if (contact.distance < 5_000) {
        score += 160;
        reasons.push("Inside defense perimeter");
      } else if (contact.distance < 10_000) {
        score += 80;
        reasons.push("Nearby contact");
      }

      if (/cruiser|destroyer|battleship|capital|turret/i.test(shipClass)) {
        score += 110;
        reasons.push(shipClass);
      } else if (/frigate|industrial/i.test(shipClass)) {
        score += 50;
        reasons.push(shipClass);
      }
    }

    score = isAlly ? 0 : Math.min(1000, score);

    return {
      characterId: contact.characterId,
      label: contact.label ?? `Contact ${contact.characterId}`,
      score,
      reasons,
      shipName,
      shipClass,
      distance: contact.distance,
      recentKills,
      aggression,
      isKnownHostile,
      isAlly,
      x: contact.x ?? this.projectCoordinate(contact.characterId, 97),
      y: contact.y ?? this.projectCoordinate(contact.characterId, 193)
    };
  }

  private projectCoordinate(seed: number, salt: number): number {
    const normalized = ((seed * salt) % 200) - 100;
    return normalized;
  }
}
