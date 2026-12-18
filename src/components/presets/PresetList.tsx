/**
 * PresetList - displays saved presets for quick game start
 */

import { type JSX } from "react";
import { observer } from "mobx-react-lite";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import DeleteIcon from "@mui/icons-material/Delete";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PeopleIcon from "@mui/icons-material/People";
import { useStores } from "../../hooks/useStores";
import { isGamePreset, type Preset } from "../../types";
import { getPresetDescription } from "./presetFormatting";

export const PresetList = observer(function PresetList(): JSX.Element {
  const rootStore = useStores();
  const { presetStore } = rootStore;

  if (presetStore.isLoading) {
    return (
      <Box sx={{ py: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Loading presets...
        </Typography>
      </Box>
    );
  }

  if (presetStore.presets.length === 0) {
    return (
      <Box sx={{ py: 2 }}>
        <Typography variant="body2" color="text.secondary">
          No saved presets yet. Add players and save a preset to start games quickly.
        </Typography>
      </Box>
    );
  }

  const handleLoadPreset = (preset: Preset): void => {
    rootStore.loadPreset(preset);
  };

  const handleDeletePreset = async (preset: Preset): Promise<void> => {
    await presetStore.deletePreset(preset.id);
  };

  return (
    <Box>
      <Typography component="h2" sx={{ fontSize: "1.15rem", fontWeight: 700, mb: 1 }}>
        Quick Start
      </Typography>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        {presetStore.sortedPresets.map((preset) => (
          <Paper
            key={preset.id}
            data-testid="preset"
            sx={{ display: "flex", alignItems: "stretch", overflow: "hidden" }}
          >
            <ButtonBase
              onClick={() => handleLoadPreset(preset)}
              aria-label={`Start ${preset.name}`}
              sx={{
                flex: 1,
                minWidth: 0,
                minHeight: 64,
                px: 1.5,
                py: 1,
                gap: 1.5,
                justifyContent: "flex-start",
                textAlign: "left",
              }}
            >
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  flexShrink: 0,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: isGamePreset(preset) ? "primary.main" : "secondary.main",
                  color: isGamePreset(preset) ? "primary.contrastText" : "secondary.contrastText",
                }}
              >
                {isGamePreset(preset) ? <PlayArrowIcon /> : <PeopleIcon />}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: "1.25rem", fontWeight: 700, lineHeight: 1.25 }}>
                  {preset.name}
                </Typography>
                <Typography sx={{ fontSize: "1rem", color: "text.secondary", lineHeight: 1.3 }}>
                  {getPresetDescription(preset)}
                </Typography>
              </Box>
            </ButtonBase>
            <IconButton
              onClick={() => handleDeletePreset(preset)}
              aria-label={`Delete preset ${preset.name}`}
              sx={{ alignSelf: "center", mr: 0.5 }}
            >
              <DeleteIcon />
            </IconButton>
          </Paper>
        ))}
      </Box>
    </Box>
  );
});
