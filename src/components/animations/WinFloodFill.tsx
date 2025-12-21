import type { Coord } from "@/minesweeper/types";
import { FloodFill } from "./FloodFill";

interface WinFloodFillProps {
    startCoord: Coord;
    openCells: Coord[];
    cellSize: number;
    onComplete: () => void;
}

export const WinFloodFill = ({
    startCoord,
    openCells,
    cellSize,
    onComplete,
}: WinFloodFillProps) => (
    <FloodFill
        startCoord={startCoord}
        cells={openCells}
        cellSize={cellSize}
        onComplete={onComplete}
        keyPrefix="win"
        waveSpeed={25}
        fillDuration={120}
        centerFillDuration={120}
        fadeDuration={1000}
        fillColor="rgba(34, 197, 94, 0.2)"
        centerFillColor="rgba(34, 197, 94, 0.3)"
    />
);
