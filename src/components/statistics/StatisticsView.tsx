/**
 * StatisticsView - the statistics screens: per-player overview and match list,
 * and the details of a single match.
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import IconButton from "@mui/material/IconButton";
import Tab from "@mui/material/Tab";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useStatisticsViewModel, useUIStore } from "../../hooks/useStores";
import { MatchDetail } from "./MatchDetail";
import { MatchList } from "./MatchList";
import { StatsOverview } from "./StatsOverview";
import { StatsSection } from "./StatsSection";
import {
  STATS_RANGES,
  type StatisticsViewModel,
  type StatsRange,
  type StatsTab,
} from "./StatisticsViewModel";

const RANGE_LABEL: Record<StatsRange, string> = {
  10: "Letzte 10",
  20: "Letzte 20",
  all: "Alle",
};

/** Keeps button and tab labels on one line on narrow phones */
const plainLabelSx = { whiteSpace: "nowrap" } as const;

/** Player buttons: pill shaped, one line, never squeezed by their neighbours */
const playerButtonSx = {
  fontSize: "1.05rem",
  minHeight: 44,
  borderRadius: 22,
  px: 2,
  flexShrink: 0,
  whiteSpace: "nowrap",
} as const;

interface ModelProps {
  model: StatisticsViewModel;
}

const LifetimeTotals = observer(function LifetimeTotals({ model }: ModelProps): JSX.Element | null {
  if (model.lifetimeRows.length === 0) return null;
  return (
    <StatsSection
      title="Gesamt seit Beginn"
      hint="Alle X01-Spiele, auch die vor der Aufzeichnung einzelner Spiele"
    >
      <Table size="small" sx={{ "& td": { px: 0, py: 0.75, fontSize: "1rem" } }}>
        <TableBody>
          {model.lifetimeRows.map((row) => (
            <TableRow key={row.label}>
              <TableCell sx={{ color: "text.secondary" }}>{row.label}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600 }}>
                {row.value}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </StatsSection>
  );
});

const PlayerStatistics = observer(function PlayerStatistics({ model }: ModelProps): JSX.Element {
  return (
    <Box>
      <Box sx={{ display: "flex", gap: 1, overflowX: "auto", pb: 1, mb: 1 }}>
        {model.playerNames.map((name) => (
          <Button
            key={name}
            variant={name === model.activePlayer ? "contained" : "outlined"}
            color={name === model.activePlayer ? "primary" : "inherit"}
            aria-pressed={name === model.activePlayer}
            onClick={() => model.selectPlayer(name)}
            sx={{
              ...playerButtonSx,
              ...(name !== model.activePlayer && {
                borderColor: "divider",
                bgcolor: "background.paper",
              }),
            }}
          >
            {name}
          </Button>
        ))}
      </Box>

      {model.hasMatches ? (
        <>
          <ToggleButtonGroup
            value={model.range}
            exclusive
            fullWidth
            size="small"
            onChange={(_, range: StatsRange | null) => range !== null && model.setRange(range)}
            aria-label="Zeitraum"
          >
            {STATS_RANGES.map((range) => (
              <ToggleButton key={range} value={range} sx={plainLabelSx}>
                {RANGE_LABEL[range]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <Typography sx={{ fontSize: "0.95rem", color: "text.secondary", mt: 0.5 }}>
            {model.rangeSummary}
          </Typography>

          <Tabs
            value={model.tab}
            onChange={(_, tab: StatsTab) => model.setTab(tab)}
            variant="fullWidth"
            sx={{ mb: 2 }}
          >
            <Tab value="overview" label="Übersicht" sx={plainLabelSx} />
            <Tab value="matches" label="Spiele" sx={plainLabelSx} />
          </Tabs>

          {model.tab === "overview" ? (
            <>
              <StatsOverview model={model} />
              <LifetimeTotals model={model} />
            </>
          ) : (
            <MatchList model={model} />
          )}
        </>
      ) : (
        <>
          <Alert severity="info" sx={{ mb: 2, fontSize: "1rem" }}>
            Für {model.activePlayer} sind noch keine einzelnen Spiele gespeichert. Die
            Detailauswertung beginnt mit dem nächsten X01-Spiel.
          </Alert>
          <LifetimeTotals model={model} />
        </>
      )}
    </Box>
  );
});

export const StatisticsView = observer(function StatisticsView(): JSX.Element {
  const uiStore = useUIStore();
  const model = useStatisticsViewModel();
  const detail = model.matchDetail;

  const handleBack = (): void => {
    if (detail) {
      model.closeMatch();
    } else {
      uiStore.goToPlayerSetup();
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 2 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
        <IconButton onClick={handleBack} aria-label="Zurück" edge="start">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
          {detail ? "Spiel-Details" : "Statistik"}
        </Typography>
      </Box>

      {detail ? (
        <MatchDetail model={model} detail={detail} />
      ) : model.activePlayer === null ? (
        <Typography
          sx={{ fontSize: "1.05rem", color: "text.secondary", textAlign: "center", py: 4 }}
        >
          Noch keine Statistiken vorhanden. Nach dem ersten X01-Spiel erscheint hier die Auswertung.
        </Typography>
      ) : (
        <PlayerStatistics model={model} />
      )}
    </Container>
  );
});
