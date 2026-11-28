import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

/** "SmartEvent" logo mark and word. */
export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
        <Sparkles className="size-5" aria-hidden />
      </div>
      <span className="text-lg font-semibold tracking-tight text-slate-900">SmartEvent</span>
    </div>
  )
}
