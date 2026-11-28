import { RotateCcw, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ErrorStateProps {
  title?: string
  /** What went wrong; an `Error` shows its (Vietnamese) message. */
  error?: unknown
  onRetry?: () => void
}

const FALLBACK_MESSAGE = 'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại.'

function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : FALLBACK_MESSAGE
}

/** Shown when a query or a page fails. */
export function ErrorState({ title = 'Không tải được dữ liệu', error, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-xl border border-red-200 bg-red-50/60 px-6 py-12 text-center"
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-red-100 text-red-600">
        <TriangleAlert className="size-6" aria-hidden />
      </div>
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{messageOf(error)}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCcw /> Thử lại
        </Button>
      )}
    </div>
  )
}
