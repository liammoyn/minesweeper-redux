import { useCallback, useEffect, useState, useRef } from "react";
import { BoardComp } from "./components/BoardComp";
import type { Move, Board, Coord } from "./minesweeper/types";
import { getNewBoard } from "./minesweeper/boardGenerator";
import { useRevealAnimations } from "./hooks/useRevealAnimations";
import { useGameEndAnimation } from "./hooks/useGameEndAnimation";
import { useBombSpreadAnimation } from "./hooks/useBombSpreadAnimation";
import { useFlagRevealAnimation } from "./hooks/useFlagRevealAnimation";

import "./index.css";
import { applyMove } from "./minesweeper/minesweeper";

export function App() {
  const rows = 10
  const cols = 10
  const bombs = 10
  const [board, setBoard] = useState(getNewBoard(cols, rows, bombs))
  const boardRef = useRef<HTMLDivElement>(null)
  const [cellSize, setCellSize] = useState<number>(0)
  const [revealedBombs, setRevealedBombs] = useState<Set<string>>(new Set())
  const [revealedFlags, setRevealedFlags] = useState<Set<string>>(new Set())

  const handleBombRevealed = useCallback((coord: Coord) => {
      setRevealedBombs((prev) => new Set(prev).add(`${coord.row}-${coord.col}`))
  }, [])

  const handleFlagRevealed = useCallback((coord: Coord) => {
      setRevealedFlags((prev) => new Set(prev).add(`${coord.row}-${coord.col}`))
  }, [])

  const { animations, triggerAnimation, removeAnimation, clearAnimations } = useRevealAnimations()
  const { gameEndAnimation, triggerGameEndAnimation, clearGameEndAnimation } = useGameEndAnimation()
  const { bombSpreadAnimation, triggerBombSpreadAnimation, clearBombSpreadAnimation } = useBombSpreadAnimation()
  const { flagRevealAnimation, triggerFlagRevealAnimation, clearFlagRevealAnimation } = useFlagRevealAnimation()

  useEffect(() => {
    const updateMetrics = () => {
      if (boardRef.current) {
        const rect = boardRef.current.getBoundingClientRect()
        setCellSize(rect.width / cols)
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
      clearFlagRevealAnimation()
      setRevealedBombs(new Set())
      setRevealedFlags(new Set())
    }
  }, [clearAnimations, clearGameEndAnimation, clearBombSpreadAnimation, clearFlagRevealAnimation]);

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
        triggerFlagRevealAnimation(result.board)
      }

      // Trigger lose animation if game was just lost
      if (result.board.gameState === "LOST" && board.gameState !== "LOST") {
        triggerGameEndAnimation(move.coord, result.board, 'lose')
        triggerBombSpreadAnimation(move.coord, result.board)
      }
    }
  }, [board, triggerAnimation, triggerGameEndAnimation, triggerBombSpreadAnimation, triggerFlagRevealAnimation]);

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
        cellSize={cellSize}
        animations={animations}
        onAnimationComplete={removeAnimation}
        gameEndAnimation={gameEndAnimation}
        onGameEndAnimationComplete={clearGameEndAnimation}
        bombSpreadAnimation={bombSpreadAnimation}
        onBombSpreadAnimationComplete={clearBombSpreadAnimation}
        revealedBombs={revealedBombs}
        handleBombRevealed={handleBombRevealed}
        flagRevealAnimation={flagRevealAnimation}
        onFlagRevealAnimationComplete={clearFlagRevealAnimation}
        revealedFlags={revealedFlags}
        handleFlagRevealed={handleFlagRevealed}
      />
    </div>
  );
}

export default App;
