import { test, expect } from "bun:test";
import cspPlayer from "./cspPlayer";
import { getBoardFromString, getStringFromBoard } from "../minesweeper/boardStringInterpretor";
import { getAdjacentTs } from "../utils/gridUtils";
import type { Board } from "../minesweeper/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Run the CSP bot on a board and return its per-cell bomb probabilities.
const cspProbabilities = async (board: Board): Promise<number[][]> => {
    const player = cspPlayer(false, 0);
    const { probabilities } = await player.pickCell(board);
    return probabilities;
};

// A fully independent, brute-force reference implementation. It enumerates
// every way to place exactly `T` bombs on the unopened, unflagged cells such
// that every open number is satisfied, then reports how often each cell is a
// bomb. Only feasible for small boards, which is exactly what the tests use.
const bruteForceProbabilities = (board: Board): number[][] => {
    const grid = board.grid;
    const probs = grid.map(row => row.map(() => 0));

    const candidates: { row: number; col: number }[] = [];
    grid.forEach(row => row.forEach(space => {
        if (space.isFlagged) {
            probs[space.row]![space.col] = 1;
        } else if (space.isOpen) {
            probs[space.row]![space.col] = 0;
        } else {
            candidates.push({ row: space.row, col: space.col });
        }
    }));

    const n = candidates.length;
    const totalBombs = candidates.filter(c => grid[c.row]![c.col]!.isBomb).length;

    const candIndex = new Map<string, number>();
    candidates.forEach((c, i) => candIndex.set(`${c.row},${c.col}`, i));

    // Every open cell imposes a constraint: the number of bombs among its
    // unopened-unflagged neighbours must equal its displayed number minus the
    // bombs already flagged around it.
    type Constraint = { candIdxs: number[]; need: number };
    const constraints: Constraint[] = [];
    grid.forEach(row => row.forEach(space => {
        if (!space.isOpen) {
            return;
        }
        const neighbors = getAdjacentTs(space, grid);
        let flaggedNeighbors = 0;
        const candIdxs: number[] = [];
        neighbors.forEach(n => {
            if (n.isFlagged) {
                flaggedNeighbors++;
            } else if (!n.isOpen) {
                candIdxs.push(candIndex.get(`${n.row},${n.col}`)!);
            }
        });
        constraints.push({ candIdxs, need: space.bombsNear - flaggedNeighbors });
    }));

    const bombFreq = new Array(n).fill(0);
    let validCount = 0;
    const combo: number[] = [];

    const recur = (start: number, remaining: number): void => {
        if (remaining === 0) {
            const bombSet = new Set(combo);
            for (const constraint of constraints) {
                let count = 0;
                for (const ci of constraint.candIdxs) {
                    if (bombSet.has(ci)) {
                        count++;
                    }
                }
                if (count !== constraint.need) {
                    return;
                }
            }
            validCount++;
            combo.forEach(ci => bombFreq[ci]++);
            return;
        }
        for (let i = start; i <= n - remaining; i++) {
            combo.push(i);
            recur(i + 1, remaining - 1);
            combo.pop();
        }
    };
    recur(0, totalBombs);

    candidates.forEach((c, i) => {
        probs[c.row]![c.col] = validCount === 0 ? 0 : bombFreq[i] / validCount;
    });
    return probs;
};

const expectProbsClose = (actual: number[][], expected: number[][]): void => {
    expect(actual.length).toBe(expected.length);
    for (let r = 0; r < expected.length; r++) {
        expect(actual[r]!.length).toBe(expected[r]!.length);
        for (let c = 0; c < expected[r]!.length; c++) {
            expect(actual[r]![c]!).toBeCloseTo(expected[r]![c]!, 9);
        }
    }
};

// ---------------------------------------------------------------------------
// Explicit, hand-checked cases
// ---------------------------------------------------------------------------

