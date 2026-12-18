/**
 * React context and hook for accessing MobX stores
 */

import { createContext, useContext, type ReactNode } from "react";
import { RootStore } from "../stores/RootStore";

// Create a singleton instance
const rootStore = new RootStore();

// Create context
const StoreContext = createContext<RootStore | null>(null);

// Provider component
interface StoreProviderProps {
  children: ReactNode;
  /** Stores to provide instead of the app-wide instance (used by tests) */
  store?: RootStore;
}

export function StoreProvider({ children, store = rootStore }: StoreProviderProps): ReactNode {
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

// Hook to access stores
export function useStores(): RootStore {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStores must be used within a StoreProvider");
  }
  return context;
}

// Convenience hooks for individual stores
export function usePlayerSetupStore(): RootStore["playerSetupStore"] {
  return useStores().playerSetupStore;
}

export function useGameStore(): RootStore["gameStore"] {
  return useStores().gameStore;
}

export function useUIStore(): RootStore["uiStore"] {
  return useStores().uiStore;
}

export function usePresetStore(): RootStore["presetStore"] {
  return useStores().presetStore;
}

export function useStatisticsStore(): RootStore["statisticsStore"] {
  return useStores().statisticsStore;
}

export function useSavePresetModel(): RootStore["savePresetModel"] {
  return useStores().savePresetModel;
}

export function useStatisticsViewModel(): RootStore["statisticsViewModel"] {
  return useStores().statisticsViewModel;
}
