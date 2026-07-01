import type { Scenario } from "./types";

/**
 * Curated Minesweeper board states for a presentation. Each entry has a label
 * (shown in the dropdown) and a `snapshot` describing the exact board to load.
 * The scenarios are ordered as a guided tour and can be stepped through with
 * the left/right arrow keys (see `App.tsx`).
 *
 * Cell legend (see `types.ts` for the full description):
 *   o/O = closed / open (non-bomb)   b/B = closed / open (detonated) bomb
 *   f/F = flagged non-bomb / flagged bomb
 *
 * Every displayed number is computed automatically from the bomb placement, so
 * the boards below only have to declare *where* the bombs are and *which* cells
 * are open/flagged. The large mid-game board (#8) was generated and proven to
 * be fully solvable with pure logic (single-point + subset deductions) before
 * being captured mid-solve, so it genuinely requires no guessing.
 */
export const scenarios: Scenario[] = [
    // 1. A pristine, untouched board.
    {
        label: "1. Fresh Board",
        description: "An untouched beginner board: 81 cells, 10 hidden mines, nothing opened yet.",
        snapshot: {
            width: 9,
            height: 9,
            bombs: 10,
            timeElapsedSeconds: 0,
            cells: [
                "booooooob",
                "ooooooooo",
                "ooboooboo",
                "ooooooooo",
                "oooboooob",
                "ooooooooo",
                "boooboooo",
                "ooooooooo",
                "obooooobo",
            ],
        },
    },
    // 2. Corner mine + the "1" that points at it, with a second mine two below
    //    the 1, and an opened patch in the middle.
    {
        label: "2. Corner Mine & a Telltale 1",
        description:
            "An opened patch in the middle. A mine hides in the top-left corner — the 1 diagonally off it gives it away — and a second mine sits two cells below that 1.",
        snapshot: {
            width: 7,
            height: 7,
            bombs: 5,
            timeElapsedSeconds: 8,
            cells: [
                "ooooobo",
                "ooooobo",
                "oobOOOO",
                "ooOOOOO",
                "obOOOOO",
                "ooOOOOO",
                "obOOOOO",
            ],
        },
    },
    // 3. Same board as #2, but the corner mine is now flagged.
    {
        label: "3. Corner Mine Flagged",
        description: "The same board as before, now with the mine the diagonal 1 gives away correctly flagged.",
        snapshot: {
            width: 7,
            height: 7,
            bombs: 5,
            timeElapsedSeconds: 15,
            cells: [
                "ooooobo",
                "ooooobo",
                "ooFOOOO",
                "ooOOOOO",
                "obOOOOO",
                "ooOOOOO",
                "obOOOOO",
            ],
        },
    },
    // 4. Same board as #3, but the lower mine was clicked and the game is lost.
    {
        label: "4. Boom — Game Over",
        description:
            "Same board again, but a neighboring mine was clicked. The game is lost and every mine is exposed.",
        snapshot: {
            width: 7,
            height: 7,
            bombs: 5,
            timeElapsedSeconds: 20,
            cells: [
                "ooooobo",
                "ooooobo",
                "ooFOOOO",
                "ooOOOOO",
                "oBOOOOO",
                "ooOOOOO",
                "obOOOOO",
            ],
        },
    },
    // 5. A satisfied 1 sitting next to a flagged mine — chording it clears
    //    every other cell it touches at once.
    {
        label: "5. Chording a Satisfied 1",
        description:
            "The 1 in the corner already has its one mine flagged, so chording it safely clears all seven cells around it in a single move.",
        snapshot: {
            width: 6,
            height: 6,
            bombs: 1,
            timeElapsedSeconds: 60,
            cells: [
                "FooOOO",
                "oOoOOO",
                "oooOOO",
                "OOOOOO",
                "OOOOOO",
                "OOOOOO",
            ],
        },
    },
    // 6. The classic 1-2-1 pattern: mines sit under the two 1s.
    {
        label: "6. The 1-2-1 Pattern",
        description: "A classic wall pattern: the mines sit under the two 1s, never under the 2.",
        snapshot: {
            width: 3,
            height: 3,
            bombs: 2,
            timeElapsedSeconds: 25,
            cells: [
                "OOO",
                "OOO",
                "bob",
            ],
        },
    },
    // 7. The 1-2-2-1 pattern: mines sit under the two 2s.
    {
        label: "7. The 1-2-2-1 Pattern",
        description: "The companion pattern: here the mines sit under the two 2s, and the 1s are safe.",
        snapshot: {
            width: 4,
            height: 3,
            bombs: 2,
            timeElapsedSeconds: 30,
            cells: [
                "OOOO",
                "OOOO",
                "obbo",
            ],
        },
    },
    // 8. A large 20x20 mid-game board, generated and verified to be fully
    //    solvable with logic alone (no guessing required).
    {
        label: "8. No-Guess Mid-Game (20×20)",
        description:
            "A large board partway through play. Every remaining cell can be resolved with pure logic — there is no point where a guess is required.",
        snapshot: {
            width: 20,
            height: 20,
            bombs: 60,
            timeElapsedSeconds: 240,
            cells: [
                "ooboooooooOFOFOOOOOO",
                "bbooooooobOOOOOFOFOO",
                "ooooooooobOOOOOOOOOO",
                "ooooooooboOOOFFOOFOO",
                "ooboboooooOOOOFOOOOO",
                "oobobooobbOOFOOFOOOO",
                "ooooobboooOOOFOOOOOO",
                "obooboooooFOOOOOOOOO",
                "ooooooooooOOFOOOFOOO",
                "ooooooooooobOOOOOOOO",
                "ooobooooooboOOOOOOOO",
                "ooooooooooOOFOOOOFFO",
                "booOOOOoooOOOFOOOOOF",
                "boOOOOObobOOOOOOOFOO",
                "ooobOOOoOOFOOOOOOFOO",
                "boooOOOoOOFOOFOOOOOO",
                "booOOOOOFFOOOOOOOFOO",
                "oobOOOOOOOOOOOOOOFOO",
                "ooooobbOOOFOOOOOOFOO",
                "oooooooOOOOOOOOOOFOO",
            ],
        },
    },
    // 9. A true 50/50: two closed cells, one mine, no logic can decide which.
    {
        label: "9. Unavoidable 50/50",
        description:
            "Two closed cells share the same pair of 1s and hide exactly one mine between them. No logic can tell which — winning requires a coin-flip guess.",
        snapshot: {
            width: 2,
            height: 3,
            bombs: 1,
            timeElapsedSeconds: 45,
            cells: [
                "OO",
                "OO",
                "bo",
            ],
        },
    },
    // 10. Three closed cells that admit either a 1-mine or a 2-mine solution;
    //     the mine counter (one unflagged mine left) picks the answer.
    {
        label: "10. Solved by Counting",
        description:
            "The two 2s allow either one mine (the middle) or two mines (the ends). With only one unflagged mine left on the counter, the single-mine answer is forced — clear the two outer cells.",
        snapshot: {
            width: 3,
            height: 3,
            bombs: 2,
            timeElapsedSeconds: 90,
            cells: [
                "oOO",
                "bFO",
                "oOO",
            ],
        },
    },
];
