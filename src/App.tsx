import { useCallback, useEffect, useState, useRef } from "react";
import { BoardComp } from "./components/BoardComp";
import type { Move, Board, Coord } from "./minesweeper/types";
import { getNewBoard } from "./minesweeper/boardGenerator";
import { useRevealAnimations } from "./hooks/useRevealAnimations";
import { useGameEndAnimation } from "./hooks/useGameEndAnimation";
import { useBombSpreadAnimation } from "./hooks/useBombSpreadAnimation";

import "./index.css";
import { applyMove } from "./minesweeper/minesweeper";

export function App() {
  const rows = 20
  const cols = 20
  const bombs = 40
  const [board, setBoard] = useState(getNewBoard(cols, rows, bombs))
  const boardRef = useRef<HTMLDivElement>(null)
  const [boardMetrics, setBoardMetrics] = useState<{
    offset: { x: number; y: number };
    cellSize: number;
  } | null>(null)
  const [revealedBombs, setRevealedBombs] = useState<Set<string>>(new Set())

  const handleBombRevealed = useCallback((coord: Coord) => {
      setRevealedBombs((prev) => new Set(prev).add(`${coord.row}-${coord.col}`))
  }, [])

  const { animations, triggerAnimation, removeAnimation, clearAnimations } = useRevealAnimations()
  const { gameEndAnimation, triggerGameEndAnimation, clearGameEndAnimation } = useGameEndAnimation()
  const { bombSpreadAnimation, triggerBombSpreadAnimation, clearBombSpreadAnimation } = useBombSpreadAnimation()

  useEffect(() => {
    const updateMetrics = () => {
      if (boardRef.current) {
        const rect = boardRef.current.getBoundingClientRect()
        setBoardMetrics({
          offset: { x: rect.left, y: rect.top },
          cellSize: rect.width / cols,
        })
      }
    }

    updateMetrics()
    window.addEventListener("resize", updateMetrics)
    return () => window.removeEventListener("resize", updateMetrics)
  }, [cols])

  const handleKeyDown = useCallback((event: { key: string; }) => {
    if (event.key === ' ') {
      setBoard(getNewBoard(cols, rows, bombs))
      clearAnimations()
      clearGameEndAnimation()
      clearBombSpreadAnimation()
      setRevealedBombs(new Set())
    }
  }, [clearAnimations, clearGameEndAnimation, clearBombSpreadAnimation]);

  const onOpen = useCallback((move: Move) => {
    let targetBoard: Board = board
    if (board.gameState == "NEW" && move.action == "POP") {
      targetBoard = getNewBoard(cols, rows, bombs, move.coord)
    }
    const result = applyMove(targetBoard, move)
    if (result.board != null) {
      setBoard(result.board)

      if ((move.action === "POP" || move.action === "CHORD")) {
        triggerAnimation(move.coord, result.revealedCoords)
      }

      // Trigger win animation if game was just won
      if (result.board.gameState === "WON" && board.gameState !== "WON") {
        triggerGameEndAnimation(move.coord, result.board, 'win')
      }

      // Trigger lose animation if game was just lost
      if (result.board.gameState === "LOST" && board.gameState !== "LOST") {
        triggerGameEndAnimation(move.coord, result.board, 'lose')
        triggerBombSpreadAnimation(move.coord, result.board)
      }
    }
  }, [board, triggerAnimation, triggerGameEndAnimation, triggerBombSpreadAnimation]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  return (
    <div className="text-center relative z-10">
      <BoardComp
        ref={boardRef}
        rows={rows}
        cols={cols}
        board={board}
        onOpen={onOpen}
        cellSize={boardMetrics?.cellSize ?? 0}
        animations={animations}
        onAnimationComplete={removeAnimation}
        gameEndAnimation={gameEndAnimation}
        onGameEndAnimationComplete={clearGameEndAnimation}
        bombSpreadAnimation={bombSpreadAnimation}
        onBombSpreadAnimationComplete={clearBombSpreadAnimation}
        revealedBombs={revealedBombs}
        handleBombRevealed={handleBombRevealed}
      />
    </div>
  );
}

export default App;
