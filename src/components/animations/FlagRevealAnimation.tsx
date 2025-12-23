import { useState, useCallback, useEffect, useMemo } from "react"
import type { Coord, Board } from "@/minesweeper/types"
import { FloodFill } from "./FloodFill"

interface FlagRevealAnimationProps {
    board: Board
    cellSize: number
    onComplete: () => void
    onFlagRevealed: (coord: Coord) => void
}

interface FlagAnimation {
    bombCoord: Coord
    startDelay: number
}

// Timing constants
const BASE_DELAY = 200
const MAX_RANDOM_OFFSET = 2000

export const FlagRevealAnimation = ({
    board,
    cellSize,
    onComplete,
    onFlagRevealed,
}: FlagRevealAnimationProps) => {
    // Find all bombs that need flag animation (skip already flagged ones)
    const flagAnimations = useMemo((): FlagAnimation[] => {
        const animations: FlagAnimation[] = []

        board.grid.forEach((row, ri) => {
            row.forEach((cell, ci) => {
                // Skip if not a bomb or already flagged
                if (!cell.isBomb) return

                animations.push({
                    bombCoord: { row: ri, col: ci },
                    startDelay: BASE_DELAY + Math.random() * MAX_RANDOM_OFFSET,
                })
            })
        })

        return animations
    }, [board])

    // Track which animations have started (by index)
    const [startedAnimations, setStartedAnimations] = useState<Set<number>>(new Set())

    // Track completed animations
    const [completedCount, setCompletedCount] = useState(0)

    // Schedule each animation to start after its delay
    useEffect(() => {
        const timeouts: NodeJS.Timeout[] = []

        flagAnimations.forEach((anim, index) => {
            const timeout = setTimeout(() => {
                setStartedAnimations((prev) => new Set(prev).add(index))
                onFlagRevealed(anim.bombCoord)
            }, anim.startDelay)
            timeouts.push(timeout)
        })

        return () => {
            timeouts.forEach((t) => clearTimeout(t))
        }
    }, [flagAnimations, onFlagRevealed])

    const handleAnimationComplete = useCallback(() => {
        setCompletedCount((prev) => prev + 1)
    }, [])

    // Call onComplete when all animations are done
    useEffect(() => {
        if (flagAnimations.length === 0) {
            onComplete()
        } else if (completedCount >= flagAnimations.length) {
            onComplete()
        }
    }, [completedCount, flagAnimations.length, onComplete])

    if (flagAnimations.length === 0) {
        return null
    }

    return (
        <>
            {flagAnimations.map((anim, index) =>
                startedAnimations.has(index) ? (
                    <FloodFill
                        key={`flag-reveal-${anim.bombCoord.row}-${anim.bombCoord.col}`}
                        startCoord={anim.bombCoord}
                        cells={[anim.bombCoord]}
                        cellSize={cellSize}
                        onComplete={handleAnimationComplete}
                        keyPrefix={`flag-reveal-${index}`}
                        waveSpeed={5}
                        fillDuration={300}
                        centerFillDuration={300}
                        fadeDuration={500}
                        fillColor="rgba(34, 197, 94, 0.3)"
                        centerFillColor="rgba(34, 197, 94, 0.3)"
                    />
                ) : null
            )}
        </>
    )
}
