/**
 * WinnerDialog - generic winner announcement dialog.
 * Game-specific statistics are passed as children.
 */

import type { JSX, ReactNode } from "react";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import SportsIcon from "@mui/icons-material/Sports";
import type { Player } from "../../../types";

interface WinnerDialogProps {
  open: boolean;
  winner: Player | null;
  isMatchWinner: boolean;
  currentLeg?: number;
  onNextLeg?: () => void;
  onNewGame: () => void;
  /** Game-specific statistics content */
  children?: ReactNode;
}

/** The buttons share the width and keep their label on one line */
const actionSx = { flex: 1, whiteSpace: "nowrap" } as const;

export function WinnerDialog({
  open,
  winner,
  isMatchWinner,
  currentLeg,
  onNextLeg,
  onNewGame,
  children,
}: WinnerDialogProps): JSX.Element {
  const Icon = isMatchWinner ? EmojiEventsIcon : SportsIcon;
  const title = isMatchWinner ? "Match Winner!" : `Leg ${currentLeg} Winner!`;
  const subtitle = isMatchWinner ? "Congratulations on winning the match!" : "Great checkout!";

  return (
    <Dialog
      open={open}
      onClose={isMatchWinner ? onNewGame : onNextLeg}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        // Use nearly the whole display on phones, so the statistics fit without scrolling
        sx: { m: 1, width: "calc(100% - 16px)", maxHeight: "calc(100% - 16px)" },
      }}
    >
      <DialogContent sx={{ textAlign: "center", px: 1.5, pt: 1.5, pb: 1 }}>
        <Box
          data-testid="winner-banner"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            py: 1,
            px: 1.5,
            bgcolor: "primary.main",
            color: "primary.contrastText",
            borderRadius: 2,
            textAlign: "left",
          }}
        >
          <Icon sx={{ fontSize: 44, flexShrink: 0 }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: "1.05rem", fontWeight: 600, lineHeight: 1.2 }}>
              {title}
            </Typography>
            <Typography noWrap sx={{ fontSize: "1.8rem", fontWeight: 800, lineHeight: 1.15 }}>
              {winner?.name ?? "Unknown"}
            </Typography>
            <Typography sx={{ fontSize: "1rem", lineHeight: 1.2 }}>{subtitle}</Typography>
          </Box>
        </Box>

        {children}
      </DialogContent>
      <DialogActions sx={{ justifyContent: "center", px: 1.5, pb: 1.5, pt: 0.5, gap: 1 }}>
        {isMatchWinner ? (
          <Button variant="contained" size="large" onClick={onNewGame} autoFocus sx={actionSx}>
            New Game
          </Button>
        ) : (
          <>
            <Button variant="outlined" size="large" onClick={onNewGame} sx={actionSx}>
              End Match
            </Button>
            <Button variant="contained" size="large" onClick={onNextLeg} autoFocus sx={actionSx}>
              Next Leg
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
