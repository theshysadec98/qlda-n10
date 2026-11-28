import { TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ConflictLine } from '../lib'

interface ConflictNoticeProps {
  title: string
  lines: ConflictLine[]
  /** `alert` for the page banner, `status` for the live preview inside the dialog. */
  role?: 'alert' | 'status'
  className?: string
}

/** Amber warning listing "Trùng phòng" / "Trùng diễn giả" pairs; renders nothing without conflicts. */
export function ConflictNotice({ title, lines, role = 'alert', className }: ConflictNoticeProps) {
  if (lines.length === 0) return null
  return (
    <div role={role} className={cn('rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900', className)}>
      <p className="flex items-center gap-2 font-medium">
        <TriangleAlert className="size-4 shrink-0" aria-hidden /> {title}
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        {lines.map((line) => (
          <li key={line.key}>
            <span className="font-medium">{line.label}</span> · {line.detail}
          </li>
        ))}
      </ul>
    </div>
  )
}
