import { useState, useEffect } from "react"
import type { Board } from "@/minesweeper/types"

interface TimerCompProps {
    board: Board
}

export const TimerComp = ({ board }: TimerCompProps) => {
    const [elapsedSeconds, setElapsedSeconds] = useState(() =>
        Math.floor((Date.now() - board.startTime) / 1000)
    )

    useEffect(() => {
        // Always sync to the current board's start time, so loading a finished
        // (WON/LOST) board shows its elapsed time instead of a stale value.
        setElapsedSeconds(Math.floor((Date.now() - board.startTime) / 1000))

        // Only a running game keeps ticking.
        if (board.gameState !== "IN_PROGRESS") {
            return
        }

        const intervalId = setInterval(() => {
            setElapsedSeconds(Math.floor((Date.now() - board.startTime) / 1000))
        }, 1000)

        return () => clearInterval(intervalId)
    }, [board.gameState, board.startTime])

    return (
        <div>
            <div className="text-xs">Time</div>
            <div>{board.gameState === "NEW" ? 0 : elapsedSeconds}</div>
        </div>
    )
}