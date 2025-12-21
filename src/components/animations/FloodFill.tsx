import { useEffect, useState } from "react";
import type { Coord } from "@/minesweeper/types";

export interface FloodFillConfig {
    waveSpeed: number;
    fillDuration: number;
    centerFillDuration: number;
    fadeDuration: number;
    fillColor: string;
    centerFillColor: string;
}

export interface FloodFillProps extends FloodFillConfig {
    startCoord: Coord;
    cells: Coord[];
    cellSize: number;
    onComplete: () => void;
    keyPrefix: string;
}

interface CellFillProps {
    coord: Coord;
    startCoord: Coord;
    cellSize: number;
    delay: number;
    fillDuration: number;
    fadeDuration: number;
    fillColor: string;
}

interface CenterCellFillProps {
    coord: Coord;
    cellSize: number;
    fillDuration: number;
    fadeDuration: number;
    fillColor: string;
}

const CellFill = ({ coord, startCoord, cellSize, delay, fillDuration, fadeDuration, fillColor }: CellFillProps) => {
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
            const p = Math.min(elapsed / fadeDuration, 1);
            setFadeProgress(p);
            if (p < 1) {
                requestAnimationFrame(animateFade);
            }
        };

        requestAnimationFrame(animateFade);
    }, [fading, fadeDuration]);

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
                backgroundColor: fillColor,
                opacity,
                pointerEvents: "none",
                zIndex: 15,
            }}
        />
    );
};

// Special animation for the start cell - grows from center
const CenterCellFill = ({ coord, cellSize, fillDuration, fadeDuration, fillColor }: CenterCellFillProps) => {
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
            const p = Math.min(elapsed / fadeDuration, 1);
            setFadeProgress(p);
            if (p < 1) {
                requestAnimationFrame(animateFade);
            }
        };

        requestAnimationFrame(animateFade);
    }, [fading, fadeDuration]);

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
                backgroundColor: fillColor,
                opacity,
                pointerEvents: "none",
                zIndex: 15,
            }}
        />
    );
};

export const FloodFill = ({
    startCoord,
    cells,
    cellSize,
    onComplete,
    keyPrefix,
    waveSpeed,
    fillDuration,
    centerFillDuration,
    fadeDuration,
    fillColor,
    centerFillColor,
}: FloodFillProps) => {
    // Find max Manhattan distance to calculate total animation duration
    const maxDist = Math.max(
        ...cells.map(
            (c) =>
                Math.abs(c.row - startCoord.row) +
                Math.abs(c.col - startCoord.col)
        )
    );

    // Total duration is the max of:
    // - Center cell: starts immediately, takes centerFillDuration + fadeDuration
    // - Farthest cell: delayed by wave, takes fillDuration + fadeDuration
    const centerCellDuration = centerFillDuration + fadeDuration;
    const farthestCellDuration = (maxDist / waveSpeed) * 1000 + fillDuration + fadeDuration;
    const totalDuration = Math.max(centerCellDuration, farthestCellDuration);

    useEffect(() => {
        const timeout = setTimeout(() => onComplete(), totalDuration);
        return () => clearTimeout(timeout);
    }, [onComplete, totalDuration]);

    return (
        <>
            {cells.map((coord) => {
                const isStartCell =
                    coord.row === startCoord.row &&
                    coord.col === startCoord.col;

                // Use center-growing animation for the start cell
                if (isStartCell) {
                    return (
                        <CenterCellFill
                            key={`${keyPrefix}-${coord.row}-${coord.col}`}
                            coord={coord}
                            cellSize={cellSize}
                            fillDuration={centerFillDuration}
                            fadeDuration={fadeDuration}
                            fillColor={centerFillColor}
                        />
                    );
                }

                // Use sweep animation for other cells
                const dist =
                    Math.abs(coord.row - startCoord.row) +
                    Math.abs(coord.col - startCoord.col);
                const delay = (dist / waveSpeed) * 1000;

                return (
                    <CellFill
                        key={`${keyPrefix}-${coord.row}-${coord.col}`}
                        coord={coord}
                        startCoord={startCoord}
                        cellSize={cellSize}
                        delay={delay}
                        fillDuration={fillDuration}
                        fadeDuration={fadeDuration}
                        fillColor={fillColor}
                    />
                );
            })}
        </>
    );
};
