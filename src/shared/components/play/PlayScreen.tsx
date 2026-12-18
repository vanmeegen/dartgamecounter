/**
 * PlayScreen - the layout shared by all games while playing.
 *
 * Phones: status bar, scores, current visit and the input stacked; the input
 * takes all remaining height, and the scores scroll if many players leave
 * too little room for it.
 * Wide displays (unfolded foldables, tablets): scores and visit on the left,
 * the input on the right, so the buttons stay a comfortable size.
 */

import type { JSX, ReactNode } from "react";
import { observer } from "mobx-react-lite";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useUIStore } from "../../../hooks/useStores";
import type { Multiplier, Visit } from "../../../types";
import { CurrentVisitDisplay } from "../CurrentVisitDisplay";
import { DartboardInput } from "../dartboard";
import { ButtonInput } from "../input";
import { SHORT_SCREEN, WIDE_SCREEN } from "./breakpoints";
import { GameMenu } from "./GameMenu";

interface PlayScreenProps {
  /** Short description of the running game, shown in the top bar */
  status: string;
  /** The game-specific score display */
  scores: ReactNode;
  visit: Visit;
  lastCompletedVisit: Visit | null;
  onThrow: (segment: number, multiplier: Multiplier) => void;
  onUndo: () => void;
  onLeaveGame: () => void;
  /** Dialogs */
  children?: ReactNode;
}

/** The input never gets smaller than this; the scores scroll instead */
const MIN_INPUT_HEIGHT = 250;

export const PlayScreen = observer(function PlayScreen({
  status,
  scores,
  visit,
  lastCompletedVisit,
  onThrow,
  onUndo,
  onLeaveGame,
  children,
}: PlayScreenProps): JSX.Element {
  const uiStore = useUIStore();

  return (
    <Box
      data-testid="play-screen"
      sx={{
        height: "calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))",
        bgcolor: "background.default",
        overflow: "hidden",
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr)",
        gridTemplateRows: `auto minmax(0, max-content) auto minmax(${MIN_INPUT_HEIGHT}px, 1fr)`,
        gridTemplateAreas: '"bar" "scores" "visit" "input"',
        rowGap: 0.75,
        columnGap: 2,
        px: 1,
        pb: 1,
        [WIDE_SCREEN]: {
          gridTemplateColumns: "minmax(300px, 2fr) 3fr",
          gridTemplateRows: "auto minmax(0, max-content) auto minmax(0, 1fr)",
          gridTemplateAreas: '"bar bar" "scores input" "visit input" ". input"',
          px: 2,
          pb: 2,
        },
      }}
    >
      <Box
        sx={{
          gridArea: "bar",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          minHeight: 44,
          [SHORT_SCREEN]: { minHeight: 40, mb: -0.5 },
        }}
      >
        <Typography
          data-testid="game-status"
          noWrap
          sx={{ fontSize: "1.05rem", fontWeight: 600, color: "text.secondary", pl: 0.5 }}
        >
          {status}
        </Typography>
        <GameMenu onLeaveGame={onLeaveGame} />
      </Box>

      <Box sx={{ gridArea: "scores", minHeight: 0, overflowY: "auto" }}>{scores}</Box>

      <Box sx={{ gridArea: "visit", display: "flex" }}>
        <CurrentVisitDisplay visit={visit} lastCompletedVisit={lastCompletedVisit} />
      </Box>

      <Box sx={{ gridArea: "input", minHeight: 0, minWidth: 0 }}>
        {uiStore.inputMethod === "buttons" ? (
          <ButtonInput onThrow={onThrow} onUndo={onUndo} />
        ) : (
          <DartboardInput onThrow={onThrow} onUndo={onUndo} />
        )}
      </Box>

      {children}
    </Box>
  );
});
