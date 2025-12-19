import { updateSpaceCoordsAndBombsNear } from "../utils/gridUtils";
import type { Space, Board, Coord } from "./types";

const generateGrid = (width: number, height: number, bombs: number, freeCoord?: Coord): Space[][] => {
    let totalSpaces = width * height;
    let insertSpot = totalSpaces
    if (freeCoord) {
        totalSpaces -= 1
        insertSpot = freeCoord.row * width + freeCoord.col
    }
    const spaceList: Space[] = new Array(totalSpaces)
        .fill({ isOpen: false, isBomb: false, isFlagged: false })
        .map((s, idx) => {
            return (idx < bombs) ? 
                {
                    ...s,
                    isBomb: true
                } : 
                s
        })
    const randomize = <T,>(list: T[]): T[] => {
        for (let i = 0; i < list.length; i++) {
            const swapIdx = Math.floor(Math.random() * (list.length - i) + i)
            const temp = list[swapIdx]!
            list[swapIdx] = list[i]!
            list[i] = temp;
        }
        return list;
    }
    const randomizedList = randomize(spaceList)
    let emptyGrid: Space[][] = new Array(height).fill(undefined)
    emptyGrid = emptyGrid.map(_ => new Array(width).fill(undefined))
    const spaceGrid = randomizedList.reduce((acc, cur, idx) => {
        const adjustedIdx = idx >= insertSpot ? idx + 1 : idx
        const row = Math.floor(adjustedIdx / width);
        const col = adjustedIdx % width;
        acc[row]![col] = {
            ...cur,
            row: row,
            col: col,
        };
        return acc
    }, emptyGrid);
    return updateSpaceCoordsAndBombsNear(spaceGrid)
}

export const getNewBoard = (width: number, height: number, bombs: number): Board => {
    if (width < 3 || height < 3 || bombs < 1 || bombs >= width * height) {
        throw Error('Illegal arguments')
    }
    const grid = generateGrid(width, height, bombs);
    return {
        grid,
        gameState: "NEW"
    }
}

export const copyBoard = (board: Board): Board => {
    return {
        gameState: board.gameState,
        grid: board.grid.map(r => r.map(s => ({ ...s })))
    }
}