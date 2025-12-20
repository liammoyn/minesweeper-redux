import { useState, useCallback, useRef } from "react";
import type { Coord, RevealAnimation, BoundingBox } from "@/minesweeper/types";

export const useRevealAnimations = () => {
    const [animations, setAnimations] = useState<RevealAnimation[]>([]);
    const idCounter = useRef(0);

    const calculateBoundingBox = (coords: Coord[]): BoundingBox => {
        if (coords.length === 0) {
            return { minRow: 0, maxRow: 0, minCol: 0, maxCol: 0 };
        }

        return coords.reduce(
            (box, coord) => ({
                minRow: Math.min(box.minRow, coord.row),
                maxRow: Math.max(box.maxRow, coord.row),
                minCol: Math.min(box.minCol, coord.col),
                maxCol: Math.max(box.maxCol, coord.col),
            }),
            {
                minRow: coords[0]!.row,
                maxRow: coords[0]!.row,
                minCol: coords[0]!.col,
                maxCol: coords[0]!.col,
            }
        );
    };

    const triggerAnimation = useCallback(
        (clickCoord: Coord, revealedCoords: Coord[]) => {
            // Skip if no cells were revealed
            if (revealedCoords.length === 0) return;

            const newAnimation: RevealAnimation = {
                id: `reveal-${idCounter.current++}`,
                clickCoord,
                revealedCoords,
                boundingBox: calculateBoundingBox(revealedCoords),
            };

            setAnimations((prev) => [...prev, newAnimation]);
        },
        []
    );

    const removeAnimation = useCallback((id: string) => {
        setAnimations((prev) => prev.filter((a) => a.id !== id));
    }, []);

    const clearAnimations = useCallback(() => {
        setAnimations([]);
    }, []);

    return {
        animations,
        triggerAnimation,
        removeAnimation,
        clearAnimations,
    };
};
