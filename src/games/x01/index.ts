/**
 * X01 Game Module - registration and exports
 *
 * This module registers the X01 game (301/501) with the game registry.
 * Import this module to make X01 available in the game selection.
 */

import { gameRegistry } from "../registry";
import { X01Game } from "./X01Game";
import { X01ConfigView } from "./X01ConfigView";
import { X01PlayView } from "./X01PlayView";
import type { X01Config } from "./types";
import type { Game } from "../types";
import type { StatisticsStore } from "../../stores/StatisticsStore";
import { createMatchId, createMatchRecord } from "./matchHistory";

/** Register X01 game in the global registry */
gameRegistry.register<X01Config>({
  id: "x01",
  name: "X01",
  description: "Classic countdown (301/501)",
  minPlayers: 1,
  maxPlayers: 8,
  defaultConfig: { variant: 501, outRule: "double", legs: 1 },
  ConfigComponent: X01ConfigView,
  PlayComponent: X01PlayView,
  createGame: (players, config) => new X01Game(players, config),
  recordStats: async (game: Game, statisticsStore: unknown) => {
    const store = statisticsStore as StatisticsStore;
    await store.recordMatch(createMatchRecord(game as X01Game, createMatchId(), Date.now()));
  },
});

// Re-export for direct usage
export { X01Game } from "./X01Game";
export { X01ConfigView } from "./X01ConfigView";
export { X01PlayView } from "./X01PlayView";
export { X01ScoreDisplay } from "./X01ScoreDisplay";
export { X01CheckoutDisplay } from "./X01CheckoutDisplay";
export { X01Statistics } from "./X01Statistics";
export { calculateX01PlayerStats, createEmptyX01Stats } from "./statistics";
export {
  buildLegRounds,
  calculateDetailedStats,
  collectPlayerLegs,
  createMatchId,
  createMatchRecord,
  summarizeMatch,
} from "./matchHistory";
export { getCheckoutSuggestion, calculateCheckout, COMMON_CHECKOUTS } from "./checkout";
export type {
  X01Config,
  X01Variant,
  OutRule,
  X01State,
  X01PlayerScore,
  VisitRecord,
  CompletedLeg,
  CheckoutSuggestion,
  X01PlayerStats,
  X01AllTimePlayerStats,
} from "./types";
