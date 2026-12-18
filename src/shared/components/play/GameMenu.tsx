/**
 * GameMenu - the menu of every play screen: a button in the top bar that
 * opens a sheet from the bottom edge, where it is easy to reach with a thumb.
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import MenuIcon from "@mui/icons-material/Menu";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import InstallMobileIcon from "@mui/icons-material/InstallMobile";
import AppsIcon from "@mui/icons-material/Apps";
import AdjustIcon from "@mui/icons-material/Adjust";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import { useUIStore } from "../../../hooks/useStores";

interface GameMenuProps {
  onLeaveGame: () => void;
}

const itemSx = { minHeight: 60 } as const;

export const GameMenu = observer(function GameMenu({ onLeaveGame }: GameMenuProps): JSX.Element {
  const uiStore = useUIStore();
  const usesButtons = uiStore.inputMethod === "buttons";
  const isLight = uiStore.themeMode === "light";

  const run = (action: () => void) => (): void => {
    uiStore.closeGameMenu();
    action();
  };

  return (
    <>
      <IconButton onClick={() => uiStore.openGameMenu()} aria-label="Menu">
        <MenuIcon />
      </IconButton>
      <Drawer
        anchor="bottom"
        open={uiStore.showGameMenu}
        onClose={() => uiStore.closeGameMenu()}
        PaperProps={{
          sx: {
            borderRadius: "20px 20px 0 0",
            pb: "env(safe-area-inset-bottom)",
            maxWidth: 600,
            mx: "auto",
          },
        }}
      >
        <List>
          <ListItemButton sx={itemSx} onClick={run(() => uiStore.toggleInputMethod())}>
            <ListItemIcon>{usesButtons ? <AdjustIcon /> : <AppsIcon />}</ListItemIcon>
            <ListItemText primary={usesButtons ? "Use Dartboard" : "Use Buttons"} />
          </ListItemButton>
          <ListItemButton sx={itemSx} onClick={run(() => uiStore.toggleThemeMode())}>
            <ListItemIcon>{isLight ? <DarkModeIcon /> : <LightModeIcon />}</ListItemIcon>
            <ListItemText primary={isLight ? "Dark Design" : "Light Design"} />
          </ListItemButton>
          {uiStore.canInstall && (
            <ListItemButton sx={itemSx} onClick={run(() => void uiStore.promptInstall())}>
              <ListItemIcon>
                <InstallMobileIcon />
              </ListItemIcon>
              <ListItemText primary="Install App" />
            </ListItemButton>
          )}
          <ListItemButton sx={itemSx} onClick={run(onLeaveGame)}>
            <ListItemIcon>
              <ExitToAppIcon />
            </ListItemIcon>
            <ListItemText primary="Leave Game" />
          </ListItemButton>
        </List>
      </Drawer>
    </>
  );
});
