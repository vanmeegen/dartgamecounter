/**
 * Checkout calculator - suggests the finish for the current score.
 * X01-specific utility.
 *
 * Double out follows the usual checkout chart, adjusted for the number of
 * darts left in the visit. Single out has no chart, so the route is computed:
 * as few darts as possible on the biggest possible targets, and plain singles
 * whenever that still leaves a dart to spare.
 */

import type { Dart } from "../../types";
import { formatDart, getDartValue, isDouble } from "../../types/dart.types";
import type { CheckoutSuggestion, OutRule } from "./types";

type TargetKind = "single" | "double" | "triple" | "outerBull" | "bull";

interface Target {
  dart: Dart;
  value: number;
  kind: TargetKind;
}

type CheckoutTable = Record<number, string>;

const MAX_DARTS = 3;
const MAX_CHECKOUT: Record<OutRule, number> = { double: 170, single: 180 };

/** How hard a target is to hit; lower is easier (roughly inverse to its size). */
const TARGET_COST: Record<TargetKind, number> = {
  single: 1,
  double: 3,
  outerBull: 3.5,
  triple: 4,
  bull: 6,
};

/** Order in which the darts of a computed route are thrown. */
const THROW_ORDER: Record<TargetKind, number> = {
  triple: 0,
  bull: 1,
  outerBull: 2,
  single: 3,
  double: 4,
};

function makeTarget(segment: number, multiplier: 1 | 2 | 3, kind: TargetKind): Target {
  const dart: Dart = { segment, multiplier };
  return { dart, value: getDartValue(dart), kind };
}

const TARGETS: Target[] = [];
for (let segment = 1; segment <= 20; segment++) {
  TARGETS.push(
    makeTarget(segment, 1, "single"),
    makeTarget(segment, 2, "double"),
    makeTarget(segment, 3, "triple")
  );
}
TARGETS.push(makeTarget(25, 1, "outerBull"), makeTarget(50, 1, "bull"));

/**
 * Usual double-out checkouts with three darts in hand.
 */
export const COMMON_CHECKOUTS: CheckoutTable = {
  170: "T20 T20 Bull",
  167: "T20 T19 Bull",
  164: "T20 T18 Bull",
  161: "T20 T17 Bull",
  160: "T20 T20 D20",
  158: "T20 T20 D19",
  157: "T20 T19 D20",
  156: "T20 T20 D18",
  155: "T20 T19 D19",
  154: "T20 T18 D20",
  153: "T20 T19 D18",
  152: "T20 T20 D16",
  151: "T20 T17 D20",
  150: "T20 T18 D18",
  149: "T20 T19 D16",
  148: "T20 T20 D14",
  147: "T20 T17 D18",
  146: "T20 T18 D16",
  145: "T20 T19 D14",
  144: "T20 T20 D12",
  143: "T20 T17 D16",
  142: "T20 T14 D20",
  141: "T20 T19 D12",
  140: "T20 T20 D10",
  139: "T20 T13 D20",
  138: "T20 T18 D12",
  137: "T20 T19 D10",
  136: "T20 T20 D8",
  135: "T20 T17 D12",
  134: "T20 T14 D16",
  133: "T20 T19 D8",
  132: "T20 T16 D12",
  131: "T20 T13 D16",
  130: "T20 T18 D8",
  129: "T19 T16 D12",
  128: "T18 T14 D16",
  127: "T20 T17 D8",
  126: "T19 T19 D6",
  125: "25 T20 D20",
  124: "T20 T16 D8",
  123: "T19 T16 D9",
  122: "T18 T18 D7",
  121: "T20 T11 D14",
  120: "T20 20 D20",
  119: "T19 T12 D13",
  118: "T20 18 D20",
  117: "T20 17 D20",
  116: "T20 16 D20",
  115: "T20 15 D20",
  114: "T20 14 D20",
  113: "T20 13 D20",
  112: "T20 12 D20",
  111: "T20 11 D20",
  110: "T20 10 D20",
  109: "T20 9 D20",
  108: "T20 16 D16",
  107: "T19 10 D20",
  106: "T20 6 D20",
  105: "T20 5 D20",
  104: "T18 10 D20",
  103: "T19 6 D20",
  102: "T20 10 D16",
  101: "T17 10 D20",
  100: "T20 D20",
  99: "T19 10 D16",
  98: "T20 D19",
  97: "T19 D20",
  96: "T20 D18",
  95: "T19 D19",
  94: "T18 D20",
  93: "T19 D18",
  92: "T20 D16",
  91: "T17 D20",
  90: "T18 D18",
  89: "T19 D16",
  88: "T20 D14",
  87: "T17 D18",
  86: "T18 D16",
  85: "T19 D14",
  84: "T20 D12",
  83: "T17 D16",
  82: "T14 D20",
  81: "T19 D12",
  80: "T20 D10",
  79: "T13 D20",
  78: "T18 D12",
  77: "T19 D10",
  76: "T20 D8",
  75: "T17 D12",
  74: "T14 D16",
  73: "T19 D8",
  72: "T16 D12",
  71: "T13 D16",
  70: "T18 D8",
  69: "T19 D6",
  68: "T20 D4",
  67: "T17 D8",
  66: "T10 D18",
  65: "T19 D4",
  64: "T16 D8",
  63: "T13 D12",
  62: "T10 D16",
  61: "T15 D8",
  60: "20 D20",
  59: "19 D20",
  58: "18 D20",
  57: "17 D20",
  56: "16 D20",
  55: "15 D20",
  54: "14 D20",
  53: "13 D20",
  52: "12 D20",
  51: "11 D20",
  50: "10 D20",
  49: "9 D20",
  48: "16 D16",
  47: "15 D16",
  46: "14 D16",
  45: "13 D16",
  44: "12 D16",
  43: "11 D16",
  42: "10 D16",
  41: "9 D16",
  40: "D20",
  39: "7 D16",
  38: "D19",
  37: "5 D16",
  36: "D18",
  35: "3 D16",
  34: "D17",
  33: "1 D16",
  32: "D16",
  31: "15 D8",
  30: "D15",
  29: "13 D8",
  28: "D14",
  27: "11 D8",
  26: "D13",
  25: "9 D8",
  24: "D12",
  23: "7 D8",
  22: "D11",
  21: "5 D8",
  20: "D10",
  19: "3 D8",
  18: "D9",
  17: "1 D8",
  16: "D8",
  15: "7 D4",
  14: "D7",
  13: "5 D4",
  12: "D6",
  11: "3 D4",
  10: "D5",
  9: "1 D4",
  8: "D4",
  7: "3 D2",
  6: "D3",
  5: "1 D2",
  4: "D2",
  3: "1 D1",
  2: "D1",
};

