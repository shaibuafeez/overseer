import type {
  ChainConfigResponse,
  JumpResponse,
  PaginatedResponse,
  ShipResponse,
  SolarSystemResponse,
  TribeResponse,
  TypeResponse
} from "./types.js";

export class WorldApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly bearerToken?: string
  ) {}

  async getConfig(): Promise<ChainConfigResponse> {
    return this.getJson<ChainConfigResponse>("/config");
  }

  async health(): Promise<{ status?: string }> {
    return this.getJson<{ status?: string }>("/health");
  }

  async listTypes(limit = 100, offset = 0): Promise<PaginatedResponse<TypeResponse>> {
    return this.getJson<PaginatedResponse<TypeResponse>>(`/v2/types?limit=${limit}&offset=${offset}`);
  }

  async getType(id: number): Promise<TypeResponse> {
    return this.getJson<TypeResponse>(`/v2/types/${id}`);
  }

  async listShips(limit = 100, offset = 0): Promise<PaginatedResponse<ShipResponse>> {
    return this.getJson<PaginatedResponse<ShipResponse>>(`/v2/ships?limit=${limit}&offset=${offset}`);
  }

  async listTribes(limit = 100, offset = 0): Promise<PaginatedResponse<TribeResponse>> {
    return this.getJson<PaginatedResponse<TribeResponse>>(`/v2/tribes?limit=${limit}&offset=${offset}`);
  }

  async listSolarSystems(limit = 100, offset = 0): Promise<PaginatedResponse<SolarSystemResponse>> {
    return this.getJson<PaginatedResponse<SolarSystemResponse>>(
      `/v2/solarsystems?limit=${limit}&offset=${offset}`
    );
  }

  async listMyJumps(limit = 100, offset = 0): Promise<PaginatedResponse<JumpResponse>> {
    return this.getJson<PaginatedResponse<JumpResponse>>(
      `/v2/characters/me/jumps?limit=${limit}&offset=${offset}`,
      true
    );
  }

  async listAllTypes(): Promise<TypeResponse[]> {
    const pageSize = 100;
    const first = await this.listTypes(pageSize, 0);
    const results = [...first.data];

    for (let offset = first.metadata.limit; offset < first.metadata.total; offset += pageSize) {
      const page = await this.listTypes(pageSize, offset);
      results.push(...page.data);
    }

    return results;
  }

  private async getJson<T>(path: string, authenticated = false): Promise<T> {
    const headers = new Headers();
    headers.set("accept", "application/json");

    if (authenticated) {
      if (!this.bearerToken) {
        throw new Error(`Missing WORLD_API_BEARER_TOKEN for ${path}`);
      }

      headers.set("authorization", `Bearer ${this.bearerToken}`);
    }

    const response = await fetch(new URL(path, this.baseUrl), { headers });
    if (!response.ok) {
      throw new Error(`World API ${response.status} for ${path}`);
    }

    return (await response.json()) as T;
  }
}
