/**
 * Responsive check - opens the app in a real browser at the display sizes of
 * common phones, foldables and tablets and verifies that it stays usable:
 *
 *   - nothing overflows sideways
 *   - score, average and current visit are on screen while entering scores
 *   - every key of the keypad is on screen and large enough to hit
 *   - no text is smaller than the minimum size
 *   - text has enough contrast against its background (WCAG AA)
 *
 * Run with: bun run test:responsive   (needs: bunx playwright install chromium)
 * Screenshots of every screen are written to responsive-screenshots/.
 */

import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const PORT = 3000;
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}/`;
const SHOTS = "responsive-screenshots";

/** Viewports in CSS pixels */
const DEVICES = [
  // Older, very small phones: the keys may be a little lower there
  { name: "small-phone", width: 320, height: 568, minKey: 36 },
  { name: "galaxy-s24", width: 360, height: 780 },
  { name: "iphone-se", width: 375, height: 667 },
  { name: "iphone-16", width: 393, height: 852 },
  { name: "oneplus-open-folded", width: 372, height: 828 },
  { name: "oneplus-open-unfolded", width: 840, height: 900 },
  { name: "ipad-portrait", width: 820, height: 1180 },
  { name: "ipad-landscape", width: 1180, height: 820 },
];

const PLAYER_SETS = [
  ["Marco", "Bernhard"],
  ["Marco", "Bernhard", "Alexander", "Kim"],
  ["Marco", "Bernhard", "Alexander", "Kim", "Maximilian", "Jo", "Pat", "Sam"],
];

const MIN_FONT_PX = 15;
const MIN_KEY_FONT_PX = 24;
/** Word labels (Double, Triple) are bold and may be a little smaller than digits */
const MIN_WORD_KEY_FONT_PX = 20;
/** Smallest key edge; with eight players on the smallest phones there is less room */
const MIN_KEY_PX = { default: 44, crowded: 32 };
const MIN_CONTRAST = { normal: 4.5, large: 3 };
/** From this display height on, statistics must be readable without scrolling */
const MIN_HEIGHT_WITHOUT_SCROLLING = 660;

const failures = [];
const fail = (where, message) => failures.push(`${where}: ${message}`);

/** Runs in the page: geometry, font sizes and contrast of everything visible. */
function inspectPage({ minFont, minContrast }) {
  const problems = [];
  const viewport = { width: window.innerWidth, height: window.innerHeight };

  if (document.documentElement.scrollWidth > viewport.width + 1) {
    problems.push(
      `page is ${document.documentElement.scrollWidth}px wide, viewport ${viewport.width}px`
    );
  }

  const parse = (color) => {
    const m = color.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = "1"] = m[1].split(/[,/\s]+/).filter(Boolean);
    return { r: +r, g: +g, b: +b, a: +a };
  };
  const blend = (top, bottom) => ({
    r: top.r * top.a + bottom.r * (1 - top.a),
    g: top.g * top.a + bottom.g * (1 - top.a),
    b: top.b * top.a + bottom.b * (1 - top.a),
    a: 1,
  });
  const luminance = ({ r, g, b }) => {
    const f = (v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const backgroundOf = (element) => {
    const layers = [];
    for (let el = element; el; el = el.parentElement) {
      const color = parse(getComputedStyle(el).backgroundColor);
      if (color && color.a > 0) {
        layers.push(color);
        if (color.a === 1) break;
      }
    }
    let result = { r: 255, g: 255, b: 255, a: 1 };
    for (const layer of layers.reverse()) result = blend(layer, result);
    return result;
  };
  const isVisible = (el) => {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    for (let e = el; e; e = e.parentElement) {
      const style = getComputedStyle(e);
      if (style.visibility === "hidden" || style.display === "none" || +style.opacity === 0)
        return false;
      if (e.getAttribute("aria-hidden") === "true") return false;
    }
    return true;
  };

  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.trim();
    const el = node.parentElement;
    if (!text || !el || seen.has(el) || el.closest("svg") || !isVisible(el)) continue;
    seen.add(el);
    const style = getComputedStyle(el);
    const size = parseFloat(style.fontSize);
    const label = `"${text.slice(0, 24)}"`;
    if (size < minFont) problems.push(`${label} is ${size}px, minimum ${minFont}px`);

    if (el.closest(".Mui-disabled")) continue;
    const background = backgroundOf(el);
    const color = blend(parse(style.color) ?? { r: 0, g: 0, b: 0, a: 1 }, background);
    const [hi, lo] = [luminance(color), luminance(background)].sort((a, b) => b - a);
    const ratio = (hi + 0.05) / (lo + 0.05);
    const isLarge = size >= 24 || (size >= 18.66 && +style.fontWeight >= 700);
    const needed = isLarge ? minContrast.large : minContrast.normal;
    if (ratio < needed) {
      problems.push(`${label} has contrast ${ratio.toFixed(2)}, needs ${needed} (${style.color})`);
    }
  }
  return problems;
}

/** Runs in the page: checks specific to the score entry screen. */
function inspectPlayScreen({ minKey, minKeyFont, minWordKeyFont }) {
  const problems = [];
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  const onScreen = (rect) =>
    rect.left >= -0.5 &&
    rect.top >= -0.5 &&
    rect.right <= viewport.width + 0.5 &&
    rect.bottom <= viewport.height + 0.5;

  for (const id of [
    "current-player",
    "current-score",
    "current-average",
    "current-visit",
    "game-status",
  ]) {
    const el = document.querySelector(`[data-testid="${id}"]`);
    if (!el) problems.push(`${id} is missing`);
    else if (!onScreen(el.getBoundingClientRect())) problems.push(`${id} is not fully on screen`);
  }

  const keys = [...document.querySelectorAll('[data-testid="keypad"] button')];
  if (keys.length !== 25) problems.push(`keypad has ${keys.length} keys, expected 25`);
  for (const key of keys) {
    const rect = key.getBoundingClientRect();
    const name = key.getAttribute("aria-label") ?? key.textContent;
    if (!onScreen(rect)) problems.push(`key ${name} is not fully on screen`);
    if (rect.width < minKey || rect.height < minKey) {
      problems.push(
        `key ${name} is ${Math.round(rect.width)}x${Math.round(rect.height)}px, minimum ${minKey}px`
      );
    }
    const size = parseFloat(getComputedStyle(key).fontSize);
    const minSize = key.textContent.length > 3 ? minWordKeyFont : minKeyFont;
    if (key.textContent && size < minSize) problems.push(`key ${name} label is ${size}px`);
    if (key.scrollWidth > key.clientWidth + 1)
      problems.push(`key ${name} label does not fit its key`);
    if (key.textContent && size > rect.height)
      problems.push(`key ${name} label (${size}px) is taller than its key`);
  }
  return problems;
}

/** Runs in the page: stores a few matches so the statistics screens have content. */
function seedMatches() {
  const dart = (segment, multiplier = 1) => ({ segment, multiplier });
  const visit = (playerId, darts, scoreAfter) => ({
    playerId,
    visit: { darts, total: darts.reduce((s, d) => s + d.segment * d.multiplier, 0), busted: false },
    scoreAfter,
  });
  const names = ["Marco", "Bernhard", "Alexander", "Maximilian"];
  const matches = Array.from({ length: 12 }, (_, m) => {
    const players = names
      .slice(0, m % 3 === 0 ? 4 : 2)
      .map((name, i) => ({ id: `m${m}p${i}`, name }));
    const winner = players[m % players.length];
    const legs = [1, 2].map((legNumber) => ({
      legNumber,
      winnerId: winner.id,
      visitHistory: [
        ...players.map((p) => visit(p.id, [dart(20, 3), dart(20, 3), dart(20, 3)], 121)),
        ...players
          .filter((p) => p !== winner)
          .map((p) => visit(p.id, [dart(20), dart(5), dart(1 + m)], 94 - m)),
        visit(winner.id, [dart(20, 3), dart(11, 3), dart(14, 2)], 0),
      ],
    }));
    return {
      id: `m${m}`,
      gameType: "x01",
      playedAt: Date.UTC(2026, 0, 1 + m, 19, 30),
      variant: 301,
      outRule: "double",
      legsToWin: 2,
      players,
      winnerId: winner.id,
      legs,
    };
  });
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("dartgamecounter");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const tx = request.result.transaction("matchHistory", "readwrite");
      matches.forEach((match) => tx.objectStore("matchHistory").put(match));
      tx.oncomplete = () => {
        request.result.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}

async function check(page, where, { play = null } = {}) {
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${SHOTS}/${where}.png` });
  const problems = await page.evaluate(inspectPage, {
    minFont: MIN_FONT_PX,
    minContrast: MIN_CONTRAST,
  });
  if (play) problems.push(...(await page.evaluate(inspectPlayScreen, play)));
  problems.forEach((problem) => fail(where, problem));
}

