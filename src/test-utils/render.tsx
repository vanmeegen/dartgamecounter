/**
 * Test helpers for rendering components into the happy-dom document with the
 * app's theme and stores, without an extra testing library.
 */

import type { ReactElement } from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createTheme, ThemeProvider, type Theme } from "@mui/material/styles";
import { StoreProvider } from "../hooks/useStores";
import { RootStore } from "../stores/RootStore";
import { THEMES } from "../theme";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export interface RenderResult {
  container: HTMLElement;
  store: RootStore;
  unmount: () => void;
}

const mounted: Root[] = [];

/** The app theme without ripple animations, which would outlive the test */
function testTheme(store: RootStore): Theme {
  return createTheme(THEMES[store.uiStore.themeMode], {
    components: { MuiButtonBase: { defaultProps: { disableRipple: true } } },
  });
}

/** Renders the element inside theme and store providers. */
export function renderWithApp(element: ReactElement, store = new RootStore()): RenderResult {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  act(() => {
    root.render(
      <StoreProvider store={store}>
        <ThemeProvider theme={testTheme(store)}>{element}</ThemeProvider>
      </StoreProvider>
    );
  });
  return { container, store, unmount: () => act(() => root.unmount()) };
}

/**
 * Unmounts everything rendered so far, empties the document and forgets stored
 * settings. Call in afterEach.
 */
export function cleanup(): void {
  act(() => {
    mounted.splice(0).forEach((root) => root.unmount());
  });
  document.body.innerHTML = "";
  localStorage.clear();
}

/** Clicks an element and lets React and MobX settle. */
export function click(element: Element): void {
  act(() => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
}

/** Runs a state change and lets React re-render. */
export function settle(change: () => void): void {
  act(change);
}

/** The element with the given data-testid; fails the test if it is missing. */
export function byTestId(id: string, within: ParentNode = document): HTMLElement {
  const element = within.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (!element) throw new Error(`No element with data-testid "${id}"`);
  return element;
}

/** All buttons (also MUI list buttons) inside the given node. */
export function buttons(within: ParentNode = document): HTMLElement[] {
  return [...within.querySelectorAll<HTMLElement>('button, [role="button"]')];
}

/** The button with the given aria-label or exact text; fails the test if it is missing. */
export function button(name: string, within: ParentNode = document): HTMLElement {
  const match = buttons(within).find(
    (candidate) =>
      candidate.getAttribute("aria-label") === name || candidate.textContent?.trim() === name
  );
  if (!match) throw new Error(`No button named "${name}"`);
  return match;
}

/** Whether a button with the given name exists. */
export function hasButton(name: string, within: ParentNode = document): boolean {
  return buttons(within).some(
    (candidate) =>
      candidate.getAttribute("aria-label") === name || candidate.textContent?.trim() === name
  );
}
