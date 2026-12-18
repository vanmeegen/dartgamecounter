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
import Chip from "@mui/material/Chip";
import type { X01Game } from "./X01Game";
import { formatAverage } from "./X01PresentationModel";
import { X01CheckoutDisplay } from "./X01CheckoutDisplay";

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
  const legsToWin = game.getLegsToWin();

  return (
    <Box sx={{ px: 1, pb: 1, pt: 0.5 }}>
      {/* Leg indicator */}
      {showLegs && (
        <Box sx={{ display: "flex", justifyContent: "center", mb: 0.5 }}>
          <Chip
            label={`Leg ${game.state.currentLeg} - First to ${legsToWin}`}
            size="small"
            variant="outlined"
            sx={{ fontSize: "0.85rem" }}
          />
        </Box>
      )}

      {/* Current player - large display */}
      <Paper
        sx={{
          py: 1,
          px: 1.5,
          mb: 0.5,
          background: "linear-gradient(135deg, rgba(0,230,118,0.18) 0%, rgba(0,188,212,0.12) 100%)",
          border: "1px solid rgba(0,230,118,0.25)",
        }}
      >
        {/* Right padding keeps the name clear of the menu buttons overlaid by the play view */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, pr: showLegs ? 0 : 5 }}>
          <Typography noWrap sx={{ fontSize: "1.15rem", fontWeight: 700, lineHeight: 1.3 }}>
            {currentPlayer.name}
          </Typography>
          {showLegs && (
            <Chip
              label={`${currentLegsWon} legs`}
              size="small"
              color="secondary"
              sx={{ fontSize: "0.8rem", height: 22, flexShrink: 0 }}
            />
          )}
        </Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "1fr auto 1fr",
            alignItems: "end",
            columnGap: 0.5,
            // Tall enough for a wrapped finish, so the card does not jump when one appears
            minHeight: "3.7rem",
          }}
        >
          <X01CheckoutDisplay suggestion={game.getCheckoutSuggestion()} />
          <Typography
            variant="h2"
            sx={{ fontSize: "clamp(3rem, 16vw, 4.5rem)", fontWeight: 700, lineHeight: 1 }}
          >
            {currentScore}
          </Typography>
          <Box sx={{ justifySelf: "end", textAlign: "right" }}>
            <Typography sx={{ fontSize: "0.8rem", color: "text.secondary", lineHeight: 1.2 }}>
              Average
            </Typography>
            <Typography
              data-testid="current-average"
              sx={{
                fontSize: "clamp(1.4rem, 6.5vw, 1.9rem)",
                color: "secondary.main",
                lineHeight: 1,
                fontWeight: 700,
              }}
            >
              {formatAverage(currentAverage)}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Other players - compact cards that wrap onto further rows when there are many */}
      {otherPlayers.length > 0 && (
        <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap" }}>
          {otherPlayers.map((player) => (
            <Paper
              key={player.id}
              sx={{
                flex: "1 1 80px",
                minWidth: 0,
                py: 0.5,
                px: 1,
                bgcolor: "background.paper",
                containerType: "inline-size",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.5 }}>
                <Typography noWrap sx={{ fontSize: "0.95rem", color: "text.secondary" }}>
                  {player.name}
                </Typography>
                {showLegs && (
                  <Typography sx={{ fontSize: "0.9rem", color: "secondary.main", fontWeight: 600 }}>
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
                <Typography sx={{ fontSize: "1.6rem", fontWeight: 700, lineHeight: 1.2 }}>
                  {game.getPlayerScore(player.id)}
                </Typography>
                <Typography sx={{ fontSize: "1.05rem", fontWeight: 600, color: "text.secondary" }}>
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
