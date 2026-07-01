import type { Space, Move, Coord } from "@/minesweeper/types";
import { SunIcon, FlagIcon } from '@heroicons/react/24/solid';
// import { FlagIcon } from '@heroicons/react/24/outline';

interface SpaceCompProps {
    space: Space;
    coord: Coord;
    isGameOver: boolean;
    onOpen: (m: Move) => void;
    showBomb: boolean;
    showFlag: boolean;
    onDragStart: (c: Coord) => void;
    onDragEnter: (c: Coord) => void;
    onDragEnd: (c: Coord, isOpen: boolean) => void;
    isInDragSelection: boolean;
    // Bomb probability (0..1) for this cell, or null when the probability
    // overlay is off.
    probability: number | null;
}

// Format a probability the way the overlay shows it: "0" and "1" exactly, and
// everything in between to two decimals (e.g. "0.55").
const formatProbability = (p: number): string => {
    if (p === 0) return "0"
    if (p === 1) return "1"
    return p.toFixed(2)
}

// Translucent color for the probability overlay, on a green (safe, 0) to red
// (bomb, 1) gradient.
const probabilityColor = (p: number): string => {
    const hue = 120 * (1 - p) // 120deg green -> 0deg red
    return `hsla(${hue}, 80%, 45%, 0.6)`
}

const openBlankColor = (num: number): string => {
    switch (num) {
        case 1: return "text-blue-700"
        case 2: return "text-green-500"
        case 3: return "text-red-600"
        case 4: return "text-violet-600"
        case 5: return "text-red-900"
        case 6: return "text-teal-600"
        case 7: return "text-amber-600"
        case 8: return "text-zinc-900"
    }
    return ""
}

export const SpaceComp = ({ space, coord, isGameOver, onOpen, showBomb, showFlag, onDragStart, onDragEnter, onDragEnd, isInDragSelection, probability }: SpaceCompProps) => {
    const baseStyles = "aspect-square border flex items-center justify-center border-gray-400 font-bold select-none"
    const openStyles = " bg-gray-300/0 border-0.5"
    const closedStyles = " bg-gray-300 border-t-gray-100 border-l-gray-100"
    const clickableStyles = " cursor-pointer hover:bg-gray-200 active:bg-gray-400 active:border-l-gray-500 active:border-t-gray-500"
    const draggedStyles = " bg-gray-400 border-l-gray-500 border-t-gray-500"

    let style = baseStyles
    if (space.isOpen) {
        style += (openStyles + " " + openBlankColor(space.bombsNear!))
    } else {
        style += closedStyles
        if (!isGameOver) {
            style += clickableStyles
        }
        if (isInDragSelection) {
            style += draggedStyles
        }
    }

    const handleClick = () => {
        console.log("Click")
        console.log(space)
        if (isGameOver) { return; }
        if (!space.isOpen) {
            console.log("Pop")
            const move: Move = {
                coords: [coord],
                action: "POP"
            }
            onOpen(move)
        } else if (space.bombsNear > 0) {
            console.log("Chording")
            const move: Move = {
                coords: [coord],
                action: "CHORD"
            }
            onOpen(move)
        }
    }

    const onRightClick = (event: React.MouseEvent) => {
        event.preventDefault()
        if (isGameOver) { return; }
        if (!space.isOpen) {
            const move: Move = {
                coords: [coord],
                action: "FLAG"
            }
            onOpen(move)
        }
    }

    const getSpaceIcon = () => {
        const flagEl = <FlagIcon className="absolute inset-0 m-auto w-2/3 h-2/3 text-orange-600" />
        const bombEl = <SunIcon className="absolute inset-0 w-full h-full text-gray-700" />
        const numEl = <>{space.bombsNear}</>
        if (!space.isOpen) {
            if (space.isFlagged) {
                return flagEl
            } else if (space.isBomb && showBomb) {
                return bombEl
            } else if (space.isBomb && showFlag) {
                return flagEl
            } else {
                return <></>
            }
        } else if (space.isBomb) {
            return bombEl
        } else if (space.bombsNear > 0) {
            return numEl
        }
        return <></>
    }

    const borderStyle = space.isOpen ? {} : { borderWidth: "10cqw" }
    const textStyle = space.isOpen ? { fontSize: "60cqw" } : { fontSize: "50cqw" }

    // The probability overlay only shows over unopened cells that aren't
    // flagged or revealing a bomb/flag (game-over reveals take precedence).
    const showProbabilityOverlay =
        probability != null && !space.isOpen && !space.isFlagged && !showBomb && !showFlag

    return (
        <div className="@container relative z-10">
            <div
                className={style}
                style={borderStyle}
                onClick={handleClick}
                onContextMenu={onRightClick}
                onMouseDown={() => onDragStart(coord)}
                onMouseEnter={() => onDragEnter(coord)}
                onMouseUp={() => onDragEnd(coord, space.isOpen)}
            >
                <span style={textStyle}>
                    {getSpaceIcon()}
                </span>
            </div>
            {showProbabilityOverlay && probability != null && (
                <div
                    className="absolute inset-0 flex items-center justify-center pointer-events-none font-bold text-black"
                    style={{ backgroundColor: probabilityColor(probability) }}
                >
                    <span style={{ fontSize: "28cqw" }}>
                        {formatProbability(probability)}
                    </span>
                </div>
            )}
        </div>
    )
}