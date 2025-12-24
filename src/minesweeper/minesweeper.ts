import { getAdjacentCoords, getAdjacentTs, onGrid } from "../utils/gridUtils";
import type { Board, Move, Coord, GameState, ApplyMoveResult } from "./types";

export const applyMove = (board: Board, move: Move): ApplyMoveResult => {
    if (move?.coords == null || move.coords.length < 1) {
        console.error("Given null or empty choords")
        return { board: null, revealedCoords: [] };
    }
    if (move.coords.some(c => !onGrid(board.grid, c))) {
        console.error("Given coord not on grid", move.coords)
        return { board: null, revealedCoords: [] };
    }
    if (move.action != "DRAG" && move.coords.length > 1) {
        console.error("Given multiple choords for a non drag move", move)
        return { board: null, revealedCoords: [] };
    }

    if (move.action === "FLAG") {
        const { row, col } = move.coords[0]!;
        const nextSpace = board.grid[row]![col]!;
        if (nextSpace.isOpen) {
            console.log(`Given space that's already open for flag [${col}, ${row}]`);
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
        const moveCoord = move.coords[0]!;
        const chordSpace = board.grid[moveCoord.row]![moveCoord.col]!;

        if (!chordSpace.isOpen) {
            return { board, revealedCoords: [] }
        }
        const adjacentSpaces = getAdjacentTs(moveCoord, newGrid)
        const adjacentFlaggedBombs = adjacentSpaces.reduce((acc, cur) => acc + (cur.isFlagged ? 1 : 0), 0)
        // If nextSpace.bombsNear == adjacent flags, Pop all unopened, non-bomb adjacent cells
        if (adjacentFlaggedBombs == chordSpace.bombsNear) {
            adjacentSpaces
                .filter(s => !s.isOpen && !s.isFlagged)
                .forEach(s => queue.push({ row: s.row, col: s.col }))
            revealedCoords.push(moveCoord)
        } else {
            return { board, revealedCoords: [] }
        }
    } else {
        move.coords.forEach(c => queue.push(c))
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
