import { forwardRef, useCallback, useState, useEffect } from "react"
import type { Board, Move, RevealAnimation, Coord } from "@/minesweeper/types"
import type { GameEndAnimation } from "@/hooks/useGameEndAnimation"
import type { BombSpreadAnimation as BombSpreadAnimationType } from "@/hooks/useBombSpreadAnimation"
import type { FlagRevealAnimation as FlagRevealAnimationType } from "@/hooks/useFlagRevealAnimation"
import { SpaceComp } from "./SpaceComp"
import { StatusComp } from "./StatusComp"
import { RevealFloodFill } from "./animations/RevealFloodFill"
import { WinFloodFill } from "./animations/WinFloodFill"
import { LoseFloodFill } from "./animations/LoseFloodFill"
import { BombSpreadAnimation } from "./animations/BombSpreadAnimation"
import { FlagRevealAnimation } from "./animations/FlagRevealAnimation"

interface BoardCompProps {
    rows: number,
    cols: number,
    board: Board,
    onOpen: (m: Move) => void,
    cellSize: number,

    animations: RevealAnimation[],
    onAnimationComplete: (id: string) => void,
    gameEndAnimation: GameEndAnimation | null,
    onGameEndAnimationComplete: () => void,
    bombSpreadAnimation: BombSpreadAnimationType | null,
    onBombSpreadAnimationComplete: () => void,

    revealedBombs: Set<string>,
    handleBombRevealed: (c: Coord) => void,
    flagRevealAnimation: FlagRevealAnimationType | null,
    onFlagRevealAnimationComplete: () => void,
    revealedFlags: Set<string>,
    handleFlagRevealed: (c: Coord) => void,
}

export const BoardComp = forwardRef<HTMLDivElement, BoardCompProps>((props, ref) => {
    const { rows, cols, board, onOpen, cellSize, animations, onAnimationComplete, gameEndAnimation, onGameEndAnimationComplete, bombSpreadAnimation, onBombSpreadAnimationComplete, revealedBombs, handleBombRevealed, flagRevealAnimation, onFlagRevealAnimationComplete, revealedFlags, handleFlagRevealed } = props
    const gapSize = "64px"
    const boardHeight = `calc(100vh - 2 * ${gapSize})`
    const boardWidth = `min(90vw, calc(${boardHeight} * ${cols} / ${rows}))`
    const isGameOver = board.gameState == "WON" || board.gameState == "LOST"

    // Drag selection state
    const [isDragging, setIsDragging] = useState(false)
    const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set())

    const handleDragStart = useCallback((coord: Coord) => {
        if (isGameOver) return
        const cell = board.grid[coord.row]?.[coord.col]
        if (cell && !cell.isOpen && !cell.isFlagged) {
            setIsDragging(true)
            setSelectedCells(new Set([`${coord.row}-${coord.col}`]))
        }
    }, [board.grid, isGameOver])

    const handleDragEnter = useCallback((coord: Coord) => {
        if (!isDragging || isGameOver) return
        const cell = board.grid[coord.row]?.[coord.col]
        if (cell && !cell.isOpen && !cell.isFlagged) {
            setSelectedCells((prev) => new Set(prev).add(`${coord.row}-${coord.col}`))
        }
    }, [isDragging, board.grid, isGameOver])

    const handleDragEnd = useCallback((coord: Coord, cellIsOpen: boolean) => {
        if (!isDragging || selectedCells.size < 2) return
        setIsDragging(false)

        // Only execute if ended on a closed, non-flagged cell
        const cell = board.grid[coord.row]?.[coord.col]
        if (!cellIsOpen && cell && !cell.isFlagged) {
            // Execute pop for each selected cell
            // TODO: Change this to its own move type
            const coords = selectedCells.values()
                .map(c => c.split("-").map(Number))
                .map(c => ({ row: c[0]!, col: c[1]! }))
            onOpen({
                coords: [ ...coords ],
                action: "DRAG"
            })
        }

        setSelectedCells(new Set())
    }, [isDragging, selectedCells, board.grid, onOpen])

    // Cancel drag if mouse released outside board
    useEffect(() => {
        const handleGlobalMouseUp = () => {
            if (isDragging) {
                setIsDragging(false)
                setSelectedCells(new Set())
            }
        }

        window.addEventListener('mouseup', handleGlobalMouseUp)
        return () => window.removeEventListener('mouseup', handleGlobalMouseUp)
    }, [isDragging])
    

    return (
        <div className="h-screen flex flex-col">
            <div
                className="shrink-0 flex items-center justify-center"
                style={{ height: gapSize }}
            >
                <div style={{ width: boardWidth }}>
                    <StatusComp board={board}/>
                </div>
            </div>
            <div className="flex-1 flex items-center justify-center">
                <div
                    ref={ref}
                    className="grid border-2 border-neutral-900 bg-gray-300 relative overflow-hidden"
                    style={{
                        // TODO: Using 1fr leads to small inconsistencies in cell size when working with fractional board widths
                        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                        width: boardWidth,
                    }}
                >
                    {animations.map((animation) => (
                        <RevealFloodFill
                            key={animation.id}
                            animation={animation}
                            cellSize={cellSize}
                            onComplete={onAnimationComplete}
                        />
                    ))}
                    {gameEndAnimation?.type === 'win' && (
                        <WinFloodFill
                            startCoord={gameEndAnimation.startCoord}
                            openCells={gameEndAnimation.openCells}
                            cellSize={cellSize}
                            onComplete={onGameEndAnimationComplete}
                        />
                    )}
                    {gameEndAnimation?.type === 'lose' && (
                        <LoseFloodFill
                            startCoord={gameEndAnimation.startCoord}
                            openCells={gameEndAnimation.openCells}
                            cellSize={cellSize}
                            onComplete={onGameEndAnimationComplete}
                        />
                    )}
                    {bombSpreadAnimation && (
                        <BombSpreadAnimation
                            board={bombSpreadAnimation.board}
                            clickedCoord={bombSpreadAnimation.clickedCoord}
                            cellSize={cellSize}
                            onComplete={onBombSpreadAnimationComplete}
                            onBombRevealed={handleBombRevealed}
                        />
                    )}
                    {flagRevealAnimation && (
                        <FlagRevealAnimation
                            board={flagRevealAnimation.board}
                            cellSize={cellSize}
                            onComplete={onFlagRevealAnimationComplete}
                            onFlagRevealed={handleFlagRevealed}
                        />
                    )}
                    {board.grid.map((row, ri) =>
                        row.map((s, ci) => (
                            <SpaceComp
                                key={`${ri}-${ci}`}
                                space={s}
                                coord={{ row: ri, col: ci }}
                                isGameOver={isGameOver}
                                onOpen={onOpen}
                                showBomb={revealedBombs.has(`${ri}-${ci}`)}
                                showFlag={revealedFlags.has(`${ri}-${ci}`)}
                                onDragStart={handleDragStart}
                                onDragEnter={handleDragEnter}
                                onDragEnd={handleDragEnd}
                                isInDragSelection={selectedCells.has(`${ri}-${ci}`)}
                            />
                        ))
                    )}
                </div>
            </div>
            <div className="shrink-0" style={{ height: gapSize }} />
        </div>
    )
})

BoardComp.displayName = "BoardComp"