import { useState, useCallback } from "react"
import type { Move, Board, ApplyMoveResult, Space, Coord } from "@/minesweeper/types"
import type { GameMetrics, MetricsState, MoveRecord } from "@/metrics/types"
import { getAdjacentCoords, onGrid } from "@/utils/gridUtils"

const initialState: MetricsState = {
    moveHistory: [],
    gameStartTime: null,
}

const calculate3BVs = (board: Board, countOpenSpaces: boolean): number => {
    const allCandidates = board.grid.flat().filter(s => !s.isBomb && (countOpenSpaces || !s.isOpen))
    const seen = new Set<string>()
    let count = 0
    const emptySpaces = allCandidates.filter(s => s.bombsNear == 0)
    for (const space of emptySpaces) {
        const id = `${space.row}-${space.col}`
        if (seen.has(id)) { continue; }
        count += 1
        // BFS for empty space, mark adjacent number spaces as seen
        const queue: Coord[] = [ { row: space.row, col: space.col } ]
        while (queue.length > 0) {
            const next = queue.shift() as Coord
            const nextId = `${next.row}-${next.col}`
            if (!onGrid(board.grid, next) || (!countOpenSpaces && board.grid[next.row]![next.col]!.isOpen)) { continue; }
            if (seen.has(nextId)) { continue; }
            seen.add(nextId)
            if (board.grid[next.row]![next.col]?.bombsNear === 0) {
                const adjacentCoords = getAdjacentCoords(next, board.grid);
                const newCoords = adjacentCoords.filter(coord => countOpenSpaces || !board.grid[coord.row]![coord.col]?.isOpen)
                newCoords.forEach(coord => { queue.push(coord) });
            }
        }
    }
    // All number spaces not adjacent to a white space island count as 1
    count += (allCandidates.length - seen.size)

    return count
}

export const useGameMetrics = () => {
    const [metricsState, setMetricsState] = useState<MetricsState>(initialState)

    const recordMove = useCallback((
        move: Move,
        result: ApplyMoveResult,
        previousBoard: Board,
        currentBoard: Board
    ) => {
        setMetricsState((prev) => {
            const newState = { ...prev }

            // Set game start time on first move
            if (prev.gameStartTime === null) {
                newState.gameStartTime = currentBoard.startTime
            }

            // Create move record
            const moveRecord: MoveRecord = {
                move,
                timestamp: Date.now(),
            }

            newState.moveHistory = [...prev.moveHistory, moveRecord]

            return newState
        })
    }, [])

    const calculateMetrics = useCallback((
        finalBoard: Board,
        gameEndTime: number
    ): GameMetrics => {
        const { moveHistory, gameStartTime } = metricsState

        const totalMoves = moveHistory.length
        const totalTimeMs = gameStartTime ? gameEndTime - gameStartTime : 0
        // Guard the rate/efficiency ratios: when the stats are opened mid-game
        // (or on a loaded scenario) there may be no elapsed time or no moves
        // recorded yet, and we don't want to render NaN/Infinity.
        const movesPerTime = totalTimeMs > 0 ? totalMoves / totalTimeMs : 0

        // Count move types
        const popMoves = moveHistory.filter(m => m.move.action === "POP").length
        const chordMoves = moveHistory.filter(m => m.move.action === "CHORD").length
        const flagMoves = moveHistory.filter(m => m.move.action === "FLAG").length

        const dragMoveHistory = moveHistory.filter(m => m.move.action === "DRAG")
        const dragMoves = dragMoveHistory.length
        const dragSpaces = dragMoveHistory.reduce((acc, cur) => acc + cur.move.coords.length, 0)

        const bvsNeeded = calculate3BVs(finalBoard, true)
        const bvsLeft = calculate3BVs(finalBoard, false)
        const bvsCleared = (bvsNeeded - bvsLeft)
        const bvsPerMs = totalTimeMs > 0 ? bvsCleared / totalTimeMs : 0

        const bvEfficiency = totalMoves > 0 ? bvsCleared / totalMoves : 0

        return {
            // Time
            totalTimeMs,
            movesPerTime,
            // Moves
            totalMoves,
            popMoves,
            chordMoves,
            flagMoves,
            dragMoves,
            dragSpaces,
            // 3BVs
            bvsNeeded,
            bvsLeft,
            bvsPerMs,
            bvEfficiency,
        }
    }, [metricsState])

    const resetMetrics = useCallback(() => {
        setMetricsState(initialState)
    }, [])

    return {
        metricsState,
        recordMove,
        calculateMetrics,
        resetMetrics,
    }
}
