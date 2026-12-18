/**
 * StatsOverview - key figures, trend and distributions of the selected player
 * over the selected range of matches.
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { StatsSection } from "./StatsSection";
import { ShareBars } from "./ShareBars";
import { TrendChart } from "./TrendChart";
import type { StatisticsViewModel } from "./StatisticsViewModel";

const tileGridSx = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 1,
} as const;

const accentTileSx = {
  bgcolor: "primary.main",
  color: "primary.contrastText",
  border: "none",
} as const;

const outlinedTileSx = {
  borderColor: "primary.main",
  borderWidth: 2,
  color: "primary.main",
} as const;

interface StatsOverviewProps {
  model: StatisticsViewModel;
}

export const StatsOverview = observer(function StatsOverview({
  model,
}: StatsOverviewProps): JSX.Element {
  return (
    <Box>
      {/* The averages lead, in the accent colour */}
      <Box sx={{ ...tileGridSx, mb: 1 }}>
        {model.heroTiles.map((tile, index) => (
          <Paper
            key={tile.label}
            data-testid="stat-tile"
            sx={{ py: 1, px: 1.5, ...(index === 0 ? accentTileSx : outlinedTileSx) }}
          >
            <Typography sx={{ fontSize: "1.05rem", fontWeight: 600 }}>{tile.label}</Typography>
            <Typography sx={{ fontSize: "2.4rem", fontWeight: 800, lineHeight: 1.1 }}>
              {tile.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      {/* All other key figures: label, value and the numbers behind it on one line */}
      <Box sx={{ ...tileGridSx, mb: 2 }}>
        {model.detailTiles.map((tile) => (
          <Paper key={tile.label} data-testid="stat-tile" sx={{ py: 0.75, px: 1.5 }}>
            <Typography noWrap sx={{ fontSize: "0.95rem", color: "text.secondary" }}>
              {tile.label}
            </Typography>
            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, flexWrap: "wrap" }}>
              <Typography sx={{ fontSize: "1.5rem", fontWeight: 700, lineHeight: 1.15 }}>
                {tile.value}
              </Typography>
              {tile.detail && (
                <Typography sx={{ fontSize: "0.95rem", color: "text.secondary" }}>
                  {tile.detail}
                </Typography>
              )}
            </Box>
          </Paper>
        ))}
      </Box>

      {model.trend.length > 1 && (
        <StatsSection title="Average-Verlauf" hint="Average pro Spiel, ältestes Spiel links">
          <TrendChart
            points={model.trend}
            selectedIndex={model.selectedTrendIndex}
            caption={model.trendCaption}
            onSelect={(fraction) => model.selectTrendPointAt(fraction)}
          />
        </StatsSection>
      )}

      <StatsSection title="Aufnahmen" hint="Wie oft welche Punktzahl mit drei Darts geworfen wurde">
        <ShareBars bars={model.scoreBands} />
      </StatsSection>

      <StatsSection title="Treffer" hint="Wohin die einzelnen Darts gegangen sind">
        <ShareBars bars={model.hitSplit} />
      </StatsSection>
    </Box>
  );
});
