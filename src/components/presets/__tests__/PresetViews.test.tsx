import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { runInAction } from "mobx";
import { RootStore } from "../../../stores/RootStore";
import type { GamePreset, PlayerPreset, Preset } from "../../../types";
import {
  button,
  byTestId,
  cleanup,
  click,
  hasButton,
  renderWithApp,
  settle,
} from "../../../test-utils/render";
import { PresetList } from "../PresetList";
import { SavePresetDialog } from "../SavePresetDialog";
import { ensureX01Registered } from "../../../test-utils/games";

const BM: GamePreset = {
  id: "bm",
  name: "BM",
  playerNames: ["Bernhard", "Marco"],
  gameType: "x01",
  gameConfig: { variant: 301, outRule: "double", legs: 3 },
  createdAt: 2000,
};

const FRIENDS: PlayerPreset = {
  id: "friends",
  name: "Freunde",
  playerNames: ["Kim", "Jo"],
  createdAt: 1000,
};

/** A store whose presets are already loaded (the tests run without a database). */
function storeWith(presets: Preset[]): RootStore {
  const store = new RootStore();
  store.presetStore.presets = presets;
  store.presetStore.isLoading = false;
  return store;
}

function presetTexts(): string[] {
  return [...document.querySelectorAll('[data-testid="preset"]')].map(
    (preset) => preset.textContent ?? ""
  );
}

describe("PresetList", () => {
  beforeEach(ensureX01Registered);
  afterEach(cleanup);

  test("explains presets while none are saved", () => {
    renderWithApp(<PresetList />, storeWith([]));
    expect(document.body.textContent).toContain("No saved presets yet");
    expect(presetTexts()).toEqual([]);
  });

  test("lists presets newest first with players and game settings", () => {
    renderWithApp(<PresetList />, storeWith([FRIENDS, BM]));
    expect(presetTexts()).toEqual([
      "BMBernhard, Marco · 301 Double Out · First to 3",
      "FreundeKim, Jo · choose game",
    ]);
  });

  test("one tap on a game preset starts that game", () => {
    const store = storeWith([BM]);
    renderWithApp(<PresetList />, store);
    click(button("Start BM"));

    expect(store.uiStore.currentView).toBe("game-play");
    expect(store.gameStore.selectedGameId).toBe("x01");
    expect(store.gameStore.gameConfig).toEqual({ variant: 301, outRule: "double", legs: 3 });
    expect(store.playerSetupStore.players.map((player) => player.name).sort()).toEqual([
      "Bernhard",
      "Marco",
    ]);
  });

  test("a tap on a player preset leads to the game setup", () => {
    const store = storeWith([FRIENDS]);
    renderWithApp(<PresetList />, store);
    click(button("Start Freunde"));
    expect(store.uiStore.currentView).toBe("game-config");
    expect(store.playerSetupStore.players).toHaveLength(2);
  });

  test("every preset has its own delete button", () => {
    const store = storeWith([FRIENDS, BM]);
    const deleted: string[] = [];
    store.presetStore.deletePreset = (id): Promise<boolean> => {
      deleted.push(id);
      return Promise.resolve(true);
    };
    renderWithApp(<PresetList />, store);
    click(button("Delete preset BM"));
    expect(deleted).toEqual(["bm"]);
    // Deleting does not start the game
    expect(store.uiStore.currentView).toBe("player-setup");
  });
});

describe("SavePresetDialog", () => {
  beforeEach(ensureX01Registered);
  afterEach(cleanup);

  function setup(): RootStore {
    const store = new RootStore();
    store.playerSetupStore.addPlayer("Marco");
    store.playerSetupStore.addPlayer("Bernhard");
    store.gameStore.selectGame("x01");
    store.gameStore.updateConfig({ variant: 301, outRule: "double", legs: 3 });
    renderWithApp(<SavePresetDialog />, store);
    return store;
  }

  test("is hidden until it is opened", () => {
    const store = setup();
    expect(document.querySelector('[data-testid="preset-summary"]')).toBeNull();
    settle(() => store.savePresetModel.open());
    expect(byTestId("preset-summary")).toBeDefined();
  });

  test("shows what will be saved, with the game settings included by default", () => {
    const store = setup();
    settle(() => store.savePresetModel.open());
    expect(byTestId("preset-summary").textContent).toBe(
      "Marco, Bernhard · 301 Double Out · First to 3"
    );
    const checkbox = document.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(checkbox?.checked).toBe(true);

    settle(() => store.savePresetModel.setIncludeGameSettings(false));
    expect(byTestId("preset-summary").textContent).toBe("Marco, Bernhard · choose game");
  });

  test("Save is only possible with a name", () => {
    const store = setup();
    settle(() => store.savePresetModel.open());
    expect((button("Save") as HTMLButtonElement).disabled).toBe(true);
    settle(() => store.savePresetModel.setName("BM"));
    expect((button("Save") as HTMLButtonElement).disabled).toBe(false);
  });

  test("Cancel closes the dialog without saving", () => {
    const store = setup();
    settle(() => store.savePresetModel.open());
    click(button("Cancel"));
    expect(store.savePresetModel.isOpen).toBe(false);
  });

  test("tells the player when the preset could not be saved", () => {
    const store = setup();
    settle(() => {
      store.savePresetModel.open();
      runInAction(() => {
        store.savePresetModel.failed = true;
      });
    });
    expect(document.body.textContent).toContain("could not be saved");
    expect(hasButton("Save")).toBe(true);
  });
});
