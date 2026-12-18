import { describe, expect, test, beforeEach } from "bun:test";
import { UIStore } from "../UIStore";

describe("UIStore", () => {
  let store: UIStore;

  beforeEach(() => {
    store = new UIStore();
  });

  describe("initial state", () => {
    test("starts on player-setup view", () => {
      expect(store.currentView).toBe("player-setup");
    });

    test("starts with buttons input method", () => {
      expect(store.inputMethod).toBe("buttons");
    });
  });

  describe("navigation", () => {
    test("goToPlayerSetup sets view", () => {
      store.goToGameConfig();
      store.goToPlayerSetup();
      expect(store.currentView).toBe("player-setup");
    });

    test("goToStatistics sets view", () => {
      store.goToStatistics();
      expect(store.currentView).toBe("statistics");
    });

    test("goToGameConfig sets view", () => {
      store.goToGameConfig();
      expect(store.currentView).toBe("game-config");
    });

    test("goToGamePlay sets view", () => {
      store.goToGamePlay();
      expect(store.currentView).toBe("game-play");
    });
  });

  describe("input method", () => {
    test("toggleInputMethod switches between buttons and dartboard", () => {
      expect(store.inputMethod).toBe("buttons");
      store.toggleInputMethod();
      expect(store.inputMethod).toBe("dartboard");
      store.toggleInputMethod();
      expect(store.inputMethod).toBe("buttons");
    });

    test("setInputMethod sets specific method", () => {
      store.setInputMethod("dartboard");
      expect(store.inputMethod).toBe("dartboard");
    });
  });

  describe("winner statistics scope", () => {
    test("starts with the figures of the current game", () => {
      expect(store.winnerStatsScope).toBe("game");
    });

    test("can be switched to the all-time figures", () => {
      store.setWinnerStatsScope("allTime");
      expect(store.winnerStatsScope).toBe("allTime");
    });

    test("every newly opened winner dialog shows the current game again", () => {
      store.setWinnerStatsScope("allTime");
      store.closeWinnerDialog();
      store.openWinnerDialog();
      expect(store.winnerStatsScope).toBe("game");
    });
  });

  describe("winner dialog", () => {
    test("openWinnerDialog shows dialog", () => {
      expect(store.showWinnerDialog).toBe(false);
      store.openWinnerDialog();
      expect(store.showWinnerDialog).toBe(true);
    });

    test("closeWinnerDialog hides dialog", () => {
      store.openWinnerDialog();
      store.closeWinnerDialog();
      expect(store.showWinnerDialog).toBe(false);
    });
  });

  describe("reset", () => {
    test("resets to initial state", () => {
      store.goToGamePlay();
      store.setInputMethod("dartboard");
      store.openWinnerDialog();
      store.reset();
      expect(store.currentView).toBe("player-setup");
      expect(store.inputMethod).toBe("buttons");
      expect(store.showWinnerDialog).toBe(false);
    });
  });
});

describe("UIStore theme", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("starts with the light theme", () => {
    expect(new UIStore().themeMode).toBe("light");
  });

  test("toggles between light and dark", () => {
    const store = new UIStore();
    store.toggleThemeMode();
    expect(store.themeMode).toBe("dark");
    store.toggleThemeMode();
    expect(store.themeMode).toBe("light");
  });

  test("remembers the chosen theme", () => {
    new UIStore().toggleThemeMode();
    expect(new UIStore().themeMode).toBe("dark");
  });

  test("ignores an unknown stored value", () => {
    localStorage.setItem("dartgamecounter.theme", "purple");
    expect(new UIStore().themeMode).toBe("light");
  });

  test("marks the document so page background and browser bar match the theme", () => {
    const meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    document.head.appendChild(meta);

    const store = new UIStore();
    expect(document.documentElement.dataset.theme).toBe("light");
    store.toggleThemeMode();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(meta.getAttribute("content")).toBe("#1c2428");
    meta.remove();
  });

  test("keeps the theme when the game state is reset", () => {
    const store = new UIStore();
    store.toggleThemeMode();
    store.reset();
    expect(store.themeMode).toBe("dark");
  });
});

describe("UIStore game menu", () => {
  test("opens and closes", () => {
    const store = new UIStore();
    expect(store.showGameMenu).toBe(false);
    store.openGameMenu();
    expect(store.showGameMenu).toBe(true);
    store.closeGameMenu();
    expect(store.showGameMenu).toBe(false);
  });

  test("is closed by a reset", () => {
    const store = new UIStore();
    store.openGameMenu();
    store.reset();
    expect(store.showGameMenu).toBe(false);
  });
});
