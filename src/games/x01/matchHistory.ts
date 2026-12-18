/**
 * X01 match history - turns stored matches into detailed statistics and
 * leg-by-leg breakdowns. Pure functions, no state.
 */

import type { Dart } from "../../types";
import { getDartValue } from "../../types/dart.types";
import { getCheckoutSuggestion } from "./checkout";
import type { X01Game } from "./X01Game";
import type {
  CompletedLeg,
  OutRule,
  VisitRecord,
  X01DetailedStats,
  X01HitSplit,
  X01LegRound,
  X01MatchPlayer,
  X01MatchPlayerSummary,
  X01MatchRecord,
  X01PlayerLeg,
  X01ScoreBand,
} from "./types";

const FIRST_NINE_VISITS = 3;

/** Score ranges of a visit, highest first. Busted visits are not sorted in. */
const SCORE_BANDS: Omit<X01ScoreBand, "count">[] = [
  { label: "180", min: 180, max: 180 },
  { label: "140+", min: 140, max: 179 },
  { label: "100+", min: 100, max: 139 },
  { label: "60+", min: 60, max: 99 },
  { label: "40+", min: 40, max: 59 },
  { label: "< 40", min: 0, max: 39 },
];

/**
 * Create a unique id for a match. crypto.randomUUID only exists on pages
 * served over https or from localhost, so there is a fallback for plain http.
 */
export function createMatchId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/** Capture a game as a match record that can be stored. */
export function createMatchRecord(game: X01Game, id: string, playedAt: number): X01MatchRecord {
  return {
    id,
    gameType: "x01",
    playedAt,
    variant: game.config.variant,
    outRule: game.config.outRule,
    legsToWin: game.getLegsToWin(),
    players: game.players.map((player) => ({ id: player.id, name: player.name })),
    winnerId: game.getWinner()?.id ?? null,
    legs: game.getAllCompletedLegs().map(copyLeg),
  };
}

/**
 * Plain copy of a leg. The game state is observable, and observable objects
 * cannot be written to IndexedDB.
 */
function copyLeg(leg: CompletedLeg): CompletedLeg {
  return {
    legNumber: leg.legNumber,
    winnerId: leg.winnerId,
    visitHistory: leg.visitHistory.map(({ playerId, visit, scoreAfter }) => ({
      playerId,
      visit: {
        darts: visit.darts.map(({ segment, multiplier }) => ({ segment, multiplier })),
        total: visit.total,
        busted: visit.busted,
      },
      scoreAfter,
    })),
  };
}

/** All legs a player took part in, found by name (ids change from match to match). */
export function collectPlayerLegs(matches: X01MatchRecord[], playerName: string): X01PlayerLeg[] {
  return matches.flatMap((match) => {
    const player = match.players.find((p) => p.name === playerName);
    if (!player) return [];
    return match.legs.map((leg) => ({
      playerId: player.id,
      variant: match.variant,
      outRule: match.outRule,
      leg,
    }));
  });
}

function ratio(numerator: number, denominator: number, factor: number): number | null {
  return denominator > 0 ? (numerator / denominator) * factor : null;
}

function pointsOf(visits: VisitRecord[]): number {
  return visits.reduce((sum, v) => sum + (v.visit.busted ? 0 : v.visit.total), 0);
}

function dartsOf(visits: VisitRecord[]): number {
  return visits.reduce((sum, v) => sum + v.visit.darts.length, 0);
}

function scoreBefore(record: VisitRecord): number {
  return record.visit.busted ? record.scoreAfter : record.scoreAfter + record.visit.total;
}

function countHit(hits: X01HitSplit, dart: Dart): void {
  if (dart.segment === 0) hits.misses++;
  else if (dart.segment >= 25) hits.bulls++;
  else if (dart.multiplier === 3) hits.triples++;
  else if (dart.multiplier === 2) hits.doubles++;
  else hits.singles++;
}

interface CheckoutCount {
  attempts: number;
  hits: number;
}

/**
 * Count the darts of a visit that were thrown at a score one dart could finish,
 * and whether one of them did.
 */
