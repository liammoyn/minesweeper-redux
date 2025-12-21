import type { Coord } from "@/minesweeper/types";
import { FloodFill } from "./FloodFill";

interface LoseFloodFillProps {
    startCoord: Coord;
    openCells: Coord[];
    cellSize: number;
    onComplete: () => void;
}

export const LoseFloodFill = ({
    startCoord,
    openCells,
    cellSize,
    onComplete,
}: LoseFloodFillProps) => (
    <FloodFill
        startCoord={startCoord}
        cells={openCells}
        cellSize={cellSize}
        onComplete={onComplete}
        keyPrefix="lose"
        waveSpeed={25}
        fillDuration={80}
        centerFillDuration={30}
        fadeDuration={1000}
        fillColor="rgba(239, 68, 68, 0.2)"
        centerFillColor="rgba(239, 68, 68, 0.8)"
    />
);