async function startGame(page, players) {
  await page.goto(BASE_URL);
  for (const name of players) {
    await page.getByPlaceholder("Enter player name").fill(name);
    await page.keyboard.press("Enter");
  }
  await page.getByText("Next: Game Setup").click();
}

/**
 * Saves a preset with game settings, starts it with one tap, wins a leg and
 * checks that the winner dialog shows its statistics without scrolling.
 */
async function checkPresetAndWinnerDialog(page, device, tag) {
  await startGame(page, PLAYER_SETS[0]);
  await page.getByRole("button", { name: "301", exact: true }).click();
  await page.getByRole("button", { name: "3", exact: true }).click();
  await page.getByRole("button", { name: /save preset/i }).click();
  await page.getByLabel("Preset Name").fill("BM");
  await check(page, `${tag}-preset-save`);
  await page.getByRole("dialog").getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForTimeout(400);

  await page.goto(BASE_URL);
  await check(page, `${tag}-preset-list`);
  if ((await page.getByLabel("Start BM").count()) === 0) {
    fail(tag, "saved preset is not offered on the start screen");
    return;
  }
  await page.getByLabel("Start BM").click();
  const status = await page.getByTestId("game-status").textContent();
  if (status !== "301 Double Out · Leg 1 · First to 3") fail(tag, `preset started "${status}"`);

  // 180, 180, then T20 T19 D2 finishes 301
  for (const [modifier, key] of [
    ...Array(7).fill(["Triple", "T20"]),
    ["Triple", "T19"],
    ["Double", "D2"],
  ]) {
    await page.getByRole("button", { name: modifier, exact: true }).click();
    await page.getByRole("button", { name: key, exact: true }).click();
  }
  for (const scope of ["Dieses Spiel", "Gesamt"]) {
    await page.getByRole("button", { name: scope, exact: true }).click();
    await check(page, `${tag}-winner-${scope === "Gesamt" ? "all-time" : "game"}`);
    const size = await page.evaluate(() => {
      const content = document.querySelector(".MuiDialogContent-root");
      const table = document.querySelector('[data-testid="winner-stats"]').parentElement;
      return {
        needsScrolling: content.scrollHeight > content.clientHeight + 1,
        cutOff: table.scrollWidth > table.clientWidth + 1,
      };
    });
    if (size.cutOff) fail(tag, `winner statistics (${scope}) are cut off sideways`);
    if (size.needsScrolling && device.height >= MIN_HEIGHT_WITHOUT_SCROLLING) {
      fail(tag, `winner statistics (${scope}) need scrolling`);
    }
  }
  await page.getByRole("button", { name: "End Match", exact: true }).click();
  await page.getByLabel("Delete preset BM").click();
}

