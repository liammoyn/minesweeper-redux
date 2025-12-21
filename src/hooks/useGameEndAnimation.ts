import { useState, useCallback } from "react";
import type { Coord, Board } from "@/minesweeper/types";

export interface GameEndAnimation {
    startCoord: Coord;
    openCells: Coord[];
    type: 'win' | 'lose';
}

export const useGameEndAnimation = () => {
    const [gameEndAnimation, setGameEndAnimation] = useState<GameEndAnimation | null>(null);

    const triggerGameEndAnimation = useCallback((startCoord: Coord, board: Board, type: 'win' | 'lose') => {
        // Collect all open cells from the board
        const openCells: Coord[] = [];
        board.grid.forEach((row, ri) => {
            row.forEach((cell, ci) => {
                if (cell.isOpen) {
                    openCells.push({ row: ri, col: ci });
                }
            });
        });
        setGameEndAnimation({ startCoord, openCells, type });
    }, []);

    const clearGameEndAnimation = useCallback(() => {
        setGameEndAnimation(null);
    }, []);

    return {
        gameEndAnimation,
        triggerGameEndAnimation,
        clearGameEndAnimation,
    };
};
