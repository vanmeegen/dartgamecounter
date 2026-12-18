/**
 * Tests for X01 match history: detailed statistics and leg breakdowns
 */

import { describe, expect, test } from "bun:test";
import {
  buildLegRounds,
  calculateDetailedStats,
  collectPlayerLegs,
  createMatchId,
  createMatchRecord,
  summarizeMatch,
} from "../matchHistory";
import { X01Game } from "../X01Game";
import type { CompletedLeg, VisitRecord, X01MatchRecord, X01PlayerLeg } from "../types";
import type { Dart } from "../../../types";
import { getDartValue } from "../../../types/dart.types";

function parseDart(token: string): Dart {
  if (token === "M") return { segment: 0, multiplier: 1 };
  if (token === "Bull") return { segment: 50, multiplier: 1 };
  if (token.startsWith("T")) return { segment: Number(token.slice(1)), multiplier: 3 };
  if (token.startsWith("D")) return { segment: Number(token.slice(1)), multiplier: 2 };
  return { segment: Number(token), multiplier: 1 };
}

/** Build a visit record from a route like "T20 T11 D14". */
function visit(playerId: string, route: string, scoreAfter: number, busted = false): VisitRecord {
  const darts = route.split(" ").map(parseDart);
  const total = darts.reduce((sum, dart) => sum + getDartValue(dart), 0);
  return { playerId, visit: { darts, total, busted }, scoreAfter };
}

/** 301 double out: "a" wins in 6 darts with a 121 finish. */
const LEG_ONE: CompletedLeg = {
  legNumber: 1,
  winnerId: "a",
  visitHistory: [
    visit("a", "T20 T20 T20", 121),
    visit("b", "20 20 20", 241),
    visit("a", "T20 T11 D14", 0),
  ],
};

/** 301 double out: "b" wins in 9 darts, "a" busts on 40. */
const LEG_TWO: CompletedLeg = {
  legNumber: 2,
  winnerId: "b",
  visitHistory: [
    visit("b", "T20 T20 T20", 121),
    visit("a", "T20 T20 T20", 121),
    visit("b", "T20 1 M", 60),
    visit("a", "T20 20 1", 40),
    visit("b", "20 M D20", 0),
    visit("a", "20 20", 40, true),
  ],
};

function playerLegs(playerId: string, legs: CompletedLeg[]): X01PlayerLeg[] {
  return legs.map((leg) => ({ playerId, variant: 301, outRule: "double", leg }));
}

const MATCH: X01MatchRecord = {
  id: "m1",
  gameType: "x01",
  playedAt: 1000,
  variant: 301,
  outRule: "double",
  legsToWin: 2,
  players: [
    { id: "a", name: "Alice" },
    { id: "b", name: "Bob" },
  ],
  winnerId: null,
  legs: [LEG_ONE, LEG_TWO],
};

