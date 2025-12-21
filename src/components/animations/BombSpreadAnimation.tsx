import { useState, useCallback, useEffect, useMemo } from "react";
import type { Coord, Board } from "@/minesweeper/types";
import { FloodFill } from "./FloodFill";

interface BombSpreadAnimationProps {
    board: Board;
    clickedCoord: Coord;
    cellSize: number;
    onComplete: () => void;
    onBombRevealed: (coord: Coord) => void;
}

interface BombAnimation {
    bombCoord: Coord;
    adjacentClosedCells: Coord[];
    startDelay: number;
}

// Timing constants
const BASE_DELAY = 200; // Base delay before any animation starts
const MAX_RANDOM_OFFSET = 3500; // Maximum additional random delay per bomb

// Get adjacent cells (8-directional) that are closed
const getAdjacentClosedCells = (board: Board, coord: Coord): Coord[] => {
    const cells: Coord[] = [];
    const directions = [
        [-2, 0],
        [-1, -1], [-1, 0], [-1, 1],
        [0, -2], [0, -1],          [0, 1], [0, 2],
        [1, -1],  [1, 0], [1, 1],
        [2, 0]
    ];

    for (const [dr, dc] of directions) {
        const row = coord.row + dr!;
        const col = coord.col + dc!;

        // Check bounds
        if (row >= 0 && row < board.grid.length && col >= 0 && col < board.grid[0]!.length) {
            const cell = board.grid[row]![col]!;
            if (!cell.isOpen) {
                cells.push({ row, col });
            }
        }
    }

    return cells;
};

export const BombSpreadAnimation = ({
    board,
    clickedCoord,
    cellSize,
    onComplete,
    onBombRevealed,
}: BombSpreadAnimationProps) => {
    // Find all qualifying bombs and their adjacent closed cells
    const bombAnimations = useMemo((): BombAnimation[] => {
        const animations: BombAnimation[] = [];

        board.grid.forEach((row, ri) => {
            row.forEach((cell, ci) => {
                // Skip if not a bomb, is flagged, or is the clicked bomb
                if (!cell.isBomb || cell.isFlagged) return;
                if (ri === clickedCoord.row && ci === clickedCoord.col) return;

                const adjacentClosedCells = getAdjacentClosedCells(board, { row: ri, col: ci });

                // Only create animation if there are adjacent closed cells
                if (adjacentClosedCells.length > 0) {
                    animations.push({
                        bombCoord: { row: ri, col: ci },
                        adjacentClosedCells,
                        startDelay: BASE_DELAY + Math.random() * MAX_RANDOM_OFFSET,
                    });
                }
            });
        });

        return animations;
    }, [board, clickedCoord]);

    // Track which animations have started (by index)
    const [startedAnimations, setStartedAnimations] = useState<Set<number>>(new Set());

    // Track completed animations
    const [completedCount, setCompletedCount] = useState(0);

    // Schedule each animation to start after its delay
    useEffect(() => {
        const timeouts: NodeJS.Timeout[] = [];

        bombAnimations.forEach((anim, index) => {
            const timeout = setTimeout(() => {
                setStartedAnimations((prev) => new Set(prev).add(index));
                onBombRevealed(anim.bombCoord);
            }, anim.startDelay);
            timeouts.push(timeout);
        });

        return () => {
            timeouts.forEach((t) => clearTimeout(t));
        };
    }, [bombAnimations, onBombRevealed]);

    const handleAnimationComplete = useCallback(() => {
        setCompletedCount((prev) => prev + 1);
    }, []);

    // Call onComplete when all animations are done
    useEffect(() => {
        if (bombAnimations.length === 0) {
            // No animations to play, complete immediately
            onComplete();
        } else if (completedCount >= bombAnimations.length) {
            onComplete();
        }
    }, [completedCount, bombAnimations.length, onComplete]);

    if (bombAnimations.length === 0) {
        return null;
    }

    return (
        <>
            {bombAnimations.map((anim, index) =>
                startedAnimations.has(index) ? (
                    <FloodFill
                        key={`bomb-spread-${anim.bombCoord.row}-${anim.bombCoord.col}`}
                        startCoord={anim.bombCoord}
                        cells={[anim.bombCoord, ...anim.adjacentClosedCells]}
                        cellSize={cellSize}
                        onComplete={handleAnimationComplete}
                        keyPrefix={`bomb-spread-${index}`}
                        waveSpeed={5}
                        fillDuration={300}
                        centerFillDuration={300}
                        fadeDuration={1000}
                        fillColor="rgba(239, 68, 68, 0.3)"
                        centerFillColor="rgba(239, 68, 68, 0.4)"
                    />
                ) : null
            )}
        </>
    );
};
