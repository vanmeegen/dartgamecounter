import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { button, cleanup, click, hasButton, renderWithApp } from "../../../../test-utils/render";
import { GameMenu } from "../GameMenu";

describe("GameMenu", () => {
  // Other tests may have stored a design choice
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  test("shows only the menu button until it is opened", () => {
    const { store } = renderWithApp(<GameMenu onLeaveGame={() => undefined} />);
    expect(hasButton("Menu")).toBe(true);
    expect(hasButton("Leave Game")).toBe(false);
    expect(store.uiStore.showGameMenu).toBe(false);
  });

  test("the menu button opens the menu", () => {
    const { store } = renderWithApp(<GameMenu onLeaveGame={() => undefined} />);
    click(button("Menu"));
    expect(store.uiStore.showGameMenu).toBe(true);
    expect(hasButton("Use Dartboard")).toBe(true);
    expect(hasButton("Dark Design")).toBe(true);
    expect(hasButton("Leave Game")).toBe(true);
  });

  test("switching the input closes the menu and offers the way back", () => {
    const { store } = renderWithApp(<GameMenu onLeaveGame={() => undefined} />);
    click(button("Menu"));
    click(button("Use Dartboard"));
    expect(store.uiStore.inputMethod).toBe("dartboard");
    expect(store.uiStore.showGameMenu).toBe(false);

    click(button("Menu"));
    expect(hasButton("Use Buttons")).toBe(true);
  });

  test("switching the design closes the menu and offers the way back", () => {
    const { store } = renderWithApp(<GameMenu onLeaveGame={() => undefined} />);
    const before = store.uiStore.themeMode;
    click(button("Menu"));
    click(button(before === "light" ? "Dark Design" : "Light Design"));
    expect(store.uiStore.themeMode).not.toBe(before);
    expect(store.uiStore.showGameMenu).toBe(false);

    click(button("Menu"));
    expect(hasButton(before === "light" ? "Light Design" : "Dark Design")).toBe(true);
  });

  test("offers installing the app only when the browser allows it", () => {
    const { store } = renderWithApp(<GameMenu onLeaveGame={() => undefined} />);
    click(button("Menu"));
    expect(hasButton("Install App")).toBe(store.uiStore.canInstall);
    expect(store.uiStore.canInstall).toBe(false);
  });

  test("leaving the game closes the menu and reports it", () => {
    let left = 0;
    const { store } = renderWithApp(<GameMenu onLeaveGame={() => left++} />);
    click(button("Menu"));
    click(button("Leave Game"));
    expect(left).toBe(1);
    expect(store.uiStore.showGameMenu).toBe(false);
  });
});
