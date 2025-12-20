import { useState, useCallback, useRef } from "react";
import type { Coord, RevealAnimation } from "@/minesweeper/types";

export const useRevealAnimations = () => {
    const [animations, setAnimations] = useState<RevealAnimation[]>([]);
    const idCounter = useRef(0);

    const triggerAnimation = useCallback(
        (clickCoord: Coord, revealedCoords: Coord[]) => {
            // Skip if no cells were revealed
            if (revealedCoords.length === 0) return;

            const newAnimation: RevealAnimation = {
                id: `reveal-${idCounter.current++}`,
                clickCoord,
                revealedCoords,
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
