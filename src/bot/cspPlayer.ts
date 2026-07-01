import type { Board, Move, Space, Coord } from "../minesweeper/types";
import { getAdjacentTs } from "../utils/gridUtils";
import { coordToString, isSame, stringToCoord } from "../utils/spaceUtils";

/*

{
    c1: {
        1: [[c2, c3], [c4]],
        2: [[c5, c6]]
    },
    c2: {
        1: [[c1, c3]]
    },
    c3: {
        1: [[c1, c2]]
        2: [[c4, c5], [c6, c7, c8]]
    }
}

*/

// The result of a bot picking its next cell: the move to make plus, for every
// space on the board, the probability (0..1) that the space contains a bomb.
// `probabilities[row][col]` lines up with `board.grid[row][col]`.
export interface PickResult {
    move: Move,
    probabilities: number[][],
}

// A bot that can play a game of minesweeper by inspecting a board and returning
// the next move to make.
export interface Player {
    newGame: (board: Board) => Promise<void>,
    pickCell: (board: Board) => Promise<PickResult>,
    // Synchronously compute the bomb probability (0..1) for every space on the
    // board. Exposed for UI/analysis use without picking a move.
    computeProbabilities: (board: Board) => number[][],
}

/**
 * Questions to answer:
 * How many ways can N bombs be arranged in X unknown squares?
 * How do we construct a CSP from some set of unknown squares and neighboring numbers?
 * - How do we divide squares into distinct groups?
 * - How do we model constraints between squares?
 * What is the number of arangements for an unknown edge with M bombs for all satisfiable M?
 * Given all possible arrangements for an edge or plane, what square has the lowest probability of being a bomb?
 */
