/**
 * AroundTheClockPlayView - complete gameplay view for Around the Clock
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import { StandardPlayView } from "../../shared/components/play";
import { AroundTheClockScoreDisplay } from "./AroundTheClockScoreDisplay";
import type { GamePlayComponentProps } from "../types";
import type { AroundTheClockGame } from "./AroundTheClockGame";

export const AroundTheClockPlayView = observer(function AroundTheClockPlayView({
  game: baseGame,
  ...handlers
}: GamePlayComponentProps): JSX.Element {
  const game = baseGame as AroundTheClockGame;

  return (
    <StandardPlayView
      {...handlers}
      game={game}
      status="Around the Clock"
      scores={<AroundTheClockScoreDisplay game={game} />}
    />
  );
});
