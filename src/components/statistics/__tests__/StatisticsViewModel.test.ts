/**
 * Tests for the statistics presentation model
 */

import { beforeEach, describe, expect, test } from "bun:test";
import { StatisticsViewModel, type StatisticsSource } from "../StatisticsViewModel";
import type { CompletedLeg, VisitRecord, X01MatchRecord } from "../../../games/x01/types";
import type { Dart } from "../../../types";
import { getDartValue } from "../../../types/dart.types";

function parseDart(token: string): Dart {
  if (token === "M") return { segment: 0, multiplier: 1 };
  if (token.startsWith("T")) return { segment: Number(token.slice(1)), multiplier: 3 };
  if (token.startsWith("D")) return { segment: Number(token.slice(1)), multiplier: 2 };
  return { segment: Number(token), multiplier: 1 };
}

function visit(playerId: string, route: string, scoreAfter: number, busted = false): VisitRecord {
  const darts = route.split(" ").map(parseDart);
  const total = darts.reduce((sum, dart) => sum + getDartValue(dart), 0);
  return { playerId, visit: { darts, total, busted }, scoreAfter };
}

/** 301 double out, won by `winner` in 6 darts while `loser` scores 60. */
function leg(legNumber: number, winner: string, loser: string): CompletedLeg {
  return {
    legNumber,
    winnerId: winner,
    visitHistory: [
      visit(winner, "T20 T20 T20", 121),
      visit(loser, "20 20 20", 241),
      visit(winner, "T20 T11 D14", 0),
    ],
  };
}

function match(
  id: string,
  playedAt: number,
  winnerId: string | null,
  legs: CompletedLeg[],
  second = "Bob"
): X01MatchRecord {
  return {
    id,
    gameType: "x01",
    playedAt,
    variant: 301,
    outRule: "double",
    legsToWin: 2,
    players: [
      { id: "a", name: "Alice" },
      { id: "b", name: second },
    ],
    winnerId,
    legs,
  };
}

function createSource(matches: X01MatchRecord[]): StatisticsSource {
  return {
    matches,
    getPlayerStats: (_gameType, playerName) =>
      playerName === "Zoe"
        ? {
            playerName: "Zoe",
            gameType: "x01",
            gamesPlayed: 4,
            gamesWon: 3,
            legsPlayed: 8,
            legsWon: 6,
            totalDarts: 300,
            totalPointsScored: 5000,
            highestVisit: 140,
            bestLeg: 15,
            visits60Plus: 20,
            visits100Plus: 5,
            visits140Plus: 1,
            visits180: 0,
            totalDartsInWonLegs: 120,
            wonLegCount: 6,
          }
        : null,
    getPlayersWithStats: () => ["Zoe"],
  };
}

