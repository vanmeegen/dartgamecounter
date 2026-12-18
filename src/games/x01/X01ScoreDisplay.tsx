/**
 * X01ScoreDisplay - shows player scores (current player large, others compact)
 * with the three-dart average next to each score and the finish suggestion for
 * the current player. Text sizes are chosen to stay
 * readable on small phone displays.
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Paper from "@mui/material/Paper";
import type { X01Game } from "./X01Game";
import { formatAverage } from "./X01PresentationModel";
import { X01CheckoutDisplay } from "./X01CheckoutDisplay";
import { SHORT_SCREEN } from "../../shared/components/play/breakpoints";

interface X01ScoreDisplayProps {
  game: X01Game;
}

export const X01ScoreDisplay = observer(function X01ScoreDisplay({
  game,
}: X01ScoreDisplayProps): JSX.Element {
  const currentPlayer = game.getCurrentPlayer();
  const currentScore = game.getPlayerScore(currentPlayer.id);
  const currentAverage = game.getPlayerAverage(currentPlayer.id);
  const currentLegsWon = game.getPlayerLegsWon(currentPlayer.id);
  const otherPlayers = game.players.filter((p) => p.id !== currentPlayer.id);
  const showLegs = game.config.legs > 1;

  return (
    <Box>
      {/* Current player - large display in the accent colour */}
      <Paper
        data-testid="current-player"
        sx={{
          py: 1,
          px: 1.5,
          mb: 0.75,
          bgcolor: "primary.main",
          color: "primary.contrastText",
          border: "none",
          [SHORT_SCREEN]: { py: 0.5 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography noWrap sx={{ fontSize: "1.3rem", fontWeight: 700, lineHeight: 1.3 }}>
            {currentPlayer.name}
          </Typography>
          {showLegs && (
            <Typography
              sx={{
                fontSize: "1rem",
                fontWeight: 700,
                px: 1,
                border: "1.5px solid currentColor",
                borderRadius: 4,
                whiteSpace: "nowrap",
              }}
            >
              {currentLegsWon} {currentLegsWon === 1 ? "Leg" : "Legs"}
            </Typography>
          )}
        </Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "1fr auto 1fr",
            alignItems: "end",
            columnGap: 0.5,
            // Tall enough for a wrapped finish, so the card does not jump when one appears
            minHeight: "4rem",
            [SHORT_SCREEN]: { minHeight: "3.5rem" },
          }}
        >
          <X01CheckoutDisplay suggestion={game.getCheckoutSuggestion()} />
          <Typography
            variant="h2"
            data-testid="current-score"
            sx={{ fontSize: "clamp(3.2rem, 17vw, 4.75rem)", fontWeight: 800, lineHeight: 1 }}
          >
            {currentScore}
          </Typography>
          <Box sx={{ justifySelf: "end", textAlign: "right" }}>
            <Typography sx={{ fontSize: "1rem", lineHeight: 1.2 }}>Average</Typography>
            <Typography
              data-testid="current-average"
              sx={{ fontSize: "clamp(1.5rem, 7vw, 2rem)", lineHeight: 1, fontWeight: 700 }}
            >
              {formatAverage(currentAverage)}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Other players - compact cards that wrap onto further rows when there are many */}
      {otherPlayers.length > 0 && (
        <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap" }}>
          {otherPlayers.map((player) => (
            <Paper
              key={player.id}
              data-testid="other-player"
              sx={{
                flex: "1 1 80px",
                minWidth: 0,
                py: 0.5,
                px: 1,
                containerType: "inline-size",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.5 }}>
                <Typography noWrap sx={{ fontSize: "1.05rem", color: "text.secondary" }}>
                  {player.name}
                </Typography>
                {showLegs && (
                  <Typography sx={{ fontSize: "1.05rem", fontWeight: 700 }}>
                    ({game.getPlayerLegsWon(player.id)})
                  </Typography>
                )}
              </Box>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  columnGap: 1,
                  // Narrow cards (many players on a small phone) stack score and average
                  "@container (max-width: 135px)": { flexDirection: "column" },
                }}
              >
                <Typography sx={{ fontSize: "1.7rem", fontWeight: 700, lineHeight: 1.2 }}>
                  {game.getPlayerScore(player.id)}
                </Typography>
                <Typography sx={{ fontSize: "1.1rem", fontWeight: 600, color: "text.secondary" }}>
                  Ø {formatAverage(game.getPlayerAverage(player.id))}
                </Typography>
              </Box>
            </Paper>
          ))}
        </Box>
      )}
    </Box>
  );
});
