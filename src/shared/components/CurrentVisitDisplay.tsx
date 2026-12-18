/**
 * CurrentVisitDisplay - shows the 3 darts in current visit
 * Shared across all dart games that use visit-based scoring.
 *
 * After a visit completes (3 darts / bust / checkout), the display
 * freezes for 3 seconds so the player can read the result before it
 * clears for the next turn.
 */

import { useState, useEffect, useRef, type JSX } from "react";
import { observer } from "mobx-react-lite";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { Visit } from "../../types";
import { formatDart, getDartValue } from "../../types/dart.types";
import { SHORT_SCREEN } from "./play/breakpoints";

interface CurrentVisitDisplayProps {
  visit: Visit;
  lastCompletedVisit?: Visit | null;
}

export const CurrentVisitDisplay = observer(function CurrentVisitDisplay({
  visit,
  lastCompletedVisit,
}: CurrentVisitDisplayProps): JSX.Element {
  const [frozenVisit, setFrozenVisit] = useState<Visit | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (lastCompletedVisit && lastCompletedVisit.darts.length > 0) {
      // Visit just completed - freeze the display for 3s
      setFrozenVisit(lastCompletedVisit);
      timerRef.current = setTimeout(() => setFrozenVisit(null), 3000);
      return (): void => clearTimeout(timerRef.current);
    }
    // lastCompletedVisit cleared (new dart thrown or undo) - unfreeze immediately
    setFrozenVisit(null);
    if (timerRef.current) clearTimeout(timerRef.current);
  }, [lastCompletedVisit]);

  // Show frozen visit when current visit is empty, otherwise show live visit
  const displayVisit = visit.darts.length > 0 ? visit : (frozenVisit ?? visit);

  const slots = [0, 1, 2].map((index) => {
    const dart = displayVisit.darts[index];
    return dart ? { display: formatDart(dart), value: getDartValue(dart) } : null;
  });

  const isBusted = displayVisit.busted;
  const displayTotal = displayVisit.total;

  return (
    <Box
      data-testid="current-visit"
      sx={{ display: "flex", alignItems: "center", gap: 0.75, flex: 1, minWidth: 0 }}
    >
      {slots.map((slot, index) => (
        <Box
          key={index}
          sx={{
            flex: "1 1 0",
            maxWidth: 96,
            height: 52,
            [SHORT_SCREEN]: { height: 44 },
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 1.5,
            bgcolor: slot ? "background.paper" : "transparent",
            border: slot ? "2px solid" : "2px dashed",
            borderColor: slot ? (isBusted ? "error.main" : "primary.main") : "divider",
          }}
        >
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: "1.5rem",
              lineHeight: 1,
              color: slot ? (isBusted ? "error.main" : "text.primary") : "text.secondary",
            }}
          >
            {slot ? slot.display : index + 1}
          </Typography>
        </Box>
      ))}

      {/* Total or bust indicator */}
      <Box
        sx={{
          flex: "1 1 0",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: 72,
        }}
      >
        {isBusted ? (
          <Typography sx={{ fontWeight: 800, fontSize: "1.5rem", color: "error.main" }}>
            BUST
          </Typography>
        ) : displayTotal > 0 ? (
          <Typography
            sx={{ fontWeight: 800, fontSize: "1.8rem", color: "primary.main", lineHeight: 1 }}
          >
            = {displayTotal}
          </Typography>
        ) : null}
      </Box>
    </Box>
  );
});
