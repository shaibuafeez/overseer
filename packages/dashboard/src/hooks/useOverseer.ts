import { useDeferredValue, useState } from "react";

import { useGameState } from "./useGameState";
import { sendCommand as postCommand } from "../utils/api";

export function useOverseer() {
  const { snapshot, connected, error } = useGameState();
  const [commandReply, setCommandReply] = useState<string>("");

  const deferredSnapshot = useDeferredValue(snapshot);

  async function sendCommand(command: string): Promise<string> {
    const response = await postCommand(command);
    setCommandReply(response.reasoning);
    return response.reasoning;
  }

  return {
    snapshot: deferredSnapshot,
    connected,
    error,
    commandReply,
    sendCommand
  };
}
