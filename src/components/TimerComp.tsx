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

    if (board.gameState === "NEW") {
        return <div>0</div>
    }

    return <div className="font-mono text-black">{elapsedSeconds}</div>
}