import { useEffect, useState } from "react";
import type { Coord } from "@/minesweeper/types";

interface LoseFloodFillProps {
    startCoord: Coord;
    openCells: Coord[];
    cellSize: number;
    onComplete: () => void;
}

interface CellFillProps {
    coord: Coord;
    startCoord: Coord;
    cellSize: number;
    delay: number;
    fillDuration: number;
}

interface CenterCellFillProps {
    coord: Coord;
    cellSize: number;
    fillDuration: number;
}

// Speed in cells per second
const WAVE_SPEED = 25;
// Duration of each cell's sweep animation in ms
const FILL_DURATION = 80;
// Duration of the center cell's grow animation in ms
const CENTER_FILL_DURATION = 30;
// Duration of fade out in ms
const FADE_DURATION = 1000;

// Red color for lose animation
const FILL_COLOR = "rgba(239, 68, 68, 0.2)";
const CENTER_FILL_COLOR = "rgba(239, 68, 68, 0.8)"
// const CENTER_FILL_COLOR = "rgba(239, 68, 68, 0.3)";

const CellFill = ({ coord, startCoord, cellSize, delay, fillDuration }: CellFillProps) => {
    const [progress, setProgress] = useState(0);
    const [fadeProgress, setFadeProgress] = useState(0);
    const [started, setStarted] = useState(false);
    const [fading, setFading] = useState(false);

    // Calculate sweep direction based on relative position to start
    const rowDiff = coord.row - startCoord.row;
    const colDiff = coord.col - startCoord.col;
    const isHorizontal = Math.abs(colDiff) >= Math.abs(rowDiff);
    const fromStart = isHorizontal ? colDiff >= 0 : rowDiff >= 0;

    useEffect(() => {
        const startTimeout = setTimeout(() => {
            setStarted(true);
            const startTime = Date.now();

            const animate = () => {
                const elapsed = Date.now() - startTime;
                const p = Math.min(elapsed / fillDuration, 1);
                setProgress(p);
                if (p < 1) {
                    requestAnimationFrame(animate);
                } else {
                    setFading(true);
                }
            };

            requestAnimationFrame(animate);
        }, delay);

        return () => clearTimeout(startTimeout);
    }, [delay, fillDuration]);

    // Fade out animation
    useEffect(() => {
        if (!fading) return;

        const startTime = Date.now();

        const animateFade = () => {
            const elapsed = Date.now() - startTime;
            const p = Math.min(elapsed / FADE_DURATION, 1);
            setFadeProgress(p);
            if (p < 1) {
                requestAnimationFrame(animateFade);
            }
        };

        requestAnimationFrame(animateFade);
    }, [fading]);

    if (!started || fadeProgress >= 1) return null;

    // Calculate position and size based on sweep direction
    let left = coord.col * cellSize;
    let top = coord.row * cellSize;
    let width = cellSize;
    let height = cellSize;

    if (isHorizontal) {
        width = cellSize * progress;
        if (!fromStart) {
            left = (coord.col + 1) * cellSize - cellSize * progress;
        }
    } else {
        height = cellSize * progress;
        if (!fromStart) {
            top = (coord.row + 1) * cellSize - cellSize * progress;
        }
    }

    const opacity = 1 - fadeProgress;

    return (
        <div
            style={{
                position: "absolute",
                left,
                top,
                width,
                height,
                backgroundColor: FILL_COLOR,
                opacity,
                pointerEvents: "none",
                zIndex: 5,
            }}
        />
    );
};

// Special animation for the start cell - grows from center
const CenterCellFill = ({ coord, cellSize, fillDuration }: CenterCellFillProps) => {
    const [progress, setProgress] = useState(0);
    const [fadeProgress, setFadeProgress] = useState(0);
    const [fading, setFading] = useState(false);

    useEffect(() => {
        const startTime = Date.now();

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const p = Math.min(elapsed / fillDuration, 1);
            setProgress(p);
            if (p < 1) {
                requestAnimationFrame(animate);
            } else {
                setFading(true);
            }
        };

        requestAnimationFrame(animate);
    }, [fillDuration]);

    // Fade out animation
    useEffect(() => {
        if (!fading) return;

        const startTime = Date.now();

        const animateFade = () => {
            const elapsed = Date.now() - startTime;
            const p = Math.min(elapsed / FADE_DURATION, 1);
            setFadeProgress(p);
            if (p < 1) {
                requestAnimationFrame(animateFade);
            }
        };

        requestAnimationFrame(animateFade);
    }, [fading]);

    if (fadeProgress >= 1) return null;

    const size = cellSize * progress;
    const centerX = (coord.col + 0.5) * cellSize;
    const centerY = (coord.row + 0.5) * cellSize;

    const opacity = 1 - fadeProgress;

    return (
        <div
            style={{
                position: "absolute",
                left: centerX - size / 2,
                top: centerY - size / 2,
                width: size,
                height: size,
                backgroundColor: CENTER_FILL_COLOR,
                opacity,
                pointerEvents: "none",
                zIndex: 5,
            }}
        />
    );
};

export const LoseFloodFill = ({
    startCoord,
    openCells,
    cellSize,
    onComplete,
}: LoseFloodFillProps) => {
    // Find max Manhattan distance to calculate total animation duration
    const maxDist = Math.max(
        ...openCells.map(
            (c) =>
                Math.abs(c.row - startCoord.row) +
                Math.abs(c.col - startCoord.col)
        )
    );

    // Total duration is the max of:
    // - Center cell: starts immediately, takes CENTER_FILL_DURATION + FADE_DURATION
    // - Farthest cell: delayed by wave, takes FILL_DURATION + FADE_DURATION
    const centerCellDuration = CENTER_FILL_DURATION + FADE_DURATION;
    const farthestCellDuration = (maxDist / WAVE_SPEED) * 1000 + FILL_DURATION + FADE_DURATION;
    const totalDuration = Math.max(centerCellDuration, farthestCellDuration);

    useEffect(() => {
        const timeout = setTimeout(() => onComplete(), totalDuration);
        return () => clearTimeout(timeout);
    }, [onComplete, totalDuration]);

    return (
        <>
            {openCells.map((coord) => {
                const isStartCell =
                    coord.row === startCoord.row &&
                    coord.col === startCoord.col;

                // Use center-growing animation for the start cell
                if (isStartCell) {
                    return (
                        <CenterCellFill
                            key={`lose-${coord.row}-${coord.col}`}
                            coord={coord}
                            cellSize={cellSize}
                            fillDuration={CENTER_FILL_DURATION}
                        />
                    );
                }

                // Use sweep animation for other cells
                const dist =
                    Math.abs(coord.row - startCoord.row) +
                    Math.abs(coord.col - startCoord.col);
                const delay = (dist / WAVE_SPEED) * 1000;

                return (
                    <CellFill
                        key={`lose-${coord.row}-${coord.col}`}
                        coord={coord}
                        startCoord={startCoord}
                        cellSize={cellSize}
                        delay={delay}
                        fillDuration={FILL_DURATION}
                    />
                );
            })}
        </>
    );
};