function countCheckoutDarts(record: VisitRecord, outRule: OutRule): CheckoutCount {
  const count: CheckoutCount = { attempts: 0, hits: 0 };
  let remaining = scoreBefore(record);
  record.visit.darts.forEach((dart, index) => {
    if (getCheckoutSuggestion(remaining, 1, outRule)) count.attempts++;
    remaining -= getDartValue(dart);
    const isLastDart = index === record.visit.darts.length - 1;
    if (isLastDart && remaining === 0 && !record.visit.busted) count.hits++;
  });
  return count;
}

/** Calculate detailed statistics of one player over the given legs. */
export function calculateDetailedStats(legs: X01PlayerLeg[]): X01DetailedStats {
  const scoreBands: X01ScoreBand[] = SCORE_BANDS.map((band) => ({ ...band, count: 0 }));
  const hits: X01HitSplit = { singles: 0, doubles: 0, triples: 0, bulls: 0, misses: 0 };
  let legsWon = 0;
  let totalDarts = 0;
  let totalPoints = 0;
  let visits = 0;
  let firstNineDarts = 0;
  let firstNinePoints = 0;
  let checkoutAttempts = 0;
  let checkoutHits = 0;
  let highestCheckout: number | null = null;
  let highestVisit = 0;
  let bestLeg: number | null = null;
  let dartsInWonLegs = 0;
  let busts = 0;

  for (const { playerId, outRule, leg } of legs) {
    const playerVisits = leg.visitHistory.filter((v) => v.playerId === playerId);
    const legDarts = dartsOf(playerVisits);
    const firstNine = playerVisits.slice(0, FIRST_NINE_VISITS);

    visits += playerVisits.length;
    totalDarts += legDarts;
    totalPoints += pointsOf(playerVisits);
    firstNineDarts += dartsOf(firstNine);
    firstNinePoints += pointsOf(firstNine);

    for (const record of playerVisits) {
      record.visit.darts.forEach((dart) => countHit(hits, dart));
      const checkout = countCheckoutDarts(record, outRule);
      checkoutAttempts += checkout.attempts;
      checkoutHits += checkout.hits;

      if (record.visit.busted) {
        busts++;
        continue;
      }
      const total = record.visit.total;
      highestVisit = Math.max(highestVisit, total);
      const band = scoreBands.find((b) => total >= b.min && total <= b.max);
      if (band) band.count++;
    }

    if (leg.winnerId === playerId) {
      legsWon++;
      dartsInWonLegs += legDarts;
      bestLeg = Math.min(bestLeg ?? legDarts, legDarts);
      const finish = playerVisits.at(-1)?.visit.total ?? 0;
      highestCheckout = Math.max(highestCheckout ?? finish, finish);
    }
  }

  return {
    legsPlayed: legs.length,
    legsWon,
    totalDarts,
    totalPoints,
    visits,
    average: ratio(totalPoints, totalDarts, 3),
    first9Average: ratio(firstNinePoints, firstNineDarts, 3),
    checkoutAttempts,
    checkoutHits,
    checkoutPercent: ratio(checkoutHits, checkoutAttempts, 100),
    highestCheckout,
    highestVisit,
    bestLeg,
    dartsPerLeg: ratio(dartsInWonLegs, legsWon, 1),
    busts,
    scoreBands,
    hits,
  };
}

/** Statistics of every player of a match, in match player order. */
export function summarizeMatch(match: X01MatchRecord): X01MatchPlayerSummary[] {
  return match.players.map((player) => ({
    player,
    isWinner: match.winnerId === player.id,
    stats: calculateDetailedStats(collectPlayerLegs([match], player.name)),
  }));
}

/** Line up the visits of a leg round by round, one cell per player. */
export function buildLegRounds(leg: CompletedLeg, players: X01MatchPlayer[]): X01LegRound[] {
  const visitsByPlayer = players.map((player) =>
    leg.visitHistory.filter((v) => v.playerId === player.id)
  );
  const roundCount = Math.max(0, ...visitsByPlayer.map((visits) => visits.length));
  return Array.from({ length: roundCount }, (_, index) => ({
    round: index + 1,
    cells: visitsByPlayer.map((visits) => visits[index] ?? null),
  }));
}
