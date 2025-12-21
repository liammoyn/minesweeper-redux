import { forwardRef, useCallback, useState } from "react"
import type { Board, Move, RevealAnimation, Coord } from "@/minesweeper/types"
import type { GameEndAnimation } from "@/hooks/useGameEndAnimation"
import type { BombSpreadAnimation as BombSpreadAnimationType } from "@/hooks/useBombSpreadAnimation"
import { SpaceComp } from "./SpaceComp"
import { StatusComp } from "./StatusComp"
import { RevealFloodFill } from "./animations/RevealFloodFill"
import { WinFloodFill } from "./animations/WinFloodFill"
import { LoseFloodFill } from "./animations/LoseFloodFill"
import { BombSpreadAnimation } from "./animations/BombSpreadAnimation"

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
}

export const BoardComp = forwardRef<HTMLDivElement, BoardCompProps>((props, ref) => {
    const { rows, cols, board, onOpen, animations, cellSize, onAnimationComplete, gameEndAnimation, onGameEndAnimationComplete, bombSpreadAnimation, onBombSpreadAnimationComplete } = props
    const gapSize = "32px"
    const boardHeight = `calc(100vh - 2 * ${gapSize})`
    const boardWidth = `min(90vw, calc(${boardHeight} * ${cols} / ${rows}))`
    const isGameOver = board.gameState == "WON" || board.gameState == "LOST"

    const [revealedBombs, setRevealedBombs] = useState<Set<string>>(new Set())

    const handleBombRevealed = useCallback((coord: Coord) => {
        setRevealedBombs((prev) => new Set(prev).add(`${coord.row}-${coord.col}`))
    }, [])
    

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
                    {board.grid.map((row, ri) =>
                        row.map((s, ci) => (
                            <SpaceComp
                                key={`${ri}-${ci}`}
                                space={s}
                                coord={{ row: ri, col: ci }}
                                isGameOver={isGameOver}
                                onOpen={onOpen}
                                showBomb={revealedBombs.has(`${ri}-${ci}`)}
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