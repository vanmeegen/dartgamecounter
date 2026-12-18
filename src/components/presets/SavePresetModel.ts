/**
 * SavePresetModel - state and behaviour of the "Save Preset" dialog.
 */

import { makeAutoObservable, runInAction } from "mobx";
import type { RootStore } from "../../stores/RootStore";
import { describeGameSettings, describePreset } from "./presetFormatting";

export class SavePresetModel {
  isOpen = false;
  name = "";
  /** With the game settings a tap on the preset starts the game right away */
  includeGameSettings = true;
  isSaving = false;
  /** The last attempt to save did not work */
  failed = false;

  constructor(private readonly root: RootStore) {
    makeAutoObservable<SavePresetModel, "root">(this, { root: false });
  }

  open(): void {
    this.name = "";
    this.includeGameSettings = true;
    this.failed = false;
    this.isOpen = true;
  }

  close(): void {
    this.isOpen = false;
  }

  setName(name: string): void {
    this.name = name;
  }

  setIncludeGameSettings(include: boolean): void {
    this.includeGameSettings = include;
  }

  get canSave(): boolean {
    return this.name.trim().length > 0 && !this.isSaving;
  }

  /** What the preset will hold, as it will be shown in the preset list. */
  get summary(): string {
    const { playerSetupStore, gameStore } = this.root;
    const gameSettings = this.includeGameSettings
      ? describeGameSettings(
          gameStore.selectedGameId ?? undefined,
          (gameStore.gameConfig ?? {}) as Record<string, unknown>
        )
      : null;
    return describePreset(
      playerSetupStore.players.map((player) => player.name),
      gameSettings
    );
  }

  async save(): Promise<void> {
    if (!this.canSave) return;
    const name = this.name.trim();
    this.isSaving = true;
    this.failed = false;
    let stored = false;
    try {
      stored = this.includeGameSettings
        ? await this.root.saveCurrentAsGamePreset(name)
        : await this.root.saveCurrentAsPlayerPreset(name);
    } catch {
      stored = false;
    }
    runInAction(() => {
      this.isSaving = false;
      this.failed = !stored;
      if (stored) this.isOpen = false;
    });
  }
}
