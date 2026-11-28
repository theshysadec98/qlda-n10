import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { RadioScale } from './RadioScale'

const STAR_VALUES = [1, 2, 3, 4, 5] as const

interface StarRatingProps {
  /** Accessible name of the group. */
  label: string
  value: number | undefined
  onChange: (value: number | undefined) => void
  /** Clicking the selected star clears it (optional ratings). */
  clearable?: boolean
  invalid?: boolean
}

/** 1–5 star rating as radio buttons; stars up to the value are filled. */
export function StarRating({ label, value, onChange, clearable, invalid }: StarRatingProps) {
  return (
    <RadioScale
      label={label}
      values={STAR_VALUES}
      value={value}
      onChange={onChange}
      clearable={clearable}
      invalid={invalid}
      className="gap-0.5"
      optionLabel={(v) => `${v} sao`}
      renderOption={(v) => (
        <Star
          aria-hidden
          className={cn('size-7', value !== undefined && v <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300')}
        />
      )}
    />
  )
}
