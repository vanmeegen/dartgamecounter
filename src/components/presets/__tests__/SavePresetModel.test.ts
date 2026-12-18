import { beforeEach, describe, expect, test } from "bun:test";
import { RootStore } from "../../../stores/RootStore";
import { ensureX01Registered } from "../../../test-utils/games";
import { SavePresetModel } from "../SavePresetModel";

interface Saved {
  kind: "game" | "players";
  name: string;
}

describe("SavePresetModel", () => {
  let root: RootStore;
  let model: SavePresetModel;
  let saved: Saved[];
  let succeed: boolean;

  beforeEach(() => {
    ensureX01Registered();
    root = new RootStore();
    root.playerSetupStore.addPlayer("Marco");
    root.playerSetupStore.addPlayer("Bernhard");
    root.gameStore.selectGame("x01");
    root.gameStore.updateConfig({ variant: 301, outRule: "double", legs: 3 });
    saved = [];
    succeed = true;
    root.saveCurrentAsGamePreset = (name): Promise<boolean> => {
      saved.push({ kind: "game", name });
      return Promise.resolve(succeed);
    };
    root.saveCurrentAsPlayerPreset = (name): Promise<boolean> => {
      saved.push({ kind: "players", name });
      return Promise.resolve(succeed);
    };
    model = new SavePresetModel(root);
  });

  test("is closed at first and opens empty with the game settings included", () => {
    expect(model.isOpen).toBe(false);
    model.open();
    expect(model.isOpen).toBe(true);
    expect(model.name).toBe("");
    expect(model.includeGameSettings).toBe(true);
    expect(model.failed).toBe(false);
  });

  test("can only be saved with a name", () => {
    model.open();
    expect(model.canSave).toBe(false);
    model.setName("   ");
    expect(model.canSave).toBe(false);
    model.setName("BM");
    expect(model.canSave).toBe(true);
  });

  test("the summary says what a tap on the preset will start", () => {
    model.open();
    expect(model.summary).toBe("Marco, Bernhard · 301 Double Out · First to 3");
    model.setIncludeGameSettings(false);
    expect(model.summary).toBe("Marco, Bernhard · choose game");
  });

  test("saves players and game settings under the trimmed name and closes", async () => {
    model.open();
    model.setName("  BM ");
    await model.save();
    expect(saved).toEqual([{ kind: "game", name: "BM" }]);
    expect(model.isOpen).toBe(false);
  });

  test("saves only the players when the game settings are excluded", async () => {
    model.open();
    model.setName("BM");
    model.setIncludeGameSettings(false);
    await model.save();
    expect(saved).toEqual([{ kind: "players", name: "BM" }]);
  });

  test("does nothing without a name", async () => {
    model.open();
    await model.save();
    expect(saved).toEqual([]);
    expect(model.isOpen).toBe(true);
  });

  test("stays open and reports it when the preset could not be stored", async () => {
    succeed = false;
    model.open();
    model.setName("BM");
    await model.save();
    expect(model.isOpen).toBe(true);
    expect(model.failed).toBe(true);
    expect(model.isSaving).toBe(false);
    expect(model.name).toBe("BM");
  });

  test("opening again starts fresh", async () => {
    succeed = false;
    model.open();
    model.setName("BM");
    model.setIncludeGameSettings(false);
    await model.save();
    model.close();
    model.open();
    expect(model.name).toBe("");
    expect(model.includeGameSettings).toBe(true);
    expect(model.failed).toBe(false);
  });
});
