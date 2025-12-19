import { useState } from "react";
import { BoardComp } from "./components/BoardComp";
import type { Move, Board } from "./minesweeper/types";
import { getNewBoard } from "./minesweeper/boardGenerator";

import "./index.css";
import { applyMove } from "./minesweeper/minesweeper";

export function App() {
  const rows = 20
  const cols = 20
  const bombs = 40
  const [board, setBoard] = useState(getNewBoard(cols, rows, bombs))

  const onOpen = (move: Move) => {
    let newBoard: Board | null = board
    if (board.gameState == "NEW" && move.action == "POP") {
      newBoard = getNewBoard(cols, rows, bombs, move.coord)
    }
    newBoard = applyMove(newBoard, move)
    if (newBoard != null) {
      setBoard(newBoard)
    }
  }

  return (
    <div className="text-center relative z-10">
      <BoardComp
        rows={rows}
        cols={cols}
        board={board}
        onOpen={onOpen}
      />
    </div>
  );
}

export default App;
