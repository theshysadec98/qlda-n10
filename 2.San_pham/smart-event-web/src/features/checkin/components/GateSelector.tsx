import { cn } from '@/lib/utils'
import { GATES, type Gate } from '../lib'

interface GateSelectorProps {
  value: Gate
  onChange: (gate: Gate) => void
}

/** Big segmented control to pick the gate the staff member is working at. */
export function GateSelector({ value, onChange }: GateSelectorProps) {
  return (
    <div role="radiogroup" aria-label="Cổng check-in" className="grid grid-cols-4 gap-2">
      {GATES.map((gate) => {
        const active = gate === value
        return (
          <button
            key={gate}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(gate)}
            className={cn(
              'h-12 rounded-lg border px-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
              active ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm' : 'bg-white text-slate-700 hover:bg-slate-50',
            )}
          >
            {gate}
          </button>
        )
      })}
    </div>
  )
}
