import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { WebSocketServer } from "ws";

import type {
  IntelContact,
  MarketItemInput,
  StrategicDecision
} from "../api/types.js";
import type { Logger } from "../utils/logger.js";
import { StateHub } from "./stateHub.js";

interface HttpServerOptions {
  port: number;
  stateHub: StateHub;
  logger: Logger;
  onCommand: (command: string) => Promise<StrategicDecision>;
  onIntelPost: (contacts: IntelContact[]) => void;
  onMarketPost: (items: MarketItemInput[]) => void;
}

export class HttpServer {
  private readonly server;
  private readonly wsServer;
  private readonly unsubscribe;

  constructor(private readonly options: HttpServerOptions) {
    this.server = createServer(this.handleRequest.bind(this));
    this.wsServer = new WebSocketServer({ server: this.server });

    this.wsServer.on("connection", (socket) => {
      socket.send(JSON.stringify({ type: "snapshot", snapshot: this.options.stateHub.getSnapshot() }));
    });

    this.unsubscribe = this.options.stateHub.subscribe((snapshot) => {
      const payload = JSON.stringify({ type: "snapshot", snapshot });
      for (const client of this.wsServer.clients) {
        if (client.readyState === client.OPEN) {
          client.send(payload);
        }
      }
    });
  }

  async start(): Promise<void> {
    await new Promise<void>((resolve) => {
      this.server.listen(this.options.port, resolve);
    });
    this.options.logger.info(`HTTP server listening on :${this.options.port}`);
  }

  async stop(): Promise<void> {
    this.unsubscribe();
    this.wsServer.close();
    await new Promise<void>((resolve, reject) => {
      this.server.close((error) => (error ? reject(error) : resolve()));
    });
  }

  private setCors(response: ServerResponse): void {
    response.setHeader("access-control-allow-origin", "*");
    response.setHeader("access-control-allow-methods", "GET, POST, OPTIONS");
    response.setHeader("access-control-allow-headers", "content-type");
  }

  private async handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
    this.setCors(response);

    if (request.method === "OPTIONS") {
      response.writeHead(204);
      response.end();
      return;
    }

    const url = new URL(request.url ?? "/", "http://127.0.0.1");

    if (request.method === "GET" && url.pathname === "/health") {
      return this.sendJson(response, 200, { ok: true });
    }

    if (request.method === "GET" && url.pathname === "/api/snapshot") {
      return this.sendJson(response, 200, this.options.stateHub.getSnapshot());
    }

    if (request.method === "POST" && url.pathname === "/api/command") {
      const body = await this.readJson<{ command?: string }>(request);
      const command = body.command?.trim();
      if (!command) {
        return this.sendJson(response, 400, { error: "command is required" });
      }

      const decision = await this.options.onCommand(command);
      return this.sendJson(response, 200, decision);
    }

    if (request.method === "POST" && url.pathname === "/api/intel") {
      const body = await this.readJson<{ contacts?: IntelContact[] } | IntelContact[]>(request);
      const contacts = Array.isArray(body) ? body : body.contacts ?? [];
      this.options.onIntelPost(contacts);
      return this.sendJson(response, 202, { accepted: contacts.length });
    }

    if (request.method === "POST" && url.pathname === "/api/market") {
      const body = await this.readJson<{ items?: MarketItemInput[] } | MarketItemInput[]>(request);
      const items = Array.isArray(body) ? body : body.items ?? [];
      this.options.onMarketPost(items);
      return this.sendJson(response, 202, { accepted: items.length });
    }

    this.sendJson(response, 404, { error: "not found" });
  }

  private async readJson<T>(request: IncomingMessage): Promise<T> {
    const chunks: Buffer[] = [];

    for await (const chunk of request) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    const raw = Buffer.concat(chunks).toString("utf8");
    return raw.length > 0 ? (JSON.parse(raw) as T) : ({} as T);
  }

  private sendJson(response: ServerResponse, statusCode: number, payload: unknown): void {
    response.writeHead(statusCode, { "content-type": "application/json" });
    response.end(JSON.stringify(payload));
  }
}
