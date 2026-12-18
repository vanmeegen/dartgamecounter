/**
 * UI state type definitions
 */

export type AppView = "player-setup" | "game-config" | "game-play" | "statistics";

export type InputMethod = "buttons" | "dartboard";

export type ThemeMode = "light" | "dark";

/** Which figures the winner dialog shows: the running game or all games ever played */
export type StatsScope = "game" | "allTime";
