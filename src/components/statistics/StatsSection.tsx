/**
 * StatsSection - a titled card on the statistics screens.
 */

import type { JSX, ReactNode } from "react";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

interface StatsSectionProps {
  title: string;
  /** Explains what the section shows, in small print under the title */
  hint?: string;
  children: ReactNode;
}

export function StatsSection({ title, hint, children }: StatsSectionProps): JSX.Element {
  return (
    <Paper sx={{ p: 2, mb: 2 }}>
      <Typography component="h2" sx={{ fontSize: "1.15rem", fontWeight: 700 }}>
        {title}
      </Typography>
      {hint && <Typography sx={{ fontSize: "0.9rem", color: "text.secondary" }}>{hint}</Typography>}
      <div style={{ marginTop: 12 }}>{children}</div>
    </Paper>
  );
}
