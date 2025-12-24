import type { Move } from "@/minesweeper/types"

export interface MoveRecord {
    move: Move
    timestamp: number
}

export interface GameMetrics {
    // Time
    totalTimeMs: number
    movesPerTime: number
    // Moves
    totalMoves: number
    popMoves: number
    chordMoves: number
    flagMoves: number
    dragMoves: number
    dragSpaces: number
    // 3BVs
    bvsNeeded: number
    bvsLeft: number
    bvsPerMs: number
    bvEfficiency: number
}

export interface MetricsState {
    moveHistory: MoveRecord[]
    gameStartTime: number | null
}
