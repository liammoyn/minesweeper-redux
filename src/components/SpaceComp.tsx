import type { Space } from "@/minesweeper/types";


interface SpaceCompProps {
    space: Space;
    pos: [number, number];
    onOpen: any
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

export const SpaceComp = ({ space, pos, onOpen }: SpaceCompProps) => {
    const baseStyles = "@container aspect-square border flex items-center justify-center border-gray-400"
    const openStyles = "bg-gray-300/0 border font-bold select-none"
    const closedStyles = "bg-gray-300 border-2 border-t-gray-100 border-l-gray-100 hover:bg-gray-200 cursor-pointer"

    let style = baseStyles + " "
    if (space.isOpen) {
        style += (openStyles + " " + openBlankColor(space.bombsNear!))
    } else {
        style += closedStyles
    }

    const onClick = () => {
        if (!space.isOpen) {
            onOpen(pos)
        }
    }

    return (
        <div className={style} onClick={onClick}>
            <span style={{ fontSize: "60cqw" }}>
                {space.isOpen && space.bombsNear! > 0 && space.bombsNear}
            </span>
        </div>
    )
}