/** Double-out routes that only apply when exactly this many darts are left. */
const DARTS_LEFT_CHECKOUTS: Record<number, CheckoutTable> = {
  1: { 50: "Bull" },
  2: { 110: "T20 Bull", 107: "T19 Bull", 104: "T18 Bull", 101: "T17 Bull" },
};

function parseDart(token: string): Dart {
  if (token === "Bull") return { segment: 50, multiplier: 1 };
  if (token.startsWith("T")) return { segment: Number(token.slice(1)), multiplier: 3 };
  if (token.startsWith("D")) return { segment: Number(token.slice(1)), multiplier: 2 };
  return { segment: Number(token), multiplier: 1 };
}

function toSuggestion(darts: Dart[]): CheckoutSuggestion {
  return { darts, description: darts.map(formatDart).join(" ") };
}

function parseRoute(description: string): CheckoutSuggestion {
  return toSuggestion(description.split(" ").map(parseDart));
}

function isInRange(score: number, dartsRemaining: number, outRule: OutRule): boolean {
  return dartsRemaining > 0 && score >= 1 && score <= MAX_CHECKOUT[outRule];
}

/**
 * Every way to reach `score` with exactly `dartCount` darts: the last dart is
 * one of `finishers`, the darts before it come from `targets` (in any order).
 */
function findRoutes(
  score: number,
  dartCount: number,
  targets: Target[],
  finishers: Target[]
): Target[][] {
  const routes: Target[][] = [];
  const extend = (prefix: Target[], from: number, remaining: number): void => {
    if (prefix.length === dartCount - 1) {
      for (const last of finishers) {
        if (last.value === remaining) routes.push([...prefix, last]);
      }
      return;
    }
    for (let i = from; i < targets.length; i++) {
      if (targets[i].value < remaining) {
        extend([...prefix, targets[i]], i, remaining - targets[i].value);
      }
    }
  };
  extend([], 0, score);
  return routes;
}

const SINGLES = TARGETS.filter((target) => target.kind === "single");

function routeCost(route: Target[]): number {
  return route.reduce((sum, target) => sum + TARGET_COST[target.kind], 0);
}

