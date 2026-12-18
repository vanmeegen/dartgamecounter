/**
 * X01PlayView - complete gameplay view for X01 games:
 * scores with finish suggestion, input, winner dialog and statistics.
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import { useStores } from "../../hooks/useStores";
import { WinnerDialog } from "../../shared/components/dialogs";
import { PlayScreen } from "../../shared/components/play";
import { X01ScoreDisplay } from "./X01ScoreDisplay";
import { X01Statistics } from "./X01Statistics";
import {
  getLegWinner as findLegWinner,
  computeCurrentGameStats,
  formatGameStatus,
  getAllTimeStats,
} from "./X01PresentationModel";
import { createMatchId, createMatchRecord } from "./matchHistory";
import type { GamePlayComponentProps } from "../types";
import type { X01Game } from "./X01Game";
import type { X01PlayerStats, X01AllTimePlayerStats } from "./types";

export const X01PlayView = observer(function X01PlayView({
  game: baseGame,
  onThrow,
  onUndo,
  onLegFinished,
  onLeaveGame,
  onNewGame,
}: GamePlayComponentProps): JSX.Element {
  const { uiStore, statisticsStore } = useStores();
  const game = baseGame as X01Game;

  const handleThrow = (segment: number, multiplier: 1 | 2 | 3): void => {
    onThrow(segment, multiplier);

    // Check for leg or match finish after the throw is recorded
    if (game.isLegFinished()) {
      onLegFinished();
    }
  };

  const handleNextLeg = (): void => {
    uiStore.closeWinnerDialog();
    game.nextLeg();
  };

  const saveGameStats = (): void => {
    void statisticsStore.recordMatch(createMatchRecord(game, createMatchId(), Date.now()));
  };

  const handleNewGame = (): void => {
    saveGameStats();
    uiStore.closeWinnerDialog();
    onNewGame();
  };

  const handleLeaveGame = (): void => {
    saveGameStats();
    onLeaveGame();
  };

  const playerNames = game.players.map((p) => p.name);
  const currentGameStats = uiStore.showWinnerDialog
    ? computeCurrentGameStats(game)
    : new Map<string, X01PlayerStats>();
  const allTimeStatsMap = uiStore.showWinnerDialog
    ? getAllTimeStats(game, (gt, pn) => statisticsStore.getPlayerStats(gt, pn))
    : new Map<string, X01AllTimePlayerStats | null>();

  return (
    <PlayScreen
      status={formatGameStatus(game)}
      scores={<X01ScoreDisplay game={game} />}
      visit={game.state.currentVisit}
      lastCompletedVisit={game.lastCompletedVisit}
      onThrow={handleThrow}
      onUndo={onUndo}
      onLeaveGame={handleLeaveGame}
    >
      {/* Winner dialog with X01-specific statistics */}
      <WinnerDialog
        open={uiStore.showWinnerDialog}
        winner={game.isFinished() ? game.getWinner() : findLegWinner(game)}
        isMatchWinner={game.isFinished()}
        currentLeg={game.state.currentLeg}
        onNextLeg={handleNextLeg}
        onNewGame={handleNewGame}
      >
        {playerNames.length > 0 && currentGameStats.size > 0 && (
          <X01Statistics
            playerNames={playerNames}
            currentGameStats={currentGameStats}
            allTimeStats={allTimeStatsMap}
          />
        )}
      </WinnerDialog>
    </PlayScreen>
  );
});
