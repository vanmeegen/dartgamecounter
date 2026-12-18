/**
 * ButtonInput - number grid (1-20, 25, Bull) with modifiers (D, T) and Miss/Undo
 *
 * Layout:
 * - Top row: D, T, Undo (single is implicit when no modifier active)
 * - Middle: 4x5 number grid (1-20)
 * - Bottom row: 25/Bull and Miss (sharing the row)
 */

import { useState, type JSX } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import UndoIcon from "@mui/icons-material/Undo";
import type { Multiplier } from "../../../types";
import {
  toggleModifier as toggleMod,
  getBullThrow,
  formatButtonLabel,
  getBullButtonText,
} from "./ButtonInputModel";
import { SHORT_SCREEN } from "../play/breakpoints";

interface ButtonInputProps {
  onThrow: (segment: number, multiplier: Multiplier) => void;
  onUndo: () => void;
}

const KEY_GAP = "4px";

/** Shared sx for the Double / Triple / Undo buttons in the top row */
const modifierButtonSx = {
  flex: 1,
  minWidth: 0,
  minHeight: 52,
  [SHORT_SCREEN]: { minHeight: 44 },
  px: 0.5,
  fontSize: "clamp(1.3rem, 6.2vw, 1.6rem)",
  fontWeight: 700,
  borderWidth: 2,
  "&:hover": { borderWidth: 2 },
} as const;

/**
 * Shared sx for the number, bull and miss buttons: white keys with dark
 * digits. The label scales with the keypad itself (container query units), so
 * it fits whatever space the score display leaves; browsers without those
 * units keep the viewport-based size.
 */
const numberButtonSx = {
  flex: 1,
  minWidth: 0,
  minHeight: 0,
  p: 0,
  fontSize: "clamp(1.5rem, 10vw, 7vh)",
  "@supports (font-size: 1cqw)": { fontSize: "clamp(1.5rem, min(11cqw, 10cqh), 3.75rem)" },
  fontWeight: 700,
  lineHeight: 1,
  color: "text.primary",
  bgcolor: "background.paper",
  borderColor: "divider",
  "&:hover": { bgcolor: "background.paper", borderColor: "divider" },
  "&:active": { bgcolor: "primary.main", color: "primary.contrastText" },
} as const;

/** A keypad row that may shrink below the height of its labels */
const keypadRowSx = { display: "flex", gap: KEY_GAP, flex: 1, minHeight: 0 } as const;

export function ButtonInput({ onThrow, onUndo }: ButtonInputProps): JSX.Element {
  const [modifier, setModifier] = useState<Multiplier>(1);

  const handleNumberClick = (segment: number): void => {
    onThrow(segment, modifier);
    setModifier(1); // Reset modifier after throw
  };

  const handleMiss = (): void => {
    onThrow(0, 1);
    setModifier(1);
  };

  const handleBull = (): void => {
    const bull = getBullThrow(modifier);
    onThrow(bull.segment, bull.multiplier);
    setModifier(1);
  };

  const handleToggleModifier = (mod: Multiplier): void => {
    setModifier(toggleMod(modifier, mod));
  };

  const numbers = [
    [1, 2, 3, 4, 5],
    [6, 7, 8, 9, 10],
    [11, 12, 13, 14, 15],
    [16, 17, 18, 19, 20],
  ];

  return (
    <Box
      data-testid="keypad"
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: KEY_GAP,
        height: "100%",
        containerType: "size",
      }}
    >
      {/* Modifier row: D, T, Undo */}
      <Box sx={{ display: "flex", gap: KEY_GAP }}>
        <Button
          variant={modifier === 2 ? "contained" : "outlined"}
          color="secondary"
          onClick={() => handleToggleModifier(2)}
          sx={modifierButtonSx}
        >
          Double
        </Button>
        <Button
          variant={modifier === 3 ? "contained" : "outlined"}
          color="secondary"
          onClick={() => handleToggleModifier(3)}
          sx={modifierButtonSx}
        >
          Triple
        </Button>
        <Button
          variant="outlined"
          color="inherit"
          onClick={onUndo}
          aria-label="Undo"
          sx={{ ...modifierButtonSx, borderColor: "divider" }}
        >
          <UndoIcon sx={{ fontSize: "1.8rem" }} />
        </Button>
      </Box>

      {/* Number grid */}
      <Box
        sx={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: KEY_GAP, minHeight: 0 }}
      >
        {numbers.map((row, rowIndex) => (
          <Box key={rowIndex} sx={keypadRowSx}>
            {row.map((num) => (
              <Button
                key={num}
                variant="outlined"
                onClick={() => handleNumberClick(num)}
                sx={numberButtonSx}
              >
                {formatButtonLabel(num, modifier)}
              </Button>
            ))}
          </Box>
        ))}

        {/* Bottom row: 25/Bull and Miss */}
        <Box sx={keypadRowSx}>
          <Button
            variant="outlined"
            onClick={handleBull}
            sx={{
              ...numberButtonSx,
              ...(modifier >= 2 && { borderColor: "secondary.main", color: "secondary.main" }),
            }}
          >
            {getBullButtonText(modifier)}
          </Button>
          <Button
            variant="outlined"
            onClick={handleMiss}
            aria-label="Miss"
            sx={{ ...numberButtonSx, color: "error.main" }}
          >
            M
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
