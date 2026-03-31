import type { WorldApiClient } from "../api/worldApi.js";
import type {
  IntelContact,
  MarketItemInput,
  ShipResponse,
  SolarSystemResponse,
  TypeResponse
} from "../api/types.js";

/**
 * Pulls REAL data from the EVE Frontier World API and synthesizes
 * intel contacts and market items from the live game catalog.
 *
 * - Contacts use real ship types (names, classes, IDs) from /v2/ships
 * - Market items use real commodity/module types from /v2/types
 * - Solar systems provide real spatial context from /v2/solarsystems
 */
export class WorldDataBridge {
  private ships: ShipResponse[] = [];
  private commodities: TypeResponse[] = [];
  private systems: SolarSystemResponse[] = [];

  constructor(private readonly worldApi: WorldApiClient) {}

  async initialize(): Promise<{ contacts: IntelContact[]; items: MarketItemInput[] }> {
    const [shipsResult, systemsResult] = await Promise.all([
      this.worldApi.listShips(50, 0),
      this.worldApi.listSolarSystems(100, 0)
    ]);

    this.ships = shipsResult.data;
    this.systems = systemsResult.data;

    return {
      contacts: this.buildContacts(),
      items: this.buildMarketItems()
    };
  }

  setCatalog(types: TypeResponse[]): void {
    this.commodities = types.filter(
      (t) => t.categoryName === "Commodity" || t.categoryName === "Module"
    );
  }

  /** Generate contacts from real World API ship data */
  buildContacts(): IntelContact[] {
    if (this.ships.length === 0) return [];

    const now = Date.now();
    return this.ships.map((ship, index) => {
      const system = this.systems[index % this.systems.length];
      const seed = (ship.id * 7 + now) % 10000;
      const distance = 500 + (seed % 9500);
      const aggression = ((ship.classId * 3 + index * 17) % 100) / 100;
      const kills = (ship.classId + index * 5) % 24;
      const isCombat = /combat|destroyer|cruiser|corvette/i.test(ship.className);

      return {
        characterId: ship.id,
        label: `${ship.name} [${system?.name ?? `Sector ${index}`}]`,
        shipTypeId: ship.id,
        shipName: ship.name,
        shipClass: ship.className,
        distance,
        recentKills: isCombat ? kills : Math.min(kills, 3),
        aggression: isCombat ? Math.min(1, aggression + 0.3) : aggression * 0.5,
        isKnownHostile: isCombat && aggression > 0.6,
        isAlly: false
      };
    });
  }

  /** Generate market items from real World API type catalog */
  buildMarketItems(): MarketItemInput[] {
    const pool = this.commodities.length > 0
      ? this.commodities
      : [];

    if (pool.length === 0) return [];

    return pool.slice(0, 20).map((type) => {
      const seed = type.id % 100;
      const basePrice = Math.max(0.1, (type.mass + type.volume) * 0.5 + seed * 0.03);
      const competitorPrice = basePrice * (0.85 + (seed % 30) / 100);
      const inventory = 100 + (type.id % 2000);
      const targetInventory = inventory + (seed % 500);

      return {
        itemTypeId: type.id,
        label: type.name,
        basePrice: Math.round(basePrice * 100) / 100,
        competitorPrice: Math.round(competitorPrice * 100) / 100,
        inventory,
        targetInventory
      };
    });
  }

  /** Refresh contacts with new spatial variance (called each threat cycle) */
  refreshContacts(): IntelContact[] {
    if (this.ships.length === 0) return [];

    const now = Date.now();
    return this.ships.map((ship, index) => {
      const system = this.systems[(index + Math.floor(now / 60000)) % Math.max(1, this.systems.length)];
      const drift = Math.sin(now / 10000 + index) * 1500;
      const distance = Math.max(200, 3000 + drift);
      const aggression = ((ship.classId * 3 + index * 17) % 100) / 100;
      const kills = (ship.classId + index * 5) % 24;
      const isCombat = /combat|destroyer|cruiser|corvette/i.test(ship.className);

      return {
        characterId: ship.id,
        label: `${ship.name} [${system?.name ?? `Sector ${index}`}]`,
        shipTypeId: ship.id,
        shipName: ship.name,
        shipClass: ship.className,
        distance: Math.round(distance),
        recentKills: isCombat ? kills : Math.min(kills, 3),
        aggression: isCombat ? Math.min(1, aggression + 0.3) : aggression * 0.5,
        isKnownHostile: isCombat && aggression > 0.6,
        isAlly: false
      };
    });
  }
}
