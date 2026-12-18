/**
 * AroundTheWorldPlayView - complete gameplay view for Around the World
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import { StandardPlayView } from "../../shared/components/play";
import { AroundTheWorldScoreDisplay } from "./AroundTheWorldScoreDisplay";
import type { GamePlayComponentProps } from "../types";
import type { AroundTheWorldGame } from "./AroundTheWorldGame";

export const AroundTheWorldPlayView = observer(function AroundTheWorldPlayView({
  game: baseGame,
  ...handlers
}: GamePlayComponentProps): JSX.Element {
  const game = baseGame as AroundTheWorldGame;

  return (
    <StandardPlayView
      {...handlers}
      game={game}
      status="Around the World"
      scores={<AroundTheWorldScoreDisplay game={game} />}
    />
  );
});