describe("calculateDetailedStats", () => {
  test("returns empty statistics without legs", () => {
    const stats = calculateDetailedStats([]);
    expect(stats.legsPlayed).toBe(0);
    expect(stats.average).toBeNull();
    expect(stats.first9Average).toBeNull();
    expect(stats.checkoutPercent).toBeNull();
    expect(stats.bestLeg).toBeNull();
    expect(stats.highestCheckout).toBeNull();
  });

  test("calculates average, best leg and highest checkout of a won leg", () => {
    const stats = calculateDetailedStats(playerLegs("a", [LEG_ONE]));
    expect(stats.legsPlayed).toBe(1);
    expect(stats.legsWon).toBe(1);
    expect(stats.totalDarts).toBe(6);
    expect(stats.totalPoints).toBe(301);
    expect(stats.average).toBeCloseTo(150.5);
    expect(stats.bestLeg).toBe(6);
    expect(stats.dartsPerLeg).toBe(6);
    expect(stats.highestCheckout).toBe(121);
    expect(stats.highestVisit).toBe(180);
  });

  test("counts a dart at a one-dart finish as checkout attempt", () => {
    const stats = calculateDetailedStats(playerLegs("a", [LEG_ONE]));
    // Only the last dart (28 left, D14) was a dart at a finish.
    expect(stats.checkoutAttempts).toBe(1);
    expect(stats.checkoutHits).toBe(1);
    expect(stats.checkoutPercent).toBe(100);
  });

  test("counts missed darts at a double and busts", () => {
    const stats = calculateDetailedStats(playerLegs("a", [LEG_TWO]));
    // On 40: first dart at D20 hits single 20, second dart at D10 busts.
    expect(stats.checkoutAttempts).toBe(2);
    expect(stats.checkoutHits).toBe(0);
    expect(stats.checkoutPercent).toBe(0);
    expect(stats.busts).toBe(1);
    expect(stats.totalDarts).toBe(8);
    expect(stats.totalPoints).toBe(261);
    expect(stats.legsWon).toBe(0);
    expect(stats.bestLeg).toBeNull();
  });

  test("counts attempts across a visit that ends with the checkout", () => {
    const stats = calculateDetailedStats(playerLegs("b", [LEG_TWO]));
    // 60 left: 20 (40 left), miss at D20, D20 hits.
    expect(stats.checkoutAttempts).toBe(2);
    expect(stats.checkoutHits).toBe(1);
    expect(stats.checkoutPercent).toBe(50);
    expect(stats.highestCheckout).toBe(60);
  });

  test("calculates the first nine average from the first three visits of each leg", () => {
    const fourVisits: CompletedLeg = {
      legNumber: 1,
      winnerId: null,
      visitHistory: [
        visit("a", "20 20 20", 441),
        visit("a", "20 20 20", 381),
        visit("a", "T20 T20 T20", 201),
        visit("a", "1 1 1", 198),
      ],
    };
    const stats = calculateDetailedStats([
      { playerId: "a", variant: 501, outRule: "double", leg: fourVisits },
    ]);
    expect(stats.first9Average).toBeCloseTo(100);
    expect(stats.average).toBeCloseTo(75.75);
  });

  test("sorts scoring visits into exclusive score bands", () => {
    const stats = calculateDetailedStats(playerLegs("a", [LEG_ONE, LEG_TWO]));
    const band = (label: string): number =>
      stats.scoreBands.find((b) => b.label === label)?.count ?? -1;
    expect(band("180")).toBe(2);
    expect(band("140+")).toBe(0);
    expect(band("100+")).toBe(1);
    expect(band("60+")).toBe(1);
    expect(band("40+")).toBe(0);
    expect(band("< 40")).toBe(0);
    expect(stats.visits).toBe(5);
  });

  test("splits darts by the kind of field hit", () => {
    const stats = calculateDetailedStats(playerLegs("b", [LEG_ONE, LEG_TWO]));
    expect(stats.hits).toEqual({ singles: 5, doubles: 1, triples: 4, bulls: 0, misses: 2 });
  });

  test("counts both bull fields as bulls", () => {
    const leg: CompletedLeg = {
      legNumber: 1,
      winnerId: null,
      visitHistory: [visit("a", "25 Bull 20", 406)],
    };
    const stats = calculateDetailedStats([{ playerId: "a", variant: 501, outRule: "double", leg }]);
    expect(stats.hits.bulls).toBe(2);
    expect(stats.hits.singles).toBe(1);
  });

  test("with single out every reachable score is a checkout attempt", () => {
    const leg: CompletedLeg = {
      legNumber: 1,
      winnerId: "a",
      visitHistory: [visit("a", "T20 T20 T20", 121), visit("a", "T20 T20 1", 0)],
    };
    const stats = calculateDetailedStats([{ playerId: "a", variant: 301, outRule: "single", leg }]);
    // 121 and 61 need more than one dart; only the last dart on 1 is an attempt.
    expect(stats.checkoutAttempts).toBe(1);
    expect(stats.checkoutHits).toBe(1);
  });
});

