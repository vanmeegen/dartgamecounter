/**
 * StandardPlayView - play screen for games without game-specific extras:
 * scores, current visit, input and the winner dialog.
 */

import type { JSX, ReactNode } from "react";
import { observer } from "mobx-react-lite";
import { useUIStore } from "../../../hooks/useStores";
import type { Game, GamePlayComponentProps } from "../../../games/types";
import type { Player, Visit } from "../../../types";
import { WinnerDialog } from "../dialogs";
import { PlayScreen } from "./PlayScreen";

/** What a game has to offer to be shown by the standard play view */
export interface VisitGame extends Game {
  currentVisit: Visit;
  currentLeg: number;
}

interface StandardPlayViewProps extends Omit<GamePlayComponentProps, "game"> {
  game: VisitGame;
  status: string;
  scores: ReactNode;
  /** Winner shown in the dialog; defaults to the game's winner */
  winner?: Player | null;
}

export const StandardPlayView = observer(function StandardPlayView({
  game,
  status,
  scores,
  winner,
  onThrow,
  onUndo,
  onLegFinished,
  onLeaveGame,
  onNewGame,
}: StandardPlayViewProps): JSX.Element {
  const uiStore = useUIStore();

  const handleThrow = (segment: number, multiplier: 1 | 2 | 3): void => {
    onThrow(segment, multiplier);
    if (game.isLegFinished()) onLegFinished();
  };

  const handleNextLeg = (): void => {
    uiStore.closeWinnerDialog();
    game.nextLeg();
  };

  const handleNewGame = (): void => {
    uiStore.closeWinnerDialog();
    onNewGame();
  };

  return (
    <PlayScreen
      status={status}
      scores={scores}
      visit={game.currentVisit}
      lastCompletedVisit={game.lastCompletedVisit}
      onThrow={handleThrow}
      onUndo={onUndo}
      onLeaveGame={onLeaveGame}
    >
      <WinnerDialog
        open={uiStore.showWinnerDialog}
        winner={winner === undefined ? game.getWinner() : winner}
        isMatchWinner={game.isFinished()}
        currentLeg={game.currentLeg}
        onNextLeg={handleNextLeg}
        onNewGame={handleNewGame}
      />
    </PlayScreen>
  );
});
