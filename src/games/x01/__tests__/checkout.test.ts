/**
 * Tests for checkout calculator utility
 */

import { describe, it, expect } from "bun:test";
import { calculateCheckout, getCheckoutSuggestion, COMMON_CHECKOUTS } from "../checkout";
import { getDartValue, isDouble } from "../../../types/dart.types";
import type { Dart } from "../../../types";
import type { OutRule } from "../types";

/** All darts that can physically be thrown (excluding a miss). */
function allDarts(): Dart[] {
  const darts: Dart[] = [];
  for (let segment = 1; segment <= 20; segment++) {
    darts.push({ segment, multiplier: 1 }, { segment, multiplier: 2 }, { segment, multiplier: 3 });
  }
  darts.push({ segment: 25, multiplier: 1 }, { segment: 50, multiplier: 1 });
  return darts;
}

/** Independent brute force: fewest darts needed to finish, or null if impossible in 3. */
function bruteForceMinDarts(score: number, outRule: OutRule): number | null {
  const darts = allDarts();
  const finishers = outRule === "double" ? darts.filter(isDouble) : darts;
  const finishValues = new Set(finishers.map(getDartValue));
  const anyValues = [...new Set(darts.map(getDartValue))];
  if (finishValues.has(score)) return 1;
  if (anyValues.some((a) => finishValues.has(score - a))) return 2;
  if (anyValues.some((a) => anyValues.some((b) => finishValues.has(score - a - b)))) return 3;
  return null;
}

function sumOf(darts: Dart[]): number {
  return darts.reduce((sum, dart) => sum + getDartValue(dart), 0);
}

describe("calculateCheckout", () => {
  describe("double out", () => {
    it("returns null for impossible scores", () => {
      expect(calculateCheckout(171, 3, "double")).toBeNull();
      expect(calculateCheckout(1, 3, "double")).toBeNull(); // Can't finish on 1 with double out
      expect(calculateCheckout(0, 3, "double")).toBeNull();
    });

    it("finds 1-dart finishes on doubles", () => {
      const d20 = calculateCheckout(40, 1, "double");
      expect(d20).not.toBeNull();
      expect(d20?.description).toBe("D20");

      const bull = calculateCheckout(50, 1, "double");
      expect(bull).not.toBeNull();
      expect(bull?.description).toBe("Bull");

      const d1 = calculateCheckout(2, 1, "double");
      expect(d1).not.toBeNull();
      expect(d1?.description).toBe("D1");
    });

    it("returns null when not enough darts for finish", () => {
      // 100 requires 2 darts minimum (T20 D20)
      expect(calculateCheckout(100, 1, "double")).toBeNull();
      // 170 requires 3 darts
      expect(calculateCheckout(170, 2, "double")).toBeNull();
    });

    it("finds 2-dart finishes", () => {
      // 100 = T20 D20
      const result100 = calculateCheckout(100, 2, "double");
      expect(result100).not.toBeNull();
      expect(result100?.darts).toHaveLength(2);

      // 80 = T20 D10
      const result80 = calculateCheckout(80, 2, "double");
      expect(result80).not.toBeNull();
      expect(result80?.darts).toHaveLength(2);
    });

    it("returns null for impossible 3-dart checkouts (bogey numbers)", () => {
      // 169, 168, 166, 165, 163, 162 are impossible with double out
      expect(calculateCheckout(169, 3, "double")).toBeNull();
      expect(calculateCheckout(168, 3, "double")).toBeNull();
      expect(calculateCheckout(166, 3, "double")).toBeNull();
      expect(calculateCheckout(165, 3, "double")).toBeNull();
      expect(calculateCheckout(163, 3, "double")).toBeNull();
      expect(calculateCheckout(162, 3, "double")).toBeNull();
    });

    it("finds 3-dart finishes", () => {
      // 170 = T20 T20 Bull (max checkout)
      const result170 = calculateCheckout(170, 3, "double");
      expect(result170).not.toBeNull();
      expect(result170?.darts).toHaveLength(3);

      // 141 = T20 T19 D12
      const result141 = calculateCheckout(141, 3, "double");
      expect(result141).not.toBeNull();
      expect(result141?.darts).toHaveLength(3);
    });

    it("returns null for 0 darts remaining", () => {
      expect(calculateCheckout(40, 0, "double")).toBeNull();
    });
  });

  describe("single out", () => {
    it("finds 1-dart finishes on any segment", () => {
      // Single 1
      const s1 = calculateCheckout(1, 1, "single");
      expect(s1).not.toBeNull();
      expect(s1?.description).toBe("1");

      // Triple 20
      const t20 = calculateCheckout(60, 1, "single");
      expect(t20).not.toBeNull();
      expect(t20?.description).toBe("T20");

      // Double 20
      const d20 = calculateCheckout(40, 1, "single");
      expect(d20).not.toBeNull();
    });

    it("handles scores that require specific segments", () => {
      // 25 = Single bull
      const sb = calculateCheckout(25, 1, "single");
      expect(sb).not.toBeNull();
      expect(sb?.description).toBe("25");
    });
  });
});

