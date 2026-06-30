import { findGameState } from "../minesweeper/boardStringInterpretor";
import { getAllSpaces, updateSpaceCoordsAndBombsNear } from "../utils/gridUtils";
import type { Board, Space } from "../minesweeper/types";
import type { GameStateSnapshot } from "./types";

/** The full set of legal cell characters in a snapshot. */
const LEGAL_CELL_CHARS = new Set(["o", "O", "b", "B", "f", "F"]);

const isBombChar = (c: string): boolean => c === "b" || c === "B" || c === "F";
const isFlaggedChar = (c: string): boolean => c === "f" || c === "F";
const isOpenChar = (c: string): boolean => c === "O" || c === "B";

/** Convert a single cell character into a `Space`. `bombsNear` is filled in later. */
const charToSpace = (c: string, row: number, col: number): Space => ({
    isOpen: isOpenChar(c),
    isBomb: isBombChar(c),
    isFlagged: isFlaggedChar(c),
    bombsNear: 0,
    row,
    col,
    highlightColor: null,
});

/** Inverse of `charToSpace`: encode a `Space` back into a cell character. */
const spaceToChar = (s: Space): string => {
    if (s.isFlagged) {
        return s.isBomb ? "F" : "f";
    }
    if (s.isBomb) {
        return s.isOpen ? "B" : "b";
    }
    return s.isOpen ? "O" : "o";
};

/**
 * Throws a descriptive error if the snapshot is internally inconsistent. This
 * catches authoring mistakes (wrong dimensions, miscounted bombs, stray
 * characters) early, where they are easy to fix, rather than rendering a
 * silently-broken board.
 */
export const validateSnapshot = (snapshot: GameStateSnapshot): void => {
    const { width, height, bombs, cells } = snapshot;

    if (cells.length !== height) {
        throw new Error(
            `Snapshot height ${height} does not match ${cells.length} authored rows`
        );
    }

    cells.forEach((rowStr, row) => {
        if (rowStr.length !== width) {
            throw new Error(
                `Snapshot row ${row} has length ${rowStr.length}, expected width ${width}`
            );
        }
        for (const c of rowStr) {
            if (!LEGAL_CELL_CHARS.has(c)) {
                throw new Error(`Illegal cell character '${c}' in row ${row}`);
            }
        }
    });

    const bombCount = cells.reduce(
        (acc, rowStr) => acc + [...rowStr].filter(isBombChar).length,
        0
    );
    if (bombCount !== bombs) {
        throw new Error(
            `Snapshot declares ${bombs} bombs but cells contain ${bombCount}`
        );
    }
};

/** Build a fully-populated grid (with `bombsNear` computed) from a snapshot. */
const gridFromSnapshot = (snapshot: GameStateSnapshot): Space[][] => {
    const grid = snapshot.cells.map((rowStr, row) =>
        [...rowStr].map((c, col) => charToSpace(c, row, col))
    );
    return updateSpaceCoordsAndBombsNear(grid);
};

/**
 * Convert a declarative `GameStateSnapshot` into a live `Board`.
 *
 * `nowMs` is the current wall-clock time (pass `Date.now()` from the caller so
 * this function stays pure and testable). The board's `startTime` is computed
 * so that the in-game timer reads `timeElapsedSeconds` at the moment of load.
 */
export const boardFromSnapshot = (snapshot: GameStateSnapshot, nowMs: number): Board => {
    validateSnapshot(snapshot);
    const grid = gridFromSnapshot(snapshot);
    const gameState = snapshot.gameState ?? findGameState(grid);
    const flags = getAllSpaces(grid, (s) => s.isFlagged).length;
    return {
        grid,
        gameState,
        startTime: nowMs - snapshot.timeElapsedSeconds * 1000,
        flags,
        bombs: snapshot.bombs,
    };
};

/**
 * Convert a live `Board` back into a snapshot. Useful for capturing an
 * interesting state reached during play and turning it into a new scenario.
 */
export const snapshotFromBoard = (board: Board, nowMs: number): GameStateSnapshot => {
    const height = board.grid.length;
    const width = board.grid[0]?.length ?? 0;
    const cells = board.grid.map((row) => row.map(spaceToChar).join(""));
    const timeElapsedSeconds = Math.max(0, Math.round((nowMs - board.startTime) / 1000));
    return {
        width,
        height,
        bombs: board.bombs,
        timeElapsedSeconds,
        cells,
        gameState: board.gameState,
    };
};

/**
 * The `${row}-${col}` keys for every bomb on the board, in the format the App's
 * `revealedBombs` / `revealedFlags` sets use. When loading a finished game we
 * use this to reveal all mines (on a loss) or flag them all (on a win), matching
 * what the end-of-game animations leave on screen.
 */
export const bombCoordKeys = (board: Board): Set<string> => {
    const bombs = getAllSpaces(board.grid, (s) => s.isBomb);
    return new Set(bombs.map((s) => `${s.row}-${s.col}`));
};
