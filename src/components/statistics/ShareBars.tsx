/**
 * ShareBars - horizontal bars showing how a total splits into categories,
 * each with its count and share written out.
 */

import type { JSX } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { formatNumber } from "../../games/x01/X01PresentationModel";
import type { ShareBar } from "./StatisticsViewModel";

interface ShareBarsProps {
  bars: ShareBar[];
}

export function ShareBars({ bars }: ShareBarsProps): JSX.Element {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "auto 1fr auto",
        alignItems: "center",
        columnGap: 1.5,
        rowGap: 1,
      }}
    >
      {bars.map((bar) => (
        <Box key={bar.label} sx={{ display: "contents" }}>
          <Typography sx={{ fontSize: "1rem", fontWeight: 600 }}>{bar.label}</Typography>
          <Box sx={{ height: 12, borderRadius: 1, bgcolor: "action.hover", overflow: "hidden" }}>
            <Box
              sx={{
                width: `${bar.percent}%`,
                height: "100%",
                borderRadius: 1,
                bgcolor: "secondary.main",
              }}
            />
          </Box>
          <Typography sx={{ fontSize: "1rem", textAlign: "right", whiteSpace: "nowrap" }}>
            {bar.count}
            <Box component="span" sx={{ color: "text.secondary", ml: 0.75 }}>
              {formatNumber(bar.percent)} %
            </Box>
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
