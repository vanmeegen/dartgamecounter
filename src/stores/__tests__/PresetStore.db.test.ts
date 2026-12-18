/**
 * Tests for PresetStore with mocked IndexedDB.
 * These tests cover the DB-dependent code paths by injecting a mock db object.
 */

import { describe, expect, test, beforeEach } from "bun:test";
import { PresetStore } from "../PresetStore";
import { GameStore } from "../GameStore";
import { ensureX01Registered } from "../../test-utils/games";

interface MockValue {
  id?: string;
  name?: string;
  key?: string;
}

interface MockHandlers {
  getAll: (storeName: string) => Promise<unknown[]>;
  put: (storeName: string, value: MockValue) => Promise<string>;
  delete: (storeName: string, key: string) => Promise<void>;
}

interface MockDB {
  mock: {
    getAll: (...args: Parameters<MockHandlers["getAll"]>) => Promise<unknown[]>;
    put: (...args: Parameters<MockHandlers["put"]>) => Promise<string>;
    delete: (...args: Parameters<MockHandlers["delete"]>) => Promise<void>;
  };
  handlers: MockHandlers;
  stores: Record<string, Map<string, unknown>>;
}

function createMockDB(): MockDB {
  const stores: Record<string, Map<string, unknown>> = {
    presets: new Map(),
    rememberedPlayers: new Map(),
    playerStatistics: new Map(),
  };

  const handlers: MockHandlers = {
    getAll(storeName: string): Promise<unknown[]> {
      return Promise.resolve(Array.from(stores[storeName]?.values() ?? []));
    },
    put(storeName: string, value: MockValue): Promise<string> {
      const key = value.id ?? value.name ?? value.key ?? "";
      // Like IndexedDB: values are copied and must be plain data
      stores[storeName]?.set(key, structuredClone(value));
      return Promise.resolve(key);
    },
    delete(storeName: string, key: string): Promise<void> {
      stores[storeName]?.delete(key);
      return Promise.resolve();
    },
  };

  const mock = {
    getAll: (...args: Parameters<MockHandlers["getAll"]>): Promise<unknown[]> =>
      handlers.getAll(...args),
    put: (...args: Parameters<MockHandlers["put"]>): Promise<string> => handlers.put(...args),
    delete: (...args: Parameters<MockHandlers["delete"]>): Promise<void> =>
      handlers.delete(...args),
  };

  return { mock, handlers, stores };
}

function injectMockDB(store: PresetStore): {
  handlers: MockHandlers;
  stores: Record<string, Map<string, unknown>>;
} {
  const { mock, handlers, stores } = createMockDB();
  (store as unknown as { db: unknown }).db = mock;
  return { handlers, stores };
}

