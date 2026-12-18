import { afterEach, describe, expect, test } from "bun:test";
import type { Player } from "../../../types";
import { byTestId, cleanup, renderWithApp, settle } from "../../../test-utils/render";
import { X01Game } from "../X01Game";
import { X01ScoreDisplay } from "../X01ScoreDisplay";
import type { X01Config } from "../types";

const PLAYERS: Player[] = [
  { id: "p1", name: "Marco" },
  { id: "p2", name: "Bernhard" },
  { id: "p3", name: "Alexander" },
];
const MATCH: X01Config = { variant: 501, outRule: "double", legs: 3 };
const SINGLE_LEG: X01Config = { variant: 301, outRule: "single", legs: 1 };

function throwDarts(game: X01Game, segment: number, multiplier: 1 | 2 | 3, count: number): void {
  for (let i = 0; i < count; i++) game.recordThrow({ segment, multiplier });
}

function otherPlayers(): string[] {
  return [...document.querySelectorAll('[data-testid="other-player"]')].map(
    (card) => card.textContent ?? ""
  );
}

function hasFinish(): boolean {
  return document.querySelector('[data-testid="checkout-suggestion"]') !== null;
}

describe("X01ScoreDisplay", () => {
  afterEach(cleanup);

  test("shows the current player large with score, legs and average", () => {
    renderWithApp(<X01ScoreDisplay game={new X01Game(PLAYERS, MATCH)} />);
    const card = byTestId("current-player");
    expect(card.textContent).toContain("Marco");
    expect(card.textContent).toContain("0 Legs");
    expect(byTestId("current-score").textContent).toBe("501");
    expect(card.textContent).toContain("Average");
    expect(byTestId("current-average").textContent).toBe("-");
  });

  test("shows every other player with score, legs and average", () => {
    renderWithApp(<X01ScoreDisplay game={new X01Game(PLAYERS, MATCH)} />);
    expect(otherPlayers()).toEqual(["Bernhard(0)501Ø -", "Alexander(0)501Ø -"]);
  });

  test("hides the leg counters in a single leg game", () => {
    renderWithApp(<X01ScoreDisplay game={new X01Game(PLAYERS, SINGLE_LEG)} />);
    expect(byTestId("current-player").textContent).not.toContain("Leg");
    expect(otherPlayers()).toEqual(["Bernhard301Ø -", "Alexander301Ø -"]);
  });

  test("follows the game: score, next player and averages update", () => {
    const game = new X01Game(PLAYERS, MATCH);
    renderWithApp(<X01ScoreDisplay game={game} />);

    settle(() => throwDarts(game, 20, 3, 2));
    expect(byTestId("current-score").textContent).toBe("381");

    settle(() => throwDarts(game, 20, 3, 1));
    expect(byTestId("current-player").textContent).toContain("Bernhard");
    expect(byTestId("current-score").textContent).toBe("501");
    expect(otherPlayers()).toEqual(["Marco(0)321Ø 180", "Alexander(0)501Ø -"]);
  });

  test("suggests a finish as soon as one is possible", () => {
    const game = new X01Game(PLAYERS, MATCH);
    renderWithApp(<X01ScoreDisplay game={game} />);
    expect(hasFinish()).toBe(false);

    // Two visits of 180 each for everyone, then T20: 81 left with two darts
    settle(() => throwDarts(game, 20, 3, 19));
    expect(byTestId("current-score").textContent).toBe("81");
    expect(byTestId("checkout-suggestion").textContent).toBe("FinishT19 D12");
  });

  test("a single player has no list of other players", () => {
    renderWithApp(<X01ScoreDisplay game={new X01Game(PLAYERS.slice(0, 1), MATCH)} />);
    expect(otherPlayers()).toEqual([]);
  });
});
