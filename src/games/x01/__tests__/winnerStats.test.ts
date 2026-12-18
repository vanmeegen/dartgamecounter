import { describe, expect, test } from "bun:test";
import { buildAllTimeStatsRows, buildGameStatsRows } from "../winnerStats";
import type { X01AllTimePlayerStats, X01PlayerStats } from "../types";

const NAMES = ["Marco", "Bernhard"];

const marco: X01PlayerStats = {
  legsPlayed: 2,
  legsWon: 1,
  totalDarts: 30,
  totalPointsScored: 602,
  average: 60.2,
  dartsPerLeg: 15,
  highestVisit: 140,
  bestLeg: 15,
  visits60Plus: 6,
  visits100Plus: 3,
  visits140Plus: 1,
  visits180: 0,
  totalDartsInWonLegs: 15,
};

const marcoAllTime: X01AllTimePlayerStats = {
  playerName: "Marco",
  gameType: "x01",
  gamesPlayed: 10,
  gamesWon: 4,
  legsPlayed: 25,
  legsWon: 11,
  totalDarts: 600,
  totalPointsScored: 11000,
  highestVisit: 180,
  bestLeg: 12,
  visits60Plus: 90,
  visits100Plus: 30,
  visits140Plus: 8,
  visits180: 2,
  totalDartsInWonLegs: 198,
  wonLegCount: 11,
};

function labels(rows: { label: string }[]): string[] {
  return rows.map((row) => row.label);
}

function valuesOf(rows: { label: string; values: string[] }[], label: string): string[] {
  const row = rows.find((candidate) => candidate.label === label);
  if (!row) throw new Error(`No row ${label}`);
  return row.values;
}

describe("buildGameStatsRows", () => {
  const rows = buildGameStatsRows(NAMES, new Map([["Marco", marco]]));

  test("starts with the average, which is the only highlighted row", () => {
    expect(rows[0]?.label).toBe("Average");
    expect(rows.filter((row) => row.highlight).map((row) => row.label)).toEqual(["Average"]);
  });

  test("keeps every figure of the game", () => {
    expect(labels(rows)).toEqual([
      "Average",
      "Legs",
      "Darts/Leg",
      "Best Leg",
      "Best Visit",
      "60+",
      "100+",
      "140+",
      "180",
      "Darts",
    ]);
  });

  test("has one value per player, a dash for players without figures", () => {
    expect(valuesOf(rows, "Average")).toEqual(["60,20", "-"]);
    expect(valuesOf(rows, "Legs")).toEqual(["1 / 2", "-"]);
    expect(valuesOf(rows, "Darts/Leg")).toEqual(["15,0", "-"]);
    expect(valuesOf(rows, "Best Visit")).toEqual(["140", "-"]);
    expect(valuesOf(rows, "Darts")).toEqual(["30", "-"]);
  });

  test("values are short enough for a narrow column", () => {
    expect(valuesOf(rows, "Best Leg")).toEqual(["15", "-"]);
    for (const row of rows) {
      for (const value of row.values) expect(value.length).toBeLessThanOrEqual(7);
    }
  });

  test("a player without a won leg has no darts per leg and no best leg", () => {
    const noWin = buildGameStatsRows(
      ["Marco"],
      new Map([["Marco", { ...marco, dartsPerLeg: null, bestLeg: null }]])
    );
    expect(valuesOf(noWin, "Darts/Leg")).toEqual(["-"]);
    expect(valuesOf(noWin, "Best Leg")).toEqual(["-"]);
  });
});

describe("buildAllTimeStatsRows", () => {
  const rows = buildAllTimeStatsRows(
    NAMES,
    new Map<string, X01AllTimePlayerStats | null>([
      ["Marco", marcoAllTime],
      ["Bernhard", null],
    ])
  );

  test("starts with the highlighted average and adds the games", () => {
    expect(labels(rows)).toEqual([
      "Average",
      "Spiele",
      "Legs",
      "Darts/Leg",
      "Best Leg",
      "Best Visit",
      "60+",
      "100+",
      "140+",
      "180",
      "Darts",
    ]);
    expect(rows.filter((row) => row.highlight).map((row) => row.label)).toEqual(["Average"]);
  });

  test("computes average and darts per won leg from the totals", () => {
    expect(valuesOf(rows, "Average")).toEqual(["55,00", "-"]);
    expect(valuesOf(rows, "Darts/Leg")).toEqual(["18,0", "-"]);
    expect(valuesOf(rows, "Spiele")).toEqual(["4 / 10", "-"]);
    expect(valuesOf(rows, "Legs")).toEqual(["11 / 25", "-"]);
  });

  test("a player who never threw has no average", () => {
    const empty = buildAllTimeStatsRows(
      ["Marco"],
      new Map([["Marco", { ...marcoAllTime, totalDarts: 0, wonLegCount: 0 }]])
    );
    expect(valuesOf(empty, "Average")).toEqual(["-"]);
    expect(valuesOf(empty, "Darts/Leg")).toEqual(["-"]);
  });
});
