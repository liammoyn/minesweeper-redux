import { useState, useCallback } from "react";
import type { Coord, Board } from "@/minesweeper/types";

export interface WinAnimation {
    startCoord: Coord;
    openCells: Coord[];
}

export const useWinAnimation = () => {
    const [winAnimation, setWinAnimation] = useState<WinAnimation | null>(null);

    const triggerWinAnimation = useCallback((startCoord: Coord, board: Board) => {
        // Collect all open cells from the board
        const openCells: Coord[] = [];
        board.grid.forEach((row, ri) => {
            row.forEach((cell, ci) => {
                if (cell.isOpen) {
                    openCells.push({ row: ri, col: ci });
                }
            });
        });
        setWinAnimation({ startCoord, openCells });
    }, []);

    const clearWinAnimation = useCallback(() => {
        setWinAnimation(null);
    }, []);

    return {
        winAnimation,
        triggerWinAnimation,
        clearWinAnimation,
    };
};
