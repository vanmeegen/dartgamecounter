/**
 * SavePresetDialog - dialog for saving the current setup as a preset
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import Alert from "@mui/material/Alert";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";
import Typography from "@mui/material/Typography";
import { useSavePresetModel } from "../../hooks/useStores";

export const SavePresetDialog = observer(function SavePresetDialog(): JSX.Element {
  const model = useSavePresetModel();

  return (
    <Dialog open={model.isOpen} onClose={() => model.close()} maxWidth="xs" fullWidth>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void model.save();
        }}
      >
        <DialogTitle>Save Preset</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Preset Name"
            placeholder="e.g. BM"
            fullWidth
            variant="outlined"
            value={model.name}
            onChange={(event) => model.setName(event.target.value)}
            disabled={model.isSaving}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={model.includeGameSettings}
                onChange={(event) => model.setIncludeGameSettings(event.target.checked)}
                disabled={model.isSaving}
              />
            }
            label="Include game settings (starts the game with one tap)"
            sx={{ mt: 0.5 }}
          />
          <Typography
            data-testid="preset-summary"
            sx={{ mt: 1, fontSize: "1.05rem", fontWeight: 600 }}
          >
            {model.summary}
          </Typography>
          {model.failed && (
            <Alert severity="error" sx={{ mt: 1.5, fontSize: "1rem" }}>
              The preset could not be saved on this device. Close other open copies of the app and
              try again.
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => model.close()} disabled={model.isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={!model.canSave}>
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
});