const cspPlayer = (setHighlights: boolean, delayMs: number): Player => {
    type CountToConstraints = {
        [countKey: number]: string[][]
    }
    type MoveGraph = {
        [coordKey: string]: CountToConstraints
    }

    type Configuration = {
        [coordKey: string]: boolean | undefined
    }

    const isValidConstraints = (countToConstraints: CountToConstraints): boolean => {
        const zeroConstraints = countToConstraints[0]
        if (zeroConstraints != null && zeroConstraints.length > 0) {
            // This and every other 0 constraint is not bomb
            const notBombs = new Set(zeroConstraints.flat())
            const brokenConstraint = Object.entries(countToConstraints)
                .find(([countS, constraints]) => {
                    const count = Number(countS)
                    return count > 0 && constraints.find(constraint => {
                        const unknownCount = constraint.reduce((acc, cur) => acc + (notBombs.has(cur) ? 0 : 1), 0)
                        return unknownCount < count
                    })
                })
            if (brokenConstraint != undefined) {
                // console.log("Constraint was broken for c2c", brokenConstraint, countToConstraints)
                return false
            }
        }
        return true
    }

    const reduceGraph = (moveGraph: MoveGraph, coord: string, isBomb: boolean, grid: Space[][]): {
        "newGraph": MoveGraph,
        "newConfiguration": Configuration
    } | null => {
        let configuration: Configuration = { [coord]: isBomb }

        /*
        Rules for graph:
        If a node has an edge who's count - 1 == some adjacents.length, then the node is a bomb (and other adjacents)
        Then remove the node from all other adjacents that they appear in and lower the count
        If during this process, any node now has an adjacents who's length == count - 1, this node is not a bomb (and other ajacents)
        */

        let newGraph: MoveGraph = { ...moveGraph }
        delete newGraph[coord]

        const thisCountToConstraints = moveGraph[coord]
        if (thisCountToConstraints == null) {
            return {
                "newGraph": newGraph,
                "newConfiguration": configuration
            }
        }

        // Validate this node's own constraints. Each constraint's list excludes
        // this node, and its count includes it, so after fixing this node the
        // remaining listed cells must still be able to supply the needed bombs.
        for (const [countS, constraints] of Object.entries(thisCountToConstraints)) {
            const count = Number(countS)
            for (const constraint of constraints) {
                const needed = isBomb ? count - 1 : count
                if (needed < 0 || needed > constraint.length) {
                    return null
                }
            }
        }

        if (Object.entries(newGraph).length == 0) {
            return {
                "newGraph": newGraph,
                "newConfiguration": configuration
            }
        }

        let newGrid = getNewGrid(grid, coord, isBomb)
        if (isBomb) {
            // Every 1-count constraint coord is not a bomb
            // Every constraint that uses this coord should remove this coord and be reduced by 1
            const allEffectedCoords = new Set(Object.values(thisCountToConstraints).flat().flat())
            const newNotBombs = new Set(thisCountToConstraints[1]?.flat() ?? [])

            for (let effectedCoord of allEffectedCoords) {
                const newCountToConstraints: CountToConstraints = {}
                const effectedCountToConstraints = moveGraph[effectedCoord]!
                for (let [countS, constraints] of Object.entries(effectedCountToConstraints)) {
                    const loweredConstraints: string[][] = []
                    const sameConstraints: string[][] = []
                    for (const constraint of constraints) {
                        if (constraint.indexOf(coord) == -1) {
                            sameConstraints.push(constraint)
                        } else {
                            loweredConstraints.push(constraint.filter(c => c != coord))
                        }
                    }
                    if (loweredConstraints.length > 0) {
                        newCountToConstraints[Number(countS) - 1] = [ ...(newCountToConstraints[Number(countS) - 1] ?? []), ...loweredConstraints]
                    }
                    if (sameConstraints.length > 0) {
                        newCountToConstraints[Number(countS)] = [ ...(newCountToConstraints[Number(countS)] ?? []), ...sameConstraints]
                    }
                }
                if (!isValidConstraints(newCountToConstraints)) {
                    return null
                }
                newGraph[effectedCoord] = newCountToConstraints
            }
            for (let notBombCoord of newNotBombs) {
                const res = reduceGraph(newGraph, notBombCoord, false, newGrid)
                if (res == null) {
                    return null
                }
                newGraph = res.newGraph
                // TODO: Maybe throw error if new configuration conflicts with old configuration?
                configuration = { ...configuration, ...res.newConfiguration }
                newGrid = getNewGridFromConfig(newGrid, configuration)
            }
        } else {
            // Every N-Count constraint where constraint.length == N are all bombs
            // Every constraint that uses this coord should remove this coord
            const allEffectedCoords = new Set(Object.values(thisCountToConstraints).flat().flat())
            const newBombs = new Set(
                    Object.entries(thisCountToConstraints).flatMap(([countS, constraints]) => {
                        return constraints.filter(c => c.length == Number(countS))
                    }).flat()
            )
            for (let effectedCoord of allEffectedCoords) {
                const effectedCountToConstraints = moveGraph[effectedCoord]!
                const newCountToConstraints: CountToConstraints = Object.fromEntries(Object.entries(effectedCountToConstraints)
                    .map(([countS, constraints]) => {
                        const newConstraints = constraints.map(constraint => constraint.filter(c => c != coord))
                        return [countS, newConstraints]
                    })
                )
                if (!isValidConstraints(newCountToConstraints)) {
                    return null
                }
                newGraph[effectedCoord] = newCountToConstraints
            }
            for (let bombCoord of newBombs) {
                const res = reduceGraph(newGraph, bombCoord, true, newGrid)
                if (res == null) {
                    return null
                }
                newGraph = res.newGraph
                // TODO: Maybe throw error if new configuration conflicts with old configuration?
                configuration = { ...configuration, ...res.newConfiguration }
                newGrid = getNewGridFromConfig(newGrid, configuration)
            }
        }

        return {
            "newGraph": newGraph,
            "newConfiguration": configuration
        }
    }

    const getNewGrid = (grid: Space[][], coord: string, isBomb: boolean): Space[][] => {
        return grid.map((r, ri) => r.map((s, ci) => {
            if (coordToString({row: ri, col: ci}) == coord) {
                if (isBomb) {
                    return { ...s, isFlagged: true }
                } else {
                    return { ...s, isOpen: true }
                }
            } else {
                return s
            }
        }))
    }

    const getNewGridFromConfig = (grid: Space[][], configuration: Configuration): Space[][] => {
        return grid.map((r, ri) => r.map((s, ci) => {
            if (configuration[coordToString({row: ri, col: ci})] != undefined) {
                if (configuration[coordToString({row: ri, col: ci})]) {
                    return { ...s, isFlagged: true }
                } else {
                    return { ...s, isOpen: true }
                }
            } else {
                return s
            }
        }))
    }

    const reduceRecur = (moveGraph: MoveGraph, grid: Space[][]): Configuration[] => {
        const coords = Object.keys(moveGraph).sort()
        if (coords.length == 0) {
            return []
        }
        // TODO: Add memoization
        const thisCoord = coords[0]!

        const results = []

        // Assume thisCoord == bomb
        const bombReduceAttempt = reduceGraph(moveGraph, thisCoord, true, grid)
        if (bombReduceAttempt != null) {
            const {newGraph: bombGraph, newConfiguration: bombConfiguration} = bombReduceAttempt
            // Check if config is done, recur on this function if not
            if (Object.keys(bombGraph).length == 0) {
                results.push(bombConfiguration)
            } else {
                const newGrid = getNewGridFromConfig(grid, bombConfiguration)
                reduceRecur(bombGraph, newGrid).map(partialConfig => {
                    return { ...bombConfiguration, ...partialConfig }
                }).forEach(completeConfig => {
                    results.push(completeConfig)
                })
            }
        } else {
            // console.log("Attempt to reduce was invalid", thisCoord, true, moveGraph)
        }

        // Assume thisCoord != bomb
        const notBombReduceAttempt = reduceGraph(moveGraph, thisCoord, false, grid)
        if (notBombReduceAttempt != null) {
            const {newGraph: notBombGraph, newConfiguration: notBombConfiguration} = notBombReduceAttempt
            // Check if config is done, recur on this function if not
            if (Object.keys(notBombGraph).length == 0) {
                results.push(notBombConfiguration)
            } else {
                const newGrid = getNewGridFromConfig(grid, notBombConfiguration)
                reduceRecur(notBombGraph, newGrid).map(partialConfig => {
                    return { ...notBombConfiguration, ...partialConfig }
                }).forEach(completeConfig => {
                    results.push(completeConfig)
                })
            }
        } else {
            // console.log("Attempt to reduce was invalid", thisCoord, false, moveGraph)
        }

        // Combine results when thisCoord == bomb and thisCoord != bomb
        return results
    }

    // ---- Combinatorics helpers (BigInt to stay exact on large boards) ----

    const nCrMemo = new Map<string, bigint>()
    // Number of ways to choose r items from n. Returns 0 for impossible (r < 0,
    // r > n). Memoized because large boards call it repeatedly.
    const nCr = (n: number, r: number): bigint => {
        if (r < 0 || n < 0 || r > n) {
            return 0n
        }
        r = Math.min(r, n - r)
        const key = `${n},${r}`
        const cached = nCrMemo.get(key)
        if (cached != undefined) {
            return cached
        }
        let num = 1n
        let den = 1n
        for (let i = 0; i < r; i++) {
            num *= BigInt(n - i)
            den *= BigInt(i + 1)
        }
        const result = num / den
        nCrMemo.set(key, result)
        return result
    }

    // Convert an exact BigInt ratio to a floating point number in [0, 1].
    const bigRatio = (num: bigint, den: bigint): number => {
        if (den === 0n) {
            return 0
        }
        const scale = 1000000000000n
        return Number((num * scale) / den) / 1e12
    }

    // Discrete distribution over "number of edge bombs" -> "number of
    // configurations that use exactly that many bombs".
    type BombCountDist = Map<number, bigint>

    // Statistics gathered from every valid configuration of one connected
    // component of the edge.
    type ComponentStats = {
        cells: string[],
        // How many configurations use exactly k bombs on this component.
        countDist: BombCountDist,
        // cell -> (k -> number of configs using k bombs where the cell is a bomb)
        cellBombByCount: Map<string, BombCountDist>,
    }

    // Enumerate every valid configuration of a single connected component and
    // aggregate the counts we need to weight it against the rest of the board.
    const analyzeComponent = (subGraph: MoveGraph, grid: Space[][]): ComponentStats => {
        const configurations = reduceRecur(subGraph, grid)
        if (configurations.length == 0) {
            throw Error("Cant find any valid configurations!")
        }
        const cells = Object.keys(subGraph)
        const countDist: BombCountDist = new Map()
        const cellBombByCount: Map<string, BombCountDist> = new Map()
        cells.forEach(cell => cellBombByCount.set(cell, new Map()))

        for (const config of configurations) {
            let bombCount = 0
            for (const cell of cells) {
                if (config[cell]) {
                    bombCount++
                }
            }
            countDist.set(bombCount, (countDist.get(bombCount) ?? 0n) + 1n)
            for (const cell of cells) {
                if (config[cell]) {
                    const byCount = cellBombByCount.get(cell)!
                    byCount.set(bombCount, (byCount.get(bombCount) ?? 0n) + 1n)
                }
            }
        }

        return { cells, countDist, cellBombByCount }
    }

    // Convolve several bomb-count distributions into a single distribution over
    // the combined number of bombs across all of them.
    const convolveDists = (dists: BombCountDist[]): BombCountDist => {
        let acc: BombCountDist = new Map([[0, 1n]])
        for (const dist of dists) {
            const next: BombCountDist = new Map()
            for (const [k1, v1] of acc) {
                for (const [k2, v2] of dist) {
                    const k = k1 + k2
                    next.set(k, (next.get(k) ?? 0n) + v1 * v2)
                }
            }
            acc = next
        }
        return acc
    }

    // Create the graph with all moves on the edge
    const makeGraph = (movesOnEdge: Set<Space>, grid: Space[][]): MoveGraph => {
        const moveGraph: MoveGraph = {}
        for (let space of movesOnEdge) {
            const graphEdges: CountToConstraints = {}
            const numberNeighbors = getAdjacentTs(space, grid, s => s.isOpen && s.bombsNear > 0)
            for (let numberNeighbor of numberNeighbors) {
                const adjacentCloseds = getAdjacentTs(numberNeighbor, grid, s => !isSame(s, space) && !s.isOpen)
                const count = numberNeighbor.bombsNear - adjacentCloseds.reduce((acc, cur) => acc + Number(cur.isFlagged) , 0)
                const adjacentMoves = adjacentCloseds.filter(s => !s.isFlagged).map(s => coordToString(s))
                graphEdges[count] = [ ...(graphEdges[count] ?? []), adjacentMoves ]
            }
            for (let countKey in graphEdges) {
                graphEdges[countKey]!.sort((a, b) => a.length - b.length)
            }

            moveGraph[coordToString(space)] = graphEdges
        }

        return moveGraph
    }

    // Split the move graph into 1 or more unconnected graphs
    const splitGraph = (moveGraph: MoveGraph): MoveGraph[] => {
        const result = []
        const visited = new Set<String>()
        for (let coord of Object.keys(moveGraph)) {
            if (visited.has(coord)) {
                continue;
            }
            const thisVisited = new Set<string>()
            let todos: string[] = [ coord ]
            while (todos.length > 0) {
                const cur = todos.pop()!!
                if (thisVisited.has(cur)) {
                    continue;
                } else {
                    thisVisited.add(cur)
                }
                const allNeighborCoords = Object.values(moveGraph[cur]!)
                    .flat()
                    .flat()
                    .filter(c => !thisVisited.has(c))
                const nextCoords: Set<string> = new Set(allNeighborCoords)
                todos = [ ...todos, ...nextCoords]
            }
            const subMap: MoveGraph = {}
            thisVisited.forEach(visitedCoord => subMap[visitedCoord] = moveGraph[visitedCoord]!)
            thisVisited.forEach(visitedCoord => visited.add(visitedCoord))
            result.push(subMap)
        }
        return result;
    }

    // Compute, for every space on the board, the probability that it holds a
    // bomb. Every unopened, unflagged space is considered:
    //   - Opened spaces are 0 (already revealed, never a bomb).
    //   - Flagged spaces are 1 (assumed to be bombs).
    //   - Spaces on the edge of the open area get the exact probability implied
    //     by all valid bomb arrangements consistent with the surrounding
    //     numbers, weighted by how the remaining bombs can fall off the edge.
    //   - Spaces not on the edge share a single uniform probability derived from
    //     the total number of unflagged bombs and the edge permutations.
    // Definite bombs come out as exactly 1 and definite safe spaces as exactly 0.
    const computeBombProbabilities = (board: Board): number[][] => {
        const grid = board.grid

        // Once the game is over every bomb is known, so there is no uncertainty
        // left to solve. The revealed bombs stay unopened/unflagged in the grid,
        // so we must treat them as definite bombs (1) here rather than letting
        // the CSP consider them as ordinary unknown candidates.
        if (board.gameState === "LOST" || board.gameState === "WON") {
            return grid.map(row => row.map(space => (space.isBomb ? 1 : 0)))
        }

        const probabilities: number[][] = grid.map(row => row.map(() => 0))

        const movesOnEdge: Set<Space> = new Set()
        const movesOffEdge: Set<Space> = new Set()
        // Total number of bombs still hidden among the unopened, unflagged cells.
        let totalBombs = 0

        grid.forEach(row => row.forEach(space => {
            if (space.isFlagged) {
                probabilities[space.row]![space.col] = 1
                return
            }
            if (space.isOpen) {
                probabilities[space.row]![space.col] = 0
                return
            }
            // Unopened and unflagged: a genuine candidate for hiding a bomb.
            if (space.isBomb) {
                totalBombs++
            }
            const openNeighbors = getAdjacentTs(space, grid, s => s.isOpen)
            if (openNeighbors.length > 0) {
                movesOnEdge.add(space)
            } else {
                movesOffEdge.add(space)
            }
        }))

        const offEdgeCount = movesOffEdge.size

        // Break the edge into independent connected components and enumerate each.
        const moveGraph = makeGraph(movesOnEdge, grid)
        const components = splitGraph(moveGraph).map(sub => analyzeComponent(sub, grid))

        // Distribution over the total number of bombs across the whole edge.
        const totalDist = convolveDists(components.map(c => c.countDist))

        // Total weight of every globally consistent arrangement. Each edge
        // arrangement using K bombs can be completed in C(offEdge, totalBombs-K)
        // ways off the edge; impossible K values contribute 0.
        let totalWeight = 0n
        for (const [k, count] of totalDist) {
            totalWeight += count * nCr(offEdgeCount, totalBombs - k)
        }

        if (totalWeight === 0n) {
            // No arrangement matched the known bomb total (should not happen for
            // a real board). Leave edge/off-edge probabilities at 0.
            return probabilities
        }

        // Probability for each edge cell, weighting its component's
        // configurations against every other component and the off-edge cells.
        components.forEach((component, i) => {
            const otherDist = convolveDists(
                components.filter((_, j) => j !== i).map(c => c.countDist)
            )
            for (const cell of component.cells) {
                const bombByCount = component.cellBombByCount.get(cell)!
                let weightedBombArrangements = 0n
                for (const [k, bombConfigs] of bombByCount) {
                    let completions = 0n
                    for (const [otherK, otherCount] of otherDist) {
                        completions += otherCount * nCr(offEdgeCount, totalBombs - k - otherK)
                    }
                    weightedBombArrangements += bombConfigs * completions
                }
                const { row, col } = stringToCoord(cell)
                probabilities[row]![col] = bigRatio(weightedBombArrangements, totalWeight)
            }
        })

        // Every off-edge cell shares the same probability: fixing one as a bomb
        // leaves C(offEdge-1, totalBombs-K-1) ways to place the rest off the edge.
        if (offEdgeCount > 0) {
            let weightedBombArrangements = 0n
            for (const [k, count] of totalDist) {
                weightedBombArrangements += count * nCr(offEdgeCount - 1, totalBombs - k - 1)
            }
            const offEdgeProbability = bigRatio(weightedBombArrangements, totalWeight)
            movesOffEdge.forEach(space => {
                probabilities[space.row]![space.col] = offEdgeProbability
            })
        }

        return probabilities
    }

    // Pick the next move from the full probability grid. Prefer flagging a
    // definite bomb, then popping a definite-safe cell, and otherwise pop the
    // cell least likely to be a bomb.
    const pickMoveFromProbabilities = (board: Board, probabilities: number[][]): Move => {
        let definiteBomb: Coord | null = null
        let definiteSafe: Coord | null = null
        let leastLikely: Coord | null = null
        let leastLikelyProb = Infinity

        board.grid.forEach(row => row.forEach(space => {
            if (space.isOpen || space.isFlagged) {
                return
            }
            const prob = probabilities[space.row]![space.col]!
            if (prob >= 1 && definiteBomb == null) {
                definiteBomb = { row: space.row, col: space.col }
            }
            if (prob <= 0 && definiteSafe == null) {
                definiteSafe = { row: space.row, col: space.col }
            }
            if (prob < leastLikelyProb) {
                leastLikelyProb = prob
                leastLikely = { row: space.row, col: space.col }
            }
        }))

        if (definiteBomb != null) {
            return { coords: [definiteBomb], action: "FLAG" }
        }
        if (definiteSafe != null) {
            return { coords: [definiteSafe], action: "POP" }
        }
        if (leastLikely != null) {
            return { coords: [leastLikely], action: "POP" }
        }
        throw Error("No moves available!")
    }


    return {
        newGame: (_board: Board): Promise<void> => {
            return Promise.resolve()
        },
        computeProbabilities: (board: Board): number[][] => {
            return computeBombProbabilities(board)
        },
        pickCell: (board: Board): Promise<PickResult> => {
            const probabilities = computeBombProbabilities(board)
            const nextMove: Move = pickMoveFromProbabilities(board, probabilities)

            if (setHighlights) {
                const movesOnEdge: Set<Space> = new Set()
                const numbersOnEdge: Set<Space> = new Set()
                const movesOffEdge: Set<Space> = new Set()
                board.grid.forEach(row => row.forEach(space => {
                    if (space.isOpen || space.isFlagged) {
                        return
                    }
                    const neighbors = getAdjacentTs(space, board.grid, s => s.isOpen)
                    if (neighbors.length > 0) {
                        movesOnEdge.add(space)
                        neighbors.forEach(n => numbersOnEdge.add(n))
                    } else {
                        movesOffEdge.add(space)
                    }
                }))

                board.grid.forEach(row => row.forEach(space => space.highlightColor = "#F22"))
                movesOffEdge.forEach(space => board.grid[space.row]![space.col]!.highlightColor = "#22F")
                movesOnEdge.forEach(space => board.grid[space.row]![space.col]!.highlightColor = "#0F0")
                numbersOnEdge.forEach(space => board.grid[space.row]![space.col]!.highlightColor = "#FF0")
                const nextCoord = nextMove.coords[0]!
                board.grid[nextCoord.row]![nextCoord.col]!.highlightColor = "#000"
            }

            const result: PickResult = { move: nextMove, probabilities }
            if (delayMs > 0) {
                return new Promise(res => {
                    setTimeout(() => res(result), delayMs)
                })
            } else {
                return Promise.resolve(result)
            }
        }
    }
}

export default cspPlayer
