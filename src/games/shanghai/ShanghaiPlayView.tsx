/**
 * ShanghaiPlayView - complete gameplay view for Shanghai
 */

import type { JSX } from "react";
import { observer } from "mobx-react-lite";
import { StandardPlayView } from "../../shared/components/play";
import { ShanghaiScoreDisplay } from "./ShanghaiScoreDisplay";
import type { GamePlayComponentProps } from "../types";
import type { ShanghaiGame } from "./ShanghaiGame";

export const ShanghaiPlayView = observer(function ShanghaiPlayView({
  game: baseGame,
  ...handlers
}: GamePlayComponentProps): JSX.Element {
  const game = baseGame as ShanghaiGame;

  return (
    <StandardPlayView
      {...handlers}
      game={game}
      status="Shanghai"
      scores={<ShanghaiScoreDisplay game={game} />}
    />
  );
});
