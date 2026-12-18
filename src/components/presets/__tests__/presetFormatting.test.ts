import { describe, expect, test } from "bun:test";
import { describeGameSettings, getPresetDescription } from "../presetFormatting";
import type { PlayerPreset, GamePreset } from "../../../types";
// Games register their names when they are loaded
import "../../../games/cricket";
import "../../../games/around-the-clock";

const playerPreset = (playerNames: string[]): PlayerPreset => ({
  id: "1",
  name: "Preset",
  playerNames,
  createdAt: 1000,
});

const gamePreset = (gameType: string, gameConfig: Record<string, unknown>): GamePreset => ({
  id: "2",
  name: "BM",
  playerNames: ["Bernhard", "Marco"],
  gameType,
  gameConfig,
  createdAt: 1000,
});

describe("describeGameSettings", () => {
  test("names variant, out rule and legs of an X01 game", () => {
    expect(describeGameSettings("x01", { variant: 301, outRule: "double", legs: 3 })).toBe(
      "301 Double Out · First to 3"
    );
    expect(describeGameSettings("x01", { variant: 501, outRule: "single", legs: 5 })).toBe(
      "501 Single Out · First to 5"
    );
  });

  test("leaves the legs out of a single leg game", () => {
    expect(describeGameSettings("x01", { variant: 501, outRule: "double", legs: 1 })).toBe(
      "501 Double Out"
    );
    expect(describeGameSettings("x01", { variant: 301, outRule: "double" })).toBe("301 Double Out");
  });

  test("an X01 game saved without out rule shows only the variant", () => {
    expect(describeGameSettings("x01", { variant: 301 })).toBe("301");
  });

  test("other games are named as in the game selection", () => {
    expect(describeGameSettings("cricket", {})).toBe("Cricket");
    expect(describeGameSettings("around-the-clock", { legs: 3 })).toBe(
      "Around the Clock · First to 3"
    );
  });

  test("unknown or missing game types do not break the list", () => {
    expect(describeGameSettings("mystery", {})).toBe("MYSTERY");
    expect(describeGameSettings(undefined as unknown as string, {})).toBe("Game");
  });
});

describe("getPresetDescription", () => {
  test("a player preset lists its players", () => {
    expect(getPresetDescription(playerPreset(["Alice"]))).toBe("Alice · choose game");
    expect(getPresetDescription(playerPreset(["Alice", "Bob", "Charlie"]))).toBe(
      "Alice, Bob, Charlie · choose game"
    );
  });

  test("a game preset lists players and game settings", () => {
    expect(
      getPresetDescription(gamePreset("x01", { variant: 301, outRule: "double", legs: 3 }))
    ).toBe("Bernhard, Marco · 301 Double Out · First to 3");
    expect(getPresetDescription(gamePreset("cricket", {}))).toBe("Bernhard, Marco · Cricket");
  });
});
