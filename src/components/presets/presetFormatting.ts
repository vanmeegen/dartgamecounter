/**
 * Preset formatting utilities - presentation logic of the preset list and the
 * save dialog.
 */

import { gameRegistry } from "../../games/registry";
import { isGamePreset, type Preset } from "../../types";

const SEPARATOR = " · ";

/** What a tap on a preset without game settings leads to */
export const CHOOSE_GAME = "choose game";

const OUT_RULE_LABEL: Record<string, string> = { double: "Double Out", single: "Single Out" };

function gameName(gameType: string | undefined): string {
  if (!gameType) return "Game";
  return gameRegistry.get(gameType)?.name ?? gameType.toUpperCase();
}

/**
 * Describe game type and settings in a few words, e.g. "301 Double Out · First to 3".
 */
export function describeGameSettings(
  gameType: string | undefined,
  config: Record<string, unknown>
): string {
  const parts: string[] = [];
  if (typeof config.variant === "number") {
    const outRule = OUT_RULE_LABEL[String(config.outRule)];
    parts.push(outRule ? `${config.variant} ${outRule}` : `${config.variant}`);
  } else {
    parts.push(gameName(gameType));
  }
  if (typeof config.legs === "number" && config.legs > 1) {
    parts.push(`First to ${config.legs}`);
  }
  return parts.join(SEPARATOR);
}

/**
 * Describe what a preset holds: its players and, if saved, the game settings.
 */
export function describePreset(playerNames: string[], gameSettings: string | null): string {
  return [playerNames.join(", "), gameSettings ?? CHOOSE_GAME].join(SEPARATOR);
}

/**
 * Generate a human-readable description for a preset.
 */
export function getPresetDescription(preset: Preset): string {
  const gameSettings = isGamePreset(preset)
    ? describeGameSettings(preset.gameType, preset.gameConfig)
    : null;
  return describePreset(preset.playerNames, gameSettings);
}
