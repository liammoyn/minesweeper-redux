import type { GameMetrics } from "@/metrics/types"

interface GameStatsPanelProps {
    metrics: GameMetrics
}

const formatTime = (ms: number): string => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return minutes > 0
        ? `${minutes}m ${remainingSeconds}s`
        : `${seconds}s`
}

const formatBvsPerMs = (bvsPerMs: number): string => {
    const bvsPerSecond = bvsPerMs * 1000
    return bvsPerSecond.toFixed(2)
}

const formatBvEfficiency = (bvEfficiency: number): string => {
    return (bvEfficiency * 100).toFixed(1)
}

export const GameStatsPanel = ({ metrics }: GameStatsPanelProps) => {
    const bgColor = "bg-green-200"
    const borderColor = "border-green-500"

    return (
        <div className={`${bgColor} ${borderColor} border-2 rounded p-3 font-mono text-sm text-black`}>
            <div className="grid grid-cols-3 gap-4 text-left">
                {/* Time Stats */}
                <div>
                    <h3 className="font-bold mb-1 text-xs uppercase tracking-wide">Time</h3>
                    <div>Total: {formatTime(metrics.totalTimeMs)}</div>
                    <div>Moves/sec: {(metrics.movesPerTime * 1000).toFixed(2)}</div>
                </div>

                {/* Move Stats */}
                <div>
                    <h3 className="font-bold mb-1 text-xs uppercase tracking-wide">Moves</h3>
                    <div>Total: {metrics.totalMoves}</div>
                    <div>Pops: {metrics.popMoves} | Chords: {metrics.chordMoves}</div>
                    <div>Drags: {metrics.dragMoves} | Spaces: {metrics.dragSpaces}</div>
                    <div>Flags: {metrics.flagMoves}</div>
                </div>

                {/* 3BV Stats */}
                <div>
                    <h3 className="font-bold mb-1 text-xs uppercase tracking-wide">3BV</h3>
                    <div>Needed: {metrics.bvsNeeded}</div>
                    {metrics.bvsLeft > 0 && <div>Left: {metrics.bvsLeft}</div>}
                    <div>3BV/s: {formatBvsPerMs(metrics.bvsPerMs)}</div>
                    <div>Efficiency: {formatBvEfficiency(metrics.bvEfficiency)}%</div>
                </div>
            </div>
        </div>
    )
}
