/**
 * X01-specific type definitions
 */

import type { Dart, Visit } from "../../types";

export type X01Variant = 301 | 501;
export type OutRule = "single" | "double";

export interface X01Config {
  variant: X01Variant;
  outRule: OutRule;
  legs: number;
}

export interface VisitRecord {
  playerId: string;
  visit: Visit;
  scoreAfter: number;
}

export interface CompletedLeg {
  legNumber: number;
  winnerId: string | null;
  visitHistory: VisitRecord[];
}

export interface X01State {
  players: X01PlayerScore[];
  currentPlayerIndex: number;
  currentVisit: Visit;
  currentLeg: number;
  /** Index of the player who started the current leg (for rotation) */
  legStartingPlayerIndex: number;
  /** History of all visits for undo functionality */
  visitHistory: VisitRecord[];
  /** History of all completed legs (preserved across nextLeg calls) */
  completedLegs: CompletedLeg[];
  /** Match is finished (someone won enough legs) */
  finished: boolean;
  /** Current leg is finished (waiting for nextLeg call) */
  legFinished: boolean;
  winnerId: string | null;
}

export interface X01PlayerScore {
  playerId: string;
  score: number;
  legsWon: number;
}

export interface CheckoutSuggestion {
  darts: Dart[];
  description: string;
}

/** X01-specific per-game player stats */
export interface X01PlayerStats {
  legsPlayed: number;
  legsWon: number;
  totalDarts: number;
  totalPointsScored: number;
  average: number;
  dartsPerLeg: number | null;
  highestVisit: number;
  bestLeg: number | null;
  visits60Plus: number;
  visits100Plus: number;
  visits140Plus: number;
  visits180: number;
  totalDartsInWonLegs: number;
}

/** X01-specific all-time player stats (persisted in IndexedDB) */
export interface X01AllTimePlayerStats {
  playerName: string;
  gameType: "x01";
  gamesPlayed: number;
  gamesWon: number;
  legsPlayed: number;
  legsWon: number;
  totalDarts: number;
  totalPointsScored: number;
  highestVisit: number;
  bestLeg: number | null;
  visits60Plus: number;
  visits100Plus: number;
  visits140Plus: number;
  visits180: number;
  totalDartsInWonLegs: number;
  wonLegCount: number;
}

/** A player as recorded in a stored match */
export interface X01MatchPlayer {
  id: string;
  name: string;
}

/** A complete X01 match with all legs and visits (persisted in IndexedDB) */
export interface X01MatchRecord {
  id: string;
  gameType: "x01";
  /** Time the match was recorded (epoch milliseconds) */
  playedAt: number;
  variant: number;
  outRule: OutRule;
  legsToWin: number;
  players: X01MatchPlayer[];
  /** Winner of the match, or null if it was left before it was decided */
  winnerId: string | null;
  legs: CompletedLeg[];
}

/** One leg as played by one player, with the rules it was played under */
export interface X01PlayerLeg {
  playerId: string;
  variant: number;
  outRule: OutRule;
  leg: CompletedLeg;
}

/** Number of scoring visits within a score range */
export interface X01ScoreBand {
  label: string;
  min: number;
  max: number;
  count: number;
}

/** How a player's darts are spread over the kinds of fields */
export interface X01HitSplit {
  singles: number;
  doubles: number;
  triples: number;
  bulls: number;
  misses: number;
}

/** Detailed statistics of one player over any number of legs */
export interface X01DetailedStats {
  legsPlayed: number;
  legsWon: number;
  totalDarts: number;
  totalPoints: number;
  visits: number;
  /** Three-dart average, or null without darts */
  average: number | null;
  /** Three-dart average over the first three visits of each leg */
  first9Average: number | null;
  /** Darts thrown at a score that one dart could finish */
  checkoutAttempts: number;
  checkoutHits: number;
  checkoutPercent: number | null;
  highestCheckout: number | null;
  highestVisit: number;
  /** Fewest darts in a won leg */
  bestLeg: number | null;
  /** Average darts per won leg */
  dartsPerLeg: number | null;
  busts: number;
  scoreBands: X01ScoreBand[];
  hits: X01HitSplit;
}

/** One player's result in a stored match */
export interface X01MatchPlayerSummary {
  player: X01MatchPlayer;
  isWinner: boolean;
  stats: X01DetailedStats;
}

/** One player's visit in a round of a leg, or null if the leg ended before their turn */
export type X01RoundCell = VisitRecord | null;

/** One round of a leg: one cell per player, in match player order */
export interface X01LegRound {
  round: number;
  cells: X01RoundCell[];
}
