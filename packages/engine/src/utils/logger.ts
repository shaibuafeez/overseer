import { StateHub } from "../server/stateHub.js";

export interface Logger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

export function createLogger(stateHub: StateHub): Logger {
  return {
    info(message: string) {
      console.log(`[info] ${message}`);
      stateHub.log("info", message);
    },
    warn(message: string) {
      console.warn(`[warn] ${message}`);
      stateHub.log("warn", message);
    },
    error(message: string) {
      console.error(`[error] ${message}`);
      stateHub.log("error", message);
    }
  };
}
