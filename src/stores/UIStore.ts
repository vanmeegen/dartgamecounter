/**
 * UIStore - manages UI state (current view, input method, dialogs, PWA install)
 */

import { makeAutoObservable, runInAction } from "mobx";
import type { AppView, InputMethod, StatsScope, ThemeMode } from "../types";
import { PAGE_BACKGROUND } from "../theme/theme";

// Type for the beforeinstallprompt event
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const THEME_STORAGE_KEY = "dartgamecounter.theme";

function loadThemeMode(): ThemeMode {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    // Storage can be blocked (private mode); the light theme is the default
    return "light";
  }
}

export class UIStore {
  currentView: AppView = "player-setup";
  inputMethod: InputMethod = "buttons";
  showWinnerDialog = false;
  winnerStatsScope: StatsScope = "game";
  showGameMenu = false;
  themeMode: ThemeMode = loadThemeMode();

  // PWA install prompt
  private installPromptEvent: BeforeInstallPromptEvent | null = null;
  canInstall = false;
  isInstalled = false;

  constructor() {
    makeAutoObservable(this, {
      setupInstallPrompt: false,
    });
    this.checkIfInstalled();
    this.applyThemeToDocument();
  }

  toggleThemeMode(): void {
    this.themeMode = this.themeMode === "light" ? "dark" : "light";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, this.themeMode);
    } catch {
      // Not remembered if storage is blocked; the theme still switches
    }
    this.applyThemeToDocument();
  }

  /** The page background (index.css) and the browser bar live outside the React tree. */
  private applyThemeToDocument(): void {
    document.documentElement.dataset.theme = this.themeMode;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", PAGE_BACKGROUND[this.themeMode]);
  }

  private checkIfInstalled(): void {
    // Check if running in standalone mode (installed PWA)
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    this.isInstalled = isStandalone;
  }

  setupInstallPrompt(): void {
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      runInAction(() => {
        this.installPromptEvent = e as BeforeInstallPromptEvent;
        this.canInstall = true;
      });
    });

    window.addEventListener("appinstalled", () => {
      runInAction(() => {
        this.canInstall = false;
        this.isInstalled = true;
        this.installPromptEvent = null;
      });
    });
  }

  async promptInstall(): Promise<boolean> {
    if (!this.installPromptEvent) return false;

    await this.installPromptEvent.prompt();
    const { outcome } = await this.installPromptEvent.userChoice;

    runInAction(() => {
      if (outcome === "accepted") {
        this.canInstall = false;
        this.installPromptEvent = null;
      }
    });

    return outcome === "accepted";
  }

  setView(view: AppView): void {
    this.currentView = view;
  }

  setInputMethod(method: InputMethod): void {
    this.inputMethod = method;
  }

  toggleInputMethod(): void {
    this.inputMethod = this.inputMethod === "buttons" ? "dartboard" : "buttons";
  }

  openWinnerDialog(): void {
    this.showWinnerDialog = true;
    this.winnerStatsScope = "game";
  }

  setWinnerStatsScope(scope: StatsScope): void {
    this.winnerStatsScope = scope;
  }

  closeWinnerDialog(): void {
    this.showWinnerDialog = false;
  }

  openGameMenu(): void {
    this.showGameMenu = true;
  }

  closeGameMenu(): void {
    this.showGameMenu = false;
  }

  goToPlayerSetup(): void {
    this.currentView = "player-setup";
  }

  goToGameConfig(): void {
    this.currentView = "game-config";
  }

  goToGamePlay(): void {
    this.currentView = "game-play";
  }

  goToStatistics(): void {
    this.currentView = "statistics";
  }

  reset(): void {
    this.currentView = "player-setup";
    this.inputMethod = "buttons";
    this.showWinnerDialog = false;
    this.showGameMenu = false;
  }
}