async function runDevice(browser, device, theme) {
  const tag = `${device.name}-${theme}`;
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height },
    deviceScaleFactor: 1,
    hasTouch: true,
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => fail(tag, `page error: ${error.message}`));
  await page.addInitScript((mode) => localStorage.setItem("dartgamecounter.theme", mode), theme);

  for (const players of PLAYER_SETS) {
    const where = `${tag}-${players.length}p`;
    const crowded = players.length > 4 && device.height < 700;
    const play = {
      minKey: crowded ? MIN_KEY_PX.crowded : (device.minKey ?? MIN_KEY_PX.default),
      minKeyFont: MIN_KEY_FONT_PX,
      minWordKeyFont: MIN_WORD_KEY_FONT_PX,
    };
    await startGame(page, players);
    if (players.length === 2) await check(page, `${tag}-setup`);
    await page.getByRole("button", { name: "3", exact: true }).click(); // first to 3 legs
    await page.getByRole("button", { name: /start game/i }).click();
    await check(page, `${where}-start`, { play });

    // Bring the first player down to 81 with two darts left so a finish is suggested
    for (let i = 0; i < 6 * players.length; i++) {
      await page.getByRole("button", { name: "Triple", exact: true }).click();
      await page.getByRole("button", { name: "T20", exact: true }).click();
    }
    await page.getByRole("button", { name: "Triple", exact: true }).click();
    await page.getByRole("button", { name: "T20", exact: true }).click();
    await check(page, `${where}-finish`, { play });
    if ((await page.getByTestId("checkout-suggestion").count()) === 0)
      fail(where, "finish suggestion is missing");

    if (players.length === 2) {
      await page.getByLabel("Menu").click();
      await check(page, `${tag}-menu`);
      await page.getByText("Use Dartboard").click();
      await check(page, `${tag}-dartboard`);
    }
  }

  await checkPresetAndWinnerDialog(page, device, tag);

  // Statistics screens
  await page.goto(BASE_URL);
  await page.waitForTimeout(300);
  await page.evaluate(seedMatches);
  await page.reload();
  await page.getByText("Statistiken").click();
  await page.getByText("Marco", { exact: true }).click();
  await check(page, `${tag}-stats-overview`);
  if (device.height >= MIN_HEIGHT_WITHOUT_SCROLLING) {
    const lowest = await page.evaluate(() =>
      Math.max(
        ...[...document.querySelectorAll('[data-testid="stat-tile"]')].map(
          (tile) => tile.getBoundingClientRect().bottom
        )
      )
    );
    if (lowest > device.height)
      fail(tag, `key figures need scrolling (end at ${Math.round(lowest)}px)`);
  }
  await page.getByRole("tab", { name: "Spiele" }).click();
  await check(page, `${tag}-stats-matches`);
  await page.getByTestId("match-row").first().click();
  await page.getByTestId("leg").first().getByRole("button").first().click();
  await check(page, `${tag}-stats-detail`);

  await context.close();
}

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if ((await fetch(BASE_URL)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`App did not start at ${BASE_URL}`);
}

mkdirSync(SHOTS, { recursive: true });
const server = process.env.BASE_URL ? null : spawn("bun", ["src/index.ts"], { stdio: "ignore" });
let browser;
try {
  await waitForServer();
  browser = await chromium.launch();
  for (const device of DEVICES) {
    for (const theme of ["light", "dark"]) {
      const before = failures.length;
      await runDevice(browser, device, theme);
      const count = failures.length - before;
      console.log(
        `${count === 0 ? "ok  " : "FAIL"} ${device.name} ${device.width}x${device.height} ${theme}`
      );
    }
  }
} finally {
  await browser?.close();
  server?.kill();
}

if (failures.length > 0) {
  console.error(`\n${failures.length} problem(s):\n` + failures.map((f) => `  - ${f}`).join("\n"));
  process.exit(1);
}
console.log("\nAll display sizes passed.");
