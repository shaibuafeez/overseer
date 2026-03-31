import {
  startTransition,
  useEffect,
  useEffectEvent,
  useRef,
  useState
} from "react";

import type { OverseerSnapshot } from "../types";
import { fetchSnapshot, websocketUrl } from "../utils/api";

export function useGameState() {
  const [snapshot, setSnapshot] = useState<OverseerSnapshot | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const retryRef = useRef(0);

  const applySnapshot = useEffectEvent((next: OverseerSnapshot) => {
    startTransition(() => {
      setSnapshot(next);
      setError(null);
    });
  });

  useEffect(() => {
    let cancelled = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    void fetchSnapshot()
      .then(applySnapshot)
      .catch((nextError) => setError(String(nextError)));

    function connect() {
      if (cancelled) return;

      socket = new WebSocket(websocketUrl());

      socket.addEventListener("open", () => {
        retryRef.current = 0;
        setConnected(true);
        setError(null);
      });

      socket.addEventListener("close", () => {
        setConnected(false);
        scheduleReconnect();
      });

      socket.addEventListener("error", () => {
        setConnected(false);
      });

      socket.addEventListener("message", (event) => {
        const message = JSON.parse(event.data) as {
          type?: string;
          snapshot?: OverseerSnapshot;
        };

        if (message.type === "snapshot" && message.snapshot) {
          applySnapshot(message.snapshot);
        }
      });
    }

    function scheduleReconnect() {
      if (cancelled) return;
      const delay = Math.min(1000 * 2 ** retryRef.current, 15000);
      retryRef.current += 1;
      reconnectTimer = setTimeout(connect, delay);
    }

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [applySnapshot]);

  return { snapshot, connected, error };
}