describe("PresetStore - with mock DB", () => {
  let store: PresetStore;
  let handlers: MockHandlers;
  let stores: Record<string, Map<string, unknown>>;

  beforeEach(() => {
    store = new PresetStore();
    const injected = injectMockDB(store);
    handlers = injected.handlers;
    stores = injected.stores;
  });

  describe("savePlayerPreset", () => {
    test("saves a player preset and adds to presets array", async () => {
      const preset = await store.savePlayerPreset("Test Preset", ["Alice", "Bob"]);
      expect(preset).not.toBeNull();
      expect(preset?.name).toBe("Test Preset");
      expect(preset?.playerNames).toEqual(["Alice", "Bob"]);
      expect(store.presets).toHaveLength(1);
    });

    test("returns null when playerNames is empty", async () => {
      const result = await store.savePlayerPreset("Test", []);
      expect(result).toBeNull();
      expect(store.presets).toHaveLength(0);
    });

    test("handles db error gracefully", async () => {
      handlers.put = (): Promise<string> => Promise.reject(new Error("DB error"));
      const result = await store.savePlayerPreset("Test", ["Alice"]);
      expect(result).toBeNull();
    });
  });

  describe("saveGamePreset", () => {
    test("saves a game preset", async () => {
      const preset = await store.saveGamePreset("Game Preset", ["Alice", "Bob"], "x01", {
        variant: 501,
        outRule: "double",
      });
      expect(preset).not.toBeNull();
      expect(preset?.name).toBe("Game Preset");
      expect(preset?.gameType).toBe("x01");
      expect(store.presets).toHaveLength(1);
    });

    test("saves the settings chosen in the game setup", async () => {
      // The game store holds its config as MobX observables, which a database cannot copy
      ensureX01Registered();
      const gameStore = new GameStore();
      gameStore.selectGame("x01");
      gameStore.updateConfig({ variant: 301, outRule: "double", legs: 3 });

      const preset = await store.saveGamePreset(
        "BM",
        ["Bernhard", "Marco"],
        "x01",
        gameStore.gameConfig as Record<string, unknown>
      );

      expect(preset).not.toBeNull();
      expect(stores.presets?.get(preset?.id ?? "")).toEqual({
        id: preset?.id,
        name: "BM",
        playerNames: ["Bernhard", "Marco"],
        gameType: "x01",
        gameConfig: { variant: 301, outRule: "double", legs: 3 },
        createdAt: preset?.createdAt,
      });
    });

    test("returns null when playerNames is empty", async () => {
      const result = await store.saveGamePreset("Test", [], "x01", {});
      expect(result).toBeNull();
    });

    test("handles db error gracefully", async () => {
      handlers.put = (): Promise<string> => Promise.reject(new Error("DB error"));
      const result = await store.saveGamePreset("Test", ["Alice"], "x01", {});
      expect(result).toBeNull();
    });
  });

  describe("deletePreset", () => {
    test("deletes a preset and removes from array", async () => {
      const preset = await store.savePlayerPreset("To Delete", ["Alice"]);
      expect(store.presets).toHaveLength(1);

      const presetId = preset?.id ?? "";
      const result = await store.deletePreset(presetId);
      expect(result).toBe(true);
      expect(store.presets).toHaveLength(0);
    });

    test("handles db error gracefully", async () => {
      handlers.delete = (): Promise<void> => Promise.reject(new Error("DB error"));
      const result = await store.deletePreset("some-id");
      expect(result).toBe(false);
    });
  });

  describe("rememberPlayer", () => {
    test("adds a player name to remembered list", async () => {
      const result = await store.rememberPlayer("Alice");
      expect(result).toBe(true);
      expect(store.rememberedPlayers).toContain("Alice");
    });

    test("returns false for empty trimmed name", async () => {
      const result = await store.rememberPlayer("   ");
      expect(result).toBe(false);
    });

    test("returns false for already remembered player", async () => {
      await store.rememberPlayer("Alice");
      const result = await store.rememberPlayer("Alice");
      expect(result).toBe(false);
    });

    test("trims the name", async () => {
      await store.rememberPlayer("  Alice  ");
      expect(store.rememberedPlayers).toContain("Alice");
    });

    test("sorts remembered players", async () => {
      await store.rememberPlayer("Charlie");
      await store.rememberPlayer("Alice");
      await store.rememberPlayer("Bob");
      expect(store.rememberedPlayers).toEqual(["Alice", "Bob", "Charlie"]);
    });

    test("handles db error gracefully", async () => {
      handlers.put = (): Promise<string> => Promise.reject(new Error("DB error"));
      const result = await store.rememberPlayer("Alice");
      expect(result).toBe(false);
    });
  });

  describe("rememberPlayers", () => {
    test("remembers multiple players", async () => {
      await store.rememberPlayers(["Alice", "Bob", "Charlie"]);
      expect(store.rememberedPlayers).toHaveLength(3);
    });
  });

  describe("updateRememberedPlayer", () => {
    test("updates a remembered player name", async () => {
      await store.rememberPlayer("Alice");
      const result = await store.updateRememberedPlayer("Alice", "Alicia");
      expect(result).toBe(true);
      expect(store.rememberedPlayers).toContain("Alicia");
      expect(store.rememberedPlayers).not.toContain("Alice");
    });

    test("returns false for empty new name", async () => {
      await store.rememberPlayer("Alice");
      const result = await store.updateRememberedPlayer("Alice", "  ");
      expect(result).toBe(false);
    });

    test("returns false when new name already exists (different from old)", async () => {
      await store.rememberPlayer("Alice");
      await store.rememberPlayer("Bob");
      const result = await store.updateRememberedPlayer("Alice", "Bob");
      expect(result).toBe(false);
    });

    test("allows updating to the same name (trimmed)", async () => {
      await store.rememberPlayer("Alice");
      const result = await store.updateRememberedPlayer("Alice", "Alice");
      expect(result).toBe(true);
    });

    test("handles db error gracefully", async () => {
      await store.rememberPlayer("Alice");
      handlers.delete = (): Promise<void> => Promise.reject(new Error("DB error"));
      const result = await store.updateRememberedPlayer("Alice", "Alicia");
      expect(result).toBe(false);
    });
  });

  describe("forgetPlayer", () => {
    test("removes a player from remembered list", async () => {
      await store.rememberPlayer("Alice");
      expect(store.rememberedPlayers).toHaveLength(1);

      const result = await store.forgetPlayer("Alice");
      expect(result).toBe(true);
      expect(store.rememberedPlayers).toHaveLength(0);
    });

    test("handles db error gracefully", async () => {
      handlers.delete = (): Promise<void> => Promise.reject(new Error("DB error"));
      const result = await store.forgetPlayer("Alice");
      expect(result).toBe(false);
    });
  });
});
