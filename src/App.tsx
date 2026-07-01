import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { BoardComp } from "./components/BoardComp";
import type { Move, Board, Coord } from "./minesweeper/types";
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
import cspPlayer from "./bot/cspPlayer";

const DEFAULT_ROWS = 10
const DEFAULT_COLS = 10
const DEFAULT_BOMBS = 10

// Classic Minesweeper difficulties, started with the 1/2/3 keys. Dimensions are
// {cols, rows} (width × height): easy 9×9/10, medium 16×16/40, hard 30×16/99.
const DIFFICULTIES = {
  '1': { cols: 9, rows: 9, bombs: 10 },
  '2': { cols: 16, rows: 16, bombs: 40 },
  '3': { cols: 30, rows: 16, bombs: 99 },
} as const

export function App() {
  const [board, setBoard] = useState(() => getNewBoard(DEFAULT_COLS, DEFAULT_ROWS, DEFAULT_BOMBS))
  const boardRef = useRef<HTMLDivElement>(null)
  const [cellSize, setCellSize] = useState<number>(0)
  const [revealedBombs, setRevealedBombs] = useState<Set<string>>(new Set())
  const [revealedFlags, setRevealedFlags] = useState<Set<string>>(new Set())
  // Whether the stats overview is shown as an overlay on top of the board.
  const [showStats, setShowStats] = useState<boolean>(false)
  // Whether the bomb-probability overlay is shown on each closed cell. When off,
  // probabilities are never computed.
  const [showProbabilities, setShowProbabilities] = useState<boolean>(false)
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

  // A single CSP bot instance used only to compute bomb probabilities for the
  // probability overlay. Stable across renders so we don't rebuild it each turn.
  const player = useMemo(() => cspPlayer(false, 0), [])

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
    // Close the stats overlay: loading a scenario or starting a new game should
    // never leave stale stats floating over the fresh board.
    setShowStats(false)
  }, [clearAnimations, clearGameEndAnimation, clearBombSpreadAnimation, clearFlagRevealAnimation, resetMetrics])

  const startNewGame = useCallback(() => {
    resetTransientState()
    setBoard(getNewBoard(cols, rows, bombs))
    // Deliberately keep `scenarioIndex` so the arrow keys still continue the
    // tour from the last scenario; only the pristine flag is cleared.
    setBoardIsPristineScenario(false)
  }, [resetTransientState, cols, rows, bombs])

  // Start a fresh, all-closed random board with a specific difficulty preset
  // (as opposed to `startNewGame`, which reuses the dimensions on screen).
  const startNewGameWithConfig = useCallback((config: { cols: number; rows: number; bombs: number }) => {
    resetTransientState()
    setBoard(getNewBoard(config.cols, config.rows, config.bombs))
    setBoardIsPristineScenario(false)
  }, [resetTransientState])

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

  // Toggle the stats overview. Only allowed once the game has actually started
  // (a brand-new, untouched board has no meaningful stats to show yet).
  const toggleStats = useCallback(() => {
    if (board.gameState === "NEW") return
    setShowStats((prev) => !prev)
  }, [board.gameState]);

  // Toggle the bomb-probability overlay.
  const toggleProbabilities = useCallback(() => {
    setShowProbabilities((prev) => !prev)
  }, []);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === ' ') {
      startNewGame()
    } else if (event.key === '1' || event.key === '2' || event.key === '3') {
      startNewGameWithConfig(DIFFICULTIES[event.key])
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      goToAdjacentScenario(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goToAdjacentScenario(-1)
    } else if (event.key === 'n' || event.key === 'N') {
      loadScenarioByIndex(0)
    } else if (event.key === 's' || event.key === 'S') {
      toggleStats()
    } else if (event.key === 'b' || event.key === 'B') {
      toggleProbabilities()
    }
  }, [startNewGame, startNewGameWithConfig, goToAdjacentScenario, loadScenarioByIndex, toggleStats, toggleProbabilities]);

  // Stats are a snapshot computed on demand when the overlay is opened. The
  // board can't be interacted with while the overlay is up, so this stays
  // consistent until the overlay is closed.
  const statsMetrics = useMemo(
    () => (showStats && board.gameState !== "NEW" ? calculateMetrics(board, Date.now()) : null),
    [showStats, board, calculateMetrics]
  );

  // Bomb probabilities for the overlay. Only computed while the view is on, and
  // recomputed whenever the board changes (a move, new game, scenario load, or
  // the game ending all produce a new `board`). `null` means "don't show".
  const probabilities = useMemo(() => {
    if (!showProbabilities) return null
    try {
      return player.computeProbabilities(board)
    } catch (e) {
      console.error("Failed to compute bomb probabilities", e)
      return null
    }
  }, [showProbabilities, board, player]);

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
      }

      // Trigger lose animation if game was just lost
      if (result.board.gameState === "LOST" && board.gameState !== "LOST") {
        triggerGameEndAnimation(move.coords[0]!, result.board, 'lose')
        triggerBombSpreadAnimation(move.coords[0]!, result.board)
      }
    }
  }, [board, cols, rows, bombs, boardIsPristineScenario, triggerAnimation, triggerGameEndAnimation, triggerBombSpreadAnimation, triggerFlagRevealAnimation, recordMove]);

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
        probabilities={probabilities}
      />
      {statsMetrics && (
        // Semi-transparent overlay sitting on top of the board. Because it
        // covers the board it also captures clicks, so the board underneath
        // can't be interacted with while the stats are shown. Clicking the
        // backdrop (but not the panel itself) dismisses it.
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowStats(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <GameStatsPanel metrics={statsMetrics} />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
