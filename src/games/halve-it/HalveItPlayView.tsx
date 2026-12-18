/**
 * HalveItPlayView - complete gameplay view for Halve It
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import { StandardPlayView } from "../../shared/components/play";
import { HalveItScoreDisplay } from "./HalveItScoreDisplay";
import type { GamePlayComponentProps } from "../types";
import type { HalveItGame } from "./HalveItGame";

export const HalveItPlayView = observer(function HalveItPlayView({
  game: baseGame,
  ...handlers
}: GamePlayComponentProps): JSX.Element {
  const game = baseGame as HalveItGame;

  return (
    <StandardPlayView
      {...handlers}
      game={game}
      status="Halve It"
      scores={<HalveItScoreDisplay game={game} />}
    />
  );
});
