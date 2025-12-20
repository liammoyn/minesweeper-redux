import { useEffect, useState } from "react";
import type { RevealAnimation, Coord } from "@/minesweeper/types";

interface RevealFloodFillProps {
    animation: RevealAnimation;
    cellSize: number;
    onComplete: (id: string) => void;
}

interface CellFillProps {
    coord: Coord;
    clickCoord: Coord;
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
const CENTER_FILL_DURATION = 40;
// Duration of fade out in ms
const FADE_DURATION = 300;

const CellFill = ({ coord, clickCoord, cellSize, delay, fillDuration }: CellFillProps) => {
    const [progress, setProgress] = useState(0);
    const [fadeProgress, setFadeProgress] = useState(0);
    const [started, setStarted] = useState(false);
    const [fading, setFading] = useState(false);

    // Calculate sweep direction based on relative position to click
    const rowDiff = coord.row - clickCoord.row;
    const colDiff = coord.col - clickCoord.col;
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
                    // Fill complete, start fading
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
        // Horizontal sweep
        width = cellSize * progress;
        if (!fromStart) {
            // Sweeping from right to left
            left = (coord.col + 1) * cellSize - cellSize * progress;
        }
    } else {
        // Vertical sweep
        height = cellSize * progress;
        if (!fromStart) {
            // Sweeping from bottom to top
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
                backgroundColor: "rgba(59, 130, 246, 0.2)",
                opacity,
                pointerEvents: "none",
                zIndex: 5,
            }}
        />
    );
};

// Special animation for the clicked cell - grows from center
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

    // Grow from center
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
                backgroundColor: "rgba(59, 130, 246, 0.1)",
                opacity,
                pointerEvents: "none",
                zIndex: 5,
            }}
        />
    );
};

export const RevealFloodFill = ({
    animation,
    cellSize,
    onComplete,
}: RevealFloodFillProps) => {
    // Find max Manhattan distance to calculate total animation duration
    const maxDist = Math.max(
        ...animation.revealedCoords.map(
            (c) =>
                Math.abs(c.row - animation.clickCoord.row) +
                Math.abs(c.col - animation.clickCoord.col)
        )
    );

    // Total duration is the max of:
    // - Center cell: starts immediately, takes CENTER_FILL_DURATION + FADE_DURATION
    // - Farthest cell: delayed by wave, takes FILL_DURATION + FADE_DURATION
    const centerCellDuration = CENTER_FILL_DURATION + FADE_DURATION;
    const farthestCellDuration = (maxDist / WAVE_SPEED) * 1000 + FILL_DURATION + FADE_DURATION;
    const totalDuration = Math.max(centerCellDuration, farthestCellDuration);

    useEffect(() => {
        const timeout = setTimeout(() => onComplete(animation.id), totalDuration);
        return () => clearTimeout(timeout);
    }, [animation.id, onComplete, totalDuration]);

    return (
        <>
            {animation.revealedCoords.map((coord) => {
                const isClickedCell =
                    coord.row === animation.clickCoord.row &&
                    coord.col === animation.clickCoord.col;

                // Use center-growing animation for the clicked cell
                if (isClickedCell) {
                    return (
                        <CenterCellFill
                            key={`${coord.row}-${coord.col}`}
                            coord={coord}
                            cellSize={cellSize}
                            fillDuration={CENTER_FILL_DURATION}
                        />
                    );
                }

                // Use sweep animation for other cells
                const dist =
                    Math.abs(coord.row - animation.clickCoord.row) +
                    Math.abs(coord.col - animation.clickCoord.col);
                const delay = (dist / WAVE_SPEED) * 1000;

                return (
                    <CellFill
                        key={`${coord.row}-${coord.col}`}
                        coord={coord}
                        clickCoord={animation.clickCoord}
                        cellSize={cellSize}
                        delay={delay}
                        fillDuration={FILL_DURATION}
                    />
                );
            })}
        </>
    );
};
