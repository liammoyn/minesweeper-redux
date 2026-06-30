import { useState, useEffect, useCallback } from "react"
import type { Board, GameState } from "@/minesweeper/types"
import { TimerComp } from "./TimerComp"

interface StatusCompProps {
    board: Board
}

export const StatusComp = ({ board }: StatusCompProps) => {

    const getStatusString = useCallback((gameStatus: GameState) => {
        if (gameStatus == "NEW") {
            return "Ready"
        } else if (gameStatus == "LOST") {
            return "Game Lost"
        } else if (gameStatus == "WON") {
            return "You Win!"
        } else {
            return "In progress"
        }
    }, [board.gameState])

    const getBackgroundColor = useCallback((gameStatus: GameState) => {
        if (gameStatus == "LOST") {
            return "bg-red-400"
        } else if (gameStatus == "WON") {
            return "bg-green-400"
        } else {
            return "bg-neutral-200"
        }
    }, [board.gameState])

    const gameStatus = getStatusString(board.gameState)
    const bgColorClass = getBackgroundColor(board.gameState)
    
    const style = "font-mono text-black h-full border-2 border-neutral-700 px-4 grid grid-cols-3 " + bgColorClass
    return (
        <div className={style}>
            <div>
                <div className="text-xs">Bombs</div>
                <div>{board.bombs - board.flags}</div>
            </div>
            <div>{gameStatus}</div>
            <TimerComp board={board} />
        </div>
    )
}