describe("COMMON_CHECKOUTS table", () => {
  it("has all checkouts from 2 to 170", () => {
    for (let score = 2; score <= 170; score++) {
      // Not all scores have checkouts (e.g., 169, 168, 166, 165, 163, 162, 159)
      const checkout = COMMON_CHECKOUTS[score];
      if (checkout) {
        expect(typeof checkout).toBe("string");
        expect(checkout.length).toBeGreaterThan(0);
      }
    }
  });

  it("has correct max checkout of 170", () => {
    expect(COMMON_CHECKOUTS[170]).toBe("T20 T20 Bull");
  });

  it("has correct 2-dart checkouts", () => {
    expect(COMMON_CHECKOUTS[100]).toBe("T20 D20");
    expect(COMMON_CHECKOUTS[40]).toBe("D20");
    expect(COMMON_CHECKOUTS[50]).toBe("10 D20");
  });

  it("has no checkout for impossible scores", () => {
    expect(COMMON_CHECKOUTS[169]).toBeUndefined();
    expect(COMMON_CHECKOUTS[168]).toBeUndefined();
    expect(COMMON_CHECKOUTS[166]).toBeUndefined();
  });
});

describe("getCheckoutSuggestion", () => {
  it("prefers common checkouts table for double out", () => {
    const result = getCheckoutSuggestion(170, 3, "double");
    expect(result).not.toBeNull();
    expect(result?.description).toBe("T20 T20 Bull");
    expect(result?.darts).toHaveLength(3);
  });

  it("falls back to calculation for single out", () => {
    const result = getCheckoutSuggestion(100, 3, "single");
    expect(result).not.toBeNull();
    // Single out can finish differently than double out
  });

  it("returns null for impossible scores", () => {
    expect(getCheckoutSuggestion(171, 3, "double")).toBeNull();
    expect(getCheckoutSuggestion(1, 3, "double")).toBeNull();
  });

  it("respects darts remaining parameter", () => {
    // 170 needs 3 darts
    expect(getCheckoutSuggestion(170, 2, "double")).toBeNull();
    expect(getCheckoutSuggestion(170, 3, "double")).not.toBeNull();
  });
});

describe("double out conventions", () => {
  it("every table route adds up and ends on a double", () => {
    for (const [score, description] of Object.entries(COMMON_CHECKOUTS)) {
      const result = getCheckoutSuggestion(Number(score), 3, "double");
      expect(result?.description).toBe(description);
      expect(sumOf(result?.darts ?? [])).toBe(Number(score));
      expect(isDouble((result?.darts ?? []).at(-1) as Dart)).toBe(true);
    }
  });

  it("suggests a valid finish exactly when one exists for the darts in hand", () => {
    for (let score = 1; score <= 180; score++) {
      const minDarts = bruteForceMinDarts(score, "double");
      for (let dartsRemaining = 1; dartsRemaining <= 3; dartsRemaining++) {
        const result = getCheckoutSuggestion(score, dartsRemaining, "double");
        if (minDarts === null || minDarts > dartsRemaining) {
          expect(result).toBeNull();
          continue;
        }
        expect(result).not.toBeNull();
        const darts = result?.darts ?? [];
        expect(darts.length).toBeLessThanOrEqual(dartsRemaining);
        expect(sumOf(darts)).toBe(score);
        expect(isDouble(darts.at(-1) as Dart)).toBe(true);
      }
    }
  });

  it("uses the usual routes with three darts in hand", () => {
    expect(getCheckoutSuggestion(160, 3, "double")?.description).toBe("T20 T20 D20");
    expect(getCheckoutSuggestion(125, 3, "double")?.description).toBe("25 T20 D20");
    expect(getCheckoutSuggestion(100, 3, "double")?.description).toBe("T20 D20");
    expect(getCheckoutSuggestion(50, 3, "double")?.description).toBe("10 D20");
    expect(getCheckoutSuggestion(32, 3, "double")?.description).toBe("D16");
    expect(getCheckoutSuggestion(31, 3, "double")?.description).toBe("15 D8");
  });

  it("switches to the bull finish when only two darts are left", () => {
    expect(getCheckoutSuggestion(110, 2, "double")?.description).toBe("T20 Bull");
    expect(getCheckoutSuggestion(107, 2, "double")?.description).toBe("T19 Bull");
    expect(getCheckoutSuggestion(104, 2, "double")?.description).toBe("T18 Bull");
    expect(getCheckoutSuggestion(101, 2, "double")?.description).toBe("T17 Bull");
    expect(getCheckoutSuggestion(99, 2, "double")).toBeNull();
  });

  it("goes for the bull on 50 with the last dart", () => {
    expect(getCheckoutSuggestion(50, 1, "double")?.description).toBe("Bull");
    expect(getCheckoutSuggestion(50, 2, "double")?.description).toBe("10 D20");
  });
});

