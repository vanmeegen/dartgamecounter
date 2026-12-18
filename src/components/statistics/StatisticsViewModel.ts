/**
 * StatisticsViewModel - presentation model of the statistics screens.
 * Holds the selection state (player, range, tab, opened match and leg) and
 * derives everything the views display from the stored matches.
 */

import { makeAutoObservable } from "mobx";
import { formatDart } from "../../types/dart.types";
import {
  buildLegRounds,
  calculateDetailedStats,
  collectPlayerLegs,
  summarizeMatch,
} from "../../games/x01/matchHistory";
import { formatNumber } from "../../games/x01/X01PresentationModel";
import type {
  CompletedLeg,
  X01AllTimePlayerStats,
  X01DetailedStats,
  X01MatchPlayerSummary,
  X01MatchRecord,
  X01RoundCell,
} from "../../games/x01/types";

const GAME_TYPE = "x01";
const NO_VALUE = "–";
/** Score bands shown in the player comparison of a match */
const COMPARED_SCORE_BANDS = ["180", "140+", "100+", "60+"];

export type StatsRange = 10 | 20 | "all";
export type StatsTab = "overview" | "matches";
export type MatchResult = "win" | "loss" | "open";

export const STATS_RANGES: StatsRange[] = [10, 20, "all"];

/** The part of the statistics store this model reads from */
export interface StatisticsSource {
  matches: X01MatchRecord[];
  getPlayerStats(gameType: string, playerName: string): Record<string, unknown> | null;
  getPlayersWithStats(gameType: string): string[];
}

/** Average and First 9 lead the key figures */
const HERO_TILE_COUNT = 2;

export interface StatTile {
  label: string;
  value: string;
  /** Small print under the value, e.g. the numbers behind a percentage */
  detail?: string;
}

export interface StatRow {
  label: string;
  value: string;
}

export interface ComparisonRow {
  label: string;
  values: string[];
}

export interface TrendPoint {
  matchId: string;
  date: string;
  value: number;
}

export interface ShareBar {
  label: string;
  count: number;
  /** Share of the total in percent (0-100) */
  percent: number;
}

export interface MatchListRow {
  id: string;
  date: string;
  /** e.g. "501 Double Out" */
  game: string;
  opponents: string;
  result: MatchResult;
  /** Legs won by the player and by the best opponent, e.g. "3 : 1" */
  legs: string;
  average: string;
}

export interface RoundCellView {
  darts: string;
  scored: string;
  remaining: string;
  busted: boolean;
}

export interface RoundView {
  round: number;
  cells: (RoundCellView | null)[];
}

export interface LegView {
  legNumber: number;
  winnerName: string;
  /** Darts and average of each player, in match player order */
  playerLines: string[];
  isExpanded: boolean;
  rounds: RoundView[];
}

export interface MatchDetailView {
  id: string;
  date: string;
  game: string;
  format: string;
  playerNames: string[];
  winnerName: string | null;
  comparison: ComparisonRow[];
  legs: LegView[];
}

function formatOptional(value: number | null, decimals = 0, suffix = ""): string {
  return value === null ? NO_VALUE : `${formatNumber(value, decimals)}${suffix}`;
}

function formatPositive(value: number): string {
  return value > 0 ? value.toString() : NO_VALUE;
}

const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
};
const TIME_FORMAT: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

/** Day of a match, e.g. "18.12.26" */
export function formatMatchDay(playedAt: number): string {
  return new Intl.DateTimeFormat("de-DE", DAY_FORMAT).format(new Date(playedAt));
}

/** Day and time of a match, e.g. "18.12.26, 19:30" */
export function formatMatchDate(playedAt: number): string {
  return new Intl.DateTimeFormat("de-DE", { ...DAY_FORMAT, ...TIME_FORMAT }).format(
    new Date(playedAt)
  );
}

function formatGame(match: X01MatchRecord): string {
  return `${match.variant} ${match.outRule === "double" ? "Double Out" : "Single Out"}`;
}

function formatCheckoutDetail(stats: X01DetailedStats): string {
  return `${stats.checkoutHits} von ${stats.checkoutAttempts} Darts`;
}

