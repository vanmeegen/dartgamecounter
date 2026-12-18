/**
 * Game registration for tests. The registry is shared by all test files and
 * some of them remove games again, so tests that need X01 register it themselves.
 */

import type { ComponentType } from "react";
import { gameRegistry } from "../games/registry";
import type { GameConfigComponentProps, GamePlayComponentProps } from "../games/types";
import { X01Game } from "../games/x01/X01Game";
import type { X01Config } from "../games/x01/types";

const StubConfig = (() => null) as ComponentType<GameConfigComponentProps<X01Config>>;
const StubPlay = (() => null) as ComponentType<GamePlayComponentProps>;

/** Makes sure X01 can be selected and started. */
export function ensureX01Registered(): void {
  if (gameRegistry.has("x01")) return;
  gameRegistry.register<X01Config>({
    id: "x01",
    name: "X01",
    description: "Classic countdown (301/501)",
    minPlayers: 1,
    maxPlayers: 8,
    defaultConfig: { variant: 501, outRule: "double", legs: 1 },
    ConfigComponent: StubConfig,
    PlayComponent: StubPlay,
    createGame: (players, config) => new X01Game(players, config),
  });
}
