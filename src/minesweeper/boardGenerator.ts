import { updateSpaceCoordsAndBombsNear } from "../utils/gridUtils";
import type { Space, Board, Coord } from "./types";

const generateGrid = (width: number, height: number, bombs: number, freeCoord?: Coord): Space[][] => {
    let totalSpaces = width * height;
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
    if (freeCoord) {
        const insertSpot = freeCoord.row * width + freeCoord.col
        if (randomizedList[insertSpot]?.isBomb) {
            let swapSpot = Math.floor(Math.random() * (width * height - bombs))
            for (let i = 0; i < randomizedList.length; i++) {
                if (!randomizedList[i]!.isBomb) {
                    if (swapSpot == 0) {
                        const temp = randomizedList[i]!
                        randomizedList[i] = randomizedList[insertSpot]!
                        randomizedList[insertSpot] = temp
                        break
                    } else {
                        swapSpot -= 1
                    }
                }
            }
        }
    }
    let emptyGrid: Space[][] = new Array(height).fill(undefined)
    emptyGrid = emptyGrid.map(_ => new Array(width).fill(undefined))
    const spaceGrid = randomizedList.reduce((acc, cur, idx) => {
        const row = Math.floor(idx / width);
        const col = idx % width;
        acc[row]![col] = {
            ...cur,
            row: row,
            col: col,
        };
        return acc
    }, emptyGrid);
    return updateSpaceCoordsAndBombsNear(spaceGrid)
}

export const getNewBoard = (width: number, height: number, bombs: number, freeCoord?: Coord): Board => {
    if (width < 3 || height < 3 || bombs < 1 || bombs >= width * height) {
        throw Error('Illegal arguments')
    }
    const grid = generateGrid(width, height, bombs, freeCoord);
    return {
        grid,
        gameState: "NEW",
        startTime: Date.now(),
        flags: 0,
        bombs: bombs,
    }
}

export const copyBoard = (board: Board): Board => {
    return {
        gameState: board.gameState,
        grid: board.grid.map(r => r.map(s => ({ ...s }))),
        startTime: board.startTime,
        flags: board.flags,
        bombs: board.bombs,
    }
}