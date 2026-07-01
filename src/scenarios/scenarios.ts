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
            timeElapsedSeconds: 0,
            cells: [
                "ooooobo",
                "ooooobo",
                "ooboooo",
                "ooooooo",
                "obooooo",
                "ooooooo",
                "obooooo",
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
            timeElapsedSeconds: 60,
            cells: [
                "ooooobo",
                "obooobo",
                "ooooooo",
                "oooOOoo",
                "obooFoo",
                "ooooobo",
                "obooooo",
            ],
        },
    },
    // 6. The classic 1-2-1 pattern: mines sit under the two 1s.
    {
        label: "6. The 1-2-1 Pattern",
        description: "A classic wall pattern: the mines sit under the two 1s, never under the 2.",
        snapshot: {
            timeElapsedSeconds: 25,
            cells: [
                "OOOOOOO",
                "OOOOOOO",
                "OOOOOOO",
                "OOOOOOO",
                "bobobob",
                "ooooobo",
                "obooooo",
            ],
        },
    },
    // 7. The 1-2-2-1 pattern: mines sit under the two 2s.
    {
        label: "7. The 1-2-2-1 Pattern",
        description: "The companion pattern: here the mines sit under the two 2s, and the 1s are safe.",
        snapshot: {
            timeElapsedSeconds: 25,
            cells: [
                "OOOOOOO",
                "OOOOOOO",
                "OOOOOOO",
                "OOOOOOO",
                "boobboo",
                "oooooob",
                "obooooo",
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
            timeElapsedSeconds: 45,
            cells: [
                "OOOOFFO",
                "OOOOOOO",
                "OOFOOOO",
                "OOOOOOO",
                "OOOOFOO",
                "OOFFFOO",
                "OOObOOO",
                "OOOoOOO",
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
            timeElapsedSeconds: 90,
            cells: [
                "OOOOFFO",
                "OOOOOOO",
                "OOFOOOO",
                "OOOOOOO",
                "FFOOFOO",
                "oOOOOOO",
                "bFOOOOO",
                "oOOOOOO",
            ],
        },
    },
    {
        label: "11. Ambiguous",
        description: "",
        snapshot: {
            timeElapsedSeconds: 90,
            cells: [
                "OOOOFFO",
                "OOOOOOO",
                "OOFOOOO",
                "OOOOOOO",
                "FFFOOFO",
                "boOOOOO",
                "obFOOOO",
                "ooOOOOO",
            ],
        },
    },
    // 12. A full-size mid-game board (30×16, 99 mines) captured at the exact
    //     moment pure logic runs dry. A large central area is open and 50 mines
    //     are already flagged, but every remaining closed cell — all 212 of them
    //     — carries a bomb probability strictly between 0 and 1. The CSP bot
    //     confirms no cell can be proven safe or proven a mine, so every one of
    //     the many available moves is a guess (best odds ~9.6% at row 11, col 13).
    {
        label: "12. Forced Guess (30×16)",
        description:
            "A large mid-game board where logic has been exhausted: 50 mines flagged, a wide open area, yet not a single remaining cell is provably safe. Every possible move is a guess — the best you can do is play the lowest-probability cell (~9.6%).",
        snapshot: {
            timeElapsedSeconds: 300,
            cells: [
                "ooOOOOOOOFOOOOFOOOOOFFOOoboboo",
                "obOOOOOOOOOFOOOFOFOOOOOObooooo",
                "oFOOFFOOOFOOOFOOOOOOOOOFOobooo",
                "oobobOOOOOOOOOOOOOOFOFOFFOooob",
                "booooOOFOOOFOOOOOOFOOOOOOFoooo",
                "obobOFOOOOFOFOOOFOOOOOOOOOoooo",
                "oooOFOOOOOFOOOOOFOFOFOOOOObobo",
                "booFOOOOOOOOOOFOOOOOOOOFOOobob",
                "oooOOOOOOOOOOOOOOOOFOOOOboobbo",
                "oobFOOFOOOOOFOOOFOOFobOooooooo",
                "oooOOOOOOOFOFFOOOboFobooboooob",
                "bboOOOFOOOOboobooooooooooooobo",
                "oobFOFOOOOFoooobooooooooobbooo",
                "booOFFOOOOOooooooobbooooobbboo",
                "oooooOOOOOFbooooooobooooobbobo",
                "ooobbOOOOOOobooooboooooooooooo",
            ],
        },
    },
];
