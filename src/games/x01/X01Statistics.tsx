/**
 * X01Statistics - statistics table of the winner dialog: one column per
 * player, switchable between the running game and the all-time figures so the
 * whole table fits on a phone without scrolling.
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { useUIStore } from "../../hooks/useStores";
import type { StatsScope } from "../../types";
import type { X01PlayerStats, X01AllTimePlayerStats } from "./types";
import { buildAllTimeStatsRows, buildGameStatsRows, type WinnerStatsRow } from "./winnerStats";

interface X01StatisticsProps {
  playerNames: string[];
  currentGameStats: Map<string, X01PlayerStats>;
  allTimeStats: Map<string, X01AllTimePlayerStats | null>;
}

const SCOPE_LABEL: Record<StatsScope, string> = { game: "Dieses Spiel", allTime: "Gesamt" };
const SCOPES: StatsScope[] = ["game", "allTime"];

/** Label column and one equally wide column per player; many players scroll sideways */
function gridColumns(playerCount: number): string {
  return `minmax(5.5rem, 0.9fr) repeat(${playerCount}, minmax(4.25rem, 1fr))`;
}

const cellSx = {
  py: 0.5,
  px: 0.5,
  fontSize: "1.05rem",
  lineHeight: 1.25,
  textAlign: "center",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  borderBottom: "1px solid",
  borderColor: "divider",
} as const;

const labelSx = { ...cellSx, textAlign: "left", color: "text.secondary" } as const;

/** The average stands out: larger, bold and in the accent colour */
const highlightSx = {
  fontSize: "1.35rem",
  fontWeight: 800,
  color: "primary.main",
  bgcolor: "action.hover",
  py: 0.75,
} as const;

function StatsRow({ row }: { row: WinnerStatsRow }): JSX.Element {
  const highlight = row.highlight ? highlightSx : null;
  return (
    <Box role="row" data-testid="winner-stats-row" sx={{ display: "contents" }}>
      <Box
        role="rowheader"
        sx={{ ...labelSx, ...highlight, ...(highlight && { fontSize: "1.1rem" }) }}
      >
        {row.label}
      </Box>
      {row.values.map((value, index) => (
        <Box role="cell" key={index} sx={{ ...cellSx, fontWeight: 600, ...highlight }}>
          {value}
        </Box>
      ))}
    </Box>
  );
}

export const X01Statistics = observer(function X01Statistics({
  playerNames,
  currentGameStats,
  allTimeStats,
}: X01StatisticsProps): JSX.Element {
  const uiStore = useUIStore();
  const scope = uiStore.winnerStatsScope;
  const rows =
    scope === "game"
      ? buildGameStatsRows(playerNames, currentGameStats)
      : buildAllTimeStatsRows(playerNames, allTimeStats);

  return (
    <Box sx={{ mt: 1.5 }}>
      <ToggleButtonGroup
        value={scope}
        exclusive
        fullWidth
        onChange={(_, next: StatsScope | null) =>
          next !== null && uiStore.setWinnerStatsScope(next)
        }
        aria-label="Statistik"
        sx={{ mb: 1, "& .MuiToggleButton-root": { minHeight: 44, py: 0.5 } }}
      >
        {SCOPES.map((value) => (
          <ToggleButton key={value} value={value}>
            {SCOPE_LABEL[value]}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <Box sx={{ overflowX: "auto" }}>
        <Box
          role="table"
          data-testid="winner-stats"
          sx={{ display: "grid", gridTemplateColumns: gridColumns(playerNames.length) }}
        >
          <Box role="row" sx={{ display: "contents" }}>
            <Box sx={labelSx} />
            {playerNames.map((name) => (
              <Box role="columnheader" key={name} sx={{ ...cellSx, fontWeight: 700 }}>
                {name}
              </Box>
            ))}
          </Box>
          {rows.map((row) => (
            <StatsRow key={row.label} row={row} />
          ))}
        </Box>
      </Box>
    </Box>
  );
});
