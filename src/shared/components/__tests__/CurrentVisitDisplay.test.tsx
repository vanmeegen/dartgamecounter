import { afterEach, describe, expect, test } from "bun:test";
import type { Dart, Visit } from "../../../types";
import { byTestId, cleanup, renderWithApp } from "../../../test-utils/render";
import { CurrentVisitDisplay } from "../CurrentVisitDisplay";

function visitOf(darts: Dart[], busted = false): Visit {
  return {
    darts,
    total: darts.reduce((sum, dart) => sum + dart.segment * dart.multiplier, 0),
    busted,
  };
}

/** The texts of the visit display from left to right */
function shownTexts(): string[] {
  return [...byTestId("current-visit").querySelectorAll("p")].map((p) => p.textContent ?? "");
}

const EMPTY = visitOf([]);
const T20: Dart = { segment: 20, multiplier: 3 };
const S19: Dart = { segment: 19, multiplier: 1 };
const D12: Dart = { segment: 12, multiplier: 2 };

describe("CurrentVisitDisplay", () => {
  afterEach(cleanup);

  test("an empty visit shows three numbered slots and no total", () => {
    renderWithApp(<CurrentVisitDisplay visit={EMPTY} />);
    expect(shownTexts()).toEqual(["1", "2", "3"]);
  });

  test("thrown darts fill the slots from the left and are added up", () => {
    renderWithApp(<CurrentVisitDisplay visit={visitOf([T20, S19])} />);
    expect(shownTexts()).toEqual(["T20", "19", "3", "= 79"]);
  });

  test("a full visit shows all three darts and the total", () => {
    renderWithApp(<CurrentVisitDisplay visit={visitOf([T20, S19, D12])} />);
    expect(shownTexts()).toEqual(["T20", "19", "D12", "= 103"]);
  });

  test("a bust is named instead of the total", () => {
    renderWithApp(<CurrentVisitDisplay visit={visitOf([T20, T20], true)} />);
    expect(shownTexts()).toEqual(["T20", "T20", "3", "BUST"]);
  });

  test("the finished visit stays visible until the next dart is thrown", () => {
    const finished = visitOf([T20, T20, T20]);
    renderWithApp(<CurrentVisitDisplay visit={EMPTY} lastCompletedVisit={finished} />);
    expect(shownTexts()).toEqual(["T20", "T20", "T20", "= 180"]);
  });

  test("the running visit wins over the finished one", () => {
    const finished = visitOf([T20, T20, T20]);
    renderWithApp(<CurrentVisitDisplay visit={visitOf([S19])} lastCompletedVisit={finished} />);
    expect(shownTexts()).toEqual(["19", "2", "3", "= 19"]);
  });
});
