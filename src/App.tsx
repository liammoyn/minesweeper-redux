import { useCallback, useEffect, useState, useRef } from "react";
import { BoardComp } from "./components/BoardComp";
import type { Move, Board, Coord } from "./minesweeper/types";
import type { GameMetrics } from "./metrics/types";
import { getNewBoard } from "./minesweeper/boardGenerator";
import { boardFromSnapshot, bombCoordKeys } from "./scenarios/snapshotUtils";
import { scenarios } from "./scenarios/scenarios";
import { useRevealAnimations } from "./hooks/useRevealAnimations";
import { useGameEndAnimation } from "./hooks/useGameEndAnimation";
import { useBombSpreadAnimation } from "./hooks/useBombSpreadAnimation";
import { useFlagRevealAnimation } from "./hooks/useFlagRevealAnimation";
import { useGameMetrics } from "./hooks/useGameMetrics";

import "./index.css";
import { applyMove } from "./minesweeper/minesweeper";
import { GameStatsPanel } from "./components/GameStatsPanel";

const DEFAULT_ROWS = 10
const DEFAULT_COLS = 10
const DEFAULT_BOMBS = 10

export function App() {
  const [board, setBoard] = useState(() => getNewBoard(DEFAULT_COLS, DEFAULT_ROWS, DEFAULT_BOMBS))
  const boardRef = useRef<HTMLDivElement>(null)
  const [cellSize, setCellSize] = useState<number>(0)
  const [revealedBombs, setRevealedBombs] = useState<Set<string>>(new Set())
  const [revealedFlags, setRevealedFlags] = useState<Set<string>>(new Set())
  const [gameMetrics, setGameMetrics] = useState<GameMetrics | null>(null)
  // Index of the most-recently-loaded scenario. Remembered across play, new
  // games, and game-over so the arrow keys always continue the guided tour from
  // where it left off. -1 means no scenario has been loaded yet.
  const [scenarioIndex, setScenarioIndex] = useState<number>(-1)
  // Whether the board currently on screen is an untouched, just-loaded scenario.
  // Gates the first-click board regeneration below (authored boards play as-is).
  const [boardIsPristineScenario, setBoardIsPristineScenario] = useState<boolean>(false)

  // Board dimensions are derived from the board itself so that loading a
  // scenario of any size "just works" and starting a fresh game (spacebar)
  // reuses the dimensions currently on screen.
  const rows = board.grid.length
  const cols = board.grid[0]?.length ?? 0
  const bombs = board.bombs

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
  const { recordMove, calculateMetrics, resetMetrics } = useGameMetrics()

  useEffect(() => {
    const el = boardRef.current
    if (!el) return
    const updateCellSize = () => setCellSize(el.getBoundingClientRect().width / cols)
    updateCellSize()
    const observer = new ResizeObserver(updateCellSize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [cols])

  // Clears every piece of transient UI state so a freshly-set board never
  // inherits leftover animations, revealed cells, or metrics from the previous
  // one. Used by both "new game" and "load scenario".
  const resetTransientState = useCallback(() => {
    clearAnimations()
    clearGameEndAnimation()
    clearBombSpreadAnimation()
    clearFlagRevealAnimation()
    setRevealedBombs(new Set())
    setRevealedFlags(new Set())
    resetMetrics()
    setGameMetrics(null)
  }, [clearAnimations, clearGameEndAnimation, clearBombSpreadAnimation, clearFlagRevealAnimation, resetMetrics])

  const startNewGame = useCallback(() => {
    resetTransientState()
    setBoard(getNewBoard(cols, rows, bombs))
    // Deliberately keep `scenarioIndex` so the arrow keys still continue the
    // tour from the last scenario; only the pristine flag is cleared.
    setBoardIsPristineScenario(false)
  }, [resetTransientState, cols, rows, bombs])

  const loadScenarioByIndex = useCallback((index: number) => {
    const scenario = scenarios[index]
    if (!scenario) return
    resetTransientState()
    const newBoard = boardFromSnapshot(scenario.snapshot, Date.now())
    setBoard(newBoard)
    setScenarioIndex(index)
    setBoardIsPristineScenario(true)

    // Finished games are shown in their "after the animation" state: a loss
    // exposes every mine, a win flags them all. (These setters run after the
    // resetTransientState ones above; React keeps the last write per render.)
    if (newBoard.gameState === "LOST") {
      setRevealedBombs(bombCoordKeys(newBoard))
    } else if (newBoard.gameState === "WON") {
      setRevealedFlags(bombCoordKeys(newBoard))
    }
  }, [resetTransientState])

  // Step to the scenario `delta` positions away from the last one loaded. Before
  // any scenario has been loaded, right jumps to the first scenario and left to
  // the last; otherwise we clamp at the ends of the list.
  const goToAdjacentScenario = useCallback((delta: number) => {
    const nextIndex = scenarioIndex === -1
      ? (delta > 0 ? 0 : scenarios.length - 1)
      : scenarioIndex + delta
    if (nextIndex < 0 || nextIndex >= scenarios.length) return
    loadScenarioByIndex(nextIndex)
  }, [scenarioIndex, loadScenarioByIndex]);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === ' ') {
      startNewGame()
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      goToAdjacentScenario(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goToAdjacentScenario(-1)
    } else if (event.key === 'n' || event.key === 'N') {
      loadScenarioByIndex(0)
    }
  }, [startNewGame, goToAdjacentScenario, loadScenarioByIndex]);

  const onOpen = useCallback((move: Move) => {
    let targetBoard: Board = board
    // On the first click of a freshly-started game we regenerate so the click
    // is always safe. A loaded scenario is an authored board, though, so we
    // must play it exactly as-is rather than replacing it.
    if (board.gameState == "NEW" && (move.action == "POP" || move.action == "DRAG") && !boardIsPristineScenario) {
      targetBoard = getNewBoard(cols, rows, bombs, move.coords[0]!)
    }
    const result = applyMove(targetBoard, move)

    if (result.board != null) {
      recordMove(move, result, board, result.board)
      setBoard(result.board)
      // Once the player interacts, the board no longer matches the loaded
      // scenario exactly, so it may be regenerated on a future first click.
      // (`scenarioIndex` is left intact so the arrow keys keep their place.)
      setBoardIsPristineScenario(false)

      if ((move.action === "POP" || move.action === "CHORD" || move.action === "DRAG")) {
        triggerAnimation(move.coords[0]!, result.revealedCoords)
      }

      // Trigger win animation if game was just won
      if (result.board.gameState === "WON" && board.gameState !== "WON") {
        triggerGameEndAnimation(move.coords[0]!, result.board, 'win')
        triggerFlagRevealAnimation(result.board)
        setGameMetrics(calculateMetrics(result.board, Date.now()))
      }

      // Trigger lose animation if game was just lost
      if (result.board.gameState === "LOST" && board.gameState !== "LOST") {
        triggerGameEndAnimation(move.coords[0]!, result.board, 'lose')
        triggerBombSpreadAnimation(move.coords[0]!, result.board)
        setGameMetrics(calculateMetrics(result.board, Date.now()))
      }
    }
  }, [board, cols, rows, bombs, boardIsPristineScenario, triggerAnimation, triggerGameEndAnimation, triggerBombSpreadAnimation, triggerFlagRevealAnimation, recordMove, calculateMetrics]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  return (
    <div className="relative z-10 h-screen flex flex-col items-center overflow-hidden text-center">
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
      {gameMetrics && (
        <div className="shrink-0 pb-2">
          <GameStatsPanel
            metrics={gameMetrics}
          />
        </div>
      )}
    </div>
  );
}

export default App;