test("a lone unopened cell forced by the numbers is a certain bomb (prob 1)", async () => {
    // 3x3. Only the middle-right cell is unopened, and it is a bomb. Every
    // surrounding "1" forces it, so its probability must be exactly 1.
    const board = getBoardFromString("OOO" + "OOb" + "OOO");
    const probs = await cspProbabilities(board);

    expect(probs[1]![2]!).toBe(1);
    // Every other cell is open -> probability 0.
    board.grid.forEach(row => row.forEach(space => {
        if (!(space.row === 1 && space.col === 2)) {
            expect(probs[space.row]![space.col]!).toBe(0);
        }
    }));
});

test("two candidates sharing a single '1' are a clean 50/50", async () => {
    // A realistic 4x4 position where the two top-left cells form a genuine
    // 50/50: exactly one of them is a bomb and no number can tell them apart.
    const board = getBoardFromString("obooOOooOObbOOoo");
    const probs = await cspProbabilities(board);

    expect(probs[0]![0]!).toBeCloseTo(0.5, 9);
    expect(probs[0]![1]!).toBeCloseTo(0.5, 9);
    expectProbsClose(probs, bruteForceProbabilities(board));
});

test("forced bombs, forced-safe cells, and a uniform off-edge probability", async () => {
    // A realistic 5x5 position (reveal the whole top from one click):
    //   rows 0-1: revealed. Row 1 shows "1 1 2 1 1".
    //   row 2:    o b o b o   (edge cells; the numbers above force this exactly)
    //   rows 3-4: entirely unopened and touching no open cell (off-edge), and
    //             they hide exactly one more bomb, at (4,4).
    // The row-1 numbers pin row 2 to (safe, bomb, safe, bomb, safe), leaving a
    // single bomb spread uniformly over the 10 off-edge cells -> 0.1 each.
    const bombs = new Set([cellKey(2, 1), cellKey(2, 3), cellKey(4, 4)]);
    const board = getBoardFromString(buildBoardString(5, bombs, [[0, 0]], new Set()));

    const probs = await cspProbabilities(board);
    const expected = bruteForceProbabilities(board);
    expectProbsClose(probs, expected);

    // Forced bombs on the edge.
    expect(probs[2]![1]!).toBe(1);
    expect(probs[2]![3]!).toBe(1);
    // Forced-safe cells on the edge.
    expect(probs[2]![0]!).toBe(0);
    expect(probs[2]![2]!).toBe(0);
    expect(probs[2]![4]!).toBe(0);
    // Off-edge cells all share the same uniform probability: 1 bomb / 10 cells.
    for (let r = 3; r <= 4; r++) {
        for (let c = 0; c <= 4; c++) {
            expect(probs[r]![c]!).toBeCloseTo(0.1, 9);
        }
    }
});

test("flagged bombs are treated as certain bombs and lower the remaining count", async () => {
    // 4x4. A flag on the top-right bomb removes it from the count; the "1"s
    // around it then prove the two cells beside it safe and force the last
    // remaining bomb, all deterministically.
    //   r0: O O O F   (flagged bomb)
    //   r1: O O O o   (safe, forced 0)
    //   r2: O O O o   (safe, forced 0)
    //   r3: O O O b   (certain bomb, forced 1)
    const board = getBoardFromString("OOOF" + "OOOo" + "OOOo" + "OOOb");
    const probs = await cspProbabilities(board);

    expect(probs[0]![3]!).toBe(1); // the flag
    expect(probs[1]![3]!).toBe(0);
    expect(probs[2]![3]!).toBe(0);
    expect(probs[3]![3]!).toBe(1); // forced bomb
    expectProbsClose(probs, bruteForceProbabilities(board));
});

// ---------------------------------------------------------------------------
// Randomised comparison against the brute-force oracle
// ---------------------------------------------------------------------------

const cellKey = (r: number, c: number) => `${r},${c}`;

