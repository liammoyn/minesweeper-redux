import { getAdjacentCoords, getAdjacentTs, onGrid } from "../utils/gridUtils";
import type { Board, Move, Coord, GameState, ApplyMoveResult } from "./types";

export const applyMove = (board: Board, move: Move): ApplyMoveResult => {
    if (move?.coord == null || !onGrid(board.grid, move.coord)) {
        console.error(`Given coord not on grid ${move?.coord?.col}, ${move?.coord?.row}`)
        return { board: null, revealedCoords: [] };
    }
    const { row, col } = move.coord;
    const nextSpace = board.grid[row]![col]!;

    if (move.action === "FLAG") {
        if (nextSpace.isOpen) {
            console.log(`Given space that's already open for flag [${move.coord.col}, ${move.coord.row}]`);
            return { board, revealedCoords: [] };
        }
        const newGrid = board.grid;
        const flagDiff = nextSpace.isFlagged ? -1 : 1
        newGrid[row]![col]!.isFlagged = !nextSpace.isFlagged;
        return {
            board: {
                ...board,
                grid: newGrid,
                flags: board.flags + flagDiff
            },
            revealedCoords: []
        }
    }

    // Pop new spaces
    const newGrid = board.grid
    const queue: Coord[] = []
    const revealedCoords: Coord[] = []

    if (move.action === "CHORD") {
        if (!nextSpace.isOpen) {
            return { board, revealedCoords: [] }
        }
        // If nextSpace.bombsNear == adjacent flags
        const adjacentSpaces = getAdjacentTs(move.coord, newGrid)
        const adjacentFlaggedBombs = adjacentSpaces.reduce((acc, cur) => acc + (cur.isFlagged ? 1 : 0), 0)
        // Pop all unopened, non-bomb adjacent cells
        if (adjacentFlaggedBombs == nextSpace.bombsNear) {
            adjacentSpaces
                .filter(s => !s.isOpen && !s.isFlagged)
                .forEach(s => queue.push({ row: s.row, col: s.col }))
            revealedCoords.push(move.coord)
        } else {
            return { board, revealedCoords: [] }
        }
    } else {
        queue.push(move.coord)
    }

    let newState: GameState = "IN_PROGRESS"
    while (queue.length > 0) {
        const next = queue.shift() as Coord
        if (!onGrid(newGrid, next) || newGrid[next.row]![next.col]!.isOpen) { continue; }
        newGrid[next.row]![next.col]!.isOpen = true;
        revealedCoords.push({ row: next.row, col: next.col });
        if (newGrid[next.row]![next.col]!.isBomb) {
            newState = "LOST"
            continue;
        }
        let newCoords: Coord[] = []
        if (newGrid[next.row]![next.col]?.bombsNear === 0) {
            const adjacentCoords = getAdjacentCoords(next, newGrid);
            newCoords = adjacentCoords.filter(coord => !newGrid[coord.row]![coord.col]?.isOpen)
        }
        newCoords.forEach(coord => { queue.push(coord) });
    }

    if (newState == "IN_PROGRESS") {
        // Check if won: Every space is open or is a bomb
        const gameWon = newGrid.every(row => {
            return row.every((space) => space.isOpen || space.isBomb);
        })
        newState = gameWon ? "WON" : "IN_PROGRESS";
    }

    return {
        board: {
            ...board,
            grid: newGrid,
            gameState: newState,
        },
        revealedCoords
    };
}
