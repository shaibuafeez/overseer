import type { OverseerSnapshot } from "../types";

export async function fetchSnapshot(): Promise<OverseerSnapshot> {
  const response = await fetch("/api/snapshot");
  if (!response.ok) {
    throw new Error(`Snapshot request failed with ${response.status}`);
  }

  return (await response.json()) as OverseerSnapshot;
}

export async function sendCommand(command: string) {
  const response = await fetch("/api/command", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ command })
  });

  if (!response.ok) {
    throw new Error(`Command request failed with ${response.status}`);
  }

  return (await response.json()) as { reasoning: string };
}

export function websocketUrl(): string {
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  return `${protocol}://${window.location.host}/ws`;
}
