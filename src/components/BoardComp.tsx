import { forwardRef } from "react"
import type { Board, Move, RevealAnimation } from "@/minesweeper/types"
import type { WinAnimation } from "@/hooks/useWinAnimation"
import { SpaceComp } from "./SpaceComp"
import { StatusComp } from "./StatusComp"
import { RevealFloodFill } from "./animations/RevealFloodFill"
import { WinFloodFill } from "./animations/WinFloodFill"

interface BoardCompProps {
    rows: number,
    cols: number,
    board: Board,
    onOpen: (m: Move) => void,
    animations: RevealAnimation[],
    cellSize: number,
    onAnimationComplete: (id: string) => void,
    winAnimation: WinAnimation | null,
    onWinAnimationComplete: () => void,
}

export const BoardComp = forwardRef<HTMLDivElement, BoardCompProps>((props, ref) => {
    const { rows, cols, board, onOpen, animations, cellSize, onAnimationComplete, winAnimation, onWinAnimationComplete } = props
    const gapSize = "32px"
    const boardHeight = `calc(100vh - 2 * ${gapSize})`
    const boardWidth = `min(90vw, calc(${boardHeight} * ${cols} / ${rows}))`
    const isGameOver = board.gameState == "WON" || board.gameState == "LOST"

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
                    {winAnimation && (
                        <WinFloodFill
                            startCoord={winAnimation.startCoord}
                            openCells={winAnimation.openCells}
                            cellSize={cellSize}
                            onComplete={onWinAnimationComplete}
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