describe("single out", () => {
  it("suggests a valid finish exactly when one exists for the darts in hand", () => {
    for (let score = 1; score <= 180; score++) {
      const minDarts = bruteForceMinDarts(score, "single");
      for (let dartsRemaining = 1; dartsRemaining <= 3; dartsRemaining++) {
        const result = getCheckoutSuggestion(score, dartsRemaining, "single");
        if (minDarts === null || minDarts > dartsRemaining) {
          expect(result).toBeNull();
          continue;
        }
        const darts = result?.darts ?? [];
        expect(darts.length).toBeGreaterThanOrEqual(minDarts);
        expect(darts.length).toBeLessThanOrEqual(dartsRemaining);
        expect(sumOf(darts)).toBe(score);
      }
    }
  });

  it("covers finishes above 170", () => {
    expect(getCheckoutSuggestion(180, 3, "single")?.description).toBe("T20 T20 T20");
    expect(getCheckoutSuggestion(171, 3, "single")?.description).toBe("T20 T20 T17");
    expect(getCheckoutSuggestion(179, 3, "single")).toBeNull();
  });

  it("prefers the big single over a double or triple of the same value", () => {
    expect(getCheckoutSuggestion(20, 3, "single")?.description).toBe("20");
    expect(getCheckoutSuggestion(18, 1, "single")?.description).toBe("18");
    expect(getCheckoutSuggestion(12, 2, "single")?.description).toBe("12");
  });

  it("prefers a double over a triple when no single fits", () => {
    expect(getCheckoutSuggestion(24, 1, "single")?.description).toBe("D12");
    expect(getCheckoutSuggestion(40, 2, "single")?.description).toBe("D20");
    expect(getCheckoutSuggestion(50, 3, "single")?.description).toBe("Bull");
  });

  it("plays two singles when that leaves a dart to spare", () => {
    expect(getCheckoutSuggestion(21, 3, "single")?.description).toBe("20 1");
    expect(getCheckoutSuggestion(35, 3, "single")?.description).toBe("20 15");
    expect(getCheckoutSuggestion(40, 3, "single")?.description).toBe("20 20");
  });

  it("goes for the one-dart finish when no dart is to spare", () => {
    expect(getCheckoutSuggestion(21, 2, "single")?.description).toBe("T7");
    expect(getCheckoutSuggestion(60, 3, "single")?.description).toBe("T20");
    expect(getCheckoutSuggestion(23, 2, "single")?.description).toBe("20 3");
  });

  it("combines one single with the easiest second target", () => {
    expect(getCheckoutSuggestion(41, 3, "single")?.description).toBe("1 D20");
    expect(getCheckoutSuggestion(100, 3, "single")?.description).toBe("T20 D20");
    expect(getCheckoutSuggestion(121, 3, "single")?.description).toBe("T20 T20 1");
  });

  it("picks the triple whose single still leaves a one-dart finish", () => {
    // T19 4: hitting single 19 leaves 42 = T14 with the last dart.
    // T20 1 would leave 41, which needs two more darts.
    expect(getCheckoutSuggestion(61, 2, "single")?.description).toBe("T19 4");
    expect(getCheckoutSuggestion(61, 3, "single")?.description).toBe("T20 1");
  });
});
