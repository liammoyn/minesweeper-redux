export interface Displayer {
    displayBoard: (board: Board) => Promise<void>
}

export interface Player {
    pickCell: (board: Board) => Promise<Move>
    newGame: (board: Board) => Promise<void>
};

export interface Coord {
    row: number,
    col: number
}

export interface Move {
    coord: Coord,
    action: "POP" | "FLAG" | "CHORD"
}

export interface Space {
    isOpen: boolean,
    isBomb: boolean,
    bombsNear: number,
    isFlagged: boolean,
    row: number,
    col: number
    highlightColor: string | null,
}

export type GameState = "IN_PROGRESS" | "NEW" | "WON" | "LOST"

export interface Board {
    grid: Space[][],
    gameState: GameState,
    startTime: number,
    flags: number,
    bombs: number,
}

export interface BenchmarkResult {
    initialBoard: Board,
    results: {
        [playerId: string]: GameState
    }
}

export type BenchmarkResults = BenchmarkResult[]

export interface BoardConfiguration {
    height: number,
    width: number,
    bombs: number,
    gridString?: string,
}

export interface BoundingBox {
    minRow: number;
    maxRow: number;
    minCol: number;
    maxCol: number;
}

export interface RevealAnimation {
    id: string;
    clickCoord: Coord;
    revealedCoords: Coord[];
    boundingBox: BoundingBox;
}

export interface ApplyMoveResult {
    board: Board | null;
    revealedCoords: Coord[];
}
