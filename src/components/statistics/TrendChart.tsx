/**
 * TrendChart - line chart of one value per match, oldest on the left.
 * Tapping the chart selects the nearest point; the caption below names its value.
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { formatNumber } from "../../games/x01/X01PresentationModel";
import type { TrendPoint } from "./StatisticsViewModel";

interface TrendChartProps {
  points: TrendPoint[];
  selectedIndex: number | null;
  caption: string;
  /** Called with the tapped position as a fraction (0-1) of the plot width */
  onSelect: (fraction: number) => void;
}

const WIDTH = 280;
const HEIGHT = 150;
const PLOT = { left: 44, right: 12, top: 14, bottom: 14 };
const TICK_COUNT = 3;

interface Scale {
  min: number;
  max: number;
}

/** A value range with some headroom, so the line does not touch the edges. */
function scaleOf(points: TrendPoint[]): Scale {
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = Math.max((max - min) * 0.15, 2);
  return { min: Math.max(0, Math.floor(min - padding)), max: Math.ceil(max + padding) };
}

function xOf(index: number, count: number): number {
  const plotWidth = WIDTH - PLOT.left - PLOT.right;
  return count === 1 ? PLOT.left + plotWidth / 2 : PLOT.left + (index / (count - 1)) * plotWidth;
}

function yOf(value: number, scale: Scale): number {
  const plotHeight = HEIGHT - PLOT.top - PLOT.bottom;
  return PLOT.top + (1 - (value - scale.min) / (scale.max - scale.min)) * plotHeight;
}

export const TrendChart = observer(function TrendChart({
  points,
  selectedIndex,
  caption,
  onSelect,
}: TrendChartProps): JSX.Element {
  const scale = scaleOf(points);
  const ticks = Array.from(
    { length: TICK_COUNT },
    (_, index) => scale.min + ((scale.max - scale.min) * index) / (TICK_COUNT - 1)
  );
  const coordinates = points.map((point, index) => ({
    matchId: point.matchId,
    x: xOf(index, points.length),
    y: yOf(point.value, scale),
  }));
  const selected = selectedIndex === null ? null : (coordinates[selectedIndex] ?? null);

  return (
    <Box>
      <Box
        component="svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label="Average pro Spiel, ältestes Spiel links"
        sx={{ width: "100%", display: "block", color: "secondary.main" }}
      >
        {ticks.map((tick) => (
          <Box component="g" key={tick} sx={{ color: "text.secondary" }}>
            <line
              x1={PLOT.left}
              x2={WIDTH - PLOT.right}
              y1={yOf(tick, scale)}
              y2={yOf(tick, scale)}
              stroke="currentColor"
              strokeOpacity={0.2}
            />
            <text
              x={PLOT.left - 8}
              y={yOf(tick, scale)}
              textAnchor="end"
              dominantBaseline="central"
              fontSize={14}
              fill="currentColor"
            >
              {formatNumber(tick)}
            </text>
          </Box>
        ))}

        {selected && (
          <Box component="g" sx={{ color: "text.secondary" }}>
            <line
              x1={selected.x}
              x2={selected.x}
              y1={PLOT.top}
              y2={HEIGHT - PLOT.bottom}
              stroke="currentColor"
              strokeOpacity={0.5}
            />
          </Box>
        )}

        <polyline
          points={coordinates.map(({ x, y }) => `${x},${y}`).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {coordinates.map(({ matchId, x, y }, index) => (
          <Box
            component="circle"
            key={matchId}
            cx={x}
            cy={y}
            r={index === selectedIndex ? 6 : 4}
            fill="currentColor"
            sx={{ stroke: (theme) => theme.palette.background.paper, strokeWidth: 2 }}
          />
        ))}

        {/* One tap target for the whole chart: the nearest point is selected */}
        <rect
          data-testid="trend-tap-area"
          x={0}
          y={0}
          width={WIDTH}
          height={HEIGHT}
          fill="transparent"
          style={{ cursor: "pointer" }}
          onClick={(event) => {
            const area = event.currentTarget.getBoundingClientRect();
            const x = ((event.clientX - area.left) / area.width) * WIDTH;
            onSelect((x - PLOT.left) / (WIDTH - PLOT.left - PLOT.right));
          }}
        />
      </Box>
      <Typography sx={{ fontSize: "0.95rem", color: "text.secondary", textAlign: "center" }}>
        {caption}
      </Typography>
    </Box>
  );
});
