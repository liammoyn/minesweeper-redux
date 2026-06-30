import type { Scenario } from "./types";

/**
 * Curated Minesweeper board states for a presentation. Each entry has a label
 * (shown in the dropdown) and a `snapshot` describing the exact board to load.
 *
 * Cell legend (see `types.ts` for the full description):
 *   o/O = closed / open (non-bomb)   b/B = closed / open (detonated) bomb
 *   f/F = flagged non-bomb / flagged bomb
 *
 * The "realistic" boards (flood, mid-game, win, loss) were captured from actual
 * simulated play so their numbers are guaranteed consistent. The teaching
 * boards (patterns, chord, 8, 50/50) are hand-authored focused diagrams; their
 * displayed numbers are computed automatically from the bomb placement.
 */
export const scenarios: Scenario[] = [
    {
        label: "Fresh Beginner Board (9×9)",
        description: "An untouched beginner board: 81 cells, 10 hidden mines.",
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
    {
        label: "First Click — Opening Flood",
        description: "The cascade that opens up after a safe first click in the corner.",
        snapshot: {
            width: 9,
            height: 9,
            bombs: 10,
            timeElapsedSeconds: 3,
            cells: [
                "OOboooooo",
                "OOObooooo",
                "OOOoooooo",
                "OOOoooooo",
                "OOboooobo",
                "obooobooo",
                "ooooooooo",
                "booooooob",
                "ooobooboo",
            ],
        },
    },
    {
        label: "Mid-Game with Flags",
        description: "A game in progress: an opened region and three mines flagged.",
        snapshot: {
            width: 9,
            height: 9,
            bombs: 10,
            timeElapsedSeconds: 47,
            cells: [
                "OOOOFoFoo",
                "OOOOooooo",
                "OOOFoooob",
                "obooooooo",
                "ooooooooo",
                "ooooooooo",
                "obooooboo",
                "ooooooooo",
                "oooboobob",
            ],
        },
    },
    {
        label: "The 1-2-1 Pattern",
        description: "A classic wall pattern: the mines sit under the two 1s, never the 2.",
        snapshot: {
            width: 7,
            height: 3,
            bombs: 2,
            timeElapsedSeconds: 22,
            cells: [
                "OOOOOOO",
                "OOOOOOO",
                "ooboboo",
            ],
        },
    },
    {
        label: "The 1-2-2-1 Pattern",
        description: "The companion pattern: here the mines sit under the two 2s.",
        snapshot: {
            width: 8,
            height: 3,
            bombs: 2,
            timeElapsedSeconds: 31,
            cells: [
                "OOOOOOOO",
                "OOOOOOOO",
                "oobboooo",
            ],
        },
    },
    {
        label: "Chord Ready (flagged & satisfied)",
        description: "A 1 whose single neighboring mine is flagged — middle-click to chord.",
        snapshot: {
            width: 3,
            height: 3,
            bombs: 1,
            timeElapsedSeconds: 12,
            cells: [
                "Foo",
                "oOo",
                "ooo",
            ],
        },
    },
    {
        label: "The Dreaded 8",
        description: "A single cell completely surrounded by mines — the rarest number.",
        snapshot: {
            width: 5,
            height: 5,
            bombs: 8,
            timeElapsedSeconds: 55,
            cells: [
                "ooooo",
                "obbbo",
                "obObo",
                "obbbo",
                "ooooo",
            ],
        },
    },
    {
        label: "Unavoidable 50/50 Guess",
        description: "Two closed cells, one mine, four 1s — no logic can decide. Pure luck.",
        snapshot: {
            width: 2,
            height: 3,
            bombs: 1,
            timeElapsedSeconds: 88,
            cells: [
                "oO",
                "bO",
                "OO",
            ],
        },
    },
    {
        label: "Solved — You Win!",
        description: "Every safe cell uncovered; the remaining mines are revealed as flags.",
        snapshot: {
            width: 9,
            height: 9,
            bombs: 10,
            timeElapsedSeconds: 120,
            cells: [
                "OOOOOOOOb",
                "ObOOOOOOO",
                "OOOOOObOO",
                "bOOOOOOOO",
                "OOOOOOObO",
                "OObOOOOOO",
                "ObbOOOOOO",
                "OOObOOOOb",
                "OOOOOOOOO",
            ],
        },
    },
    {
        label: "Boom — Mine Detonated",
        description: "A click on a mine ends the game; every mine is exposed.",
        snapshot: {
            width: 9,
            height: 9,
            bombs: 10,
            timeElapsedSeconds: 64,
            cells: [
                "OOOBobooo",
                "OOOOooooo",
                "OOOOooboo",
                "OOOOboooo",
                "OOOOooooo",
                "OOOOooooo",
                "bOOOboooo",
                "oOOOboobo",
                "boboooooo",
            ],
        },
    },
];