// Build a realistic mid-game board string: place the given bombs, flood-reveal
// from each click (so no revealed "0" ever borders an unopened cell), and flag
// the given bombs. This is exactly how a real game reaches a mid-game state.
const buildBoardString = (
    size: number,
    bombs: Set<string>,
    clicks: [number, number][],
    flagged: Set<string>,
): string => {
    const neighborsOf = (r: number, c: number): [number, number][] => {
        const out: [number, number][] = [];
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const nr = r + dr;
                const nc = c + dc;
                if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
                    out.push([nr, nc]);
                }
            }
        }
        return out;
    };
    const bombsNear = (r: number, c: number): number =>
        neighborsOf(r, c).filter(([nr, nc]) => bombs.has(cellKey(nr, nc))).length;

    const open = new Set<string>();
    const floodReveal = (r: number, c: number): void => {
        const stack: [number, number][] = [[r, c]];
        while (stack.length > 0) {
            const [cr, cc] = stack.pop()!;
            if (open.has(cellKey(cr, cc)) || bombs.has(cellKey(cr, cc))) continue;
            open.add(cellKey(cr, cc));
            if (bombsNear(cr, cc) === 0) {
                neighborsOf(cr, cc).forEach(([nr, nc]) => stack.push([nr, nc]));
            }
        }
    };
    clicks.forEach(([r, c]) => floodReveal(r, c));

    let str = "";
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            const k = cellKey(r, c);
            if (flagged.has(k)) {
                str += "F"; // flagged bomb
            } else if (bombs.has(k)) {
                str += "b"; // unopened bomb
            } else if (open.has(k)) {
                str += "O"; // opened safe cell
            } else {
                str += "o"; // unopened safe cell
            }
        }
    }
    return str;
};

// A random realistic mid-game board, or null if the position is not usable for a
// probability comparison (nothing revealed, nothing left to guess, or too large
// for the brute-force oracle).
const randomBoard = (size: number, numBombs: number): Board | null => {
    const bombs = new Set<string>();
    while (bombs.size < numBombs) {
        const r = Math.floor(Math.random() * size);
        const c = Math.floor(Math.random() * size);
        bombs.add(cellKey(r, c));
    }

    const safeCells: [number, number][] = [];
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (!bombs.has(cellKey(r, c))) safeCells.push([r, c]);
        }
    }

    const clicks: [number, number][] = [];
    const numClicks = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < numClicks; i++) {
        clicks.push(safeCells[Math.floor(Math.random() * safeCells.length)]!);
    }

    const flagged = new Set<string>();
    bombs.forEach(b => {
        if (Math.random() < 0.3) flagged.add(b);
    });

    const board = getBoardFromString(buildBoardString(size, bombs, clicks, flagged));

    const openCount = board.grid.flat().filter(s => s.isOpen).length;
    const candidateCount = board.grid.flat().filter(s => !s.isOpen && !s.isFlagged).length;
    if (openCount === 0 || candidateCount === 0 || candidateCount > 18) {
        return null;
    }
    return board;
};

test("matches the brute-force oracle across many random boards", async () => {
    let checked = 0;
    let attempts = 0;
    while (checked < 250 && attempts < 5000) {
        attempts++;
        const size = 4 + Math.floor(Math.random() * 3); // 4, 5, or 6
        const numBombs = 1 + Math.floor(Math.random() * 5);
        const board = randomBoard(size, numBombs);
        if (board == null) {
            continue;
        }
        checked++;

        const actual = await cspProbabilities(board);
        const expected = bruteForceProbabilities(board);

        try {
            expectProbsClose(actual, expected);
        } catch (e) {
            // Surface a reproducible board string on failure.
            throw new Error(
                `Probability mismatch on board:\n${getStringFromBoard(board.grid)}\n` +
                `actual=${JSON.stringify(actual)}\nexpected=${JSON.stringify(expected)}\n${e}`
            );
        }
    }
    expect(checked).toBeGreaterThan(0);
});
