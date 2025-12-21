import { useState, useCallback } from "react";
import type { Coord, Board } from "@/minesweeper/types";

export interface BombSpreadAnimation {
    clickedCoord: Coord;
    board: Board;
}

export const useBombSpreadAnimation = () => {
    const [bombSpreadAnimation, setBombSpreadAnimation] = useState<BombSpreadAnimation | null>(null);

    const triggerBombSpreadAnimation = useCallback((clickedCoord: Coord, board: Board) => {
        setBombSpreadAnimation({ clickedCoord, board });
    }, []);

    const clearBombSpreadAnimation = useCallback(() => {
        setBombSpreadAnimation(null);
    }, []);

    return {
        bombSpreadAnimation,
        triggerBombSpreadAnimation,
        clearBombSpreadAnimation,
    };
};
