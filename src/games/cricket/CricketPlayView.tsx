/**
 * CricketPlayView - complete gameplay view for Cricket
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import { StandardPlayView } from "../../shared/components/play";
import { CricketScoreDisplay } from "./CricketScoreDisplay";
import type { GamePlayComponentProps } from "../types";
import type { CricketGame } from "./CricketGame";

export const CricketPlayView = observer(function CricketPlayView({
  game: baseGame,
  ...handlers
}: GamePlayComponentProps): JSX.Element {
  const game = baseGame as CricketGame;

  const legWinner = game.isLegFinished() || game.isFinished() ? game.getWinner() : null;

  return (
    <StandardPlayView
      {...handlers}
      game={game}
      status="Cricket"
      scores={<CricketScoreDisplay game={game} />}
      winner={legWinner}
    />
  );
});
