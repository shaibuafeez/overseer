declare module "@evefrontier/dapp-kit" {
  import type { ComponentType, ReactNode } from "react";
  import type { QueryClient } from "@tanstack/react-query";

  export interface AssemblyShape {
    id?: string;
    name?: string;
    type?: string;
    typeDetails?: {
      name?: string;
    };
  }

  export interface AssemblyOwnerShape {
    id?: string;
    name?: string;
    address?: string;
  }

  export interface ConnectionState {
    currentAccount?: {
      address?: string;
    } | null;
    walletAddress?: string;
    hasEveVault: boolean;
    isConnected: boolean;
    handleConnect: () => void;
    handleDisconnect: () => void;
  }

  export interface SmartObjectState {
    tenant: string;
    assembly: AssemblyShape | null;
    assemblyOwner: AssemblyOwnerShape | null;
    loading: boolean;
    error: string | null;
    refetch: () => Promise<void>;
  }

  export const EveFrontierProvider: ComponentType<{
    children: ReactNode;
    queryClient: QueryClient;
  }>;

  export function useConnection(): ConnectionState;
  export function useSmartObject(): SmartObjectState;
  export function abbreviateAddress(
    value?: string,
    precision?: number,
    expanded?: boolean
  ): string;
}