describe("StatisticsViewModel", () => {
  // Newest first, as the store provides them.
  const matches = [
    match("m3", 3000, null, [leg(1, "b", "a")]),
    match("m2", 2000, "b", [leg(1, "b", "a"), leg(2, "b", "a")], "Carol"),
    match("m1", 1000, "a", [leg(1, "a", "b"), leg(2, "b", "a"), leg(3, "a", "b")]),
  ];
  let model: StatisticsViewModel;

  beforeEach(() => {
    model = new StatisticsViewModel(createSource(matches));
  });

  describe("player selection", () => {
    test("lists players from matches and all-time totals alphabetically", () => {
      expect(model.playerNames).toEqual(["Alice", "Bob", "Carol", "Zoe"]);
    });

    test("starts with the first player", () => {
      expect(model.activePlayer).toBe("Alice");
    });

    test("uses the selected player", () => {
      model.selectPlayer("Bob");
      expect(model.activePlayer).toBe("Bob");
      expect(model.playerMatches.map((m) => m.id)).toEqual(["m3", "m1"]);
    });

    test("falls back to the first player if the selection is unknown", () => {
      model.selectPlayer("Nobody");
      expect(model.activePlayer).toBe("Alice");
    });

    test("has no active player without any data", () => {
      const empty = new StatisticsViewModel({
        matches: [],
        getPlayerStats: (): null => null,
        getPlayersWithStats: (): string[] => [],
      });
      expect(empty.activePlayer).toBeNull();
      expect(empty.hasMatches).toBe(false);
      expect(empty.tiles[0]).toEqual({ label: "Average", value: "–" });
    });
  });

  describe("range", () => {
    const many = Array.from({ length: 25 }, (_, i) =>
      match(`m${i}`, 10000 - i, "a", [leg(1, "a", "b")])
    );

    test("defaults to the last 10 matches", () => {
      const ranged = new StatisticsViewModel(createSource(many));
      expect(ranged.rangedMatches).toHaveLength(10);
      expect(ranged.rangedMatches[0].id).toBe("m0");
      expect(ranged.rangeSummary).toBe("10 Spiele ausgewertet");
    });

    test("can show the last 20 or all matches", () => {
      const ranged = new StatisticsViewModel(createSource(many));
      ranged.setRange(20);
      expect(ranged.rangedMatches).toHaveLength(20);
      ranged.setRange("all");
      expect(ranged.rangedMatches).toHaveLength(25);
    });

    test("uses the singular for one match", () => {
      model.selectPlayer("Carol");
      expect(model.rangeSummary).toBe("1 Spiel ausgewertet");
    });
  });

  describe("overview", () => {
    test("leads with the two averages and keeps all other figures below", () => {
      expect(model.heroTiles.map((t) => t.label)).toEqual(["Average", "First 9"]);
      expect(model.detailTiles.map((t) => t.label)).toEqual([
        "Checkout-Quote",
        "Spiele gewonnen",
        "Legs gewonnen",
        "Best Leg",
        "Ø Darts pro Leg",
        "High Finish",
        "Höchste Aufnahme",
        "Busts",
      ]);
      expect([...model.heroTiles, ...model.detailTiles]).toEqual(model.tiles);
    });

    test("shows the key figures of the active player as tiles", () => {
      const tile = (label: string): string | undefined =>
        model.tiles.find((t) => t.label === label)?.value;
      // Alice: 2 won legs (301 in 6 darts), 4 lost legs (60 in 3 darts)
      // 842 points with 24 darts
      expect(tile("Average")).toBe("105,3");
      expect(tile("First 9")).toBe("105,3");
      expect(tile("Checkout-Quote")).toBe("100 %");
      expect(tile("Best Leg")).toBe("6 Darts");
      expect(tile("High Finish")).toBe("121");
      expect(tile("Höchste Aufnahme")).toBe("180");
    });

    test("counts only decided matches for the win rate", () => {
      const wins = model.tiles.find((t) => t.label === "Spiele gewonnen");
      expect(wins).toEqual({ label: "Spiele gewonnen", value: "50 %", detail: "1 von 2" });
      const legs = model.tiles.find((t) => t.label === "Legs gewonnen");
      expect(legs).toEqual({ label: "Legs gewonnen", value: "33 %", detail: "2 von 6" });
    });

    test("provides the match averages oldest first as trend", () => {
      expect(model.trend.map((p) => p.matchId)).toEqual(["m1", "m2", "m3"]);
      expect(model.trend[1].value).toBeCloseTo(60);
      expect(model.trend[0].value).toBeCloseTo(((301 + 60 + 301) / 15) * 3);
    });

    test("describes the selected trend point and toggles it", () => {
      expect(model.trendCaption).toBe("Punkt antippen für Details");
      model.toggleTrendPoint(1);
      expect(model.selectedTrendPoint?.matchId).toBe("m2");
      expect(model.trendCaption).toContain("Average 60,0");
      model.toggleTrendPoint(1);
      expect(model.selectedTrendPoint).toBeNull();
    });

    test("selects the trend point closest to where the chart was tapped", () => {
      // Three points sit at 0, 0.5 and 1 of the plot width.
      model.selectTrendPointAt(0.4);
      expect(model.selectedTrendPoint?.matchId).toBe("m2");
      model.selectTrendPointAt(0.9);
      expect(model.selectedTrendPoint?.matchId).toBe("m3");
      model.selectTrendPointAt(-0.3);
      expect(model.selectedTrendPoint?.matchId).toBe("m1");
      model.selectTrendPointAt(0.1);
      expect(model.selectedTrendPoint).toBeNull();
    });

    test("clears the trend selection when the player or range changes", () => {
      model.toggleTrendPoint(0);
      model.setRange(20);
      expect(model.selectedTrendIndex).toBeNull();
      model.toggleTrendPoint(0);
      model.selectPlayer("Bob");
      expect(model.selectedTrendIndex).toBeNull();
    });

    test("provides score bands with their share of all scoring visits", () => {
      const bands = model.scoreBands;
      expect(bands.map((b) => b.label)).toEqual(["180", "140+", "100+", "60+", "40+", "< 40"]);
      // Alice: 2x 180, 2x 121, 4x 60
      expect(bands.map((b) => b.count)).toEqual([2, 0, 2, 4, 0, 0]);
      expect(bands[3].percent).toBeCloseTo(50);
    });

    test("provides the split of darts over field kinds", () => {
      const split = model.hitSplit;
      expect(split.map((s) => s.label)).toEqual([
        "Triple",
        "Double",
        "Single",
        "Bull / 25",
        "Daneben",
      ]);
      // Alice: 2 won legs with 5 triples + 1 double, 4 lost legs with 3 singles
      expect(split.map((s) => s.count)).toEqual([10, 2, 12, 0, 0]);
    });

    test("provides all-time totals for players that have them", () => {
      expect(model.lifetimeRows).toEqual([]);
      model.selectPlayer("Zoe");
      expect(model.hasMatches).toBe(false);
      expect(model.lifetimeRows[0]).toEqual({
        label: "Spiele (gewonnen / gespielt)",
        value: "3 / 4",
      });
      expect(model.lifetimeRows.find((r) => r.label === "Average")?.value).toBe("50,00");
      expect(model.lifetimeRows.find((r) => r.label === "Darts/Leg (gewonnen)")?.value).toBe(
        "20,0"
      );
    });
  });

  describe("match list", () => {
    test("lists the matches of the active player newest first", () => {
      const rows = model.matchRows;
      expect(rows.map((r) => r.id)).toEqual(["m3", "m2", "m1"]);
      expect(rows.map((r) => r.result)).toEqual(["open", "loss", "win"]);
      expect(rows.map((r) => r.legs)).toEqual(["0 : 1", "0 : 2", "2 : 1"]);
      expect(rows[1].opponents).toBe("gegen Carol");
      expect(rows[2].game).toBe("301 Double Out");
      expect(rows[1].average).toBe("60,0");
    });

    test("labels a match without opponents as training", () => {
      const solo: X01MatchRecord = {
        ...match("s1", 1, "a", [leg(1, "a", "b")]),
        players: [{ id: "a", name: "Alice" }],
      };
      const soloModel = new StatisticsViewModel(createSource([solo]));
      expect(soloModel.matchRows[0].opponents).toBe("Training");
      expect(soloModel.matchRows[0].legs).toBe("1 : 0");
    });
  });

  describe("match detail", () => {
    test("is empty until a match is opened", () => {
      expect(model.matchDetail).toBeNull();
    });

    test("compares all players of the opened match", () => {
      model.openMatch("m1");
      const detail = model.matchDetail;
      expect(detail?.playerNames).toEqual(["Alice", "Bob"]);
      expect(detail?.winnerName).toBe("Alice");
      expect(detail?.game).toBe("301 Double Out");
      expect(detail?.format).toBe("First to 2");
      const row = (label: string): string[] | undefined =>
        detail?.comparison.find((r) => r.label === label)?.values;
      expect(row("Legs")).toEqual(["2", "1"]);
      expect(row("High Finish")).toEqual(["121", "121"]);
      expect(row("180")).toEqual(["2", "1"]);
      expect(row("Darts")).toEqual(["15", "12"]);
      expect(row("Darts auf Finish")).toEqual(["2 / 2", "1 / 1"]);
    });

    test("summarizes every leg", () => {
      model.openMatch("m1");
      const legs = model.matchDetail?.legs ?? [];
      expect(legs.map((l) => l.winnerName)).toEqual(["Alice", "Bob", "Alice"]);
      expect(legs[0].playerLines).toEqual(["Alice: 6 Darts · Ø 150,5", "Bob: 3 Darts · Ø 60,0"]);
      expect(legs.every((l) => !l.isExpanded && l.rounds.length === 0)).toBe(true);
    });

    test("shows the visits of the expanded leg round by round", () => {
      model.openMatch("m1");
      model.toggleLeg(1);
      const first = model.matchDetail?.legs[0];
      expect(first?.isExpanded).toBe(true);
      expect(first?.rounds).toHaveLength(2);
      expect(first?.rounds[0].cells[0]).toEqual({
        darts: "T20 T20 T20",
        scored: "180",
        remaining: "121",
        busted: false,
      });
      expect(first?.rounds[1].cells[1]).toBeNull();
    });

    test("marks a busted visit", () => {
      const bustLeg: CompletedLeg = {
        legNumber: 1,
        winnerId: null,
        visitHistory: [visit("a", "20 20", 40, true)],
      };
      const bustModel = new StatisticsViewModel(createSource([match("x", 1, null, [bustLeg])]));
      bustModel.openMatch("x");
      bustModel.toggleLeg(1);
      expect(bustModel.matchDetail?.legs[0].rounds[0].cells[0]).toEqual({
        darts: "20 20",
        scored: "Bust",
        remaining: "40",
        busted: true,
      });
      expect(bustModel.matchDetail?.winnerName).toBeNull();
      expect(bustModel.matchDetail?.legs[0].winnerName).toBe("–");
    });

    test("collapses the leg when toggled again and when the match is closed", () => {
      model.openMatch("m1");
      model.toggleLeg(2);
      model.toggleLeg(2);
      expect(model.expandedLeg).toBeNull();
      model.toggleLeg(2);
      model.closeMatch();
      expect(model.selectedMatchId).toBeNull();
      expect(model.expandedLeg).toBeNull();
    });
  });

  test("switches tabs", () => {
    expect(model.tab).toBe("overview");
    model.setTab("matches");
    expect(model.tab).toBe("matches");
  });
});
