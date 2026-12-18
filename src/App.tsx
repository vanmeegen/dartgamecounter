import { useEffect, type JSX } from "react";
import { observer } from "mobx-react-lite";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import Box from "@mui/material/Box";
import { THEMES } from "./theme";
import { StoreProvider, useUIStore } from "./hooks/useStores";
import { PlayerSetupView } from "./components/player-setup/PlayerSetupView";
import { GameConfigView } from "./components/game-config/GameConfigView";
import { GamePlayView } from "./components/game-play/GamePlayView";
import { StatisticsView } from "./components/statistics/StatisticsView";

// Register all game modules
import "./games/x01";
import "./games/cricket";
import "./games/around-the-clock";
import "./games/around-the-world";
import "./games/shanghai";
import "./games/halve-it";

const AppContent = observer(function AppContent(): JSX.Element {
  const uiStore = useUIStore();

  useEffect(() => {
    uiStore.setupInstallPrompt();
  }, [uiStore]);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        // Keep clear of notch, rounded corners and the home indicator
        pt: "env(safe-area-inset-top)",
        pb: "env(safe-area-inset-bottom)",
        pl: "env(safe-area-inset-left)",
        pr: "env(safe-area-inset-right)",
      }}
    >
      {uiStore.currentView === "player-setup" && <PlayerSetupView />}
      {uiStore.currentView === "game-config" && <GameConfigView />}
      {uiStore.currentView === "game-play" && <GamePlayView />}
      {uiStore.currentView === "statistics" && <StatisticsView />}
    </Box>
  );
});

const ThemedApp = observer(function ThemedApp(): JSX.Element {
  const uiStore = useUIStore();

  return (
    <ThemeProvider theme={THEMES[uiStore.themeMode]}>
      <CssBaseline />
      <AppContent />
    </ThemeProvider>
  );
});

export function App(): JSX.Element {
  return (
    <StoreProvider>
      <ThemedApp />
    </StoreProvider>
  );
}

export default App;
