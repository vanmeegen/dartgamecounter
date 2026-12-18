import { afterEach, describe, expect, test } from "bun:test";
import { AroundTheClockGame } from "../../../../games/around-the-clock/AroundTheClockGame";
import { AroundTheClockPlayView } from "../../../../games/around-the-clock/AroundTheClockPlayView";
import type { Game } from "../../../../games/types";
import { X01Game } from "../../../../games/x01/X01Game";
import { X01PlayView } from "../../../../games/x01/X01PlayView";
import type { X01MatchRecord } from "../../../../games/x01/types";
import { RootStore } from "../../../../stores/RootStore";
import type { Player } from "../../../../types";
import {
  button,
  byTestId,
  cleanup,
  click,
  hasButton,
  renderWithApp,
  settle,
} from "../../../../test-utils/render";

const PLAYERS: Player[] = [
  { id: "p1", name: "Marco" },
  { id: "p2", name: "Bernhard" },
];

interface Events {
  legsFinished: number;
  left: number;
  newGames: number;
}

interface Played {
  store: RootStore;
  events: Events;
  /** Matches handed to the statistics (the tests run without a database) */
  recorded: X01MatchRecord[];
}

type PlayView = typeof X01PlayView;

/** Renders a play view wired to the game the way the app does it. */
function play(View: PlayView, game: Game): Played {
  const store = new RootStore();
  const events: Events = { legsFinished: 0, left: 0, newGames: 0 };
  const recorded: X01MatchRecord[] = [];
  store.statisticsStore.recordMatch = (match): Promise<void> => {
    recorded.push(match);
    return Promise.resolve();
  };
  renderWithApp(
    <View
      game={game}
      onThrow={(segment, multiplier) => game.recordThrow({ segment, multiplier })}
      onUndo={() => game.undoLastThrow()}
      onLegFinished={() => {
        events.legsFinished++;
        store.uiStore.openWinnerDialog();
      }}
      onLeaveGame={() => events.left++}
      onNewGame={() => events.newGames++}
    />,
    store
  );
  return { store, events, recorded };
}

function x01(legs = 3): X01Game {
  return new X01Game(PLAYERS, { variant: 301, outRule: "single", legs });
}

/** Marco throws 180, Bernhard 180, Marco 60 + 60: one more single 1 wins the leg. */
function bringToLastDart(): void {
  for (let dart = 0; dart < 8; dart++) {
    click(button("Triple"));
    click(button("T20"));
  }
}

