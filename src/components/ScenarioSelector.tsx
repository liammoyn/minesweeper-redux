import type { Scenario } from "@/scenarios/types"

interface ScenarioSelectorProps {
    scenarios: Scenario[]
    /** Label of the currently-loaded scenario, or "" when none is active. */
    value: string
    onSelect: (scenario: Scenario) => void
}

const PLACEHOLDER = ""

/**
 * A dropdown for loading a pre-defined board state. Selecting a label
 * immediately loads the corresponding scenario via `onSelect`.
 */
export const ScenarioSelector = ({ scenarios, value, onSelect }: ScenarioSelectorProps) => {
    const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const scenario = scenarios.find((s) => s.label === event.target.value)
        if (scenario) {
            onSelect(scenario)
        }
    }

    const active = scenarios.find((s) => s.label === value)

    return (
        <div className="self-start shrink-0 p-2 font-mono text-black text-left max-w-xs">
            <label className="block text-xs font-bold text-white mb-1 drop-shadow">
                Presentation scenario
            </label>
            <select
                value={value}
                onChange={handleChange}
                className="bg-white border-2 border-neutral-700 rounded px-2 py-1 text-sm shadow cursor-pointer max-w-xs"
            >
                <option value={PLACEHOLDER} disabled>
                    Load a scenario…
                </option>
                {scenarios.map((scenario) => (
                    <option key={scenario.label} value={scenario.label}>
                        {scenario.label}
                    </option>
                ))}
            </select>
            {active?.description && (
                <p className="text-xs text-white mt-1 max-w-xs drop-shadow">{active.description}</p>
            )}
        </div>
    )
}
