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
        if (board.gameState !== "IN_PROGRESS") {
            return
        }

        setElapsedSeconds(Math.floor((Date.now() - board.startTime) / 1000))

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