import type { Board, Move } from "@/minesweeper/types"
import { SpaceComp } from "./SpaceComp"
import { TimerComp } from "./TimerComp"

interface BoardCompProps {
    rows: number,
    cols: number,
    board: Board,
    onOpen: (m: Move) => void,
}

export const BoardComp = ({ rows, cols, board, onOpen }: BoardCompProps) => {
    const gapSize = "32px"
    const boardHeight = `calc(100vh - 2 * ${gapSize})`
    const boardWidth = `min(90vw, calc(${boardHeight} * ${cols} / ${rows}))`

    return (
        <div className="h-screen flex flex-col">
            <div
                className="shrink-0 flex items-center justify-center"
                style={{ height: gapSize }}
            >
                <div
                    className="h-full bg-neutral-200 border-2 border-neutral-700 flex items-center justify-center"
                    style={{ width: boardWidth }}
                >
                    <TimerComp board={board}/>
                </div>
            </div>
            <div className="flex-1 flex items-center justify-center">
                <div
                    className="grid border-2 border-neutral-900 bg-gray-300"
                    style={{
                        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                        width: boardWidth,
                    }}
                >
                    {board.grid.map((row, ri) =>
                        row.map((s, ci) => (
                            <SpaceComp
                                key={`${ri}-${ci}`}
                                space={s}
                                coord={{ row: ri, col: ci }}
                                onOpen={onOpen}
                            />
                        ))
                    )}
                </div>
            </div>
            <div className="shrink-0" style={{ height: gapSize }} />
        </div>
    )
}