/** The hardest target of a route; among equally hard ones the highest scoring. */
function hardestTarget(route: Target[]): Target {
  return route.reduce((hardest, target) => {
    const difference = TARGET_COST[target.kind] - TARGET_COST[hardest.kind];
    return difference > 0 || (difference === 0 && target.value > hardest.value) ? target : hardest;
  });
}

function inThrowOrder(route: Target[]): Target[] {
  return [...route].sort((a, b) => THROW_ORDER[a.kind] - THROW_ORDER[b.kind] || b.value - a.value);
}

/** Shortest routes to `score` within `maxDarts`, each in throw order. */
function shortestRoutes(score: number, maxDarts: number, targets: Target[]): Target[][] {
  for (let count = 1; count <= maxDarts; count++) {
    const routes = findRoutes(score, count, targets, targets);
    if (routes.length > 0) return routes.map(inThrowOrder);
  }
  return [];
}

/**
 * True if hitting the single instead of the intended double/triple with the
 * first dart still leaves a finish with the darts that remain.
 */
function hasSingleFallback(route: Target[], score: number, dartsRemaining: number): boolean {
  const first = route[0];
  if (first.kind !== "triple" && first.kind !== "double") return true;
  return shortestRoutes(score - first.dart.segment, dartsRemaining - 1, TARGETS).length > 0;
}

function computeSingleOut(score: number, dartsRemaining: number): Target[] | null {
  // With a dart to spare, plain singles are the safest way out.
  const safeRoutes = shortestRoutes(score, dartsRemaining - 1, SINGLES);
  const routes =
    safeRoutes.length > 0 ? safeRoutes : shortestRoutes(score, dartsRemaining, TARGETS);
  if (routes.length === 0) return null;

  const ranked = routes
    .map((route) => ({
      route,
      cost: routeCost(route),
      fallback: hasSingleFallback(route, score, dartsRemaining) ? 0 : 1,
      hardestValue: hardestTarget(route).value,
    }))
    .sort(
      (a, b) =>
        a.cost - b.cost ||
        a.fallback - b.fallback ||
        b.hardestValue - a.hardestValue ||
        b.route[0].value - a.route[0].value
    );
  return ranked[0].route;
}

const singleOutCache = new Map<string, CheckoutSuggestion | null>();

function singleOutCheckout(score: number, dartsRemaining: number): CheckoutSuggestion | null {
  const darts = Math.min(dartsRemaining, MAX_DARTS);
  const key = `${score}:${darts}`;
  if (!singleOutCache.has(key)) {
    const route = computeSingleOut(score, darts);
    singleOutCache.set(key, route ? toSuggestion(route.map((target) => target.dart)) : null);
  }
  return singleOutCache.get(key) ?? null;
}

const DOUBLE_FINISHERS = TARGETS.filter((target) => isDouble(target.dart));

/**
 * Calculate a checkout without the chart: the first route that finishes in the
 * fewest darts. Used as the safety net behind the double-out chart.
 */
export function calculateCheckout(
  score: number,
  dartsRemaining: number,
  outRule: OutRule
): CheckoutSuggestion | null {
  if (!isInRange(score, dartsRemaining, outRule)) return null;
  if (outRule === "single") return singleOutCheckout(score, dartsRemaining);

  for (let count = 1; count <= Math.min(dartsRemaining, MAX_DARTS); count++) {
    const routes = findRoutes(score, count, TARGETS, DOUBLE_FINISHERS);
    if (routes.length > 0) {
      return toSuggestion(routes[0].map((target) => target.dart));
    }
  }
  return null;
}

function chartCheckout(score: number, dartsRemaining: number): CheckoutSuggestion | null {
  const candidates = [DARTS_LEFT_CHECKOUTS[dartsRemaining]?.[score], COMMON_CHECKOUTS[score]];
  for (const description of candidates) {
    if (!description) continue;
    const suggestion = parseRoute(description);
    if (suggestion.darts.length <= dartsRemaining) return suggestion;
  }
  return null;
}

/**
 * Get the checkout suggestion for a score and the darts left in the visit.
 * Returns null if the score cannot be finished with those darts.
 */
export function getCheckoutSuggestion(
  score: number,
  dartsRemaining: number,
  outRule: OutRule
): CheckoutSuggestion | null {
  if (!isInRange(score, dartsRemaining, outRule)) return null;
  if (outRule === "single") return singleOutCheckout(score, dartsRemaining);
  return chartCheckout(score, dartsRemaining) ?? calculateCheckout(score, dartsRemaining, outRule);
}