function toShareBars(entries: { label: string; count: number }[]): ShareBar[] {
  const total = entries.reduce((sum, entry) => sum + entry.count, 0);
  return entries.map(({ label, count }) => ({
    label,
    count,
    percent: total > 0 ? (count / total) * 100 : 0,
  }));
}

function toRoundCell(cell: X01RoundCell): RoundCellView | null {
  if (!cell) return null;
  return {
    darts: cell.visit.darts.map(formatDart).join(" "),
    scored: cell.visit.busted ? "Bust" : cell.visit.total.toString(),
    remaining: cell.scoreAfter.toString(),
    busted: cell.visit.busted,
  };
}

function matchResult(match: X01MatchRecord, playerName: string): MatchResult {
  if (match.winnerId === null) return "open";
  const player = match.players.find((p) => p.name === playerName);
  return player?.id === match.winnerId ? "win" : "loss";
}

function comparisonRows(summaries: X01MatchPlayerSummary[]): ComparisonRow[] {
  const row = (label: string, format: (stats: X01DetailedStats) => string): ComparisonRow => ({
    label,
    values: summaries.map((summary) => format(summary.stats)),
  });
  return [
    row("Legs", (s) => s.legsWon.toString()),
    row("Average", (s) => formatOptional(s.average, 1)),
    row("First 9", (s) => formatOptional(s.first9Average, 1)),
    row("Checkout", (s) => formatOptional(s.checkoutPercent, 0, " %")),
    row("Darts auf Finish", (s) => `${s.checkoutHits} / ${s.checkoutAttempts}`),
    row("High Finish", (s) => formatOptional(s.highestCheckout)),
    row("Best Leg (Darts)", (s) => formatOptional(s.bestLeg)),
    row("Höchste Aufnahme", (s) => formatPositive(s.highestVisit)),
    ...COMPARED_SCORE_BANDS.map((label) =>
      row(label, (s) => (s.scoreBands.find((band) => band.label === label)?.count ?? 0).toString())
    ),
    row("Busts", (s) => s.busts.toString()),
    row("Darts", (s) => s.totalDarts.toString()),
  ];
}

export class StatisticsViewModel {
  selectedPlayer: string | null = null;
  range: StatsRange = 10;
  tab: StatsTab = "overview";
  selectedMatchId: string | null = null;
  expandedLeg: number | null = null;
  selectedTrendIndex: number | null = null;

  constructor(private readonly source: StatisticsSource) {
    makeAutoObservable(this);
  }

  selectPlayer(name: string): void {
    this.selectedPlayer = name;
    this.selectedTrendIndex = null;
  }

  setRange(range: StatsRange): void {
    this.range = range;
    this.selectedTrendIndex = null;
  }

  setTab(tab: StatsTab): void {
    this.tab = tab;
  }

  openMatch(matchId: string): void {
    this.selectedMatchId = matchId;
    this.expandedLeg = null;
  }

  closeMatch(): void {
    this.selectedMatchId = null;
    this.expandedLeg = null;
  }

  toggleLeg(legNumber: number): void {
    this.expandedLeg = this.expandedLeg === legNumber ? null : legNumber;
  }

  /** Select the trend point closest to a tap at `fraction` (0-1) of the plot width. */
  selectTrendPointAt(fraction: number): void {
    const last = this.trend.length - 1;
    if (last < 0) return;
    const index = Math.round(Math.min(Math.max(fraction, 0), 1) * last);
    this.toggleTrendPoint(index);
  }

  toggleTrendPoint(index: number): void {
    this.selectedTrendIndex = this.selectedTrendIndex === index ? null : index;
  }

  /** Everyone with a stored match or all-time totals, in alphabetical order. */
  get playerNames(): string[] {
    const names = new Set(this.source.getPlayersWithStats(GAME_TYPE));
    for (const match of this.source.matches) {
      match.players.forEach((player) => names.add(player.name));
    }
    return [...names].sort((a, b) => a.localeCompare(b, "de"));
  }

