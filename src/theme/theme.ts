/**
 * MUI Theme configuration
 *
 * A light, fresh theme is the default; a softer dark theme can be chosen on
 * the start screen. Sizes are generous on purpose: the app is used at arm's
 * length from the oche, also by players who need larger text.
 */

import { createTheme, type CSSObject, type Theme, type ThemeOptions } from "@mui/material/styles";
import type { ThemeMode } from "../types";

/** Page background per theme; also used for the browser bar and in index.css */
export const PAGE_BACKGROUND: Record<ThemeMode, string> = {
  light: "#f3f6f4",
  dark: "#1c2428",
};

const FONT_FAMILY =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/** The chosen option of a toggle group is filled with the accent colour */
function selectedToggle(theme: Theme): CSSObject {
  return {
    color: theme.palette.primary.contrastText,
    backgroundColor: theme.palette.primary.main,
  };
}

const shared: ThemeOptions = {
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: FONT_FAMILY,
    fontSize: 15,
    h1: { fontSize: "3rem", fontWeight: 800 },
    h2: { fontSize: "2rem", fontWeight: 700 },
    h3: { fontSize: "1.6rem", fontWeight: 700 },
    h4: { fontSize: "1.7rem", fontWeight: 800 },
    h5: { fontSize: "1.4rem", fontWeight: 700 },
    h6: { fontSize: "1.2rem", fontWeight: 700 },
    button: { fontSize: "1.05rem", fontWeight: 700, textTransform: "none" },
    caption: { fontSize: "0.95rem" },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 12, minHeight: 44 },
        sizeLarge: { minHeight: 52, fontSize: "1.15rem" },
        contained: { "&:active": { filter: "brightness(0.9)" } },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { minWidth: 44, minHeight: 44 } },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundImage: "none",
          border: `1px solid ${theme.palette.divider}`,
        }),
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          textTransform: "none",
          fontSize: "1.05rem",
          fontWeight: 600,
          minHeight: 48,
          color: theme.palette.text.secondary,
          "&.Mui-selected": selectedToggle(theme),
          "&.Mui-selected:hover": selectedToggle(theme),
        }),
      },
    },
    MuiTab: {
      styleOverrides: { root: { textTransform: "none", fontSize: "1.05rem", fontWeight: 600 } },
    },
    MuiChip: {
      styleOverrides: { root: { fontSize: "0.95rem", fontWeight: 600 } },
    },
    MuiListItemText: {
      styleOverrides: { primary: { fontSize: "1.1rem", fontWeight: 600 } },
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 20 } },
    },
  },
};

export const lightTheme: Theme = createTheme({
  ...shared,
  palette: {
    mode: "light",
    primary: { main: "#0b7a5b", contrastText: "#ffffff" },
    secondary: { main: "#2456c9", contrastText: "#ffffff" },
    error: { main: "#c62828" },
    success: { main: "#1b7f3b" },
    background: { default: PAGE_BACKGROUND.light, paper: "#ffffff" },
    text: { primary: "#13201a", secondary: "#46564e" },
    divider: "#d5ddd8",
  },
});

export const darkTheme: Theme = createTheme({
  ...shared,
  palette: {
    mode: "dark",
    primary: { main: "#63d6ab", contrastText: "#0c1f18" },
    secondary: { main: "#9dbbff", contrastText: "#0d1a36" },
    error: { main: "#ff8a80" },
    success: { main: "#7bd88f" },
    background: { default: PAGE_BACKGROUND.dark, paper: "#273137" },
    text: { primary: "#f1f5f3", secondary: "#bcc8c2" },
    divider: "#3c4a51",
  },
});

export const THEMES: Record<ThemeMode, Theme> = { light: lightTheme, dark: darkTheme };

/** @deprecated Use THEMES, darkTheme or lightTheme instead */
export const theme = lightTheme;
