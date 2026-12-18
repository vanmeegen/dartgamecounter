/**
 * MatchList - the selected player's matches, newest first. Tapping a match
 * opens its details.
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import type { MatchResult, StatisticsViewModel } from "./StatisticsViewModel";

interface MatchListProps {
  model: StatisticsViewModel;
}

const RESULT_LABEL: Record<MatchResult, string> = {
  win: "Sieg",
  loss: "Niederlage",
  open: "Abgebrochen",
};

const RESULT_COLOR: Record<MatchResult, "success" | "error" | "default"> = {
  win: "success",
  loss: "error",
  open: "default",
};

export const MatchList = observer(function MatchList({ model }: MatchListProps): JSX.Element {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {model.matchRows.map((row) => (
        <Paper key={row.id}>
          <ButtonBase
            data-testid="match-row"
            onClick={() => model.openMatch(row.id)}
            sx={{
              width: "100%",
              p: 1.5,
              display: "flex",
              alignItems: "center",
              gap: 1,
              textAlign: "left",
              borderRadius: "inherit",
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                <Chip
                  label={RESULT_LABEL[row.result]}
                  color={RESULT_COLOR[row.result]}
                  variant="outlined"
                  size="small"
                  sx={{ fontSize: "0.9rem", fontWeight: 600 }}
                />
                <Typography sx={{ fontSize: "1.15rem", fontWeight: 700 }}>{row.legs}</Typography>
              </Box>
              <Typography noWrap sx={{ fontSize: "1.05rem" }}>
                {row.opponents}
              </Typography>
              <Typography sx={{ fontSize: "0.9rem", color: "text.secondary" }}>
                {row.date} · {row.game}
              </Typography>
            </Box>
            <Box sx={{ textAlign: "right" }}>
              <Typography sx={{ fontSize: "0.9rem", color: "text.secondary" }}>Average</Typography>
              <Typography sx={{ fontSize: "1.4rem", fontWeight: 700, lineHeight: 1.1 }}>
                {row.average}
              </Typography>
            </Box>
            <ChevronRightIcon sx={{ color: "text.secondary" }} />
          </ButtonBase>
        </Paper>
      ))}
    </Box>
  );
});