  get activePlayer(): string | null {
    const names = this.playerNames;
    if (this.selectedPlayer !== null && names.includes(this.selectedPlayer)) {
      return this.selectedPlayer;
    }
    return names[0] ?? null;
  }

  /** All stored matches of the active player, newest first. */
  get playerMatches(): X01MatchRecord[] {
    const player = this.activePlayer;
    return this.source.matches.filter((match) => match.players.some((p) => p.name === player));
  }

  /** The matches within the selected range, newest first. */
  get rangedMatches(): X01MatchRecord[] {
    return this.range === "all" ? this.playerMatches : this.playerMatches.slice(0, this.range);
  }

  get hasMatches(): boolean {
    return this.playerMatches.length > 0;
  }

  get rangeSummary(): string {
    const count = this.rangedMatches.length;
    return `${count} ${count === 1 ? "Spiel" : "Spiele"} ausgewertet`;
  }

  get stats(): X01DetailedStats {
    return calculateDetailedStats(collectPlayerLegs(this.rangedMatches, this.activePlayer ?? ""));
  }

  get tiles(): StatTile[] {
    const stats = this.stats;
    const results = this.rangedMatches.map((match) => matchResult(match, this.activePlayer ?? ""));
    const decided = results.filter((result) => result !== "open").length;
    const won = results.filter((result) => result === "win").length;
    return [
      { label: "Average", value: formatOptional(stats.average, 1) },
      { label: "First 9", value: formatOptional(stats.first9Average, 1) },
      {
        label: "Checkout-Quote",
        value: formatOptional(stats.checkoutPercent, 0, " %"),
        detail: formatCheckoutDetail(stats),
      },
      {
        label: "Spiele gewonnen",
        value: formatOptional(decided > 0 ? (won / decided) * 100 : null, 0, " %"),
        detail: `${won} von ${decided}`,
      },
      {
        label: "Legs gewonnen",
        value: formatOptional(
          stats.legsPlayed > 0 ? (stats.legsWon / stats.legsPlayed) * 100 : null,
          0,
          " %"
        ),
        detail: `${stats.legsWon} von ${stats.legsPlayed}`,
      },
      { label: "Best Leg", value: formatOptional(stats.bestLeg, 0, " Darts") },
      { label: "Ø Darts pro Leg", value: formatOptional(stats.dartsPerLeg, 1) },
      { label: "High Finish", value: formatOptional(stats.highestCheckout) },
      { label: "Höchste Aufnahme", value: formatPositive(stats.highestVisit) },
      { label: "Busts", value: stats.busts.toString() },
    ];
  }

  /** The two averages, shown large at the top. */
  get heroTiles(): StatTile[] {
    return this.tiles.slice(0, HERO_TILE_COUNT);
  }

  /** All other key figures, shown compactly below. */
  get detailTiles(): StatTile[] {
    return this.tiles.slice(HERO_TILE_COUNT);
  }

  /** Match averages in the selected range, oldest first. */
  get trend(): TrendPoint[] {
    const player = this.activePlayer ?? "";
    return [...this.rangedMatches].reverse().flatMap((match) => {
      const average = calculateDetailedStats(collectPlayerLegs([match], player)).average;
      if (average === null) return [];
      return [{ matchId: match.id, date: formatMatchDate(match.playedAt), value: average }];
    });
  }

  get selectedTrendPoint(): TrendPoint | null {
    return this.selectedTrendIndex === null ? null : (this.trend[this.selectedTrendIndex] ?? null);
  }

  get trendCaption(): string {
    const point = this.selectedTrendPoint;
    if (point) return `${point.date} · Average ${formatNumber(point.value, 1)}`;
    return "Punkt antippen für Details";
  }

  /** How the scoring visits are spread over the score ranges. */
  get scoreBands(): ShareBar[] {
    return toShareBars(this.stats.scoreBands);
  }

  /** How the darts are spread over the kinds of fields. */
  get hitSplit(): ShareBar[] {
    const hits = this.stats.hits;
    return toShareBars([
      { label: "Triple", count: hits.triples },
      { label: "Double", count: hits.doubles },
      { label: "Single", count: hits.singles },
      { label: "Bull / 25", count: hits.bulls },
      { label: "Daneben", count: hits.misses },
    ]);
  }

