import { useState, useCallback } from "react"
import type { Board } from "@/minesweeper/types"

export interface FlagRevealAnimation {
    board: Board
}

export const useFlagRevealAnimation = () => {
    const [flagRevealAnimation, setFlagRevealAnimation] = useState<FlagRevealAnimation | null>(null)

    const triggerFlagRevealAnimation = useCallback((board: Board) => {
        setFlagRevealAnimation({ board })
    }, [])

    const clearFlagRevealAnimation = useCallback(() => {
        setFlagRevealAnimation(null)
    }, [])

    return {
        flagRevealAnimation,
        triggerFlagRevealAnimation,
        clearFlagRevealAnimation,
    }
}
