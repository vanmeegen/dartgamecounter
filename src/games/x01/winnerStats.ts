/**
 * Rows of the statistics table in the X01 winner dialog: one row per figure,
 * one value per player. The average comes first and is highlighted.
 */

import type { X01AllTimePlayerStats, X01PlayerStats } from "./types";
import { formatNumber } from "./X01PresentationModel";

export interface WinnerStatsRow {
  label: string;
  /** One value per player, in the order of the player names */
  values: string[];
  /** The row the eye should find first */
  highlight?: boolean;
}

const NONE = "-";

/** The figures both the current game and the all-time totals have */
interface VisitFigures {
  totalDarts: number;
  highestVisit: number;
  bestLeg: number | null;
  visits60Plus: number;
  visits100Plus: number;
  visits140Plus: number;
  visits180: number;
}

interface RowSpec<T> {
  label: string;
  highlight?: boolean;
  value: (stats: T) => string;
}

function optional(value: number | null, decimals: number): string {
  return value === null ? NONE : formatNumber(value, decimals);
}

function average<T extends VisitFigures>(value: (stats: T) => number | null): RowSpec<T> {
  return { label: "Average", highlight: true, value: (stats) => optional(value(stats), 2) };
}

function sharedRows<T extends VisitFigures>(
  dartsPerLeg: (stats: T) => number | null
): RowSpec<T>[] {
  return [
    { label: "Darts/Leg", value: (stats) => optional(dartsPerLeg(stats), 1) },
    { label: "Best Leg", value: (stats) => optional(stats.bestLeg, 0) },
    { label: "Best Visit", value: (stats) => stats.highestVisit.toString() },
    { label: "60+", value: (stats) => stats.visits60Plus.toString() },
    { label: "100+", value: (stats) => stats.visits100Plus.toString() },
    { label: "140+", value: (stats) => stats.visits140Plus.toString() },
    { label: "180", value: (stats) => stats.visits180.toString() },
    { label: "Darts", value: (stats) => stats.totalDarts.toString() },
  ];
}

function buildRows<T>(
  playerNames: string[],
  stats: Map<string, T | null>,
  specs: RowSpec<T>[]
): WinnerStatsRow[] {
  return specs.map(({ label, highlight, value }) => ({
    label,
    ...(highlight && { highlight }),
    values: playerNames.map((name) => {
      const playerStats = stats.get(name);
      return playerStats ? value(playerStats) : NONE;
    }),
  }));
}

/** Figures of the running game. */
export function buildGameStatsRows(
  playerNames: string[],
  stats: Map<string, X01PlayerStats>
): WinnerStatsRow[] {
  return buildRows(playerNames, stats, [
    average((s) => s.average),
    { label: "Legs", value: (s) => `${s.legsWon} / ${s.legsPlayed}` },
    ...sharedRows<X01PlayerStats>((s) => s.dartsPerLeg),
  ]);
}

/** Figures over all games ever recorded. */
export function buildAllTimeStatsRows(
  playerNames: string[],
  stats: Map<string, X01AllTimePlayerStats | null>
): WinnerStatsRow[] {
  return buildRows(playerNames, stats, [
    average((s) => (s.totalDarts === 0 ? null : (s.totalPointsScored / s.totalDarts) * 3)),
    { label: "Spiele", value: (s) => `${s.gamesWon} / ${s.gamesPlayed}` },
    { label: "Legs", value: (s) => `${s.legsWon} / ${s.legsPlayed}` },
    ...sharedRows<X01AllTimePlayerStats>((s) =>
      s.wonLegCount === 0 ? null : s.totalDartsInWonLegs / s.wonLegCount
    ),
  ]);
}
