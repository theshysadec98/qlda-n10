import { cn } from '@/lib/utils'
import { RadioScale } from './RadioScale'

const NPS_VALUES = Array.from({ length: 11 }, (_, i) => i)

interface NpsPickerProps {
  value: number | undefined
  onChange: (value: number | undefined) => void
  invalid?: boolean
}

/** 0–10 "how likely are you to recommend" scale as 11 toggle buttons. */
export function NpsPicker({ value, onChange, invalid }: NpsPickerProps) {
  return (
    <div className="space-y-1.5">
      <RadioScale
        label="Điểm NPS"
        values={NPS_VALUES}
        value={value}
        onChange={onChange}
        invalid={invalid}
        optionLabel={(v) => String(v)}
        renderOption={(v) => v}
        optionClassName={(selected) =>
          cn(
            'size-10 border text-sm font-medium transition-colors',
            selected ? 'border-indigo-600 bg-indigo-600 text-white' : 'bg-white hover:bg-slate-50',
          )
        }
      />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>0 – Hoàn toàn không</span>
        <span>10 – Chắc chắn có</span>
      </div>
    </div>
  )
}
