import { Loader2 } from 'lucide-react'

interface LoadingStateProps {
  label?: string
}

/** Spinner shown while a page or a list is loading. */
export function LoadingState({ label = 'Đang tải dữ liệu…' }: LoadingStateProps) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
    >
      <Loader2 className="size-5 animate-spin text-indigo-600" aria-hidden />
      {label}
    </div>
  )
}
