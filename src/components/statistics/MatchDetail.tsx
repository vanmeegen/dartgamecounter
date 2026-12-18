/**
 * MatchDetail - one stored match: all players side by side, then every leg
 * with its visits round by round.
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { StatsSection } from "./StatsSection";
import type {
  LegView,
  MatchDetailView,
  RoundCellView,
  StatisticsViewModel,
} from "./StatisticsViewModel";

interface MatchDetailProps {
  model: StatisticsViewModel;
  detail: MatchDetailView;
}

const tableSx = { "& td, & th": { px: 1, py: 0.75, fontSize: "1rem" } } as const;

/** Keeps the row labels in view while the player columns scroll sideways */
const stickyColumnSx = {
  position: "sticky",
  left: 0,
  zIndex: 1,
  bgcolor: "background.paper",
  backgroundImage: "var(--Paper-overlay)",
} as const;

function RoundCell({ cell }: { cell: RoundCellView | null }): JSX.Element {
  if (!cell) return <TableCell />;
  return (
    <TableCell sx={{ verticalAlign: "top" }}>
      <Typography sx={{ fontSize: "0.95rem", color: "text.secondary", whiteSpace: "nowrap" }}>
        {cell.darts}
      </Typography>
      <Typography sx={{ fontSize: "1.05rem", fontWeight: 700, whiteSpace: "nowrap" }}>
        <Box component="span" sx={{ color: cell.busted ? "error.main" : "inherit" }}>
          {cell.scored}
        </Box>
        <Box component="span" sx={{ color: "text.secondary", fontWeight: 400 }}>
          {" → "}
          {cell.remaining}
        </Box>
      </Typography>
    </TableCell>
  );
}

function LegRounds({ leg, playerNames }: { leg: LegView; playerNames: string[] }): JSX.Element {
  return (
    <TableContainer>
      <Table size="small" sx={tableSx}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ color: "text.secondary" }}>#</TableCell>
            {playerNames.map((name) => (
              <TableCell key={name} sx={{ fontWeight: 700 }}>
                {name}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {leg.rounds.map((round) => (
            <TableRow key={round.round} data-testid="round-row">
              <TableCell sx={{ color: "text.secondary", verticalAlign: "top" }}>
                {round.round}
              </TableCell>
              {round.cells.map((cell, index) => (
                <RoundCell key={playerNames[index]} cell={cell} />
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export const MatchDetail = observer(function MatchDetail({
  model,
  detail,
}: MatchDetailProps): JSX.Element {
  return (
    <Box>
      <Box sx={{ mb: 2 }}>
        <Typography sx={{ fontSize: "1.3rem", fontWeight: 700 }}>
          {detail.game} · {detail.format}
        </Typography>
        <Typography sx={{ fontSize: "1rem", color: "text.secondary" }}>{detail.date}</Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
          {detail.winnerName && <EmojiEventsIcon sx={{ color: "secondary.main" }} />}
          <Typography sx={{ fontSize: "1.1rem", fontWeight: 600 }}>
            {detail.winnerName ? `Sieger: ${detail.winnerName}` : "Spiel wurde abgebrochen"}
          </Typography>
        </Box>
      </Box>

      <StatsSection title="Vergleich">
        <TableContainer>
          <Table size="small" sx={tableSx}>
            <TableHead>
              <TableRow>
                <TableCell sx={stickyColumnSx} />
                {detail.playerNames.map((name) => (
                  <TableCell key={name} align="right" sx={{ fontWeight: 700 }}>
                    {name}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {detail.comparison.map((row) => (
                <TableRow key={row.label}>
                  <TableCell sx={{ ...stickyColumnSx, color: "text.secondary" }}>
                    {row.label}
                  </TableCell>
                  {row.values.map((value, index) => (
                    <TableCell
                      key={detail.playerNames[index]}
                      align="right"
                      sx={{ fontWeight: 600, whiteSpace: "nowrap" }}
                    >
                      {value}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </StatsSection>

      <Typography component="h2" sx={{ fontSize: "1.15rem", fontWeight: 700, mb: 1 }}>
        Legs
      </Typography>
      {detail.legs.map((leg) => (
        <Accordion
          key={leg.legNumber}
          data-testid="leg"
          expanded={leg.isExpanded}
          onChange={() => model.toggleLeg(leg.legNumber)}
          disableGutters
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box>
              <Typography sx={{ fontSize: "1.1rem", fontWeight: 700 }}>
                Leg {leg.legNumber} · Sieger: {leg.winnerName}
              </Typography>
              {leg.playerLines.map((line) => (
                <Typography key={line} sx={{ fontSize: "0.95rem", color: "text.secondary" }}>
                  {line}
                </Typography>
              ))}
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 1 }}>
            <LegRounds leg={leg} playerNames={detail.playerNames} />
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  );
});