  get matchRows(): MatchListRow[] {
    const playerName = this.activePlayer ?? "";
    return this.rangedMatches.map((match) => {
      const summaries = summarizeMatch(match);
      const own = summaries.find((summary) => summary.player.name === playerName);
      const others = summaries.filter((summary) => summary !== own);
      const bestOpponentLegs = Math.max(0, ...others.map((summary) => summary.stats.legsWon));
      return {
        id: match.id,
        date: formatMatchDay(match.playedAt),
        game: formatGame(match),
        opponents:
          others.length > 0
            ? `gegen ${others.map((summary) => summary.player.name).join(", ")}`
            : "Training",
        result: matchResult(match, playerName),
        legs: `${own?.stats.legsWon ?? 0} : ${bestOpponentLegs}`,
        average: formatOptional(own?.stats.average ?? null, 1),
      };
    });
  }

  /** All-time totals, which also cover matches played before the history existed. */
  get lifetimeRows(): StatRow[] {
    const player = this.activePlayer;
    const totals = player
      ? (this.source.getPlayerStats(GAME_TYPE, player) as X01AllTimePlayerStats | null)
      : null;
    if (!totals) return [];
    return [
      {
        label: "Spiele (gewonnen / gespielt)",
        value: `${totals.gamesWon} / ${totals.gamesPlayed}`,
      },
      { label: "Legs (gewonnen / gespielt)", value: `${totals.legsWon} / ${totals.legsPlayed}` },
      { label: "Darts gesamt", value: totals.totalDarts.toString() },
      {
        label: "Average",
        value: formatOptional(
          totals.totalDarts > 0 ? (totals.totalPointsScored / totals.totalDarts) * 3 : null,
          2
        ),
      },
      {
        label: "Darts/Leg (gewonnen)",
        value: formatOptional(
          totals.wonLegCount > 0 ? totals.totalDartsInWonLegs / totals.wonLegCount : null,
          1
        ),
      },
      { label: "Best Leg", value: formatOptional(totals.bestLeg, 0, " Darts") },
      { label: "Höchste Aufnahme", value: formatPositive(totals.highestVisit) },
      { label: "180er", value: totals.visits180.toString() },
      { label: "140+", value: totals.visits140Plus.toString() },
      { label: "100+", value: totals.visits100Plus.toString() },
      { label: "60+", value: totals.visits60Plus.toString() },
    ];
  }

  get selectedMatch(): X01MatchRecord | null {
    return this.source.matches.find((match) => match.id === this.selectedMatchId) ?? null;
  }

  get matchDetail(): MatchDetailView | null {
    const match = this.selectedMatch;
    if (!match) return null;
    const summaries = summarizeMatch(match);
    const winner = match.players.find((player) => player.id === match.winnerId);
    return {
      id: match.id,
      date: formatMatchDate(match.playedAt),
      game: formatGame(match),
      format: `First to ${match.legsToWin}`,
      playerNames: match.players.map((player) => player.name),
      winnerName: winner?.name ?? null,
      comparison: comparisonRows(summaries),
      legs: match.legs.map((leg) => this.toLegView(match, leg)),
    };
  }

  private toLegView(match: X01MatchRecord, leg: CompletedLeg): LegView {
    const isExpanded = this.expandedLeg === leg.legNumber;
    const winner = match.players.find((player) => player.id === leg.winnerId);
    const legOnly: X01MatchRecord = { ...match, legs: [leg] };
    return {
      legNumber: leg.legNumber,
      winnerName: winner?.name ?? NO_VALUE,
      playerLines: summarizeMatch(legOnly).map(
        ({ player, stats }) =>
          `${player.name}: ${stats.totalDarts} Darts · Ø ${formatOptional(stats.average, 1)}`
      ),
      isExpanded,
      rounds: isExpanded
        ? buildLegRounds(leg, match.players).map(({ round, cells }) => ({
            round,
            cells: cells.map(toRoundCell),
          }))
        : [],
    };
  }
}
