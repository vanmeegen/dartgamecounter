import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { contrastRatio } from "../../test-utils/contrast";
import type { ThemeMode } from "../../types";
import { darkTheme, lightTheme, PAGE_BACKGROUND, THEMES } from "../theme";

const SRC = join(import.meta.dir, "..", "..");
const MODES: ThemeMode[] = ["light", "dark"];
/** WCAG AA for normal text */
const AA = 4.5;
/** WCAG AA for large text and for the outlines of controls */
const AA_LARGE = 3;

describe("contrastRatio", () => {
  test("black on white is 21:1", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
  });

  test("is the same in both directions", () => {
    expect(contrastRatio("#0b7a5b", "#ffffff")).toBe(contrastRatio("#ffffff", "#0b7a5b"));
  });

  test("equal colours have no contrast", () => {
    expect(contrastRatio("#777777", "#777777")).toBe(1);
  });
});

describe("themes", () => {
  test("light is a light theme and dark a dark one", () => {
    expect(THEMES.light).toBe(lightTheme);
    expect(THEMES.dark).toBe(darkTheme);
    expect(lightTheme.palette.mode).toBe("light");
    expect(darkTheme.palette.mode).toBe("dark");
  });

  test("the light page is bright, the dark page is not black", () => {
    expect(contrastRatio(PAGE_BACKGROUND.light, "#ffffff")).toBeLessThan(1.2);
    expect(contrastRatio(PAGE_BACKGROUND.dark, "#000000")).toBeGreaterThan(1.2);
  });

  for (const mode of MODES) {
    describe(mode, () => {
      const { palette } = THEMES[mode];
      const surfaces = [palette.background.default, palette.background.paper];

      test("page background matches the shared constant", () => {
        expect(palette.background.default).toBe(PAGE_BACKGROUND[mode]);
      });

      test("text is readable on page and cards", () => {
        for (const surface of surfaces) {
          expect(contrastRatio(palette.text.primary, surface)).toBeGreaterThanOrEqual(7);
          expect(contrastRatio(palette.text.secondary, surface)).toBeGreaterThanOrEqual(AA);
        }
      });

      test("text on accent coloured areas is readable", () => {
        expect(
          contrastRatio(palette.primary.contrastText, palette.primary.main)
        ).toBeGreaterThanOrEqual(AA);
        expect(
          contrastRatio(palette.secondary.contrastText, palette.secondary.main)
        ).toBeGreaterThanOrEqual(AA);
      });

      test("accent, error and success colours are readable as text", () => {
        for (const surface of surfaces) {
          for (const colour of [
            palette.primary.main,
            palette.secondary.main,
            palette.error.main,
            palette.success.main,
          ]) {
            expect(contrastRatio(colour, surface)).toBeGreaterThanOrEqual(AA);
          }
        }
      });

      test("the accent colour stands out against the page", () => {
        expect(
          contrastRatio(palette.primary.main, palette.background.default)
        ).toBeGreaterThanOrEqual(AA_LARGE);
      });
    });
  }

  test("text sizes are generous", () => {
    for (const mode of MODES) {
      const { typography } = THEMES[mode];
      expect(typography.fontSize).toBeGreaterThanOrEqual(15);
      expect(parseFloat(String(typography.caption.fontSize))).toBeGreaterThanOrEqual(0.95);
      expect(parseFloat(String(typography.button.fontSize))).toBeGreaterThanOrEqual(1);
      expect(typography.button.textTransform).toBe("none");
    }
  });
});

describe("static files follow the light theme", () => {
  test("index.html announces the light page colour and uses the whole display", () => {
    const html = readFileSync(join(SRC, "index.html"), "utf8");
    expect(html).toContain(`<meta name="theme-color" content="${PAGE_BACKGROUND.light}" />`);
    expect(html).toContain("viewport-fit=cover");
  });

  test("the manifest uses the light page and the accent colour", () => {
    const manifest = JSON.parse(readFileSync(join(SRC, "manifest.json"), "utf8")) as {
      background_color: string;
      theme_color: string;
    };
    expect(manifest.background_color).toBe(PAGE_BACKGROUND.light);
    expect(manifest.theme_color).toBe(lightTheme.palette.primary.main);
  });

  test("index.css sets both page colours and stops browsers from recolouring", () => {
    const css = readFileSync(join(SRC, "index.css"), "utf8");
    expect(css).toContain(PAGE_BACKGROUND.light);
    expect(css).toContain(PAGE_BACKGROUND.dark);
    expect(css).toContain("color-scheme: only light");
    expect(css).toContain("color-scheme: only dark");
  });
});
