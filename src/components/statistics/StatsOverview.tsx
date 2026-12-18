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

interface StatsOverviewProps {
  model: StatisticsViewModel;
}

export const StatsOverview = observer(function StatsOverview({
  model,
}: StatsOverviewProps): JSX.Element {
  return (
    <Box>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
          gap: 1,
          mb: 2,
        }}
      >
        {model.tiles.map((tile) => (
          <Paper key={tile.label} data-testid="stat-tile" sx={{ p: 1.5 }}>
            <Typography sx={{ fontSize: "0.95rem", color: "text.secondary" }}>
              {tile.label}
            </Typography>
            <Typography sx={{ fontSize: "1.7rem", fontWeight: 700, lineHeight: 1.2 }}>
              {tile.value}
            </Typography>
            {tile.detail && (
              <Typography sx={{ fontSize: "1rem", color: "text.secondary" }}>
                {tile.detail}
              </Typography>
            )}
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
