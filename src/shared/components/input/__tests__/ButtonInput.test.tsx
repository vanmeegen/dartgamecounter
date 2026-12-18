import { afterEach, describe, expect, test } from "bun:test";
import type { Multiplier } from "../../../../types";
import {
  button,
  buttons,
  byTestId,
  cleanup,
  click,
  renderWithApp,
} from "../../../../test-utils/render";
import { ButtonInput } from "../ButtonInput";

interface Thrown {
  segment: number;
  multiplier: Multiplier;
}

interface Keypad {
  thrown: Thrown[];
  undone: () => number;
}

function renderKeypad(): Keypad {
  const thrown: Thrown[] = [];
  let undone = 0;
  renderWithApp(
    <ButtonInput
      onThrow={(segment, multiplier) => thrown.push({ segment, multiplier })}
      onUndo={() => undone++}
    />
  );
  return { thrown, undone: () => undone };
}

describe("ButtonInput", () => {
  afterEach(cleanup);

  test("has 25 keys: Double, Triple, Undo, 1-20, 25 and Miss", () => {
    renderKeypad();
    const names = buttons(byTestId("keypad")).map(
      (key) => key.getAttribute("aria-label") ?? key.textContent
    );
    const numbers = Array.from({ length: 20 }, (_, index) => String(index + 1));
    expect(names).toEqual(["Double", "Triple", "Undo", ...numbers, "25", "Miss"]);
  });

  test("a number key throws a single", () => {
    const { thrown } = renderKeypad();
    click(button("20"));
    expect(thrown).toEqual([{ segment: 20, multiplier: 1 }]);
  });

  test("Triple relabels the keys, applies to one throw and resets", () => {
    const { thrown } = renderKeypad();
    click(button("Triple"));
    click(button("T20"));
    click(button("20"));
    expect(thrown).toEqual([
      { segment: 20, multiplier: 3 },
      { segment: 20, multiplier: 1 },
    ]);
  });

  test("Double applies to one throw", () => {
    const { thrown } = renderKeypad();
    click(button("Double"));
    click(button("D16"));
    expect(thrown).toEqual([{ segment: 16, multiplier: 2 }]);
  });

  test("tapping the active modifier again switches it off", () => {
    const { thrown } = renderKeypad();
    click(button("Double"));
    click(button("Double"));
    click(button("7"));
    expect(thrown).toEqual([{ segment: 7, multiplier: 1 }]);
  });

  test("25 is the outer bull, with a modifier it becomes the bull", () => {
    const { thrown } = renderKeypad();
    click(button("25"));
    click(button("Double"));
    click(button("Bull"));
    expect(thrown).toEqual([
      { segment: 25, multiplier: 1 },
      { segment: 50, multiplier: 1 },
    ]);
  });

  test("Miss throws nothing and clears the modifier", () => {
    const { thrown } = renderKeypad();
    click(button("Triple"));
    click(button("Miss"));
    click(button("5"));
    expect(thrown).toEqual([
      { segment: 0, multiplier: 1 },
      { segment: 5, multiplier: 1 },
    ]);
  });

  test("Undo reports the undo and throws nothing", () => {
    const { thrown, undone } = renderKeypad();
    click(button("Undo"));
    expect(undone()).toBe(1);
    expect(thrown).toEqual([]);
  });
});
