import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface RadioScaleProps {
  /** Accessible name of the group. */
  label: string
  values: readonly number[]
  value: number | undefined
  /** `undefined` means the selection was cleared (only when `clearable`). */
  onChange: (value: number | undefined) => void
  /** Accessible name of one option. */
  optionLabel: (value: number) => string
  renderOption: (value: number, selected: boolean) => ReactNode
  /** Clicking the selected option clears it (optional questions). */
  clearable?: boolean
  invalid?: boolean
  className?: string
  optionClassName?: (selected: boolean) => string
}

/** A row of toggle buttons with radiogroup semantics: roving tabindex, arrow keys, Home/End. */
export function RadioScale({
  label,
  values,
  value,
  onChange,
  optionLabel,
  renderOption,
  clearable,
  invalid,
  className,
  optionClassName,
}: RadioScaleProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const focusIndex = value === undefined ? 0 : Math.max(0, values.indexOf(value))

  function move(index: number): void {
    const wrapped = (index + values.length) % values.length
    const next = values[wrapped]
    if (next === undefined) return
    onChange(next)
    refs.current[wrapped]?.focus()
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    const targets: Record<string, number | undefined> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: values.length - 1,
    }
    const target = targets[event.key]
    if (target === undefined) return
    event.preventDefault()
    move(target)
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-invalid={invalid || undefined}
      className={cn('flex flex-wrap gap-1.5', className)}
    >
      {values.map((v, i) => {
        const selected = v === value
        return (
          <button
            key={v}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={optionLabel(v)}
            tabIndex={i === focusIndex ? 0 : -1}
            onClick={() => onChange(clearable && selected ? undefined : v)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn('rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', optionClassName?.(selected))}
          >
            {renderOption(v, selected)}
          </button>
        )
      })}
    </div>
  )
}
