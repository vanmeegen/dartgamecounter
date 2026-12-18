/**
 * X01CheckoutDisplay - shows the finish suggestion next to the current score.
 * Always renders its grid cell so the score stays centred when there is no finish.
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { CheckoutSuggestion } from "./types";

interface X01CheckoutDisplayProps {
  suggestion: CheckoutSuggestion | null;
}

export const X01CheckoutDisplay = observer(function X01CheckoutDisplay({
  suggestion,
}: X01CheckoutDisplayProps): JSX.Element {
  if (!suggestion) return <span />;

  return (
    <Box data-testid="checkout-suggestion" sx={{ minWidth: 0 }}>
      <Typography sx={{ fontSize: "0.8rem", color: "text.secondary", lineHeight: 1.2 }}>
        Finish
      </Typography>
      <Typography
        sx={{ fontSize: "1.15rem", fontWeight: 700, lineHeight: 1.15, textWrap: "balance" }}
      >
        {suggestion.description}
      </Typography>
    </Box>
  );
});
