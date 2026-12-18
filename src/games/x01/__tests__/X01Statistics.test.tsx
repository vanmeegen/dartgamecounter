import { afterEach, describe, expect, test } from "bun:test";
import { RootStore } from "../../../stores/RootStore";
import { button, byTestId, cleanup, click, renderWithApp } from "../../../test-utils/render";
import { X01Statistics } from "../X01Statistics";
import type { X01AllTimePlayerStats, X01PlayerStats } from "../types";

const gameStats: X01PlayerStats = {
  legsPlayed: 1,
  legsWon: 1,
  totalDarts: 15,
  totalPointsScored: 301,
  average: 60.2,
  dartsPerLeg: 15,
  highestVisit: 140,
  bestLeg: 15,
  visits60Plus: 3,
  visits100Plus: 2,
  visits140Plus: 1,
  visits180: 0,
  totalDartsInWonLegs: 15,
};

const allTime: X01AllTimePlayerStats = {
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

function renderStats(): RootStore {
  const store = new RootStore();
  renderWithApp(
    <X01Statistics
      playerNames={["Marco", "Bernhard"]}
      currentGameStats={new Map([["Marco", gameStats]])}
      allTimeStats={new Map([["Marco", allTime]])}
    />,
    store
  );
  return store;
}

/** The table as texts, one array per row */
function table(): string[][] {
  return [...byTestId("winner-stats").querySelectorAll('[role="row"]')].map((row) =>
    [...row.children].map((cell) => cell.textContent ?? "")
  );
}

describe("X01Statistics", () => {
  afterEach(cleanup);

  test("shows the current game first, one column per player", () => {
    renderStats();
    const rows = table();
    expect(rows[0]).toEqual(["", "Marco", "Bernhard"]);
    expect(rows[1]).toEqual(["Average", "60,20", "-"]);
    expect(rows.map((row) => row[0])).toEqual([
      "",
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

  test("switches to the all-time figures and back", () => {
    const store = renderStats();
    click(button("Gesamt"));
    expect(store.uiStore.winnerStatsScope).toBe("allTime");
    expect(table()[1]).toEqual(["Average", "55,00", "-"]);
    expect(table()[2]).toEqual(["Spiele", "4 / 10", "-"]);

    click(button("Dieses Spiel"));
    expect(store.uiStore.winnerStatsScope).toBe("game");
    expect(table()[1]).toEqual(["Average", "60,20", "-"]);
  });

  test("marks which figures are shown", () => {
    renderStats();
    expect(button("Dieses Spiel").getAttribute("aria-pressed")).toBe("true");
    expect(button("Gesamt").getAttribute("aria-pressed")).toBe("false");
  });
});
