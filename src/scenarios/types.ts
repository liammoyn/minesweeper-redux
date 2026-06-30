import type { GameState } from "../minesweeper/types";

/**
 * A serializable, hand-authorable representation of a Minesweeper board at a
 * single moment in time. This is intentionally decoupled from the runtime
 * `Board` type so that scenarios can be written declaratively in a data file
 * and converted into a live `Board` on demand (see `snapshotUtils.ts`).
 *
 * Cell statuses are encoded one row per string. Each character describes a
 * single cell:
 *
 *   'o' - closed, not a bomb
 *   'O' - open, not a bomb (its number is computed automatically)
 *   'b' - closed bomb (hidden, e.g. a mine you haven't hit yet)
 *   'B' - open bomb (a detonated/revealed mine)
 *   'f' - flagged cell that is NOT a bomb (an incorrect flag)
 *   'F' - flagged cell that IS a bomb (a correct flag)
 *
 * "Bombs unflagged" (the counter shown in the status bar) is intentionally NOT
 * stored here: it is derived as `bombs - <count of flagged cells>` so it can
 * never drift out of sync with the authored cell statuses.
 */
export interface GameStateSnapshot {
    /** Number of columns. Must match the length of every row in `cells`. */
    width: number;
    /** Number of rows. Must match `cells.length`. */
    height: number;
    /** Total number of bombs. Must match the count of bomb cells in `cells`. */
    bombs: number;
    /** How long the game has been running, in seconds (drives the timer). */
    timeElapsedSeconds: number;
    /** Cell statuses, one string per row. See the char legend above. */
    cells: string[];
    /**
     * Optional explicit game state. When omitted it is derived from `cells`
     * (all-closed => NEW, any open bomb => LOST, all non-bombs open => WON,
     * otherwise IN_PROGRESS). Provide this only when you need a state the
     * cells alone can't express (e.g. an IN_PROGRESS board that happens to
     * have flags but no opened cells yet).
     */
    gameState?: GameState;
}

/**
 * A named scenario for the presentation: a human-readable label that appears
 * in the dropdown, an optional longer description, and the board snapshot to
 * load when the label is selected.
 */
export interface Scenario {
    label: string;
    description?: string;
    snapshot: GameStateSnapshot;
}