describe("collectPlayerLegs", () => {
  test("collects the legs of a player by name across matches", () => {
    const second: X01MatchRecord = {
      ...MATCH,
      id: "m2",
      variant: 501,
      players: [
        { id: "x", name: "Bob" },
        { id: "y", name: "Alice" },
      ],
      legs: [{ legNumber: 1, winnerId: "y", visitHistory: [] }],
    };
    const legs = collectPlayerLegs([MATCH, second], "Alice");
    expect(legs).toHaveLength(3);
    expect(legs.map((l) => l.playerId)).toEqual(["a", "a", "y"]);
    expect(legs[2].variant).toBe(501);
  });

  test("skips matches the player did not take part in", () => {
    expect(collectPlayerLegs([MATCH], "Carol")).toHaveLength(0);
  });
});

describe("summarizeMatch", () => {
  test("returns one summary per player in match order", () => {
    const summaries = summarizeMatch({ ...MATCH, winnerId: "b" });
    expect(summaries.map((s) => s.player.name)).toEqual(["Alice", "Bob"]);
    expect(summaries.map((s) => s.isWinner)).toEqual([false, true]);
    expect(summaries[0].stats.legsWon).toBe(1);
    expect(summaries[1].stats.legsWon).toBe(1);
    expect(summaries[1].stats.totalDarts).toBe(12);
  });
});

describe("buildLegRounds", () => {
  test("lines up the visits of all players round by round", () => {
    const rounds = buildLegRounds(LEG_TWO, MATCH.players);
    expect(rounds).toHaveLength(3);
    expect(rounds[0].round).toBe(1);
    expect(rounds[0].cells.map((c) => c?.scoreAfter)).toEqual([121, 121]);
    expect(rounds[2].cells.map((c) => c?.visit.busted)).toEqual([true, false]);
  });

  test("leaves the cell empty when the leg ended before a player's turn", () => {
    const rounds = buildLegRounds(LEG_ONE, MATCH.players);
    expect(rounds).toHaveLength(2);
    expect(rounds[1].cells[0]?.scoreAfter).toBe(0);
    expect(rounds[1].cells[1]).toBeNull();
  });
});

describe("createMatchRecord", () => {
  test("captures config, players, winner and all legs of a finished game", () => {
    const game = new X01Game(
      [
        { id: "a", name: "Alice" },
        { id: "b", name: "Bob" },
      ],
      { variant: 301, outRule: "single", legs: 1 }
    );
    const throwVisit = (route: string): void =>
      route.split(" ").forEach((t) => game.recordThrow(parseDart(t)));
    throwVisit("T20 T20 T20");
    throwVisit("20 20 20");
    throwVisit("T20 T20 1");

    const record = createMatchRecord(game, "id-1", 42);
    expect(record).toEqual({
      id: "id-1",
      gameType: "x01",
      playedAt: 42,
      variant: 301,
      outRule: "single",
      legsToWin: 1,
      players: [
        { id: "a", name: "Alice" },
        { id: "b", name: "Bob" },
      ],
      winnerId: "a",
      legs: game.getAllCompletedLegs(),
    });
    expect(record.legs).toHaveLength(1);
  });

  test("contains plain data that IndexedDB can store", () => {
    const game = new X01Game([{ id: "a", name: "Alice" }], {
      variant: 301,
      outRule: "single",
      legs: 1,
    });
    ["T20", "T20", "T20", "T20", "T20", "1"].forEach((t) => game.recordThrow(parseDart(t)));

    // The game state is observable; observable proxies cannot be cloned into the database.
    const record = createMatchRecord(game, "id-1", 42);
    expect(() => structuredClone(record)).not.toThrow();
    expect(structuredClone(record).legs[0].visitHistory).toHaveLength(2);
  });
});

describe("createMatchId", () => {
  test("creates a different id every time", () => {
    expect(createMatchId()).not.toBe(createMatchId());
  });

  test("works without crypto.randomUUID (page opened over plain http)", () => {
    const original = crypto.randomUUID;
    Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true });
    try {
      const first = createMatchId();
      expect(first.length).toBeGreaterThan(8);
      expect(createMatchId()).not.toBe(first);
    } finally {
      Object.defineProperty(crypto, "randomUUID", { value: original, configurable: true });
    }
  });
});