describe("X01 play view", () => {
  afterEach(cleanup);

  test("shows game status, scores, current visit and the keypad together", () => {
    play(X01PlayView, x01());
    expect(byTestId("game-status").textContent).toBe("301 Single Out · Leg 1 · First to 3");
    expect(byTestId("current-score").textContent).toBe("301");
    expect(byTestId("current-visit")).toBeDefined();
    expect(byTestId("keypad", byTestId("play-screen"))).toBeDefined();
    expect(hasButton("Menu")).toBe(true);
  });

  test("a throw on the keypad reaches the game and shows in visit and score", () => {
    const game = x01();
    play(X01PlayView, game);
    click(button("Triple"));
    click(button("T20"));
    expect(game.getPlayerScore("p1")).toBe(241);
    expect(byTestId("current-score").textContent).toBe("241");
    expect(byTestId("current-visit").textContent).toBe("T2023= 60");
  });

  test("undo takes the last dart back", () => {
    const game = x01();
    play(X01PlayView, game);
    click(button("20"));
    click(button("Undo"));
    expect(game.getPlayerScore("p1")).toBe(301);
    expect(byTestId("current-score").textContent).toBe("301");
  });

  test("the dartboard replaces the keypad when chosen in the menu", () => {
    const { store } = play(X01PlayView, x01());
    click(button("Menu"));
    click(button("Use Dartboard"));
    expect(store.uiStore.inputMethod).toBe("dartboard");
    expect(document.querySelector('[data-testid="keypad"]')).toBeNull();
    expect(byTestId("play-screen").querySelector("svg circle, svg path")).not.toBeNull();
    // Scores and visit stay where they are
    expect(byTestId("current-score").textContent).toBe("301");
    expect(byTestId("current-visit")).toBeDefined();
  });

  test("winning a leg is reported once and offers the next leg", () => {
    const game = x01();
    const { store, events } = play(X01PlayView, game);
    bringToLastDart();
    expect(events.legsFinished).toBe(0);
    expect(byTestId("checkout-suggestion").textContent).toBe("Finish1");

    click(button("1"));
    expect(events.legsFinished).toBe(1);
    expect(document.body.textContent).toContain("Leg 1 Winner!");
    expect(document.body.textContent).toContain("Marco");

    click(button("Next Leg"));
    expect(store.uiStore.showWinnerDialog).toBe(false);
    expect(game.state.currentLeg).toBe(2);
    expect(byTestId("game-status").textContent).toBe("301 Single Out · Leg 2 · First to 3");
  });

  test("winning the match offers a new game and stores the match", () => {
    const { store, events, recorded } = play(X01PlayView, x01(1));
    bringToLastDart();
    click(button("1"));
    expect(document.body.textContent).toContain("Match Winner!");

    click(button("New Game"));
    expect(events.newGames).toBe(1);
    expect(store.uiStore.showWinnerDialog).toBe(false);
    expect(recorded.map((match) => match.winnerId)).toEqual(["p1"]);
    expect(recorded[0]?.legs).toHaveLength(1);
  });

  test("leaving the game from the menu stores the match and reports it", () => {
    const { events, recorded } = play(X01PlayView, x01());
    click(button("20"));
    click(button("Menu"));
    click(button("Leave Game"));
    expect(events.left).toBe(1);
    expect(recorded).toHaveLength(1);
    expect(recorded[0]?.players.map((player) => player.name)).toEqual(["Marco", "Bernhard"]);
  });
});

describe("standard play view (Around the Clock)", () => {
  afterEach(cleanup);

  function aroundTheClock(): AroundTheClockGame {
    return new AroundTheClockGame(PLAYERS, {
      includesBull: false,
      doublesAdvanceExtra: false,
      legs: 1,
    });
  }

  test("uses the same screen: status, scores, visit, keypad and menu", () => {
    play(AroundTheClockPlayView as PlayView, aroundTheClock());
    expect(byTestId("game-status").textContent).toBe("Around the Clock");
    expect(byTestId("play-screen").textContent).toContain("Marco");
    expect(byTestId("play-screen").textContent).toContain("Bernhard");
    expect(byTestId("current-visit")).toBeDefined();
    expect(byTestId("keypad")).toBeDefined();
    expect(hasButton("Menu")).toBe(true);
  });

  test("throws reach the game and show in the current visit", () => {
    const game = aroundTheClock();
    play(AroundTheClockPlayView as PlayView, game);
    click(button("1"));
    click(button("2"));
    expect(game.currentVisit.darts).toHaveLength(2);
    expect(byTestId("current-visit").textContent).toBe("123= 3");
  });

  test("finishing the game is reported and the winner can start a new game", () => {
    const game = aroundTheClock();
    const { store, events } = play(AroundTheClockPlayView as PlayView, game);
    // Marco hits 1-3, Bernhard misses three times, and so on up to 20
    for (let target = 1; target <= 20 && !game.isLegFinished(); target += 3) {
      for (const hit of [target, target + 1, target + 2]) {
        if (hit <= 20) click(button(String(hit)));
        else settle(() => undefined);
      }
      if (game.isLegFinished()) break;
      for (let miss = 0; miss < 3; miss++) click(button("Miss"));
    }
    expect(game.isLegFinished()).toBe(true);
    expect(events.legsFinished).toBe(1);
    expect(document.body.textContent).toContain("Match Winner!");

    click(button("New Game"));
    expect(events.newGames).toBe(1);
    expect(store.uiStore.showWinnerDialog).toBe(false);
  });
});
