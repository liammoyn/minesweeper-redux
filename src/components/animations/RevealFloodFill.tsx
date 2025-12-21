import { useCallback } from "react";
import type { RevealAnimation } from "@/minesweeper/types";
import { FloodFill } from "./FloodFill";

interface RevealFloodFillProps {
    animation: RevealAnimation;
    cellSize: number;
    onComplete: (id: string) => void;
}

export const RevealFloodFill = ({
    animation,
    cellSize,
    onComplete,
}: RevealFloodFillProps) => {
    const handleComplete = useCallback(() => {
        onComplete(animation.id);
    }, [animation.id, onComplete]);

    return (
        <FloodFill
            startCoord={animation.clickCoord}
            cells={animation.revealedCoords}
            cellSize={cellSize}
            onComplete={handleComplete}
            keyPrefix={`reveal-${animation.id}`}
            waveSpeed={25}
            fillDuration={80}
            centerFillDuration={40}
            fadeDuration={300}
            fillColor="rgba(59, 130, 246, 0.2)"
            centerFillColor="rgba(59, 130, 246, 0.1)"
        />
    );
};
