/**
 * Shared IndexedDB setup. All stores open the same database, so the schema
 * and its upgrades are defined in one place.
 */

import { openDB, type IDBPDatabase } from "idb";

const DB_NAME = "dartgamecounter";
const DB_VERSION = 5;

export const PRESET_STORE = "presets";
export const PLAYERS_STORE = "rememberedPlayers";
export const STATS_STORE = "playerStatistics";
export const MATCH_STORE = "matchHistory";

export function openAppDatabase(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (!db.objectStoreNames.contains(PRESET_STORE)) {
        db.createObjectStore(PRESET_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(PLAYERS_STORE)) {
        db.createObjectStore(PLAYERS_STORE, { keyPath: "name" });
      }
      // v3 -> v4: statistics moved from a key per player to a key per game type and player
      if (oldVersion < 4) {
        if (db.objectStoreNames.contains(STATS_STORE)) {
          db.deleteObjectStore(STATS_STORE);
        }
        db.createObjectStore(STATS_STORE, { keyPath: "key" });
      }
      // v5: complete matches for the detailed statistics
      if (!db.objectStoreNames.contains(MATCH_STORE)) {
        db.createObjectStore(MATCH_STORE, { keyPath: "id" });
      }
    },
    // Another open copy of the app wants to upgrade the database: let it
    blocking(_currentVersion, _blockedVersion, event) {
      (event.target as IDBDatabase | null)?.close();
    },
  });
}
